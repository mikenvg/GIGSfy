<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SavedPost extends Model
{
    protected $fillable = ['user_id', 'savable_type', 'savable_id'];
}
