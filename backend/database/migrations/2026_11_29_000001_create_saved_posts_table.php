<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saved_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('savable_type');
            $table->unsignedBigInteger('savable_id');
            $table->timestamps();

            $table->unique(['user_id', 'savable_type', 'savable_id'], 'saved_posts_user_target_unique');
            $table->index(['savable_type', 'savable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_posts');
    }
};
