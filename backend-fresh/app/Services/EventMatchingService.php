<?php

namespace App\Services;

use App\Models\Event;
use App\Models\User;
use Illuminate\Support\Facades\Log;

/**
 * Emparejamiento entre eventos y artistas.
 *
 * Un artista hace "match" con un evento cuando alguno de sus géneros aparece
 * mencionado en los campos `type`, `name`, `description` o `requirements` del
 * evento (case-insensitive). Si el artista no tiene géneros configurados,
 * no se le notifica.
 */
class EventMatchingService
{
    /**
     * Devuelve los IDs de artistas cuyos géneros coinciden con el evento.
     *
     * @return array<int>
     */
    public static function findMatchingArtistIds(Event $event): array
    {
        // Texto de búsqueda normalizado
        $haystack = strtolower(implode(' ', array_filter([
            $event->type,
            $event->name,
            $event->description,
            $event->requirements,
        ])));

        if ($haystack === '') return [];

        // Solo artistas con notifications_enabled=true y géneros definidos
        $artists = User::where('role', 'artista')
            ->where('notifications_enabled', true)
            ->whereNotNull('genres')
            ->get(['id', 'genres']);

        $matches = [];
        foreach ($artists as $artist) {
            $genres = self::parseGenres($artist->genres);
            foreach ($genres as $g) {
                $needle = strtolower(trim($g));
                if ($needle === '') continue;
                if (str_contains($haystack, $needle)) {
                    $matches[] = (int) $artist->id;
                    break; // un match por artista es suficiente
                }
            }
        }

        return $matches;
    }

    /**
     * Notifica a todos los artistas que matchean con el evento recién publicado.
     * Excluye al propio promotor por seguridad (aunque nunca debería ser artist).
     */
    public static function notifyMatchingArtists(Event $event): int
    {
        $ids = self::findMatchingArtistIds($event);
        if (empty($ids)) return 0;

        $promotorName = $event->promotor?->name ?? 'Un promotor';
        $sent = 0;

        foreach ($ids as $artistId) {
            if ($artistId === $event->promotor_id) continue;

            try {
                ExpoPushService::notify(
                    $artistId,
                    'event_match',
                    'Nuevo evento para ti 🎯',
                    $promotorName . ' publica "' . $event->name . '" — ' . $event->location,
                    [
                        'event_id'   => $event->id,
                        'event_name' => $event->name,
                        'event_date' => (string) $event->date,
                        'location'   => $event->location,
                    ]
                );
                $sent++;
            } catch (\Throwable $e) {
                Log::warning('Matching notify failed', [
                    'artist_id' => $artistId,
                    'event_id'  => $event->id,
                    'error'     => $e->getMessage(),
                ]);
            }
        }

        return $sent;
    }

    /**
     * Normaliza el campo genres (puede venir como array ya casteado o como JSON string).
     */
    private static function parseGenres($genres): array
    {
        if (is_array($genres)) return $genres;
        if (is_string($genres)) {
            $decoded = json_decode($genres, true);
            if (is_array($decoded)) return $decoded;
        }
        return [];
    }
}
