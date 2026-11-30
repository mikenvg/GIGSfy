<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

/**
 * Helper para construir respuestas JSON homogéneas en toda la API.
 *
 * Todas las respuestas siguen el contrato:
 *   { "success": bool, "message": string|null, "data": mixed|null, "errors": object|null }
 *
 * Esto garantiza que el frontend pueda tratar éxitos y errores de forma uniforme.
 */
class ApiResponse
{
    /**
     * Respuesta de éxito.
     */
    public static function success(mixed $data = null, ?string $message = null, int $status = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data'    => $data,
        ], $status);
    }

    /**
     * Respuesta de error.
     */
    public static function error(string $message, int $status = 400, mixed $errors = null): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors'  => $errors,
        ], $status);
    }
}
