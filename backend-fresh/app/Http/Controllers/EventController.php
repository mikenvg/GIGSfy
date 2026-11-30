<?php

namespace App\Http\Controllers;

use App\Http\Requests\Event\CancelEventRequest;
use App\Http\Requests\Event\StoreEventRequest;
use App\Http\Requests\Event\UpdateApplicationRequest;
use App\Http\Requests\Event\UpdateEventRequest;
use App\Http\Resources\EventResource;
use App\Models\Event;
use App\Models\Application;
use App\Services\ExpoPushService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class EventController extends Controller
{
    /**
     * Listar todos los eventos
     */
    public function index(Request $request)
    {
        $query = Event::with(['promotor', 'applications']);

        // --- Filtros avanzados ---

        // Búsqueda libre (en name/description)
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Fecha exacta (compat. retrocompatible)
        if ($request->filled('date')) {
            $query->whereDate('date', $request->input('date'));
        }

        // Rango de fechas
        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->input('date_from'));
        }
        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->input('date_to'));
        }

        // Tipo(s) — admite string único o array/CSV "Concierto,Festival"
        if ($request->filled('type')) {
            $types = $this->parseList($request->input('type'));
            if (count($types) === 1) {
                $query->where('type', $types[0]);
            } else {
                $query->whereIn('type', $types);
            }
        }

        // Ciudad/lugar (match parcial)
        if ($request->filled('location')) {
            $query->where('location', 'like', '%' . $request->input('location') . '%');
        }

        // Caché / presupuesto
        if ($request->filled('budget_min')) {
            $query->where('budget', '>=', (float) $request->input('budget_min'));
        }
        if ($request->filled('budget_max')) {
            $query->where('budget', '<=', (float) $request->input('budget_max'));
        }
        if ($request->boolean('has_budget')) {
            $query->whereNotNull('budget');
        }

        // Estado(s)
        if ($request->filled('status')) {
            $statuses = $this->parseList($request->input('status'));
            $valid = array_values(array_intersect($statuses, ['active', 'cancelled', 'completed']));
            if (!empty($valid)) {
                $query->whereIn('status', $valid);
            }
        } else {
            // Por defecto: solo eventos activos
            $query->where('status', 'active');
        }

        // Solo futuros
        if ($request->boolean('upcoming_only')) {
            $query->whereDate('date', '>=', now()->toDateString());
        }

        // Filtro geográfico (Haversine en km)
        $nearLat = $request->input('near_lat');
        $nearLng = $request->input('near_lng');
        $radiusKm = $request->input('radius_km');
        if (is_numeric($nearLat) && is_numeric($nearLng) && is_numeric($radiusKm) && $radiusKm > 0) {
            $lat = (float) $nearLat;
            $lng = (float) $nearLng;
            $radius = min((float) $radiusKm, 1000);
            // 6371 = radio Tierra en km
            $haversine = '(6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude))))';
            $query->whereNotNull('latitude')->whereNotNull('longitude')
                ->select('events.*')
                ->selectRaw($haversine . ' AS distance_km', [$lat, $lng, $lat])
                ->whereRaw($haversine . ' <= ?', [$lat, $lng, $lat, $radius]);
        }

        // Orden
        $sort = $request->input('sort', 'date_asc');
        switch ($sort) {
            case 'date_desc':
                $query->orderBy('date', 'desc');
                break;
            case 'budget_desc':
                $query->orderByRaw('budget IS NULL ASC')->orderBy('budget', 'desc');
                break;
            case 'budget_asc':
                $query->orderByRaw('budget IS NULL ASC')->orderBy('budget', 'asc');
                break;
            case 'recent':
                $query->orderBy('created_at', 'desc');
                break;
            case 'date_asc':
            default:
                $query->orderBy('date', 'asc');
                break;
        }

        $events = $query->get();

        return response()->json([
            'success' => true,
            'data' => EventResource::collection($events),
            'count' => $events->count(),
        ]);
    }

    /**
     * Normaliza una entrada que puede ser string, CSV o array a un array limpio.
     */
    private function parseList($value): array
    {
        if (is_array($value)) {
            return array_values(array_filter(array_map('trim', $value), fn($v) => $v !== ''));
        }
        if (is_string($value)) {
            return array_values(array_filter(array_map('trim', explode(',', $value)), fn($v) => $v !== ''));
        }
        return [];
    }

    /**
     * Crear nuevo evento (solo promotores)
     */
    public function store(StoreEventRequest $request)
    {
        if (! $request->user()->can('create', Event::class)) {
            return ApiResponse::error('Solo los promotores pueden crear eventos', 403);
        }

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $this->storeEventImage($request->file('image'), $request->user()->id);
        }

        $event = Event::create([
            'name' => $request->name,
            'description' => $request->description,
            'date' => $request->date,
            'time' => $request->time,
            'location' => $request->location,
            'type' => $request->type,
            'requirements' => $request->requirements,
            'capacity' => $request->capacity,
            'budget' => $request->input('budget'),
            'image' => $imagePath,
            'latitude' => $request->input('latitude'),
            'longitude' => $request->input('longitude'),
            'promotor_id' => $request->user()->id,
        ]);

        // Notificar a artistas cuyos géneros coincidan con el evento
        try {
            \App\Services\EventMatchingService::notifyMatchingArtists($event);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Matching dispatch failed', ['error' => $e->getMessage()]);
        }

        return ApiResponse::success(new EventResource($event->load('promotor')), 'Evento creado exitosamente', 201);
    }

    /**
     * Mostrar detalles de un evento específico
     */
    public function show($id)
    {
        $event = Event::with(['promotor', 'applications.artist'])->find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        return ApiResponse::success(new EventResource($event));
    }

    /**
     * Actualizar evento (solo el promotor que lo creó)
     */
    public function update(UpdateEventRequest $request, $id)
    {
        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        if ($request->user()->cannot('update', $event)) {
            return ApiResponse::error('No tienes permisos para editar este evento', 403);
        }

        $payload = $request->except(['image', 'remove_image', 'promotor_id']);

        // Reemplazo o eliminación de imagen
        if ($request->hasFile('image')) {
            $this->deleteEventImage($event->image);
            $payload['image'] = $this->storeEventImage($request->file('image'), $request->user()->id);
        } elseif ($request->boolean('remove_image')) {
            $this->deleteEventImage($event->image);
            $payload['image'] = null;
        }

        $event->update($payload);

        return ApiResponse::success(new EventResource($event->load('promotor')), 'Evento actualizado exitosamente');
    }

    /**
     * Eliminar evento (solo el promotor que lo creó)
     */
    public function destroy(Request $request, $id)
    {
        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        if ($request->user()->cannot('delete', $event)) {
            return ApiResponse::error('No tienes permisos para eliminar este evento', 403);
        }

        $this->deleteEventImage($event->image);
        $event->delete();

        return ApiResponse::success(null, 'Evento eliminado exitosamente');
    }

    /**
     * Guarda una imagen de evento en disco public y devuelve la ruta relativa.
     */
    private function storeEventImage(UploadedFile $file, int $promotorId): string
    {
        return $file->store("events/{$promotorId}", 'public');
    }

    /**
     * Borra una imagen previa de evento si existe en disco public.
     */
    private function deleteEventImage(?string $path): void
    {
        if (!$path) return;
        try {
            Storage::disk('public')->delete($path);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Event image delete failed', [
                'path'  => $path,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Inscribirse a un evento (solo artistas)
     */
    public function apply(Request $request, $id)
    {
        if ($request->user()->role !== 'artista') {
            return ApiResponse::error('Solo los artistas pueden inscribirse a eventos', 403);
        }

        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        // Verificar si ya está inscrito
        $existingApplication = Application::where('event_id', $id)
            ->where('artist_id', $request->user()->id)
            ->first();

        if ($existingApplication) {
            return ApiResponse::error('Ya estás inscrito en este evento', 400);
        }

        $application = Application::create([
            'event_id' => $id,
            'artist_id' => $request->user()->id,
            'status' => 'pending',
            'message' => $request->message ?? 'Interesado en participar en este evento',
        ]);

        // Notificar al promotor del evento
        $artist = $request->user();
        ExpoPushService::notify(
            $event->promotor_id,
            'application_new',
            'Nueva postulación',
            $artist->name . ' se ha postulado a "' . $event->name . '"',
            [
                'event_id'       => $event->id,
                'event_name'     => $event->name,
                'application_id' => $application->id,
                'artist_id'      => $artist->id,
                'artist_name'    => $artist->name,
            ]
        );

        return ApiResponse::success($application->load(['event', 'artist']), 'Inscripción realizada exitosamente', 201);
    }

    /**
     * Actualizar estado de una solicitud (aceptar/rechazar) - solo promotor
     */
    public function updateApplication(UpdateApplicationRequest $request, $id, $appId)
    {
        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        if ($request->user()->cannot('manageApplications', $event)) {
            return ApiResponse::error('No tienes permisos', 403);
        }

        $application = Application::where('id', $appId)->where('event_id', $id)->first();

        if (!$application) {
            return ApiResponse::error('Solicitud no encontrada', 404);
        }

        $previousStatus = $application->status;
        $application->update(['status' => $request->status]);

        // Notificar al artista solo si el estado cambia a accepted o rejected
        if ($request->status !== $previousStatus && in_array($request->status, ['accepted', 'rejected'])) {
            $isAccepted = $request->status === 'accepted';
            ExpoPushService::notify(
                $application->artist_id,
                $isAccepted ? 'application_accepted' : 'application_rejected',
                $isAccepted ? '¡Postulación aceptada! 🎉' : 'Postulación rechazada',
                $isAccepted
                    ? 'Tu postulación a "' . $event->name . '" ha sido aceptada'
                    : 'Tu postulación a "' . $event->name . '" no ha sido seleccionada esta vez',
                [
                    'event_id'       => $event->id,
                    'event_name'     => $event->name,
                    'application_id' => $application->id,
                    'status'         => $request->status,
                ]
            );
        }

        return ApiResponse::success($application->load('artist'), 'Solicitud actualizada');
    }

    /**
     * Listar solicitudes de un evento (solo promotor)
     */
    public function applications(Request $request, $id)
    {
        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        if ($request->user()->cannot('manageApplications', $event)) {
            return ApiResponse::error('No tienes permisos para ver las solicitudes de este evento', 403);
        }

        $applications = Application::with('artist')
            ->where('event_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        return ApiResponse::success($applications);
    }

    /**
     * Cancelar un evento (solo el promotor propietario). Notifica a todos
     * los artistas con postulación pendiente o aceptada.
     */
    public function cancel(CancelEventRequest $request, $id)
    {
        $event = Event::find($id);

        if (!$event) {
            return ApiResponse::error('Evento no encontrado', 404);
        }

        if ($request->user()->cannot('cancel', $event)) {
            return ApiResponse::error('No tienes permisos para cancelar este evento', 403);
        }

        if ($event->status === 'cancelled') {
            return ApiResponse::error('El evento ya está cancelado', 400);
        }

        if ($event->status === 'completed') {
            return ApiResponse::error('No se puede cancelar un evento ya finalizado', 400);
        }

        $event->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancellation_reason' => $request->input('reason'),
        ]);

        // Notificar a todos los artistas con postulación pending/accepted
        $affectedArtistIds = Application::where('event_id', $event->id)
            ->whereIn('status', ['pending', 'accepted'])
            ->pluck('artist_id')
            ->unique()
            ->values();

        $reasonText = $request->input('reason') ? ' Motivo: ' . $request->input('reason') : '';

        foreach ($affectedArtistIds as $artistId) {
            try {
                ExpoPushService::notify(
                    $artistId,
                    'event_cancelled',
                    'Evento cancelado',
                    'El evento "' . $event->name . '" ha sido cancelado.' . $reasonText,
                    [
                        'event_id'   => $event->id,
                        'event_name' => $event->name,
                        'reason'     => $request->input('reason'),
                    ]
                );
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Cancel notify failed', [
                    'artist_id' => $artistId,
                    'event_id'  => $event->id,
                    'error'     => $e->getMessage(),
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Evento cancelado',
            'data' => new EventResource($event->fresh()->load('promotor')),
            'notified' => $affectedArtistIds->count(),
        ]);
    }
}
