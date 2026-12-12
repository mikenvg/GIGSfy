<?php

namespace Database\Seeders;

use App\Models\Event;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Asigna una portada a cada evento sin imagen, acorde a su tipo.
 *
 * Origen: database/seeders/demo-media/events/{festival,concierto,dj,showcase}NN.jpg
 * Destino: storage/app/public/events/{promotor_id}/demo-cover-{event_id}.jpg
 *
 * Idempotente: solo toca eventos sin imagen o con una portada demo previa.
 *   php artisan db:seed --class=DemoEventCoversSeeder
 */
class DemoEventCoversSeeder extends Seeder
{
    private const SOURCE_DIR = __DIR__ . '/demo-media/events';

    private const POOLS = [
        'Festival'  => ['festival', 'concierto'],
        'Concierto' => ['concierto', 'showcase'],
        'DJ Set'    => ['dj', 'concierto'],
        'Showcase'  => ['showcase', 'concierto'],
    ];

    public function run(): void
    {
        $files = glob(self::SOURCE_DIR . '/*.jpg');
        sort($files);
        if (!$files) {
            $this->command?->error('No hay portadas en ' . self::SOURCE_DIR);
            return;
        }

        $used = [];
        $count = 0;

        Event::orderBy('id')->get()->each(function (Event $event) use ($files, &$used, &$count) {
            $isDemo = $event->image && str_contains($event->image, '/demo-cover-');
            if ($event->image && !$isDemo) return;

            $source = $this->pick($files, $event->type, $used);
            $used[] = $source;

            $path = "events/{$event->promotor_id}/demo-cover-{$event->id}.jpg";
            if ($isDemo && $event->image !== $path) Storage::disk('public')->delete($event->image);
            Storage::disk('public')->put($path, file_get_contents($source));

            $event->timestamps = false;
            $event->forceFill(['image' => $path])->save();
            $count++;
        });

        $this->command?->info("Portadas asignadas: {$count}");
    }

    private function pick(array $files, ?string $type, array $used): string
    {
        $prefixes = self::POOLS[$type] ?? ['concierto'];
        $candidates = [];
        foreach ($prefixes as $prefix) {
            foreach ($files as $f) {
                if (str_starts_with(basename($f), $prefix)) $candidates[] = $f;
            }
        }
        foreach ($candidates as $f) {
            if (!in_array($f, $used, true)) return $f;
        }
        $unused = array_values(array_diff($files, $used));
        return $unused[0] ?? $candidates[count($used) % max(1, count($candidates))] ?? $files[0];
    }
}
