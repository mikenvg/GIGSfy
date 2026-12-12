<?php

namespace App\Http\Controllers;

use App\Models\PostLike;
use App\Models\Notification;
use Illuminate\Http\Request;

class PostLikeController extends Controller
{
    private function resolveType(string $type): ?string
    {
        return match ($type) {
            'media'   => \App\Models\Media::class,
            'event'   => \App\Models\Event::class,
            'comment' => \App\Models\Comment::class,
            default   => null,
        };
    }

    public function toggle(Request $request, string $type, int $id)
    {
        $morphClass = $this->resolveType($type);
        if (!$morphClass) {
            return response()->json(['success' => false, 'message' => 'Tipo no soportado'], 422);
        }
        $target = $morphClass::find($id);
        if (!$target) {
            return response()->json(['success' => false, 'message' => 'Recurso no encontrado'], 404);
        }

        $userId = $request->user()->id;
        $existing = PostLike::where('user_id', $userId)
            ->where('likeable_type', $morphClass)
            ->where('likeable_id', $id)
            ->first();

        if ($existing) {
            $existing->delete();
            $liked = false;
        } else {
            PostLike::create([
                'user_id' => $userId,
                'likeable_type' => $morphClass,
                'likeable_id'   => $id,
            ]);
            $liked = true;

            // Notificar al autor (no a uno mismo) — solo en likes nuevos
            $authorId = match ($morphClass) {
                \App\Models\Media::class   => $target->user_id ?? null,
                \App\Models\Event::class   => $target->promotor_id ?? null,
                \App\Models\Comment::class => $target->user_id ?? null,
                default => null,
            };
            if ($authorId && $authorId !== $userId) {
                Notification::create([
                    'user_id' => $authorId,
                    'type'    => $type === 'comment' ? 'comment_like' : 'post_like',
                    'title'   => $type === 'comment' ? 'Like en tu comentario' : 'Like en tu publicación',
                    'body'    => $request->user()->name . ' le ha dado like.',
                    'data'    => json_encode([
                        'type'      => $type,
                        'target_id' => $id,
                        'sender_id' => $userId,
                    ]),
                ]);
            }
        }

        $count = PostLike::where('likeable_type', $morphClass)
            ->where('likeable_id', $id)
            ->count();

        return response()->json([
            'success' => true,
            'data' => ['liked' => $liked, 'count' => $count],
        ]);
    }
}
