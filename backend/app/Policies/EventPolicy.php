<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;

/**
 * Reglas de autorización sobre eventos. El promotor propietario es quien
 * puede gestionar (editar, borrar, cancelar) su evento y sus postulaciones.
 */
class EventPolicy
{
    /**
     * Solo los promotores pueden crear eventos.
     */
    public function create(User $user): bool
    {
        return $user->role === 'promotor';
    }

    public function update(User $user, Event $event): bool
    {
        return $this->owns($user, $event);
    }

    public function delete(User $user, Event $event): bool
    {
        return $this->owns($user, $event);
    }

    public function cancel(User $user, Event $event): bool
    {
        return $this->owns($user, $event);
    }

    /**
     * Gestionar postulaciones (ver y aceptar/rechazar) del evento.
     */
    public function manageApplications(User $user, Event $event): bool
    {
        return $this->owns($user, $event);
    }

    private function owns(User $user, Event $event): bool
    {
        return $event->promotor_id === $user->id;
    }
}
