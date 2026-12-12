<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Event;
use App\Models\Review;
use App\Models\User;
use App\Services\ExpoPushService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ReviewController extends Controller
{
    /**
     * Listar reviews recibidas por un usuario (perfil público)
     */
    public function listForUser(Request $request, $userId)
    {
        $user = User::find($userId);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Usuario no encontrado',
            ], 404);
        }

        $reviews = Review::with(['reviewer:id,name,role,avatar', 'event:id,name,date'])
            ->where('target_id', $userId)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'rating_avg'   => (float) $user->rating_avg,
                'rating_count' => (int) $user->rating_count,
                'reviews'      => $reviews,
            ],
        ]);
    }

    /**
     * Listar reviews que el usuario actual puede dejar pendientes:
     * - Eventos pasados
     * - En los que participó (artist con accepted, o promotor del evento)
     * - Para el otro participante todavía no rateado
     *
     * Devuelve un array de "pending review items" con event, target_user.
     */
    public function pending(Request $request)
    {
        $user = $request->user();
        $now = now();
        $pending = [];

        if ($user->role === 'artista') {
            // Eventos donde fui aceptado y la fecha ya pasó → puedo valorar al promotor
            $applications = Application::with(['event.promotor:id,name,role,avatar'])
                ->where('artist_id', $user->id)
                ->where('status', 'accepted')
                ->get();

            foreach ($applications as $app) {
                $event = $app->event;
                if (!$event || !$event->promotor || !$event->date || $event->date >= $now->toDateString()) continue;

                $alreadyRated = Review::where('event_id', $event->id)
                    ->where('reviewer_id', $user->id)
                    ->where('target_id', $event->promotor_id)
                    ->exists();

                if (!$alreadyRated) {
                    $pending[] = [
                        'event' => [
                            'id'       => $event->id,
                            'name'     => $event->name,
                            'date'     => $event->date,
                            'location' => $event->location,
                        ],
                        'target_user' => $event->promotor,
                    ];
                }
            }
        } elseif ($user->role === 'promotor') {
            // Eventos pasados que organicé → puedo valorar a cada artista aceptado
            $events = Event::with(['acceptedArtists:id,name,role,avatar'])
                ->where('promotor_id', $user->id)
                ->where('date', '<', $now->toDateString())
                ->get();

            foreach ($events as $event) {
                foreach ($event->acceptedArtists as $artist) {
                    $alreadyRated = Review::where('event_id', $event->id)
                        ->where('reviewer_id', $user->id)
                        ->where('target_id', $artist->id)
                        ->exists();

                    if (!$alreadyRated) {
                        $pending[] = [
                            'event' => [
                                'id'       => $event->id,
                                'name'     => $event->name,
                                'date'     => $event->date,
                                'location' => $event->location,
                            ],
                            'target_user' => [
                                'id'     => $artist->id,
                                'name'   => $artist->name,
                                'role'   => $artist->role,
                                'avatar' => $artist->avatar,
                            ],
                        ];
                    }
                }
            }
        }

        return response()->json([
            'success' => true,
            'data'    => $pending,
        ]);
    }

    /**
     * Total de reviews pendientes del usuario actual (para badge)
     */
    public function pendingCount(Request $request)
    {
        $resp = $this->pending($request);
        $payload = $resp->getData(true);
        $count = is_array($payload['data'] ?? null) ? count($payload['data']) : 0;
        return response()->json([
            'success' => true,
            'data'    => ['pending_count' => $count],
        ]);
    }

    /**
     * Crear una review.
     * Validaciones:
     *  - El evento existe y ya pasó.
     *  - El reviewer participó (artist accepted o promotor del evento).
     *  - El target es el "otro" participante.
     *  - No existe ya una review (event_id, reviewer_id, target_id).
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'event_id'  => 'required|integer|exists:events,id',
            'target_id' => 'required|integer|exists:users,id',
            'rating'    => 'required|integer|min:1|max:5',
            'comment'   => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Datos no válidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $reviewer = $request->user();
        $eventId  = (int) $request->input('event_id');
        $targetId = (int) $request->input('target_id');

        if ($reviewer->id === $targetId) {
            return response()->json([
                'success' => false,
                'message' => 'No puedes valorarte a ti mismo',
            ], 422);
        }

        $event = Event::find($eventId);
        if (!$event) {
            return response()->json([
                'success' => false,
                'message' => 'Evento no encontrado',
            ], 404);
        }

        if (!$event->date || $event->date >= now()->toDateString()) {
            return response()->json([
                'success' => false,
                'message' => 'Solo puedes valorar eventos que ya hayan ocurrido',
            ], 422);
        }

        // Validar que reviewer y target son partes del evento
        $isPromotorReviewer = $event->promotor_id === $reviewer->id;
        $isArtistReviewer   = !$isPromotorReviewer && Application::where('event_id', $event->id)
            ->where('artist_id', $reviewer->id)
            ->where('status', 'accepted')
            ->exists();

        if (!$isPromotorReviewer && !$isArtistReviewer) {
            return response()->json([
                'success' => false,
                'message' => 'No participaste en este evento',
            ], 403);
        }

        // Validar que el target es la otra parte
        if ($isPromotorReviewer) {
            $artistAccepted = Application::where('event_id', $event->id)
                ->where('artist_id', $targetId)
                ->where('status', 'accepted')
                ->exists();
            if (!$artistAccepted) {
                return response()->json([
                    'success' => false,
                    'message' => 'Solo puedes valorar artistas que actuaron en tu evento',
                ], 422);
            }
        } else {
            // Artist reviewer: target debe ser el promotor del evento
            if ($event->promotor_id !== $targetId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Solo puedes valorar al promotor del evento',
                ], 422);
            }
        }

        // Comprobar duplicado
        $exists = Review::where('event_id', $event->id)
            ->where('reviewer_id', $reviewer->id)
            ->where('target_id', $targetId)
            ->exists();
        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'Ya has valorado a este usuario por este evento',
            ], 422);
        }

        $review = DB::transaction(function () use ($event, $reviewer, $targetId, $request) {
            $review = Review::create([
                'event_id'    => $event->id,
                'reviewer_id' => $reviewer->id,
                'target_id'   => $targetId,
                'rating'      => (int) $request->input('rating'),
                'comment'     => $request->input('comment'),
            ]);

            // Recalcular rating_avg y rating_count del target de forma atómica
            $stats = Review::where('target_id', $targetId)
                ->selectRaw('AVG(rating) as avg, COUNT(*) as cnt')
                ->first();

            User::where('id', $targetId)->update([
                'rating_avg'   => round((float) ($stats->avg ?? 0), 2),
                'rating_count' => (int) ($stats->cnt ?? 0),
            ]);

            return $review;
        });

        // Notificar al target
        ExpoPushService::notify(
            $targetId,
            'review_received',
            'Nueva valoración ⭐',
            $reviewer->name . ' te ha valorado con ' . $review->rating . '/5 por "' . $event->name . '"',
            [
                'event_id'    => $event->id,
                'event_name'  => $event->name,
                'review_id'   => $review->id,
                'reviewer_id' => $reviewer->id,
                'rating'      => $review->rating,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Valoración registrada',
            'data'    => $review->load(['reviewer:id,name,role,avatar', 'event:id,name,date']),
        ], 201);
    }
}
