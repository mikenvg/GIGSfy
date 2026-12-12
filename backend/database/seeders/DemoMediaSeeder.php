<?php

namespace Database\Seeders;

use App\Models\Comment;
use App\Models\Media;
use App\Models\PostLike;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Puebla los muros de los usuarios con fotos, vídeos y audios reales
 * para que la feed tenga contenido reproducible.
 *
 * Los archivos de origen están en database/seeders/demo-media/{photos,videos,audios}
 * y se copian al disco "public" (storage/app/public/media/{user_id}/demo-*).
 *
 * Es idempotente: al volver a ejecutarlo borra la media demo anterior.
 *   php artisan db:seed --class=DemoMediaSeeder
 */
class DemoMediaSeeder extends Seeder
{
    private const SOURCE_DIR = __DIR__ . '/demo-media';

    private array $titles = [
        'photo' => [
            ['Ensayo general', 'Últimos ajustes antes del concierto del sábado.'],
            ['Backstage', 'Minutos antes de salir al escenario.'],
            ['Prueba de sonido', 'Todo listo para esta noche.'],
            ['Sold out', 'Gracias a todos los que vinisteis, ¡sala llena!'],
            ['En el estudio', 'Grabando material nuevo, pronto más noticias.'],
            ['Festival de verano', 'Una de las mejores noches del año.'],
            ['Sesión de fotos', 'Nuevas fotos promocionales para la gira.'],
            ['Directo', 'Así se vivió el concierto del fin de semana.'],
        ],
        'video' => [
            ['Fragmento en directo', 'Un trocito del concierto de anoche.'],
            ['Teaser nuevo single', 'Adelanto de lo que llega muy pronto.'],
            ['Sesión acústica', 'Versión íntima grabada en el local de ensayo.'],
            ['Aftermovie', 'Resumen del último bolo, ¡qué energía!'],
            ['Making of', 'Así preparamos el show.'],
        ],
        'audio' => [
            ['Demo inédita', 'Primera maqueta del próximo EP.'],
            ['Single nuevo', 'Ya disponible, dadle al play.'],
            ['Live session', 'Grabado en directo, sin cortes.'],
            ['Remix', 'Versión alternativa para la pista de baile.'],
            ['Instrumental', 'Base en la que estamos trabajando.'],
        ],
    ];

    private array $venueTitles = [
        'photo' => [
            ['Nuestra sala', 'Preparados para el próximo evento.'],
            ['Noche de concierto', 'Ambiente increíble el pasado viernes.'],
            ['Escenario listo', 'Luces y sonido a punto.'],
        ],
        'video' => [
            ['Así fue el último evento', 'Gracias a artistas y público.'],
            ['Tour por la sala', 'Conoce el espacio donde podrías tocar.'],
        ],
    ];

    public function run(): void
    {
        $files = $this->sourceFiles();
        if (empty($files['photo']) || empty($files['video']) || empty($files['audio'])) {
            $this->command?->error('Faltan archivos en ' . self::SOURCE_DIR . ' (photos, videos, audios).');
            return;
        }

        $this->cleanup();

        $disk = Storage::disk('public');
        $created = 0;

        foreach (User::whereIn('role', ['artista', 'promotor'])->get() as $user) {
            $isArtist = $user->role === 'artista';
            $types = $isArtist ? $this->artistTypes() : $this->venueTypes();

            foreach ($types as $position => $type) {
                $pool = $isArtist ? $this->titles[$type] : $this->venueTitles[$type];
                [$title, $description] = $pool[array_rand($pool)];
                $source = $files[$type][array_rand($files[$type])];

                $path = "media/{$user->id}/demo-" . Str::random(10) . '.' . pathinfo($source, PATHINFO_EXTENSION);
                $disk->put($path, file_get_contents($source));

                $date = Carbon::now()->subMinutes(random_int(10, 60 * 24 * 7));

                $media = new Media([
                    'user_id'     => $user->id,
                    'type'        => $type,
                    'title'       => $title,
                    'description' => $description,
                    'file_path'   => $path,
                    'file_url'    => $disk->url($path),
                    'position'    => $position,
                ]);
                $media->created_at = $date;
                $media->updated_at = $date;
                $media->save();
                $created++;
            }
        }

        // Regenerar URLs de la media subida desde la app con el APP_URL actual
        Media::whereNotNull('file_path')->get()->each(function (Media $m) use ($disk) {
            $m->timestamps = false;
            $m->update(['file_url' => $disk->url($m->file_path)]);
        });

        $this->command?->info("Media demo creada: {$created} elementos.");
    }

    /** Artistas: 3-4 piezas, siempre con al menos una foto y mezcla de vídeo/audio. */
    private function artistTypes(): array
    {
        $types = ['photo', random_int(0, 1) ? 'video' : 'audio'];
        $types[] = $types[1] === 'video' ? 'audio' : 'video';
        if (random_int(0, 1)) {
            $types[] = ['photo', 'video', 'audio'][random_int(0, 2)];
        }
        shuffle($types);
        return $types;
    }

    /** Promotores/salas: 1-2 piezas (foto y/o vídeo). */
    private function venueTypes(): array
    {
        return random_int(0, 1) ? ['photo', 'video'] : ['photo'];
    }

    /** Borra la media demo previa y la media con URLs falsas (example.com). */
    private function cleanup(): void
    {
        $stale = Media::where('file_path', 'like', 'media/%/demo-%')
            ->orWhere('file_url', 'like', 'https://example.com/%')
            ->get();

        if ($stale->isEmpty()) return;

        $ids = $stale->pluck('id');
        PostLike::where('likeable_type', Media::class)->whereIn('likeable_id', $ids)->delete();
        Comment::where('commentable_type', Media::class)->whereIn('commentable_id', $ids)->delete();

        foreach ($stale as $m) {
            if ($m->file_path) Storage::disk('public')->delete($m->file_path);
            $m->delete();
        }
    }

    private function sourceFiles(): array
    {
        $map = ['photo' => 'photos', 'video' => 'videos', 'audio' => 'audios'];
        $out = [];
        foreach ($map as $type => $dir) {
            $out[$type] = glob(self::SOURCE_DIR . "/{$dir}/*.*") ?: [];
        }
        return $out;
    }
}
