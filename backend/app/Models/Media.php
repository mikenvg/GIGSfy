<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Media extends Model
{
    use HasFactory;

    protected $table = 'media';

    protected $fillable = [
        'type',
        'title',
        'description',
        'file_path',
        'file_url',
        'user_id',
        'position',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
