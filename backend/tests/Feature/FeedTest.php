<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Feature tests del feed algorítmico servido por FeedService.
 */
class FeedTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_feed_requiere_autenticacion(): void
    {
        $this->getJson('/api/feed')->assertStatus(401);
    }

    public function test_el_feed_devuelve_estructura_con_data_y_meta(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'artista']));

        $response = $this->getJson('/api/feed');

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure([
                'success',
                'data',
                'meta' => ['cursor', 'next_cursor', 'total', 'filter'],
            ]);
    }

    public function test_el_feed_incluye_eventos_futuros_de_otros_promotores(): void
    {
        $artist = User::factory()->create(['role' => 'artista']);
        Event::factory()->create(); // evento de otro promotor

        Sanctum::actingAs($artist);

        $response = $this->getJson('/api/feed');

        $response->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, $response->json('meta.total'));
    }

    public function test_el_filtro_se_refleja_en_la_meta(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'promotor']));

        $response = $this->getJson('/api/feed?filter=nearby');

        $response->assertStatus(200)->assertJsonPath('meta.filter', 'nearby');
    }
}
