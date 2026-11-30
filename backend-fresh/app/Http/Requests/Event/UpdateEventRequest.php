<?php

namespace App\Http\Requests\Event;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'         => 'sometimes|required|string|max:255',
            'description'  => 'sometimes|required|string',
            'date'         => 'sometimes|required|date|after:today',
            'time'         => 'sometimes|required|string',
            'location'     => 'sometimes|required|string|max:255',
            'type'         => 'sometimes|required|string|max:100',
            'requirements' => 'nullable|string',
            'capacity'     => 'nullable|integer|min:1',
            'budget'       => 'nullable|numeric|min:0',
            'image'        => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'remove_image' => 'sometimes|boolean',
            'latitude'     => 'nullable|numeric|between:-90,90',
            'longitude'    => 'nullable|numeric|between:-180,180',
        ];
    }
}
