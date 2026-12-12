<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Mail\ResetPasswordCodeMail;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

/**
 * Recuperación de contraseña por código de 6 dígitos.
 *
 * Se eligió código numérico en lugar de enlace porque la app es móvil:
 * el usuario recibe el código por email y lo introduce en la propia app,
 * sin depender de deep links ni de un navegador (ver docs/decisiones.md).
 *
 * El código se guarda hasheado en password_reset_tokens y caduca a los 60 minutos.
 */
class PasswordResetController extends Controller
{
    private const EXPIRATION_MINUTES = 60;

    /**
     * POST /api/forgot-password
     *
     * Genera el código y lo envía por email. Siempre responde éxito para
     * no revelar si un email está registrado (evita enumeración de cuentas).
     */
    public function forgot(ForgotPasswordRequest $request)
    {
        $email = strtolower($request->validated()['email']);
        $user  = User::where('email', $email)->first();

        if ($user) {
            $code = (string) random_int(100000, 999999);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                ['token' => Hash::make($code), 'created_at' => now()]
            );

            Mail::to($email)->send(new ResetPasswordCodeMail($code, $user->name));
        }

        return ApiResponse::success(
            null,
            'Si el email está registrado, recibirás un código para restablecer tu contraseña'
        );
    }

    /**
     * POST /api/reset-password
     *
     * Verifica el código y actualiza la contraseña. Tras el cambio se revocan
     * todos los tokens de Sanctum del usuario para forzar un nuevo inicio de sesión.
     */
    public function reset(ResetPasswordRequest $request)
    {
        $data  = $request->validated();
        $email = strtolower($data['email']);

        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (!$record || !Hash::check($data['code'], $record->token)) {
            return ApiResponse::error('El código no es válido', 422);
        }

        if (Carbon::parse($record->created_at)->addMinutes(self::EXPIRATION_MINUTES)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            return ApiResponse::error('El código ha caducado, solicita uno nuevo', 422);
        }

        $user = User::where('email', $email)->first();
        if (!$user) {
            return ApiResponse::error('El código no es válido', 422);
        }

        $user->forceFill(['password' => Hash::make($data['password'])])->save();
        $user->tokens()->delete();

        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return ApiResponse::success(null, 'Contraseña actualizada correctamente');
    }
}
