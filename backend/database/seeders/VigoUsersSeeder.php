<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Event;
use App\Models\Media;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class VigoUsersSeeder extends Seeder
{
    public function run(): void
    {
        // 2 Artistas de Vigo
        $artistas = [
            [
                'name' => 'Xoán Doval',
                'email' => 'xoan.doval@gigsfy.com',
                'phone' => '+34 686 123 456',
                'bio' => 'Cantautor gallego con raíces en la música tradicional celta fusionada con rock alternativo. Llevo más de 10 años actuando en salas de toda Galicia y el norte de Portugal. Mi música habla de la tierra, el mar y las historias de nuestra gente.',
                'genres' => ['Folk', 'Rock', 'Celta'],
                'media' => [
                    ['type' => 'audio', 'title' => 'Adiante', 'description' => 'Single de mi último EP grabado en estudios Bravú'],
                    ['type' => 'video', 'title' => 'Directo en Sala Máster', 'description' => 'Concierto completo en Vigo, diciembre 2024'],
                    ['type' => 'photo', 'title' => 'Festival Mareas Vivas', 'description' => 'Actuación en el escenario principal'],
                ],
            ],
            [
                'name' => 'Marina Costas',
                'email' => 'marina.costas@gigsfy.com',
                'phone' => '+34 622 987 654',
                'bio' => 'DJ y productora electrónica vigueña. Residente en clubs de la costa atlántica. Mi sonido mezcla techno melódico con influencias de la música tradicional gallega. He pinchado en festivales como Sinsal y Resurrection Fest.',
                'genres' => ['Electrónica', 'Techno', 'House'],
                'media' => [
                    ['type' => 'audio', 'title' => 'Atlantic Waves', 'description' => 'Track original con samples de gaitas'],
                    ['type' => 'video', 'title' => 'Set en Playa de Samil', 'description' => 'Sunset session verano 2024'],
                    ['type' => 'photo', 'title' => 'Cabina Sala Mondo', 'description' => 'Sesión de noche en Vigo'],
                ],
            ],
        ];

        foreach ($artistas as $a) {
            $user = User::create([
                'name'      => $a['name'],
                'email'     => $a['email'],
                'password'  => Hash::make('demo1234'),
                'role'      => 'artista',
                'phone'     => $a['phone'],
                'location'  => 'Vigo, Galicia, España',
                'bio'       => $a['bio'],
                'genres'    => json_encode($a['genres']),
                'verified'  => true,
                'latitude'  => 42.2406 + (rand(-100, 100) / 10000),
                'longitude' => -8.7207 + (rand(-100, 100) / 10000),
            ]);

            // Crear media para el artista
            $position = 0;
            foreach ($a['media'] as $m) {
                Media::create([
                    'user_id'     => $user->id,
                    'type'        => $m['type'],
                    'title'       => $m['title'],
                    'description' => $m['description'],
                    'file_url'    => 'https://example.com/media/' . uniqid(),
                    'position'    => $position++,
                ]);
            }
        }

        // 2 Promotores de Vigo con eventos
        $promotores = [
            [
                'name' => 'Sala Máster Vigo',
                'email' => 'master.vigo@gigsfy.com',
                'phone' => '+34 986 432 100',
                'bio' => 'Sala de conciertos referente en Vigo desde 1998. Más de 25 años trayendo la mejor música en directo a la ciudad. Capacidad para 500 personas. Hemos acogido a artistas nacionales e internacionales de todos los géneros.',
                'events' => [
                    [
                        'name' => 'Noite Galega - Tributo á Música Celta',
                        'type' => 'Concierto',
                        'date' => now()->addDays(15)->format('Y-m-d'),
                        'time' => '21:30',
                        'description' => 'Una noche dedicada a la música tradicional gallega con artistas locales. Gaitas, pandeiretas y mucho más.',
                        'budget' => 800,
                        'status' => 'active',
                    ],
                    [
                        'name' => 'Rock Atlántico Fest',
                        'type' => 'Festival',
                        'date' => now()->subDays(30)->format('Y-m-d'),
                        'time' => '19:00',
                        'description' => 'Festival de rock con bandas de toda Galicia. Evento completado con gran éxito.',
                        'budget' => 2500,
                        'status' => 'completed',
                    ],
                ],
            ],
            [
                'name' => 'La Fábrica de Chocolate',
                'email' => 'fabrica.chocolate@gigsfy.com',
                'phone' => '+34 986 555 789',
                'bio' => 'Espacio cultural alternativo en el corazón de Vigo. Organizamos conciertos íntimos, sesiones de DJ, exposiciones y eventos culturales. Un lugar donde la música y el arte se encuentran.',
                'events' => [
                    [
                        'name' => 'Electrónica Atlántica Sessions',
                        'type' => 'DJ Set',
                        'date' => now()->addDays(7)->format('Y-m-d'),
                        'time' => '23:00',
                        'description' => 'Sesión de música electrónica con DJs locales. Techno, house y sonidos experimentales.',
                        'budget' => 600,
                        'status' => 'active',
                    ],
                    [
                        'name' => 'Acoustic Nights Vol. 12',
                        'type' => 'Concierto',
                        'date' => now()->addDays(25)->format('Y-m-d'),
                        'time' => '20:00',
                        'description' => 'Noche de música acústica con cantautores gallegos. Ambiente íntimo y cercano.',
                        'budget' => 450,
                        'status' => 'active',
                    ],
                    [
                        'name' => 'Indie Vigo Showcase',
                        'type' => 'Showcase',
                        'date' => now()->subDays(45)->format('Y-m-d'),
                        'time' => '21:00',
                        'description' => 'Escaparate de bandas indie emergentes de la ciudad.',
                        'budget' => 1200,
                        'status' => 'completed',
                    ],
                ],
            ],
        ];

        foreach ($promotores as $p) {
            $user = User::create([
                'name'      => $p['name'],
                'email'     => $p['email'],
                'password'  => Hash::make('demo1234'),
                'role'      => 'promotor',
                'phone'     => $p['phone'],
                'location'  => 'Vigo, Galicia, España',
                'bio'       => $p['bio'],
                'verified'  => true,
                'latitude'  => 42.2406 + (rand(-100, 100) / 10000),
                'longitude' => -8.7207 + (rand(-100, 100) / 10000),
            ]);

            // Crear eventos para el promotor
            foreach ($p['events'] as $e) {
                Event::create([
                    'promotor_id' => $user->id,
                    'name'        => $e['name'],
                    'type'        => $e['type'],
                    'date'        => $e['date'],
                    'time'        => $e['time'],
                    'location'    => 'Vigo, Galicia, España',
                    'description' => $e['description'],
                    'budget'      => $e['budget'],
                    'status'      => $e['status'],
                    'latitude'    => 42.2406 + (rand(-100, 100) / 10000),
                    'longitude'   => -8.7207 + (rand(-100, 100) / 10000),
                ]);
            }
        }
    }
}
