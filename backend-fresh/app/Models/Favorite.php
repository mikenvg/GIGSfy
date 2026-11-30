<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Favorite extends Model
{
    use HasFactory;

    public const TYPE_ARTIST = 'artist';
    public const TYPE_EVENT  = 'event';

    protected $fillable = [
        'user_id',
        'favoritable_type',
        'favoritable_id',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
