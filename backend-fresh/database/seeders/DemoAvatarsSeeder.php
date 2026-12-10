<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Asigna foto de perfil de demo: fotos de músicos a artistas y logos a promotores/salas.
 * Solo toca usuarios sin avatar o con un avatar de demo previo (respeta los subidos).
 */
class DemoAvatarsSeeder extends Seeder
{
    public function run(): void
    {
        $dir = database_path('seeders/demo-media/avatars');
        $count = 0;

        foreach (User::all() as $user) {
            // Se busca primero por email (reproducible en una BD reconstruida,
            // donde los IDs cambian) y se mantiene el fallback por ID.
            $src = "{$dir}/{$user->email}.jpg";
            if (!is_file($src)) $src = "{$dir}/{$user->id}.jpg";
            if (!is_file($src)) continue;
            if ($user->avatar && !str_contains($user->avatar, 'demo-avatar')) continue;

            $path = "users/{$user->id}/avatar/demo-avatar.jpg";
            Storage::disk('public')->put($path, file_get_contents($src));
            $user->forceFill(['avatar' => $path])->saveQuietly();
            $count++;
        }

        $this->command?->info("Avatares asignados: {$count}");
    }
}
