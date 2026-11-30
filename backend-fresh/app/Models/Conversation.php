<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_a_id',
        'user_b_id',
        'last_message_at',
        'last_message_preview',
    ];

    protected $casts = [
        'last_message_at' => 'datetime',
    ];

    public function userA()
    {
        return $this->belongsTo(User::class, 'user_a_id');
    }

    public function userB()
    {
        return $this->belongsTo(User::class, 'user_b_id');
    }

    public function messages()
    {
        return $this->hasMany(Message::class)->orderBy('created_at', 'asc');
    }

    /**
     * Devuelve el otro participante dado un user_id
     */
    public function otherUser($userId)
    {
        if ($this->user_a_id == $userId) return $this->userB;
        if ($this->user_b_id == $userId) return $this->userA;
        return null;
    }

    /**
     * Comprueba si un usuario participa en la conversación
     */
    public function hasParticipant($userId)
    {
        return $this->user_a_id == $userId || $this->user_b_id == $userId;
    }

    /**
     * Localizar conversación entre dos usuarios o crearla
     * Normaliza el orden para que (1,2) y (2,1) sean la misma
     */
    public static function between($userId1, $userId2)
    {
        $a = min($userId1, $userId2);
        $b = max($userId1, $userId2);

        return static::firstOrCreate(
            ['user_a_id' => $a, 'user_b_id' => $b],
            ['last_message_at' => null]
        );
    }
}
