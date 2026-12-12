<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description');
            $table->date('date');
            $table->string('time');
            $table->string('location');
            $table->string('type'); // Concierto, Festival, Showcase, etc.
            $table->text('requirements')->nullable();
            $table->integer('capacity')->nullable();
            $table->decimal('budget', 10, 2)->nullable();
            $table->string('image')->nullable();
            $table->enum('status', ['active', 'cancelled', 'completed'])->default('active');
            
            $table->foreignId('promotor_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
            
            $table->index(['date', 'status']);
            $table->index('location');
            $table->index('type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
