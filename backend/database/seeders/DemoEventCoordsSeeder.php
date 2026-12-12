<?php

namespace Database\Seeders;

use App\Models\Event;
use Illuminate\Database\Seeder;

/**
 * Asigna coordenadas a los eventos según la ciudad de su ubicación,
 * para que el mapa de eventos tenga pines. Solo toca eventos sin coordenadas.
 *
 * Las coordenadas son el centro de cada ciudad más un pequeño desplazamiento
 * determinista (según el id del evento) para que los pines no se solapen.
 */
class DemoEventCoordsSeeder extends Seeder
{
    private const CITIES = [
        'Madrid'     => [40.4168, -3.7038],
        'Barcelona'  => [41.3874, 2.1686],
        'Vigo'       => [42.2328, -8.7226],
        'MasterClub' => [42.2328, -8.7226], // Sala MasterClub está en Vigo
        'Valencia'   => [39.4699, -0.3763],
        'Sevilla'    => [37.3891, -5.9845],
        'Bilbao'     => [43.2630, -2.9350],
        'Málaga'     => [36.7213, -4.4214],
        'Zaragoza'   => [41.6488, -0.8891],
        'Coruña'     => [43.3623, -8.4115],
        'Santiago'   => [42.8782, -8.5448],
        'Granada'    => [37.1773, -3.5986],
    ];

    private const FALLBACK = [40.4168, -3.7038]; // Madrid

    public function run(): void
    {
        $count = 0;

        foreach (Event::whereNull('latitude')->orWhereNull('longitude')->get() as $event) {
            [$lat, $lng] = $this->coordsFor($event->location ?? '');

            // Desplazamiento determinista de hasta ~2 km según el id,
            // para que los eventos de una misma ciudad no se apilen.
            $angle = ($event->id * 137) % 360;
            $dist  = 0.005 + (($event->id * 31) % 15) / 1000;
            $lat += $dist * cos(deg2rad($angle));
            $lng += $dist * sin(deg2rad($angle));

            $event->forceFill([
                'latitude'  => round($lat, 7),
                'longitude' => round($lng, 7),
            ])->saveQuietly();
            $count++;
        }

        $this->command?->info("Coordenadas asignadas a {$count} eventos");
    }

    private function coordsFor(string $location): array
    {
        foreach (self::CITIES as $city => $coords) {
            if (mb_stripos($location, $city) !== false) return $coords;
        }
        return self::FALLBACK;
    }
}
