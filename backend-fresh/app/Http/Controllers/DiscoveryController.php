<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Event;
use App\Models\PostLike;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Discovery v2: featured, nearby (lat/lng + radio), trending semanal, nuevos.
 */
class DiscoveryController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $isArtist = $user->role === 'artista';
        $radiusKm = (float) $request->query('radius_km', 50);
        $userLat = $user->latitude !== null ? (float) $user->latitude : null;
        $userLng = $user->longitude !== null ? (float) $user->longitude : null;

        $featuredArtists = User::where('role', 'artista')
            ->where('verified', true)
            ->where('id', '!=', $user->id)
            ->orderByDesc('rating_avg')
            ->orderByDesc('rating_count')
            ->limit(8)
            ->get(['id','name','role','location','genres','avatar','cover_image','bio','rating_avg','rating_count','verified']);

        $featuredPromoters = User::where('role', 'promotor')
            ->where('verified', true)
            ->where('id', '!=', $user->id)
            ->orderByDesc('rating_avg')
            ->orderByDesc('rating_count')
            ->limit(8)
            ->get(['id','name','role','location','avatar','cover_image','bio','rating_avg','rating_count','verified']);

        $upcomingEvents = Event::with('promotor:id,name,avatar,verified')
            ->where('status', 'active')
            ->where('date', '>=', now())
            ->orderBy('date')
            ->limit(8)
            ->get();

        // ---- Cerca de ti ----
        $nearbyUsers = $this->nearbyUsers($user, $userLat, $userLng, $radiusKm, !$isArtist ? 'artista' : 'promotor');
        $nearbyEvents = $this->nearbyEvents($user, $userLat, $userLng, $radiusKm);

        // ---- Trending esta semana ----
        // Top posts (media + event) por likes + comentarios en los últimos 7 días.
        $weekAgo = now()->subDays(7);
        $trendingMediaIds = PostLike::query()
            ->where('likeable_type', \App\Models\Media::class)
            ->where('created_at', '>=', $weekAgo)
            ->selectRaw('likeable_id, COUNT(*) as c')
            ->groupBy('likeable_id')
            ->orderByDesc('c')
            ->limit(8)
            ->pluck('likeable_id')
            ->toArray();
        $trendingEventIds = PostLike::query()
            ->where('likeable_type', \App\Models\Event::class)
            ->where('created_at', '>=', $weekAgo)
            ->selectRaw('likeable_id, COUNT(*) as c')
            ->groupBy('likeable_id')
            ->orderByDesc('c')
            ->limit(8)
            ->pluck('likeable_id')
            ->toArray();

        $trendingMedia = empty($trendingMediaIds) ? collect()
            : \App\Models\Media::with('user:id,name,role,avatar,verified')
                ->whereIn('id', $trendingMediaIds)
                ->get()
                ->sortBy(fn ($m) => array_search($m->id, $trendingMediaIds))
                ->values();

        $trendingEvents = empty($trendingEventIds) ? collect()
            : Event::with('promotor:id,name,avatar,verified')
                ->whereIn('id', $trendingEventIds)
                ->where('status', 'active')
                ->get()
                ->sortBy(fn ($e) => array_search($e->id, $trendingEventIds))
                ->values();

        // ---- Nuevos en GIGSfy (últimos 14 días) ----
        $newArtists = User::where('role', 'artista')
            ->where('id', '!=', $user->id)
            ->where('created_at', '>=', now()->subDays(14))
            ->orderByDesc('created_at')
            ->limit(8)
            ->get(['id','name','role','location','genres','avatar','bio','verified','rating_avg','rating_count','created_at']);

        $newPromoters = User::where('role', 'promotor')
            ->where('id', '!=', $user->id)
            ->where('created_at', '>=', now()->subDays(14))
            ->orderByDesc('created_at')
            ->limit(8)
            ->get(['id','name','role','location','avatar','bio','verified','rating_avg','rating_count','created_at']);

        return response()->json([
            'success' => true,
            'data' => [
                'featured_artists'   => $featuredArtists,
                'featured_promoters' => $featuredPromoters,
                'upcoming_events'    => $upcomingEvents,
                'nearby_users'       => $nearbyUsers,
                'nearby_events'      => $nearbyEvents,
                'trending_media'     => $trendingMedia,
                'trending_events'    => $trendingEvents,
                'new_artists'        => $newArtists,
                'new_promoters'      => $newPromoters,
                'meta' => [
                    'has_location' => $userLat !== null && $userLng !== null,
                    'radius_km'    => $radiusKm,
                ],
            ],
        ]);
    }

    /**
     * Búsqueda por radio (Haversine) o fallback por mismo string de ciudad.
     */
    private function nearbyUsers($me, ?float $lat, ?float $lng, float $radiusKm, string $role)
    {
        if ($lat !== null && $lng !== null) {
            return User::query()
                ->where('role', $role)
                ->where('id', '!=', $me->id)
                ->whereNotNull('latitude')
                ->whereNotNull('longitude')
                ->selectRaw(
                    '*, (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance_km',
                    [$lat, $lng, $lat]
                )
                ->having('distance_km', '<=', $radiusKm)
                ->orderBy('distance_km')
                ->limit(8)
                ->get();
        }
        // Fallback: misma ciudad (primer token de location)
        $city = trim(explode(',', (string) $me->location)[0] ?? '');
        if ($city === '') return collect();
        return User::query()
            ->where('role', $role)
            ->where('id', '!=', $me->id)
            ->where('location', 'like', $city . '%')
            ->orderByDesc('rating_avg')
            ->limit(8)
            ->get();
    }

    private function nearbyEvents($me, ?float $lat, ?float $lng, float $radiusKm)
    {
        $base = Event::with('promotor:id,name,avatar,verified')
            ->where('status', 'active')
            ->where('date', '>=', now());

        if ($lat !== null && $lng !== null) {
            return $base
                ->whereNotNull('latitude')
                ->whereNotNull('longitude')
                ->selectRaw(
                    'events.*, (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance_km',
                    [$lat, $lng, $lat]
                )
                ->having('distance_km', '<=', $radiusKm)
                ->orderBy('distance_km')
                ->limit(8)
                ->get();
        }
        $city = trim(explode(',', (string) $me->location)[0] ?? '');
        if ($city === '') return collect();
        return $base->where('location', 'like', '%' . $city . '%')
            ->orderBy('date')
            ->limit(8)
            ->get();
    }
}
