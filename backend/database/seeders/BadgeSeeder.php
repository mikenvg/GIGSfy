<?php

namespace Database\Seeders;

use App\Models\Badge;
use Illuminate\Database\Seeder;

class BadgeSeeder extends Seeder
{
    public function run(): void
    {
        // Frames (bordes de avatar)
        Badge::create([
            'type' => 'frame',
            'name' => 'Frame Básico',
            'description' => 'Borde simple y elegante',
            'required_rating_count' => 0,
            'visual_data' => ['color' => '#6366f1', 'border_width' => 2],
        ]);

        Badge::create([
            'type' => 'frame',
            'name' => 'Frame Dorado',
            'description' => 'Borde dorado para usuarios destacados',
            'required_rating_count' => 5,
            'visual_data' => ['color' => '#f59e0b', 'border_width' => 3],
        ]);

        Badge::create([
            'type' => 'frame',
            'name' => 'Frame Brillante',
            'description' => 'Borde brillante con efecto neón',
            'required_rating_count' => 10,
            'visual_data' => ['color' => '#ec4899', 'border_width' => 4],
        ]);

        Badge::create([
            'type' => 'frame',
            'name' => 'Frame Élite',
            'description' => 'Borde exclusivo para usuarios top',
            'required_rating_count' => 20,
            'visual_data' => ['color' => '#10b981', 'border_width' => 5],
        ]);

        // Badges (iconos debajo del nombre)
        Badge::create([
            'type' => 'badge',
            'name' => 'Novato',
            'description' => 'Nuevo en la plataforma',
            'required_rating_count' => 0,
            'visual_data' => ['icon' => 'sparkles', 'color' => '#94a3b8'],
        ]);

        Badge::create([
            'type' => 'badge',
            'name' => 'Rising Star',
            'description' => 'En ascenso',
            'required_rating_count' => 5,
            'visual_data' => ['icon' => 'star', 'color' => '#f59e0b'],
        ]);

        Badge::create([
            'type' => 'badge',
            'name' => 'Top Artista',
            'description' => 'Entre los mejores',
            'required_rating_count' => 10,
            'visual_data' => ['icon' => 'award', 'color' => '#ec4899'],
        ]);

        Badge::create([
            'type' => 'badge',
            'name' => 'Leyenda',
            'description' => 'Leyenda de GIGSfy',
            'required_rating_count' => 20,
            'visual_data' => ['icon' => 'crown', 'color' => '#10b981'],
        ]);
    }
}
