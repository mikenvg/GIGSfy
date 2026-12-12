<?php

namespace App\Services;

use App\Models\User;
use App\Models\Notification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Servicio para enviar notificaciones push vía Expo
 * y persistirlas como in-app notifications.
 *
 * Docs: https://docs.expo.dev/push-notifications/sending-notifications/
 */
class ExpoPushService
{
    const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

    /**
     * Crea una in-app notification y dispara push si el usuario tiene token.
     *
     * @param int    $userId   destinatario
     * @param string $type     tipo (message, application_new, application_accepted, ...)
     * @param string $title    título corto
     * @param string $body     cuerpo
     * @param array  $data     payload contextual
     * @return Notification
     */
    public static function notify(int $userId, string $type, string $title, string $body, array $data = []): Notification
    {
        // 1. Persistir en BD para inbox in-app
        $notification = Notification::create([
            'user_id' => $userId,
            'type'    => $type,
            'title'   => $title,
            'body'    => $body,
            'data'    => $data,
        ]);

        // 2. Disparar push si el usuario lo tiene activado
        $user = User::find($userId);
        if ($user && $user->expo_push_token && $user->notifications_enabled) {
            self::sendPush($user->expo_push_token, $title, $body, array_merge($data, [
                'type'            => $type,
                'notification_id' => $notification->id,
            ]));
        }

        return $notification;
    }

    /**
     * Envía un push individual a un token Expo.
     * Falla silenciosamente para no interrumpir el flujo principal.
     */
    public static function sendPush(string $token, string $title, string $body, array $data = []): void
    {
        // Validar formato del token Expo
        if (!self::isValidExpoToken($token)) {
            Log::warning("Expo push token con formato inválido: {$token}");
            return;
        }

        try {
            $response = Http::timeout(8)
                ->withHeaders([
                    'Accept'           => 'application/json',
                    'Accept-Encoding'  => 'gzip, deflate',
                    'Content-Type'     => 'application/json',
                ])
                ->post(self::EXPO_PUSH_URL, [
                    'to'       => $token,
                    'sound'    => 'default',
                    'title'    => $title,
                    'body'     => $body,
                    'data'     => $data,
                    'priority' => 'high',
                    'channelId' => 'default',
                ]);

            if (!$response->successful()) {
                Log::error('Expo push failed', [
                    'status' => $response->status(),
                    'body'   => $response->body(),
                ]);
                return;
            }

            $payload = $response->json();
            $ticket = $payload['data'] ?? null;
            if (is_array($ticket) && ($ticket['status'] ?? null) === 'error') {
                Log::error('Expo push ticket error', $ticket);
                // Si el token no es válido o el dispositivo no está registrado, limpiarlo
                if (in_array($ticket['details']['error'] ?? '', ['DeviceNotRegistered', 'InvalidCredentials'])) {
                    User::where('expo_push_token', $token)->update(['expo_push_token' => null]);
                }
            }
        } catch (\Exception $e) {
            Log::error('Excepción al enviar push: ' . $e->getMessage());
        }
    }

    /**
     * Validar formato de token Expo: ExponentPushToken[XXXX] o ExpoPushToken[XXXX]
     */
    public static function isValidExpoToken(?string $token): bool
    {
        if (empty($token)) return false;
        return (bool) preg_match('/^Expo(nent)?PushToken\[[^\]]+\]$/', $token);
    }
}
