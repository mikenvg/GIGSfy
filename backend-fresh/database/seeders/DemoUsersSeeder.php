<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

/**
 * Limpia todos los usuarios EXCEPTO 'geometrymike20' (por nombre o email)
 * y crea un set rico de promotores y artistas con perfil completo.
 *
 * Uso:
 *   php artisan db:seed --class=DemoUsersSeeder
 */
class DemoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $kept = User::query()
            ->where('name', 'geometrymike20')
            ->orWhere('email', 'like', 'geometrymike20%')
            ->orWhere('email', 'geometrymike20@gmail.com')
            ->first();

        if (!$kept) {
            $this->command->warn('No se encontró el usuario geometrymike20. Se aborta para no perder datos.');
            return;
        }

        $keepId = $kept->id;
        $this->command->info("Conservando usuario #{$keepId} ({$kept->email})");

        // Borrar dependencias y otros usuarios con FK desactivadas (mysql)
        DB::statement('SET FOREIGN_KEY_CHECKS=0');

        $tablesToWipe = [
            'applications', 'events', 'media', 'messages', 'conversations',
            'reviews', 'favorites', 'notifications',
        ];
        foreach ($tablesToWipe as $t) {
            if (Schema::hasTable($t)) {
                DB::table($t)->truncate();
            }
        }

        // Borrar tokens del API (Sanctum) si existen
        if (Schema::hasTable('personal_access_tokens')) {
            DB::table('personal_access_tokens')->truncate();
        }

        // Eliminar todos los usuarios excepto el conservado
        DB::table('users')->where('id', '!=', $keepId)->delete();

        DB::statement('SET FOREIGN_KEY_CHECKS=1');

        $this->command->info('Limpieza completada. Generando usuarios demo…');

        // ---- ARTISTAS ----
        $artistas = [
            [
                'name' => 'Lucía Vallés', 'email' => 'lucia.valles@demo.com',
                'phone' => '+34 611 220 011', 'location' => 'Madrid, España',
                'bio' => 'Cantautora indie-folk con influencias de Joni Mitchell. He girado por salas pequeñas de Madrid, Lisboa y París. Toco guitarra y piano, y produzco en casa.',
                'genres' => ['Indie', 'Folk', 'Acústico'],
                'rating_avg' => 4.8, 'rating_count' => 12,
            ],
            [
                'name' => 'DJ Ariza', 'email' => 'dj.ariza@demo.com',
                'phone' => '+34 622 330 022', 'location' => 'Barcelona, España',
                'bio' => 'DJ resident en clubes de Barcelona. Sets de techno melódico y house orgánico. Disponible para festivales y privados.',
                'genres' => ['Techno', 'House', 'Electrónica'],
                'rating_avg' => 4.6, 'rating_count' => 28,
            ],
            [
                'name' => 'Los Bucaneros', 'email' => 'losbucaneros@demo.com',
                'phone' => '+34 633 440 033', 'location' => 'Valencia, España',
                'bio' => 'Trío de rock alternativo con dos discos publicados. Energía en directo y maquetas listas para sonar.',
                'genres' => ['Rock', 'Alternativo', 'Garage'],
                'rating_avg' => 4.4, 'rating_count' => 9,
            ],
            [
                'name' => 'María Candela', 'email' => 'maria.candela@demo.com',
                'phone' => '+34 644 550 044', 'location' => 'Sevilla, España',
                'bio' => 'Cantaora flamenca contemporánea. Fusiono flamenco con jazz y trap. Premio revelación en el Festival de Cante 2024.',
                'genres' => ['Flamenco', 'Jazz', 'Fusión'],
                'rating_avg' => 4.9, 'rating_count' => 17,
            ],
            [
                'name' => 'Kairos Beats', 'email' => 'kairos.beats@demo.com',
                'phone' => '+34 655 660 055', 'location' => 'Bilbao, España',
                'bio' => 'Productor y MC. Hago hip-hop instrumental y abro shows de raperos consolidados. Beatmaker desde 2018.',
                'genres' => ['Hip-Hop', 'Trap', 'Beats'],
                'rating_avg' => 4.5, 'rating_count' => 22,
            ],
            [
                'name' => 'Nora Quintana', 'email' => 'nora.quintana@demo.com',
                'phone' => '+34 666 770 066', 'location' => 'Granada, España',
                'bio' => 'Violinista clásica abierta a colaboraciones modernas. Cuarteto disponible para bodas, eventos privados y conciertos.',
                'genres' => ['Clásica', 'Cuerda', 'Bandas sonoras'],
                'rating_avg' => 5.0, 'rating_count' => 31,
            ],
            [
                'name' => 'The Velvet Owls', 'email' => 'velvetowls@demo.com',
                'phone' => '+34 677 880 077', 'location' => 'San Sebastián, España',
                'bio' => 'Banda de soul y funk con sección de vientos. 4 músicos, repertorio propio + versiones potentes para fiestas.',
                'genres' => ['Soul', 'Funk', 'Pop'],
                'rating_avg' => 4.7, 'rating_count' => 14,
            ],
            [
                'name' => 'Pablo Cendrós', 'email' => 'pablo.cendros@demo.com',
                'phone' => '+34 688 990 088', 'location' => 'Zaragoza, España',
                'bio' => 'Cantautor pop, fan de Vetusta Morla y Love of Lesbian. Toco solo o con banda. Letras propias en castellano.',
                'genres' => ['Pop', 'Indie', 'Cantautor'],
                'rating_avg' => 4.3, 'rating_count' => 7,
            ],
            [
                'name' => 'Aroa Folkana', 'email' => 'aroa.folkana@demo.com',
                'phone' => '+34 699 110 099', 'location' => 'Santiago de Compostela, España',
                'bio' => 'Música tradicional gallega con toques electrónicos. Gaita, voz y loops. Probada en festivales celtas.',
                'genres' => ['Folk', 'Celta', 'World'],
                'rating_avg' => 4.6, 'rating_count' => 11,
            ],
            [
                'name' => 'Reverberio', 'email' => 'reverberio@demo.com',
                'phone' => '+34 600 121 010', 'location' => 'Málaga, España',
                'bio' => 'Dúo de shoegaze/dream-pop. Atmósferas amplias, guitarras saturadas y voces etéreas. Buscando salas y festivales.',
                'genres' => ['Shoegaze', 'Dream Pop', 'Indie'],
                'rating_avg' => 4.2, 'rating_count' => 5,
            ],
        ];

        foreach ($artistas as $a) {
            User::create([
                'name'       => $a['name'],
                'email'      => $a['email'],
                'password'   => Hash::make('demo1234'),
                'role'       => 'artista',
                'phone'      => $a['phone'],
                'location'   => $a['location'],
                'bio'        => $a['bio'],
                'genres'     => $a['genres'],
                'verified'   => true,
                'rating_avg' => $a['rating_avg'],
                'rating_count' => $a['rating_count'],
            ]);
        }

        // ---- PROMOTORES ----
        $promotores = [
            [
                'name' => 'Sala Heliogabal', 'email' => 'heliogabal@demo.com',
                'phone' => '+34 931 000 111', 'location' => 'Barcelona, España',
                'bio' => 'Sala de conciertos íntima en Gràcia. Programamos indie, folk y jazz cada semana. Aforo 80 personas.',
                'rating_avg' => 4.7, 'rating_count' => 40,
            ],
            [
                'name' => 'Festival Sonorama', 'email' => 'sonorama@demo.com',
                'phone' => '+34 947 222 333', 'location' => 'Aranda de Duero, Burgos',
                'bio' => 'Festival indie de referencia en agosto. Buscamos bandas emergentes para los escenarios secundarios y showcases.',
                'rating_avg' => 4.9, 'rating_count' => 88,
            ],
            [
                'name' => 'Café Berlín', 'email' => 'cafeberlin@demo.com',
                'phone' => '+34 915 333 444', 'location' => 'Madrid, España',
                'bio' => 'Local mítico en el centro de Madrid. Programación diaria de jazz, soul y conciertos pequeños de pago + barra.',
                'rating_avg' => 4.6, 'rating_count' => 55,
            ],
            [
                'name' => 'BCN Privates', 'email' => 'bcnprivates@demo.com',
                'phone' => '+34 933 555 666', 'location' => 'Barcelona, España',
                'bio' => 'Agencia de eventos privados (bodas, corporativos, fiestas). Buscamos artistas profesionales con repertorio adaptable.',
                'rating_avg' => 4.4, 'rating_count' => 31,
            ],
            [
                'name' => 'Asociación Cultural Andaluza', 'email' => 'aculturalandaluza@demo.com',
                'phone' => '+34 954 666 777', 'location' => 'Sevilla, España',
                'bio' => 'Programamos eventos gratuitos en plazas y centros cívicos de Andalucía. Apoyo a artistas locales y nuevos talentos.',
                'rating_avg' => 4.5, 'rating_count' => 22,
            ],
            [
                'name' => 'Bilbao Live Booking', 'email' => 'bilbaolive@demo.com',
                'phone' => '+34 944 777 888', 'location' => 'Bilbao, España',
                'bio' => 'Booking para salas del norte: Kafe Antzokia, Stage Live, BBK Live secundarios. Cachés competitivos.',
                'rating_avg' => 4.8, 'rating_count' => 60,
            ],
        ];

        foreach ($promotores as $p) {
            User::create([
                'name'       => $p['name'],
                'email'      => $p['email'],
                'password'   => Hash::make('demo1234'),
                'role'       => 'promotor',
                'phone'      => $p['phone'],
                'location'   => $p['location'],
                'bio'        => $p['bio'],
                'verified'   => true,
                'rating_avg' => $p['rating_avg'],
                'rating_count' => $p['rating_count'],
            ]);
        }

        $this->command->info('✅ Seed completado: ' . count($artistas) . ' artistas + ' . count($promotores) . ' promotores.');
        $this->command->info('Contraseña común para todos los demo: demo1234');
    }
}
