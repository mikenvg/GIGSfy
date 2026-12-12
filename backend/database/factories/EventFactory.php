<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Event>
 */
class EventFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name'        => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'date'        => now()->addDays(fake()->numberBetween(5, 60))->toDateString(),
            'time'        => '21:00',
            'location'    => fake()->city() . ', España',
            'type'        => fake()->randomElement(['Concierto', 'Festival', 'Sesión DJ']),
            'requirements' => null,
            'capacity'    => fake()->numberBetween(1, 10),
            'budget'      => fake()->randomFloat(2, 100, 1000),
            'status'      => 'active',
            'latitude'    => fake()->latitude(36, 43),
            'longitude'   => fake()->longitude(-9, 3),
            'promotor_id' => User::factory()->state(['role' => 'promotor']),
        ];
    }

    public function cancelled(): static
    {
        return $this->state(fn () => ['status' => 'cancelled', 'cancelled_at' => now()]);
    }

    public function completed(): static
    {
        return $this->state(fn () => ['status' => 'completed', 'completed_at' => now()]);
    }
}
