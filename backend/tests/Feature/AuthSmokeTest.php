<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Test smoke de autenticación.
 *
 * Verifica que la infraestructura de testing funciona de extremo a extremo:
 * migraciones en SQLite en memoria, endpoints de registro/login y emisión de token.
 */
class AuthSmokeTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_usuario_puede_registrarse(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Artista de Prueba',
            'email' => 'prueba@gigsfy.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'role' => 'artista',
        ]);

        $response->assertStatus(201)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['data' => ['user' => ['id', 'name', 'email'], 'token']]);

        $this->assertDatabaseHas('users', ['email' => 'prueba@gigsfy.com']);
    }

    public function test_un_usuario_registrado_puede_iniciar_sesion(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Promotor de Prueba',
            'email' => 'promotor@gigsfy.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'role' => 'promotor',
        ])->assertStatus(201);

        $response = $this->postJson('/api/login', [
            'email' => 'promotor@gigsfy.com',
            'password' => 'secret123',
        ]);

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['data' => ['user', 'token']]);
    }

    public function test_login_con_credenciales_incorrectas_devuelve_401(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'noexiste@gigsfy.com',
            'password' => 'malamala',
        ]);

        $response->assertStatus(401)
            ->assertJson(['success' => false]);
    }
}
