<?php

namespace Database\Seeders;

use App\Models\Application;
use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;

class ApplicationSeeder extends Seeder
{
    public function run(): void
    {
        $artista = User::where('email', 'artista@gigsfy.com')->first();
        $events  = Event::all();

        if (!$artista || $events->isEmpty()) return;

        foreach ($events as $event) {
            Application::firstOrCreate(
                ['event_id' => $event->id, 'artist_id' => $artista->id],
                [
                    'status'  => 'pending',
                    'message' => 'Hola, me interesa participar en este evento. Tengo experiencia en directo y material propio publicado en plataformas.',
                ]
            );
        }
    }
}
