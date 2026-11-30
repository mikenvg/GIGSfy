<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Services\ExpoPushService;

class NotificationController extends Controller
{
    /**
     * Listar notificaciones del usuario (paginadas, más recientes primero)
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;
        $limit  = (int) $request->query('limit', 50);
        $limit  = max(1, min(100, $limit));

        $notifications = Notification::where('user_id', $userId)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'success' => true,
            'data'    => $notifications,
        ]);
    }

    /**
     * Total de notificaciones no leídas (para badge)
     */
    public function unreadCount(Request $request)
    {
        $count = Notification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json([
            'success' => true,
            'data'    => ['unread_count' => $count],
        ]);
    }

    /**
     * Marcar una notificación como leída
     */
    public function markRead(Request $request, $id)
    {
        $notification = Notification::where('user_id', $request->user()->id)
            ->where('id', $id)
            ->first();

        if (!$notification) {
            return response()->json([
                'success' => false,
                'message' => 'Notificación no encontrada',
            ], 404);
        }

        if (!$notification->read_at) {
            $notification->update(['read_at' => now()]);
        }

        return response()->json([
            'success' => true,
            'data'    => $notification,
        ]);
    }

    /**
     * Marcar todas las notificaciones como leídas
     */
    public function markAllRead(Request $request)
    {
        Notification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'Todas las notificaciones marcadas como leídas',
        ]);
    }

    /**
     * Eliminar una notificación
     */
    public function destroy(Request $request, $id)
    {
        $deleted = Notification::where('user_id', $request->user()->id)
            ->where('id', $id)
            ->delete();

        if (!$deleted) {
            return response()->json([
                'success' => false,
                'message' => 'Notificación no encontrada',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Notificación eliminada',
        ]);
    }

    /**
     * Registrar el token Expo Push del dispositivo del usuario
     */
    public function registerToken(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'token' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Token no válido',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $token = $request->input('token');

        if (!ExpoPushService::isValidExpoToken($token)) {
            return response()->json([
                'success' => false,
                'message' => 'El token no tiene formato Expo válido',
            ], 422);
        }

        $user = $request->user();
        $user->expo_push_token = $token;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Token registrado correctamente',
        ]);
    }

    /**
     * Eliminar el token (logout/desuscripción)
     */
    public function unregisterToken(Request $request)
    {
        $user = $request->user();
        $user->expo_push_token = null;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Token eliminado',
        ]);
    }

    /**
     * Activar/desactivar notificaciones globalmente
     */
    public function toggleEnabled(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'enabled' => 'required|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Valor no válido',
            ], 422);
        }

        $user = $request->user();
        $user->notifications_enabled = (bool) $request->input('enabled');
        $user->save();

        return response()->json([
            'success' => true,
            'data'    => ['notifications_enabled' => $user->notifications_enabled],
        ]);
    }
}
