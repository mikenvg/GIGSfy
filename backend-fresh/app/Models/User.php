<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone',
        'location',
        'bio',
        'genres',
        'avatar',
        'cover_image',
        'verified',
        'expo_push_token',
        'notifications_enabled',
        'rating_avg',
        'rating_count',
        'latitude',
        'longitude',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'expo_push_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'genres' => 'array',
        'verified' => 'boolean',
        'notifications_enabled' => 'boolean',
        'rating_avg' => 'float',
        'rating_count' => 'integer',
    ];

    protected $appends = ['avatar_url', 'cover_url'];

    /**
     * URL pública del avatar (o null).
     */
    public function getAvatarUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->avatar);
    }

    /**
     * URL pública de la portada (o null).
     */
    public function getCoverUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->cover_image);
    }

    private function resolveStorageUrl(?string $path): ?string
    {
        if (empty($path)) return null;
        if (preg_match('#^https?://#i', $path)) return $path;
        try {
            return \Illuminate\Support\Facades\Storage::disk('public')->url($path);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Relación con eventos creados (si es promotor)
     */
    public function events()
    {
        return $this->hasMany(Event::class, 'promotor_id');
    }

    /**
     * Relación con aplicaciones a eventos (si es artista)
     */
    public function applications()
    {
        return $this->hasMany(Application::class, 'artist_id');
    }

    /**
     * Verificar si es artista
     */
    public function isArtista()
    {
        return $this->role === 'artista';
    }

    /**
     * Verificar si es promotor
     */
    public function isPromotor()
    {
        return $this->role === 'promotor';
    }

    /**
     * Obtener géneros formateados
     */
    public function getGenresFormattedAttribute()
    {
        return is_array($this->genres) ? implode(', ', $this->genres) : $this->genres;
    }

    /**
     * Relación con badges desbloqueados
     */
    public function badges()
    {
        return $this->belongsToMany(Badge::class, 'user_badges')
            ->withPivot('equipped')
            ->withTimestamps();
    }

    /**
     * Badge equipado de tipo frame
     */
    public function equippedFrame()
    {
        return $this->belongsToMany(Badge::class, 'user_badges')
            ->wherePivot('equipped', true)
            ->where('type', 'frame')
            ->withPivot('equipped');
    }

    /**
     * Badge equipado de tipo badge
     */
    public function equippedBadge()
    {
        return $this->belongsToMany(Badge::class, 'user_badges')
            ->wherePivot('equipped', true)
            ->where('type', 'badge')
            ->withPivot('equipped');
    }
}
