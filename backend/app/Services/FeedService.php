<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Comment;
use App\Models\Conversation;
use App\Models\Event;
use App\Models\Favorite;
use App\Models\Media;
use App\Models\PostLike;
use App\Models\SavedPost;
use App\Models\User;
use Illuminate\Support\Carbon;

/**
 * Servicio del feed algorítmico unificado.
 *
 * Encapsula la lógica de negocio antes contenida en FeedController:
 * carga de candidatos (media + eventos), cálculo de score, filtros
 * (foryou / following / nearby), orden y paginación por cursor.
 *
 * Algoritmo: score = 0.30·recencia + 0.20·match + 0.20·favorito
 *                  + 0.15·popularidad + 0.15·relación
 */
class FeedService
{
    public const PAGE_SIZE = 20;
    private const NEARBY_RADIUS_KM = 50;

    /**
     * Construye el feed para un usuario dado.
     *
     * @return array{data: array<int, array>, meta: array}
     */
    public function build(User $user, int $cursor = 0, int $limit = self::PAGE_SIZE, string $filter = 'foryou'): array
    {
        $cursor = max(0, $cursor);
        $limit  = min(50, max(5, $limit));
        $filter = strtolower($filter);

        // Features del usuario
        $userGenres   = $this->normalizeGenres($user->genres);
        $userLocation = trim((string) $user->location);
        $userCity     = trim(explode(',', $userLocation)[0] ?? '');

        $favoriteUserIds  = $this->favoriteIds($user->id, 'artist');
        $favoriteEventIds = $this->favoriteIds($user->id, 'event');

        $chatPeers = $this->chatPeers($user->id);
        $applicationPeers = $user->role === 'artista'
            ? Application::where('artist_id', $user->id)->pluck('event_id')->toArray()
            : [];

        // 1) Candidatos
        $mediaCandidates = Media::with('user:id,name,role,location,genres,avatar,verified,rating_avg,rating_count')
            ->orderByDesc('created_at')
            ->limit(120)
            ->get();

        $eventCandidates = Event::with('promotor:id,name,role,location,avatar,verified,rating_avg,rating_count')
            ->where('status', 'active')
            ->where('date', '>=', now())
            ->orderBy('date')
            ->limit(100)
            ->get();

        $mediaIds = $mediaCandidates->pluck('id')->toArray();
        $eventIds = $eventCandidates->pluck('id')->toArray();

        $likeCounts = $this->countsByMorph(PostLike::class, 'likeable', [
            Media::class => $mediaIds,
            Event::class => $eventIds,
        ]);
        $commentCounts = $this->countsByMorph(Comment::class, 'commentable', [
            Media::class => $mediaIds,
            Event::class => $eventIds,
        ]);

        $myLikedMedia = PostLike::where('user_id', $user->id)
            ->where('likeable_type', Media::class)
            ->whereIn('likeable_id', $mediaIds)->pluck('likeable_id')->toArray();
        $myLikedEvents = PostLike::where('user_id', $user->id)
            ->where('likeable_type', Event::class)
            ->whereIn('likeable_id', $eventIds)->pluck('likeable_id')->toArray();

        $mySavedMedia = $this->savedIds($user->id, Media::class, $mediaIds);
        $mySavedEvents = $this->savedIds($user->id, Event::class, $eventIds);

        // 2) Construir items con score
        $items = [];

        foreach ($mediaCandidates as $m) {
            if (!$m->user || $m->user_id === $user->id) continue;

            $score = $this->scoreItem(
                createdAt: $m->created_at,
                authorGenres: $this->normalizeGenres($m->user->genres),
                authorLocation: (string) $m->user->location,
                authorId: $m->user_id,
                userGenres: $userGenres,
                userLocation: $userLocation,
                favoriteIds: $favoriteUserIds,
                relationIds: $chatPeers,
                likes: $likeCounts[Media::class][$m->id] ?? 0,
                comments: $commentCounts[Media::class][$m->id] ?? 0,
            );

            $items[] = [
                'kind'   => 'media',
                'id'     => 'media-' . $m->id,
                'target_id' => $m->id,
                'score'  => $score,
                'created_at' => $m->created_at,
                'data' => $this->mediaData($m, $likeCounts, $commentCounts, $myLikedMedia, $mySavedMedia),
            ];
        }

        foreach ($eventCandidates as $e) {
            if (!$e->promotor || $e->promotor_id === $user->id) continue;

            $relationByApp = in_array($e->id, $applicationPeers, true);
            $score = $this->scoreItem(
                createdAt: $e->created_at,
                authorGenres: [],
                authorLocation: (string) ($e->location ?? $e->promotor->location ?? ''),
                authorId: $e->promotor_id,
                userGenres: $userGenres,
                userLocation: $userLocation,
                favoriteIds: $favoriteUserIds,
                relationIds: array_merge($chatPeers, $relationByApp ? [$e->promotor_id] : []),
                likes: $likeCounts[Event::class][$e->id] ?? 0,
                comments: $commentCounts[Event::class][$e->id] ?? 0,
            );

            $items[] = [
                'kind'   => 'event',
                'id'     => 'event-' . $e->id,
                'target_id' => $e->id,
                'score'  => $score,
                'created_at' => $e->created_at,
                'data' => $this->eventData($e, $likeCounts, $commentCounts, $myLikedEvents, $mySavedEvents),
            ];
        }

        // 3) Filtro
        $items = $this->applyFilter($items, $filter, [
            'relationSet' => array_flip(array_merge($chatPeers, $favoriteUserIds, $applicationPeers)),
            'userLat' => $user->latitude !== null ? (float) $user->latitude : null,
            'userLng' => $user->longitude !== null ? (float) $user->longitude : null,
            'userCity' => $userCity,
        ]);

        // 4) Orden por score + paginación por cursor
        usort($items, fn ($a, $b) => $b['score'] <=> $a['score']);

        $slice = array_slice($items, $cursor, $limit);
        $nextCursor = ($cursor + $limit) < count($items) ? $cursor + $limit : null;

        return [
            'data' => $slice,
            'meta' => [
                'cursor' => $cursor,
                'next_cursor' => $nextCursor,
                'total' => count($items),
                'filter' => $filter,
            ],
        ];
    }

    /**
     * Publicaciones guardadas por el usuario, con el mismo formato que el feed
     * (las guardadas más recientemente primero).
     */
    public function savedFor(User $user): array
    {
        $saved = SavedPost::where('user_id', $user->id)->orderByDesc('created_at')->orderByDesc('id')->get();
        $mediaIds = $saved->where('savable_type', Media::class)->pluck('savable_id')->all();
        $eventIds = $saved->where('savable_type', Event::class)->pluck('savable_id')->all();

        $media = Media::with('user:id,name,role,location,genres,avatar,verified,rating_avg,rating_count')
            ->whereIn('id', $mediaIds)->get()->keyBy('id');
        $events = Event::with('promotor:id,name,role,location,avatar,verified,rating_avg,rating_count')
            ->whereIn('id', $eventIds)->get()->keyBy('id');

        $targets = [Media::class => $mediaIds, Event::class => $eventIds];
        $likeCounts = $this->countsByMorph(PostLike::class, 'likeable', $targets);
        $commentCounts = $this->countsByMorph(Comment::class, 'commentable', $targets);
        $likedIds = fn (string $type, array $ids) => PostLike::where('user_id', $user->id)
            ->where('likeable_type', $type)->whereIn('likeable_id', $ids)->pluck('likeable_id')->toArray();
        $myLikedMedia = $likedIds(Media::class, $mediaIds);
        $myLikedEvents = $likedIds(Event::class, $eventIds);

        $items = [];
        foreach ($saved as $s) {
            if ($s->savable_type === Media::class && ($m = $media->get($s->savable_id)) && $m->user) {
                $items[] = [
                    'kind' => 'media',
                    'id' => 'media-' . $m->id,
                    'target_id' => $m->id,
                    'created_at' => $m->created_at,
                    'saved_at' => $s->created_at,
                    'data' => $this->mediaData($m, $likeCounts, $commentCounts, $myLikedMedia, $mediaIds),
                ];
            } elseif ($s->savable_type === Event::class && ($e = $events->get($s->savable_id)) && $e->promotor) {
                $items[] = [
                    'kind' => 'event',
                    'id' => 'event-' . $e->id,
                    'target_id' => $e->id,
                    'created_at' => $e->created_at,
                    'saved_at' => $s->created_at,
                    'data' => $this->eventData($e, $likeCounts, $commentCounts, $myLikedEvents, $eventIds),
                ];
            }
        }

        return $items;
    }

    private function savedIds(int $userId, string $type, array $ids): array
    {
        if (empty($ids)) return [];
        return SavedPost::where('user_id', $userId)
            ->where('savable_type', $type)
            ->whereIn('savable_id', $ids)
            ->pluck('savable_id')
            ->toArray();
    }

    private function mediaData(Media $m, array $likeCounts, array $commentCounts, array $likedIds, array $savedIds): array
    {
        return [
            'id' => $m->id,
            'type' => $m->type,
            'title' => $m->title,
            'description' => $m->description,
            'file_url' => $m->file_url,
            'file_path' => $m->file_path,
            'created_at' => $m->created_at,
            'author' => $this->mapAuthor($m->user),
            'likes_count' => $likeCounts[Media::class][$m->id] ?? 0,
            'comments_count' => $commentCounts[Media::class][$m->id] ?? 0,
            'liked' => in_array($m->id, $likedIds),
            'saved' => in_array($m->id, $savedIds),
        ];
    }

    private function eventData(Event $e, array $likeCounts, array $commentCounts, array $likedIds, array $savedIds): array
    {
        return [
            'id' => $e->id,
            'name' => $e->name,
            'type' => $e->type,
            'description' => $e->description,
            'date' => $e->date,
            'time' => $e->time,
            'location' => $e->location,
            'budget' => $e->budget,
            'capacity' => $e->capacity,
            'image_url' => $e->image_url,
            'latitude' => $e->latitude,
            'longitude' => $e->longitude,
            'created_at' => $e->created_at,
            'promoter' => $this->mapAuthor($e->promotor),
            'likes_count' => $likeCounts[Event::class][$e->id] ?? 0,
            'comments_count' => $commentCounts[Event::class][$e->id] ?? 0,
            'liked' => in_array($e->id, $likedIds),
            'saved' => in_array($e->id, $savedIds),
        ];
    }

    private function applyFilter(array $items, string $filter, array $ctx): array
    {
        if ($filter === 'following') {
            $relationSet = $ctx['relationSet'];
            return array_values(array_filter($items, function ($it) use ($relationSet) {
                $authorId = $it['kind'] === 'media'
                    ? ($it['data']['author']['id'] ?? null)
                    : ($it['data']['promoter']['id'] ?? null);
                return $authorId && isset($relationSet[$authorId]);
            }));
        }

        if ($filter === 'nearby') {
            $userLat = $ctx['userLat'];
            $userLng = $ctx['userLng'];
            $userCity = $ctx['userCity'];
            $radiusKm = self::NEARBY_RADIUS_KM;

            return array_values(array_filter($items, function ($it) use ($userLat, $userLng, $radiusKm, $userCity) {
                if ($it['kind'] === 'event') {
                    $lat = $it['data']['latitude'] ?? null;
                    $lng = $it['data']['longitude'] ?? null;
                    $loc = $it['data']['location'] ?? '';

                    if ($userLat !== null && $userLng !== null && $lat !== null && $lng !== null) {
                        return $this->haversineKm($userLat, $userLng, (float) $lat, (float) $lng) <= $radiusKm;
                    }
                    return $userCity && $loc && mb_stripos((string) $loc, $userCity) !== false;
                }

                $loc = $it['data']['author']['location'] ?? '';
                return $userCity && $loc && mb_stripos((string) $loc, $userCity) !== false;
            }));
        }

        // foryou (default): sin filtro extra
        return $items;
    }

    private function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        return 6371 * acos(
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            cos(deg2rad($lng2) - deg2rad($lng1)) +
            sin(deg2rad($lat1)) * sin(deg2rad($lat2))
        );
    }

    private function normalizeGenres($genres): array
    {
        if (is_array($genres)) return $genres;
        return json_decode((string) $genres, true) ?: [];
    }

    private function favoriteIds(int $userId, string $type): array
    {
        return Favorite::where('user_id', $userId)
            ->where('favoritable_type', $type)
            ->pluck('favoritable_id')
            ->toArray();
    }

    private function chatPeers(int $userId): array
    {
        return Conversation::query()
            ->where(function ($q) use ($userId) {
                $q->where('user_a_id', $userId)->orWhere('user_b_id', $userId);
            })
            ->get()
            ->map(fn ($c) => $c->user_a_id === $userId ? $c->user_b_id : $c->user_a_id)
            ->unique()->values()->toArray();
    }

    private function countsByMorph(string $modelClass, string $morphPrefix, array $idsByType): array
    {
        $out = [];
        foreach ($idsByType as $morphType => $ids) {
            if (empty($ids)) { $out[$morphType] = []; continue; }
            $rows = $modelClass::query()
                ->where($morphPrefix . '_type', $morphType)
                ->whereIn($morphPrefix . '_id', $ids)
                ->selectRaw($morphPrefix . '_id as id, COUNT(*) as c')
                ->groupBy($morphPrefix . '_id')
                ->get()
                ->keyBy('id');
            $out[$morphType] = $rows->map(fn ($r) => (int) $r->c)->toArray();
        }
        return $out;
    }

    private function scoreItem(
        $createdAt,
        array $authorGenres,
        string $authorLocation,
        int $authorId,
        array $userGenres,
        string $userLocation,
        array $favoriteIds,
        array $relationIds,
        int $likes,
        int $comments,
    ): float {
        // Recencia (decae linealmente en 30 días)
        $hours = max(0, Carbon::parse($createdAt)->diffInHours(now()));
        $recency = max(0.0, 1.0 - ($hours / (24 * 30)));

        // Match: géneros y/o ubicación
        $genreMatch = !empty($userGenres) && !empty($authorGenres)
            && count(array_intersect(array_map('strtolower', $userGenres), array_map('strtolower', $authorGenres))) > 0;
        $locMatch = $userLocation && $authorLocation
            && stripos($authorLocation, explode(',', $userLocation)[0]) !== false;
        $match = $genreMatch || $locMatch ? 1.0 : 0.0;

        $favorite = in_array($authorId, $favoriteIds, true) ? 1.0 : 0.0;
        $relation = in_array($authorId, $relationIds, true) ? 1.0 : 0.0;

        // Popularidad: log normalizada
        $pop = log10(1 + $likes + $comments * 2);
        $popularity = min(1.0, $pop / 2.0);

        return 0.30 * $recency
             + 0.20 * $match
             + 0.20 * $favorite
             + 0.15 * $popularity
             + 0.15 * $relation;
    }

    private function mapAuthor($user): array
    {
        if (!$user) return [];
        return [
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
            'location' => $user->location,
            'avatar_url' => $user->avatar_url,
            'verified' => (bool) $user->verified,
            'rating_avg' => (float) ($user->rating_avg ?? 0),
            'rating_count' => (int) ($user->rating_count ?? 0),
        ];
    }
}
