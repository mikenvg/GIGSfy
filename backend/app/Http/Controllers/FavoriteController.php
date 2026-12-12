<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Favorite;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class FavoriteController extends Controller
{
    /**
     * Toggle de favorito: si existe lo borra, si no lo crea.
     * Body: { type: 'artist'|'event', id: int }
     */
    public function toggle(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type' => 'required|in:artist,event',
            'id'   => 'required|integer|min:1',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Datos no válidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $type = $request->input('type');
        $id   = (int) $request->input('id');

        // Validar que el target existe
        if ($type === Favorite::TYPE_ARTIST) {
            // Permitir seguir tanto a artistas como a promotores
            $target = User::where('id', $id)->whereIn('role', ['artista', 'promotor'])->first();
            if (!$target) {
                return response()->json(['success' => false, 'message' => 'Usuario no encontrado'], 404);
            }
            // No puedes favoritarte a ti mismo
            if ($target->id === $user->id) {
                return response()->json(['success' => false, 'message' => 'No puedes seguirte a ti mismo'], 422);
            }
        } else {
            $target = Event::find($id);
            if (!$target) {
                return response()->json(['success' => false, 'message' => 'Evento no encontrado'], 404);
            }
        }

        $existing = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', $type)
            ->where('favoritable_id', $id)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json([
                'success' => true,
                'data'    => ['favorited' => false],
                'message' => 'Eliminado de favoritos',
            ]);
        }

        Favorite::create([
            'user_id'          => $user->id,
            'favoritable_type' => $type,
            'favoritable_id'   => $id,
        ]);

        return response()->json([
            'success' => true,
            'data'    => ['favorited' => true],
            'message' => 'Añadido a favoritos',
        ], 201);
    }

    /**
     * Devuelve los IDs favoritos del usuario, separados por tipo.
     * Útil para pintar corazones rellenos en listados.
     */
    public function ids(Request $request)
    {
        $user = $request->user();
        $rows = Favorite::where('user_id', $user->id)
            ->get(['favoritable_type', 'favoritable_id']);

        $artists = $rows->where('favoritable_type', Favorite::TYPE_ARTIST)
            ->pluck('favoritable_id')->values();
        $events = $rows->where('favoritable_type', Favorite::TYPE_EVENT)
            ->pluck('favoritable_id')->values();

        return response()->json([
            'success' => true,
            'data' => [
                'artists' => $artists,
                'events'  => $events,
            ],
        ]);
    }

    /**
     * Lista de artistas favoritos del usuario (objetos completos)
     */
    public function artists(Request $request)
    {
        $user = $request->user();
        $ids = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', Favorite::TYPE_ARTIST)
            ->orderByDesc('created_at')
            ->pluck('favoritable_id');

        $artists = User::whereIn('id', $ids)->where('role', 'artista')->get();

        // Preservar orden por fecha de favoritado
        $ordered = $ids->map(fn($id) => $artists->firstWhere('id', $id))->filter()->values();

        return response()->json([
            'success' => true,
            'data'    => $ordered,
        ]);
    }

    /**
     * Contador de seguidores (cuántos usuarios siguen a un artista/promotor dado).
     * GET /favorites/followers-count/{userId}
     */
    public function followersCount($userId)
    {
        $count = Favorite::where('favoritable_type', Favorite::TYPE_ARTIST)
            ->where('favoritable_id', $userId)
            ->count();

        return response()->json([
            'success' => true,
            'data'    => ['followers_count' => $count],
        ]);
    }

    /**
     * Contador de seguidos por el usuario autenticado.
     * GET /favorites/following-count
     */
    public function followingCount(Request $request)
    {
        $user = $request->user();
        $artistCount = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', Favorite::TYPE_ARTIST)
            ->count();
        $eventCount = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', Favorite::TYPE_EVENT)
            ->count();

        return response()->json([
            'success' => true,
            'data'    => [
                'artists_count' => $artistCount,
                'events_count'  => $eventCount,
                'total'         => $artistCount + $eventCount,
            ],
        ]);
    }

    /**
     * Lista de eventos favoritos del usuario (objetos completos)
     */
    public function events(Request $request)
    {
        $user = $request->user();
        $ids = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', Favorite::TYPE_EVENT)
            ->orderByDesc('created_at')
            ->pluck('favoritable_id');

        $events = Event::whereIn('id', $ids)
            ->with('promotor:id,name,avatar,rating_avg,rating_count')
            ->get()
            ->map(function ($event) {
                $event->applications_count = $event->applications_count;
                return $event;
            });

        $ordered = $ids->map(fn($id) => $events->firstWhere('id', $id))->filter()->values();

        return response()->json([
            'success' => true,
            'data'    => $ordered,
        ]);
    }
}
