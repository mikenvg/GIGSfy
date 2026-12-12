<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;

/**
 * Seeder maestro de la demo: reconstruye todos los datos de demostración
 * sobre una base de datos vacía, en el orden correcto de dependencias.
 *
 * Uso (una sola línea en un PC limpio):
 *   php artisan migrate:fresh --seed --seeder=DemoSeeder
 *
 * No está pensado para ejecutarse dos veces sobre la misma base de datos:
 * varios seeders crean registros con `create` (fechas dinámicas), así que
 * la vía reproducible es siempre migrate:fresh.
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // El enlace public/storage es necesario para servir la media copiada
        // por DemoMediaSeeder / DemoEventCoversSeeder / DemoAvatarsSeeder.
        if (!is_link(public_path('storage')) && !file_exists(public_path('storage'))) {
            Artisan::call('storage:link');
        }

        $this->call([
            // 1. Catálogo de decoraciones (sin dependencias).
            BadgeSeeder::class,
            // 2. Usuarios base (artista@gigsfy.com / promotor@gigsfy.com).
            UserSeeder::class,
            // 3. Artistas y promotores de demo (*@demo.com).
            DemoUsersSeeder::class,
            // 4. Usuarios y eventos de Vigo (xoan.doval, master.vigo, fabrica.chocolate…).
            VigoUsersSeeder::class,
            // 5. Usuarios finales con eventos pasados y futuros (lucia.vales…).
            FinalUsersSeeder::class,
            // 6. Eventos destacados del promotor base (fechas dinámicas).
            EventSeeder::class,
            // 6b. Coordenadas para el mapa de eventos.
            DemoEventCoordsSeeder::class,
            // 7. Postulaciones del artista base a todos los eventos.
            ApplicationSeeder::class,
            // 8. Media real (fotos, vídeos, audios) en los muros.
            DemoMediaSeeder::class,
            // 9. Portadas de eventos.
            DemoEventCoversSeeder::class,
            // 10. Avatares de artistas y logos de salas.
            DemoAvatarsSeeder::class,
            // 11. Interacción social: comentarios, postulaciones y likes.
            DemoEngagementSeeder::class,
        ]);

        $this->command->info('Demo completa cargada. Contraseña de todas las cuentas demo: demo1234');
    }
}
