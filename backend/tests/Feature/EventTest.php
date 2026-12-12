<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Feature tests del ciclo de vida de eventos: creación, permisos, edición,
 * cancelación y postulación de artistas.
 */
class EventTest extends TestCase
{
    use RefreshDatabase;

    private function promotor(): User
    {
        return User::factory()->create(['role' => 'promotor']);
    }

    private function artista(): User
    {
        return User::factory()->create(['role' => 'artista']);
    }

    private function eventPayload(array $overrides = []): array
    {
        return array_merge([
            'name'        => 'Concierto de Prueba',
            'description' => 'Un evento de prueba con descripción suficiente.',
            'date'        => now()->addDays(10)->toDateString(),
            'time'        => '21:00',
            'location'    => 'Vigo, Galicia, España',
            'type'        => 'Concierto',
        ], $overrides);
    }

    public function test_un_promotor_puede_crear_un_evento(): void
    {
        Sanctum::actingAs($this->promotor());

        $response = $this->postJson('/api/events', $this->eventPayload());

        $response->assertStatus(201)
            ->assertJson(['success' => true])
            ->assertJsonPath('data.name', 'Concierto de Prueba');

        $this->assertDatabaseHas('events', ['name' => 'Concierto de Prueba']);
    }

    public function test_un_artista_no_puede_crear_eventos(): void
    {
        Sanctum::actingAs($this->artista());

        $response = $this->postJson('/api/events', $this->eventPayload());

        $response->assertStatus(403)->assertJson(['success' => false]);
    }

    public function test_crear_evento_valida_campos_requeridos(): void
    {
        Sanctum::actingAs($this->promotor());

        $response = $this->postJson('/api/events', []);

        $response->assertStatus(422)
            ->assertJson(['success' => false])
            ->assertJsonValidationErrors(['name', 'description', 'date', 'time', 'location', 'type']);
    }

    public function test_crear_evento_rechaza_fecha_pasada(): void
    {
        Sanctum::actingAs($this->promotor());

        $response = $this->postJson('/api/events', $this->eventPayload([
            'date' => now()->subDay()->toDateString(),
        ]));

        $response->assertStatus(422)->assertJsonValidationErrors(['date']);
    }

    public function test_un_promotor_no_puede_editar_evento_de_otro(): void
    {
        $event = Event::factory()->create();
        Sanctum::actingAs($this->promotor()); // otro promotor distinto

        $response = $this->putJson("/api/events/{$event->id}", ['name' => 'Hackeado']);

        $response->assertStatus(403)->assertJson(['success' => false]);
        $this->assertDatabaseMissing('events', ['name' => 'Hackeado']);
    }

    public function test_el_dueno_puede_actualizar_su_evento(): void
    {
        $owner = $this->promotor();
        $event = Event::factory()->create(['promotor_id' => $owner->id]);
        Sanctum::actingAs($owner);

        $response = $this->putJson("/api/events/{$event->id}", ['name' => 'Nombre Actualizado']);

        $response->assertStatus(200)->assertJsonPath('data.name', 'Nombre Actualizado');
    }

    public function test_un_artista_puede_postularse_a_un_evento(): void
    {
        $event = Event::factory()->create();
        Sanctum::actingAs($this->artista());

        $response = $this->postJson("/api/events/{$event->id}/apply", []);

        $response->assertStatus(201)->assertJson(['success' => true]);
        $this->assertDatabaseHas('applications', ['event_id' => $event->id]);
    }

    public function test_un_artista_no_puede_postularse_dos_veces(): void
    {
        $event = Event::factory()->create();
        $artist = $this->artista();
        Sanctum::actingAs($artist);

        $this->postJson("/api/events/{$event->id}/apply", [])->assertStatus(201);
        $this->postJson("/api/events/{$event->id}/apply", [])->assertStatus(400);
    }

    public function test_ver_evento_inexistente_devuelve_404(): void
    {
        Sanctum::actingAs($this->artista());

        $this->getJson('/api/events/99999')->assertStatus(404)->assertJson(['success' => false]);
    }

    public function test_endpoints_de_eventos_requieren_autenticacion(): void
    {
        $this->postJson('/api/events', $this->eventPayload())->assertStatus(401);
    }
}
