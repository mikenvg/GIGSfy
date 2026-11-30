<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('badges', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['frame', 'badge']);
            $table->string('name');
            $table->text('description')->nullable();
            $table->integer('required_rating_count')->default(0);
            $table->json('visual_data')->nullable(); // color, icon, border_width, etc.
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('badges');
    }
};
