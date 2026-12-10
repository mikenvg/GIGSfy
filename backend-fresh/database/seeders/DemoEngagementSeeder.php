<?php

namespace Database\Seeders;

use App\Models\Comment;
use App\Models\Event;
use App\Models\Media;
use App\Models\PostLike;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Puebla la interacción social de la demo: comentarios, postulaciones y likes.
 *
 * Se inserta con DB::table para poder fijar fechas realistas y no disparar notificaciones.
 * Es idempotente: borra los comentarios demo (por texto), regenera los likes de
 * publicaciones/eventos y no duplica postulaciones (unique event_id + artist_id).
 *   php artisan db:seed --class=DemoEngagementSeeder
 */
class DemoEngagementSeeder extends Seeder
{
    // Cuentas de demo que deben tener postulaciones en los tres estados.
    private const DEMO_ARTIST_EMAILS = ['xoan.doval@gigsfy.com', 'lucia.vales@gigsfy.com', 'dj.ariza@demo.com'];

    private array $mediaComments = [
        '¡Qué pasada! 🔥', 'Brutal, se me ha puesto la piel de gallina', 'Ojalá haber estado allí',
        '¿Cuándo volvéis a tocar por Galicia?', 'Este tema no me lo saco de la cabeza', 'Qué buen sonido tenéis',
        'Me encanta la vibra de este directo', 'Increíble como siempre 👏', 'Necesito esto en Spotify ya',
        'La mejor noche del año, sin duda', 'Ese final es una locura', 'Os vi en el último festival y fue top',
        'Qué foto más chula', 'Talento puro', 'Compartido con todo mi grupo de amigos',
        'Me apunto al próximo concierto', 'El ambiente se ve espectacular', 'Hay que traeros a nuestra sala',
        'Escuchándolo en bucle 🎧', 'Qué ganas de veros en directo', 'Vaya voz, impresionante',
        'Esto sí que es música de verdad', 'Grandes, seguid así 💪', 'Me ha alegrado el día',
    ];

    private array $eventComments = [
        '¡Ahí estaré! 🙌', '¿Hay entradas anticipadas?', '¿A qué hora abren puertas?',
        'Qué cartel tan bueno', 'Apuntado en el calendario', '¿Se puede ir con menores?',
        'Me encantaría tocar en este evento', 'El año pasado fue increíble, repetimos',
        '¿Habrá zona de comida?', 'Por fin algo así en la ciudad', 'Vamos un grupo de 6 😎',
        '¿Dónde se compran las entradas?',
    ];

    private array $replies = [
        '¡Muchas gracias! 🙏', 'Gracias por el apoyo, ¡nos vemos pronto!', 'Pronto anunciamos fechas 😉',
        '¡Te esperamos!', 'Mil gracias, significa mucho', 'Atento a nuestras redes que hay novedades',
        'Toda la info en el perfil 👆', '¡Gracias! Este fue especial para nosotros',
    ];

    private array $applicationMessages = [
        'Hola, nos encantaría formar parte del cartel. Tenemos un show de 60 minutos listo.',
        'Buenas, creo que mi propuesta encaja muy bien con el estilo del evento. Os dejo mi muro con material reciente.',
        'Disponibles para esa fecha. Llevamos backline propio y técnico de sonido.',
        'Interesado en participar. Puedo adaptar el repertorio a la duración que necesitéis.',
        'Hemos tocado en salas similares con muy buena respuesta del público. ¡Ojalá podamos estar!',
        'Me haría mucha ilusión tocar en vuestra sala. Tengo temas nuevos para presentar.',
        'Propuesta de directo acústico o eléctrico, lo que mejor encaje con la noche.',
    ];

    public function run(): void
    {
        $users = User::all(['id', 'role']);
        $userIds = $users->pluck('id')->values();
        $artistIds = $users->where('role', 'artista')->pluck('id')->values();

        DB::transaction(function () use ($userIds, $artistIds) {
            $this->cleanup();
            $comments = $this->seedComments($userIds);
            $apps = $this->seedApplications($artistIds);
            $likes = $this->seedLikes($userIds);
            $this->command?->info("Comentarios: {$comments} · Postulaciones nuevas: {$apps} · Likes: {$likes}");
        });
    }

    private function cleanup(): void
    {
        $bodies = array_merge($this->mediaComments, $this->eventComments, $this->replies);
        $ids = Comment::whereIn('body', $bodies)->pluck('id');
        PostLike::where('likeable_type', Comment::class)->whereIn('likeable_id', $ids)->delete();
        Comment::whereIn('parent_id', $ids)->delete();
        Comment::whereIn('id', $ids)->delete();
        PostLike::whereIn('likeable_type', [Media::class, Event::class, Comment::class])->delete();
    }

    private function seedComments(Collection $userIds): int
    {
        $count = 0;
        foreach (Media::all(['id', 'user_id', 'created_at']) as $m) {
            $count += $this->commentTarget(Media::class, $m->id, $m->user_id, $m->created_at, $this->mediaComments, mt_rand(1, 4), $userIds);
        }
        foreach (Event::where('status', 'active')->get(['id', 'promotor_id', 'created_at']) as $e) {
            $count += $this->commentTarget(Event::class, $e->id, $e->promotor_id, $e->created_at, $this->eventComments, mt_rand(2, 4), $userIds);
        }
        return $count;
    }

    private function commentTarget(string $type, int $id, int $ownerId, $since, array $pool, int $n, Collection $userIds): int
    {
        $since = $since ? Carbon::parse($since) : now()->subDays(3);
        if ($since->greaterThan(now()->subHour())) $since = now()->subHours(2);

        $authors = $userIds->reject(fn ($u) => $u === $ownerId)->shuffle()->take($n)->values();
        $bodies = collect($pool)->shuffle()->take($n)->values();
        $count = 0;

        foreach ($authors as $i => $uid) {
            $at = $this->randomBetween($since, now()->subMinutes(30));
            $commentId = DB::table('comments')->insertGetId([
                'user_id' => $uid,
                'commentable_type' => $type,
                'commentable_id' => $id,
                'parent_id' => null,
                'body' => $bodies[$i % $bodies->count()],
                'created_at' => $at,
                'updated_at' => $at,
            ]);
            $count++;

            if (mt_rand(1, 100) <= 35) {
                $replyAt = $this->randomBetween($at, now()->subMinutes(5));
                DB::table('comments')->insert([
                    'user_id' => $ownerId,
                    'commentable_type' => $type,
                    'commentable_id' => $id,
                    'parent_id' => $commentId,
                    'body' => $this->replies[array_rand($this->replies)],
                    'created_at' => $replyAt,
                    'updated_at' => $replyAt,
                ]);
                $count++;
            }
        }
        return $count;
    }

    private function seedApplications(Collection $artistIds): int
    {
        $before = DB::table('applications')->count();
        $events = Event::orderBy('id')->get(['id', 'status', 'date', 'created_at']);
        $active = $events->where('status', 'active')->values();

        // Cuentas de demo con postulaciones en los tres estados.
        $demoArtists = User::whereIn('email', self::DEMO_ARTIST_EMAILS)->pluck('id');
        foreach ($demoArtists as $artistId) {
            if (!$artistIds->contains($artistId)) continue;
            $picked = $active->shuffle()->take(5)->values();
            $statuses = ['pending', 'pending', 'accepted', 'rejected', 'pending'];
            foreach ($picked as $i => $event) {
                $this->insertApplication($event, $artistId, $statuses[$i]);
            }
        }

        foreach ($events as $event) {
            if ($event->status === 'active') {
                $chosen = $artistIds->shuffle()->take(mt_rand(3, 6))->values();
                foreach ($chosen as $i => $artistId) {
                    $roll = mt_rand(1, 100);
                    $status = $i === 0 ? 'pending' : ($roll <= 55 ? 'pending' : ($roll <= 78 ? 'accepted' : 'rejected'));
                    $this->insertApplication($event, $artistId, $status);
                }
            } else {
                $chosen = $artistIds->shuffle()->take(mt_rand(2, 4))->values();
                foreach ($chosen as $i => $artistId) {
                    $this->insertApplication($event, $artistId, $i === 0 ? 'accepted' : 'rejected');
                }
            }
        }

        return DB::table('applications')->count() - $before;
    }

    private function insertApplication(Event $event, int $artistId, string $status): void
    {
        if ($event->status === 'active') {
            $from = $event->created_at ? Carbon::parse($event->created_at) : now()->subDays(5);
            if ($from->greaterThan(now()->subHour())) $from = now()->subHours(3);
            $at = $this->randomBetween($from, now()->subMinutes(20));
        } else {
            $date = Carbon::parse($event->date);
            $at = $this->randomBetween($date->copy()->subDays(30), $date->copy()->subDays(3));
        }
        $updated = $status === 'pending' ? $at : $this->randomBetween($at, $event->status === 'active' ? now() : Carbon::parse($event->date));

        DB::table('applications')->insertOrIgnore([
            'event_id' => $event->id,
            'artist_id' => $artistId,
            'message' => $this->applicationMessages[array_rand($this->applicationMessages)],
            'status' => $status,
            'created_at' => $at,
            'updated_at' => $updated,
        ]);
    }

    private function seedLikes(Collection $userIds): int
    {
        $rows = [];
        $max = $userIds->count() - 1;

        foreach (Media::all(['id', 'user_id', 'created_at']) as $m) {
            $this->likeRows($rows, Media::class, $m->id, $m->user_id, $m->created_at, mt_rand(4, min(28, $max)), $userIds);
        }
        foreach (Event::where('status', 'active')->get(['id', 'promotor_id', 'created_at']) as $e) {
            $this->likeRows($rows, Event::class, $e->id, $e->promotor_id, $e->created_at, mt_rand(3, min(18, $max)), $userIds);
        }
        foreach (DB::table('comments')->get(['id', 'user_id', 'created_at']) as $c) {
            $this->likeRows($rows, Comment::class, $c->id, $c->user_id, $c->created_at, mt_rand(0, 4), $userIds);
        }

        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('post_likes')->insertOrIgnore($chunk);
        }
        return count($rows);
    }

    private function likeRows(array &$rows, string $type, int $id, int $ownerId, $since, int $n, Collection $userIds): void
    {
        if ($n <= 0) return;
        $since = $since ? Carbon::parse($since) : now()->subDays(3);
        if ($since->greaterThan(now()->subMinutes(10))) $since = now()->subHour();

        foreach ($userIds->reject(fn ($u) => $u === $ownerId)->shuffle()->take($n) as $uid) {
            $at = $this->randomBetween($since, now());
            $rows[] = [
                'user_id' => $uid,
                'likeable_type' => $type,
                'likeable_id' => $id,
                'created_at' => $at,
                'updated_at' => $at,
            ];
        }
    }

    private function randomBetween(Carbon $from, Carbon $to): Carbon
    {
        $a = $from->timestamp;
        $b = max($a, $to->timestamp);
        return Carbon::createFromTimestamp(mt_rand($a, $b));
    }
}
