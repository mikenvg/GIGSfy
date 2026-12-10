<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;

class EventSeeder extends Seeder
{
    public function run(): void
    {
        $promotor = User::where('email', 'promotor@gigsfy.com')->first();

        Event::create([
            'name'         => 'Noches de Indie — Sala Caracol',
            'description'  => 'Una noche dedicada al mejor indie nacional e internacional. Buscamos artistas con propuesta propia, sonido auténtico y capacidad de conectar con el público. El escenario de Sala Caracol lleva más de 20 años siendo referente en Madrid para músicos emergentes.\n\nEl evento contará con sonido profesional, técnico de monitores, y cobertura fotográfica para todos los artistas participantes. Aforo máximo de 300 personas.',
            'date'         => now()->addDays(21)->format('Y-m-d'),
            'time'         => '21:00',
            'location'     => 'Sala Caracol, Madrid',
            'type'         => 'Concierto',
            'requirements' => 'Banda o artista en solitario con al menos 30 minutos de repertorio propio. Géneros: Indie, Folk, Alternativo, Pop. Se valorará experiencia previa en directo y material grabado (demos, singles en plataformas).',
            'capacity'     => 4,
            'budget'       => 300.00,
            'status'       => 'active',
            'promotor_id'  => $promotor->id,
        ]);

        Event::create([
            'name'         => 'Festival GIGSfy Open Air 2025',
            'description'  => 'El festival de verano de GIGSfy regresa en su segunda edición con un escenario al aire libre en el Parque del Retiro. Un evento único para dar visibilidad a artistas emergentes ante miles de asistentes.\n\nBuscamos propuestas de todos los estilos: desde el pop más comercial hasta el jazz más experimental. El festival tiene como objetivo crear un espacio de descubrimiento musical para el público madrileño.',
            'date'         => now()->addDays(45)->format('Y-m-d'),
            'time'         => '17:00',
            'location'     => 'Parque del Retiro, Madrid',
            'type'         => 'Festival',
            'requirements' => 'Artistas o bandas con proyecto consolidado. Actuaciones de 20-45 minutos. Géneros abiertos. Imprescindible tener material propio publicado en plataformas digitales (Spotify, Apple Music, etc.).',
            'capacity'     => 8,
            'budget'       => 800.00,
            'status'       => 'active',
            'promotor_id'  => $promotor->id,
        ]);
    }
}
