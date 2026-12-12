<?php

namespace App\Exceptions;

use App\Support\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            //
        });

        // Todas las excepciones en rutas /api devuelven el contrato JSON uniforme.
        $this->renderable(function (Throwable $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return $this->renderApiException($e);
            }
            return null;
        });
    }

    /**
     * Traduce excepciones comunes al contrato { success, message, errors }.
     */
    protected function renderApiException(Throwable $e)
    {
        if ($e instanceof ValidationException) {
            return ApiResponse::error('Error de validación', 422, $e->errors());
        }

        if ($e instanceof AuthenticationException) {
            return ApiResponse::error('No autenticado', 401);
        }

        if ($e instanceof AuthorizationException) {
            return ApiResponse::error('No tienes permiso para realizar esta acción', 403);
        }

        if ($e instanceof ModelNotFoundException) {
            return ApiResponse::error('Recurso no encontrado', 404);
        }

        if ($e instanceof NotFoundHttpException) {
            return ApiResponse::error('Ruta no encontrada', 404);
        }

        if ($e instanceof MethodNotAllowedHttpException) {
            return ApiResponse::error('Método no permitido', 405);
        }

        if ($e instanceof HttpExceptionInterface) {
            $status = $e->getStatusCode();
            return ApiResponse::error($e->getMessage() ?: 'Error en la petición', $status);
        }

        // Error inesperado: en producción no exponer detalles internos.
        $message = config('app.debug') ? $e->getMessage() : 'Error interno del servidor';
        return ApiResponse::error($message, 500);
    }
}
