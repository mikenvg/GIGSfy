<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * Verifica las protecciones de seguridad: rate limiting en autenticación.
 */
class SecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('auth');
    }

    public function test_el_login_esta_limitado_tras_varios_intentos(): void
    {
        $payload = ['email' => 'brute@gigsfy.com', 'password' => 'incorrecta'];

        // Se permiten 5 intentos por minuto; el 6º debe bloquearse (429).
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', $payload)->assertStatus(401);
        }

        $this->postJson('/api/login', $payload)->assertStatus(429);
    }
}
