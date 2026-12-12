<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Badge extends Model
{
    use HasFactory;

    protected $fillable = ['type', 'name', 'description', 'required_rating_count', 'visual_data'];

    protected $casts = [
        'visual_data' => 'array',
    ];

    public function users()
    {
        return $this->belongsToMany(User::class, 'user_badges')
            ->withPivot('equipped')
            ->withTimestamps();
    }
}
