<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::create([
            'name'     => 'Carlos Mendoza',
            'email'    => 'artista@gigsfy.com',
            'password' => Hash::make('password123'),
            'role'     => 'artista',
            'phone'    => '+34 612 345 678',
            'location' => 'Madrid, España',
            'bio'      => 'Guitarrista y cantautor con más de 8 años de experiencia en la escena indie de Madrid. He actuado en festivales como Mad Cool y Primavera Sound. Mi música fusiona el folk con el rock alternativo, creando un sonido único que conecta con el público.',
            'genres'   => json_encode(['Indie Rock', 'Folk', 'Alternativo']),
            'verified' => true,
        ]);

        User::create([
            'name'     => 'Lucía Fernández',
            'email'    => 'promotor@gigsfy.com',
            'password' => Hash::make('password123'),
            'role'     => 'promotor',
            'phone'    => '+34 698 765 432',
            'location' => 'Barcelona, España',
            'bio'      => 'Promotora de eventos musicales con más de 12 años de experiencia organizando conciertos, festivales y showcases en toda España. Fundadora de Noctua Events, hemos trabajado con más de 200 artistas y organizado eventos con aforos de hasta 5.000 personas.',
            'genres'   => json_encode([]),
            'verified' => true,
        ]);
    }
}
