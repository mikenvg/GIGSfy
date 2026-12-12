<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    use HasFactory;

    protected $fillable = [
        'message',
        'status',
        'event_id',
        'artist_id',
    ];

    protected $casts = [
        'status' => 'string',
    ];

    /**
     * Relación con el evento
     */
    public function event()
    {
        return $this->belongsTo(Event::class);
    }

    /**
     * Relación con el artista
     */
    public function artist()
    {
        return $this->belongsTo(User::class, 'artist_id');
    }

    /**
     * Verificar si está pendiente
     */
    public function isPending()
    {
        return $this->status === 'pending';
    }

    /**
     * Verificar si está aceptada
     */
    public function isAccepted()
    {
        return $this->status === 'accepted';
    }

    /**
     * Verificar si está rechazada
     */
    public function isRejected()
    {
        return $this->status === 'rejected';
    }

    /**
     * Aceptar aplicación
     */
    public function accept()
    {
        $this->update(['status' => 'accepted']);
    }

    /**
     * Rechazar aplicación
     */
    public function reject()
    {
        $this->update(['status' => 'rejected']);
    }

    /**
     * Scope para aplicaciones pendientes
     */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    /**
     * Scope para aplicaciones aceptadas
     */
    public function scopeAccepted($query)
    {
        return $query->where('status', 'accepted');
    }

    /**
     * Scope para aplicaciones rechazadas
     */
    public function scopeRejected($query)
    {
        return $query->where('status', 'rejected');
    }
}
