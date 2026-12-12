<?php

namespace App\Console\Commands;

use App\Models\Application;
use App\Models\Event;
use App\Services\ExpoPushService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

/**
 * Marca como "completed" los eventos activos cuya fecha ya ha pasado.
 *
 * Uso manual: php artisan events:auto-complete
 * Programado: registrar en app/Console/Kernel.php (schedule->daily()).
 */
class AutoCompletePastEvents extends Command
{
    protected $signature = 'events:auto-complete {--days=1 : Días tras la fecha para marcarlo como completado}';

    protected $description = 'Marca como completados los eventos activos cuya fecha ya pasó';

    public function handle(): int
    {
        $days = (int) $this->option('days');
        $threshold = now()->subDays($days)->startOfDay();

        $events = Event::where('status', 'active')
            ->where('date', '<', $threshold)
            ->get();

        $count = 0;
        $notified = 0;
        foreach ($events as $event) {
            $event->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);
            $count++;

            $notified += $this->dispatchReviewReminders($event);
        }

        $this->info("Eventos marcados como completados: {$count}");
        $this->info("Recordatorios de valoración enviados: {$notified}");
        return self::SUCCESS;
    }

    /**
     * Envía push 'review_pending' al promotor y a cada artista aceptado.
     * Devuelve el número de notificaciones enviadas.
     */
    private function dispatchReviewReminders(Event $event): int
    {
        $sent = 0;

        // Artistas aceptados
        $artistIds = Application::where('event_id', $event->id)
            ->where('status', 'accepted')
            ->pluck('artist_id')
            ->unique();

        foreach ($artistIds as $artistId) {
            try {
                ExpoPushService::notify(
                    (int) $artistId,
                    'review_pending',
                    '¿Cómo fue la actuación? ⭐',
                    'Valora al promotor de "' . $event->name . '"',
                    [
                        'event_id'   => $event->id,
                        'event_name' => $event->name,
                    ]
                );
                $sent++;
            } catch (\Throwable $e) {
                Log::warning('Review reminder (artist) failed', [
                    'event_id' => $event->id, 'artist_id' => $artistId, 'error' => $e->getMessage(),
                ]);
            }
        }

        // Promotor (solo si tuvo artistas aceptados que valorar)
        if ($artistIds->count() > 0 && $event->promotor_id) {
            try {
                ExpoPushService::notify(
                    (int) $event->promotor_id,
                    'review_pending',
                    'Tienes valoraciones pendientes ⭐',
                    'Valora a los artistas que actuaron en "' . $event->name . '"',
                    [
                        'event_id'   => $event->id,
                        'event_name' => $event->name,
                    ]
                );
                $sent++;
            } catch (\Throwable $e) {
                Log::warning('Review reminder (promotor) failed', [
                    'event_id' => $event->id, 'error' => $e->getMessage(),
                ]);
            }
        }

        return $sent;
    }
}
