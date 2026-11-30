<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'date',
        'time',
        'location',
        'type',
        'requirements',
        'capacity',
        'budget',
        'image',
        'status',
        'cancelled_at',
        'cancellation_reason',
        'completed_at',
        'latitude',
        'longitude',
        'promotor_id',
    ];

    protected $casts = [
        'date' => 'date',
        'budget' => 'decimal:2',
        'capacity' => 'integer',
        'status' => 'string',
        'cancelled_at' => 'datetime',
        'completed_at' => 'datetime',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    protected $appends = ['image_url'];

    /**
     * URL pública absoluta de la imagen del evento (o null).
     */
    public function getImageUrlAttribute(): ?string
    {
        if (empty($this->image)) return null;
        // Si ya viene como URL absoluta, devolverla tal cual
        if (preg_match('#^https?://#i', $this->image)) return $this->image;
        try {
            return \Illuminate\Support\Facades\Storage::disk('public')->url($this->image);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Relación con el promotor que creó el evento
     */
    public function promotor()
    {
        return $this->belongsTo(User::class, 'promotor_id');
    }

    /**
     * Relación con las aplicaciones de artistas
     */
    public function applications()
    {
        return $this->hasMany(Application::class);
    }

    /**
     * Relación con artistas aceptados
     */
    public function acceptedArtists()
    {
        return $this->belongsToMany(User::class, 'applications')
            ->wherePivot('status', 'accepted')
            ->withPivot('message', 'created_at');
    }

    /**
     * Conteo de aplicaciones por estado
     */
    public function getApplicationsCountAttribute()
    {
        return [
            'total' => $this->applications()->count(),
            'pending' => $this->applications()->where('status', 'pending')->count(),
            'accepted' => $this->applications()->where('status', 'accepted')->count(),
            'rejected' => $this->applications()->where('status', 'rejected')->count(),
        ];
    }

    /**
     * Verificar si el evento está completo
     */
    public function isFull()
    {
        return $this->capacity && $this->acceptedArtists()->count() >= $this->capacity;
    }

    /**
     * Verificar si el evento ha pasado
     */
    public function isPast()
    {
        return $this->date < now();
    }

    /**
     * Obtener fecha formateada
     */
    public function getFormattedDateAttribute()
    {
        return $this->date->format('d/m/Y');
    }

    /**
     * Scope para eventos activos
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope para eventos futuros
     */
    public function scopeFuture($query)
    {
        return $query->where('date', '>=', now());
    }
}
