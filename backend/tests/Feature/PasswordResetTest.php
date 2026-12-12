<?php

namespace Tests\Feature;

use App\Mail\ResetPasswordCodeMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(): User
    {
        return User::create([
            'name'     => 'Test Artist',
            'email'    => 'reset@test.com',
            'password' => Hash::make('password123'),
            'role'     => 'artista',
        ]);
    }

    public function test_forgot_password_genera_token_y_envia_email(): void
    {
        Mail::fake();
        $this->createUser();

        $response = $this->postJson('/api/forgot-password', ['email' => 'reset@test.com']);

        $response->assertOk()->assertJson(['success' => true]);
        $this->assertDatabaseHas('password_reset_tokens', ['email' => 'reset@test.com']);
        Mail::assertSent(ResetPasswordCodeMail::class);
    }

    public function test_forgot_password_no_revela_si_el_email_no_existe(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/forgot-password', ['email' => 'nadie@test.com']);

        $response->assertOk()->assertJson(['success' => true]);
        Mail::assertNothingSent();
    }

    public function test_reset_password_con_codigo_valido_cambia_la_contrasena(): void
    {
        Mail::fake();
        $user = $this->createUser();

        $this->postJson('/api/forgot-password', ['email' => 'reset@test.com']);

        // Recuperamos el código en claro interceptando el mail enviado.
        $code = null;
        Mail::assertSent(ResetPasswordCodeMail::class, function ($mail) use (&$code) {
            $code = $mail->code;
            return true;
        });

        $response = $this->postJson('/api/reset-password', [
            'email'                 => 'reset@test.com',
            'code'                  => $code,
            'password'              => 'nuevaPassword1',
            'password_confirmation' => 'nuevaPassword1',
        ]);

        $response->assertOk()->assertJson(['success' => true]);
        $this->assertTrue(Hash::check('nuevaPassword1', $user->fresh()->password));
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'reset@test.com']);
    }

    public function test_reset_password_con_codigo_incorrecto_falla(): void
    {
        $user = $this->createUser();
        DB::table('password_reset_tokens')->insert([
            'email'      => 'reset@test.com',
            'token'      => Hash::make('123456'),
            'created_at' => now(),
        ]);

        $response = $this->postJson('/api/reset-password', [
            'email'                 => 'reset@test.com',
            'code'                  => '000000',
            'password'              => 'nuevaPassword1',
            'password_confirmation' => 'nuevaPassword1',
        ]);

        $response->assertStatus(422)->assertJson(['success' => false]);
        $this->assertTrue(Hash::check('password123', $user->fresh()->password));
    }

    public function test_reset_password_con_codigo_caducado_falla(): void
    {
        $this->createUser();
        DB::table('password_reset_tokens')->insert([
            'email'      => 'reset@test.com',
            'token'      => Hash::make('123456'),
            'created_at' => Carbon::now()->subMinutes(61),
        ]);

        $response = $this->postJson('/api/reset-password', [
            'email'                 => 'reset@test.com',
            'code'                  => '123456',
            'password'              => 'nuevaPassword1',
            'password_confirmation' => 'nuevaPassword1',
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'reset@test.com']);
    }

    public function test_reset_password_revoca_los_tokens_de_sesion(): void
    {
        Mail::fake();
        $user = $this->createUser();
        $user->createToken('test-token');

        $this->postJson('/api/forgot-password', ['email' => 'reset@test.com']);
        $code = null;
        Mail::assertSent(ResetPasswordCodeMail::class, function ($mail) use (&$code) {
            $code = $mail->code;
            return true;
        });

        $this->postJson('/api/reset-password', [
            'email'                 => 'reset@test.com',
            'code'                  => $code,
            'password'              => 'nuevaPassword1',
            'password_confirmation' => 'nuevaPassword1',
        ]);

        $this->assertCount(0, $user->fresh()->tokens);
    }
}
