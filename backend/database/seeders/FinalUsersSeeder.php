<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Event;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class FinalUsersSeeder extends Seeder
{
    public function run(): void
    {
        // 10 Artistas
        $artistas = [
            ['name' => 'Lucía Vallés', 'email' => 'lucia.vales@gigsfy.com', 'location' => 'Madrid', 'bio' => 'Cantautora indie con influencias del folk andino.'],
            ['name' => 'Javier Ruiz', 'email' => 'javier.ruiz@gigsfy.com', 'location' => 'Barcelona', 'bio' => 'Baterista de jazz y fusión.'],
            ['name' => 'Elena García', 'email' => 'elena.garcia@gigsfy.com', 'location' => 'Valencia', 'bio' => 'DJ electrónica con residencias en clubs de la costa.'],
            ['name' => 'Marcos López', 'email' => 'marcos.lopez@gigsfy.com', 'location' => 'Sevilla', 'bio' => 'Guitarrista flamenco fusionado con rock.'],
            ['name' => 'Sofía Martínez', 'email' => 'sofia.martinez@gigsfy.com', 'location' => 'Bilbao', 'bio' => 'Cantante de pop y R&B.'],
            ['name' => 'Daniel Pérez', 'email' => 'daniel.perez@gigsfy.com', 'location' => 'Málaga', 'bio' => 'Productor de trap y reggaeton.'],
            ['name' => 'Laura Sánchez', 'email' => 'laura.sanchez@gigsfy.com', 'location' => 'Zaragoza', 'bio' => 'Violinista clásica que explora la música contemporánea.'],
            ['name' => 'Álvaro Jiménez', 'email' => 'alvaro.jimenez@gigsfy.com', 'location' => 'Granada', 'bio' => 'Cantante de hip hop y rap.'],
            ['name' => 'Carmen Torres', 'email' => 'carmen.torres@gigsfy.com', 'location' => 'A Coruña', 'bio' => 'Teclista de synthwave y retrowave.'],
            ['name' => 'Adrián Castro', 'email' => 'adrian.castro@gigsfy.com', 'location' => 'Vigo', 'bio' => 'Bajista de funk y soul.'],
        ];

        foreach ($artistas as $a) {
            User::create([
                'name'     => $a['name'],
                'email'    => $a['email'],
                'password' => Hash::make('demo1234'),
                'role'     => 'artista',
                'location' => $a['location'] . ', España',
                'bio'      => $a['bio'],
                'genres'   => json_encode(['Indie', 'Pop', 'Rock', 'Jazz', 'Electrónica', 'Flamenco', 'Hip Hop', 'Synthwave', 'Funk', 'Soul']),
                'verified' => true,
            ]);
        }

        // 10 Promotores
        $promotores = [
            ['name' => 'Sala Heliogábal', 'email' => 'heliogabal@gigsfy.com', 'location' => 'Madrid'],
            ['name' => 'Razzmatazz', 'email' => 'razzmatazz@gigsfy.com', 'location' => 'Barcelona'],
            ['name' => 'Café Berlín', 'email' => 'cafe.berlin@gigsfy.com', 'location' => 'Madrid'],
            ['name' => 'Sala Caracol', 'email' => 'sala.caracol@gigsfy.com', 'location' => 'Madrid'],
            ['name' => 'Apolo', 'email' => 'apolo@gigsfy.com', 'location' => 'Barcelona'],
            ['name' => 'Sala El Sol', 'email' => 'sola.sol@gigsfy.com', 'location' => 'Madrid'],
            ['name' => 'Sala Riviera', 'email' => 'sala.riviera@gigsfy.com', 'location' => 'Madrid'],
            ['name' => 'Sala Razz 3', 'email' => 'razz3@gigsfy.com', 'location' => 'Barcelona'],
            ['name' => 'Sala But', 'email' => 'sala.but@gigsfy.com', 'location' => 'Barcelona'],
            ['name' => 'Sala Arena', 'email' => 'sala.arena@gigsfy.com', 'location' => 'Madrid'],
        ];

        foreach ($promotores as $p) {
            $user = User::create([
                'name'     => $p['name'],
                'email'    => $p['email'],
                'password' => Hash::make('demo1234'),
                'role'     => 'promotor',
                'location' => $p['location'] . ', España',
                'bio'      => 'Sala de conciertos y eventos musicales en el corazón de la ciudad.',
                'verified' => true,
            ]);

            // Crear 1 evento pasado y 1 futuro para cada promotor
            $pastDate = now()->subDays(rand(30, 90));
            $futureDate = now()->addDays(rand(30, 90));

            Event::create([
                'promotor_id' => $user->id,
                'name'        => 'Festival ' . $p['name'] . ' - Edición Pasada',
                'type'        => 'Festival',
                'date'        => $pastDate->format('Y-m-d'),
                'time'        => '20:00',
                'location'    => $p['location'] . ', España',
                'description' => 'Evento pasado con gran éxito de público.',
                'budget'      => rand(2000, 8000),
                'status'      => 'completed',
            ]);

            Event::create([
                'promotor_id' => $user->id,
                'name'        => 'Noche ' . $p['name'] . ' - Próximo Evento',
                'type'        => 'Concierto',
                'date'        => $futureDate->format('Y-m-d'),
                'time'        => '22:00',
                'location'    => $p['location'] . ', España',
                'description' => 'Próximo evento con artistas locales e internacionales.',
                'budget'      => rand(3000, 10000),
                'status'      => 'active',
            ]);
        }

        // Resetear cuenta del usuario (geometrymike20@gmail.com)
        $user = User::where('email', 'geometrymike20@gmail.com')->first();
        if ($user) {
            $user->update([
                'name'     => 'Miguel Ángel',
                'location' => 'Madrid, España',
                'bio'      => 'Artista en desarrollo buscando oportunidades.',
                'genres'   => json_encode(['Indie', 'Rock']),
                'verified' => false,
            ]);
        }
    }
}
