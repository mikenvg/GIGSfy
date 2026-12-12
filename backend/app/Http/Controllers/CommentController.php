<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\PostLike;
use App\Models\User;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CommentController extends Controller
{
    private function resolveType(string $type): ?string
    {
        return match ($type) {
            'media' => \App\Models\Media::class,
            'event' => \App\Models\Event::class,
            default => null,
        };
    }

    /**
     * Extrae @menciones del cuerpo del comentario y resuelve a usuarios existentes.
     * Devuelve [{id, name, role, avatar_url, start, length}]
     */
    private function extractMentions(string $body): array
    {
        preg_match_all('/@([a-zA-Z0-9_\.\-]{2,50})/u', $body, $matches, PREG_OFFSET_CAPTURE);
        if (empty($matches[1])) return [];

        // Lista única de handles
        $handles = [];
        foreach ($matches[1] as $m) {
            $handles[] = $m[0];
        }
        $handles = array_values(array_unique($handles));
        if (empty($handles)) return [];

        // Buscar por coincidencia case-insensitive sobre el nombre (handle = name sin espacios)
        $candidates = User::query()
            ->whereIn('name', $handles)
            ->orWhere(function ($q) use ($handles) {
                foreach ($handles as $h) {
                    $q->orWhereRaw('REPLACE(LOWER(name), " ", "") = ?', [strtolower($h)]);
                }
            })
            ->limit(50)
            ->get(['id', 'name', 'role', 'avatar', 'verified']);

        $byHandle = [];
        foreach ($candidates as $u) {
            $key = strtolower(str_replace(' ', '', $u->name));
            $byHandle[$key] = $u;
        }

        $mentions = [];
        foreach ($matches[1] as $i => $m) {
            $key = strtolower($m[0]);
            $start = $matches[0][$i][1];
            $length = strlen($matches[0][$i][0]);
            $u = $byHandle[$key] ?? null;
            if ($u) {
                $mentions[] = [
                    'id' => $u->id,
                    'name' => $u->name,
                    'role' => $u->role,
                    'avatar_url' => $u->avatar_url,
                    'verified' => (bool) $u->verified,
                    'start' => $start,
                    'length' => $length,
                ];
            }
        }
        return $mentions;
    }

    /**
     * Mapea un comentario para respuesta JSON (con likes_count, liked, mentions).
     */
    private function mapComment(Comment $c, array $myLikedIds = []): array
    {
        $u = $c->user;
        return [
            'id' => $c->id,
            'parent_id' => $c->parent_id,
            'body' => $c->body,
            'created_at' => $c->created_at,
            'user' => $u ? [
                'id' => $u->id,
                'name' => $u->name,
                'role' => $u->role,
                'avatar_url' => $u->avatar_url,
            ] : null,
            'likes_count' => (int) ($c->likes_count ?? $c->likes()->count()),
            'liked' => in_array($c->id, $myLikedIds, true),
            'replies_count' => (int) ($c->replies_count ?? 0),
            'mentions' => $this->extractMentions($c->body),
        ];
    }

    public function index(Request $request, string $type, int $id)
    {
        $morphClass = $this->resolveType($type);
        if (!$morphClass) {
            return response()->json(['success' => false, 'message' => 'Tipo no soportado'], 422);
        }

        // Cargar raíces con contadores
        $roots = Comment::with('user:id,name,avatar,role')
            ->withCount(['likes', 'replies'])
            ->where('commentable_type', $morphClass)
            ->where('commentable_id', $id)
            ->whereNull('parent_id')
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        $rootIds = $roots->pluck('id')->toArray();

        // Cargar respuestas (1 nivel)
        $replies = Comment::with('user:id,name,avatar,role')
            ->withCount('likes')
            ->whereIn('parent_id', $rootIds)
            ->orderBy('created_at', 'asc')
            ->get();

        $allIds = array_merge($rootIds, $replies->pluck('id')->toArray());
        $myLiked = PostLike::where('user_id', $request->user()->id)
            ->where('likeable_type', Comment::class)
            ->whereIn('likeable_id', $allIds)
            ->pluck('likeable_id')->toArray();

        $repliesByParent = $replies->groupBy('parent_id');

        $out = $roots->map(function ($c) use ($myLiked, $repliesByParent) {
            $data = $this->mapComment($c, $myLiked);
            $childReplies = $repliesByParent[$c->id] ?? collect();
            $data['replies'] = $childReplies->map(fn ($r) => $this->mapComment($r, $myLiked))->values();
            return $data;
        });

        return response()->json(['success' => true, 'data' => $out]);
    }

    public function store(Request $request, string $type, int $id)
    {
        $morphClass = $this->resolveType($type);
        if (!$morphClass) {
            return response()->json(['success' => false, 'message' => 'Tipo no soportado'], 422);
        }

        $validator = Validator::make($request->all(), [
            'body' => 'required|string|min:1|max:2000',
            'parent_id' => 'nullable|integer|exists:comments,id',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'success' => false, 'message' => 'Texto no válido',
                'errors' => $validator->errors(),
            ], 422);
        }

        $target = $morphClass::find($id);
        if (!$target) {
            return response()->json(['success' => false, 'message' => 'Recurso no encontrado'], 404);
        }

        // Si parent_id viene, debe pertenecer al mismo target y ser raíz (no anidamos > 1 nivel)
        $parentId = $request->input('parent_id');
        if ($parentId) {
            $parent = Comment::find($parentId);
            if (!$parent
                || $parent->commentable_type !== $morphClass
                || (int) $parent->commentable_id !== (int) $id
                || $parent->parent_id !== null
            ) {
                return response()->json(['success' => false, 'message' => 'Respuesta inválida'], 422);
            }
        }

        $userId = $request->user()->id;
        $body = trim($request->input('body'));

        $c = Comment::create([
            'user_id' => $userId,
            'commentable_type' => $morphClass,
            'commentable_id'   => $id,
            'parent_id'        => $parentId,
            'body'             => $body,
        ]);

        $c->load('user:id,name,avatar,role');
        $c->loadCount(['likes', 'replies']);

        // Notificar al autor del target (si no es uno mismo)
        $targetAuthorId = match ($morphClass) {
            \App\Models\Media::class => $target->user_id ?? null,
            \App\Models\Event::class => $target->promotor_id ?? null,
            default => null,
        };
        if ($targetAuthorId && $targetAuthorId !== $userId) {
            Notification::create([
                'user_id' => $targetAuthorId,
                'type'    => 'comment_new',
                'title'   => 'Nuevo comentario',
                'body'    => $request->user()->name . ' comentó en tu publicación',
                'data'    => json_encode([
                    'type' => $type,
                    'target_id' => $id,
                    'comment_id' => $c->id,
                    'sender_id' => $userId,
                ]),
            ]);
        }

        // Si es respuesta, notificar al autor del comentario padre
        if ($parentId && isset($parent) && $parent->user_id !== $userId) {
            Notification::create([
                'user_id' => $parent->user_id,
                'type'    => 'comment_reply',
                'title'   => 'Te han respondido',
                'body'    => $request->user()->name . ' respondió a tu comentario',
                'data'    => json_encode([
                    'type' => $type,
                    'target_id' => $id,
                    'comment_id' => $c->id,
                    'parent_id' => $parentId,
                    'sender_id' => $userId,
                ]),
            ]);
        }

        // Menciones → notificar a usuarios mencionados (excepto autor y padre/target ya notificados)
        $mentions = $this->extractMentions($body);
        $notified = array_filter([$targetAuthorId, $parent->user_id ?? null, $userId]);
        foreach ($mentions as $m) {
            if (in_array($m['id'], $notified, true)) continue;
            $notified[] = $m['id'];
            Notification::create([
                'user_id' => $m['id'],
                'type'    => 'mention',
                'title'   => 'Te han mencionado',
                'body'    => $request->user()->name . ' te mencionó en un comentario',
                'data'    => json_encode([
                    'type' => $type,
                    'target_id' => $id,
                    'comment_id' => $c->id,
                    'sender_id' => $userId,
                ]),
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => array_merge($this->mapComment($c, []), ['replies' => []]),
        ], 201);
    }

    public function destroy(Request $request, int $commentId)
    {
        $c = Comment::find($commentId);
        if (!$c) return response()->json(['success' => false, 'message' => 'No encontrado'], 404);
        if ($c->user_id !== $request->user()->id) {
            return response()->json(['success' => false, 'message' => 'No autorizado'], 403);
        }
        $c->delete();
        return response()->json(['success' => true]);
    }
}
