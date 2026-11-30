<?php

namespace App\Http\Requests\Event;

use Illuminate\Foundation\Http\FormRequest;

class StoreEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'         => 'required|string|max:255',
            'description'  => 'required|string',
            'date'         => 'required|date|after:today',
            'time'         => 'required|string',
            'location'     => 'required|string|max:255',
            'type'         => 'required|string|max:100',
            'requirements' => 'nullable|string',
            'capacity'     => 'nullable|integer|min:1',
            'budget'       => 'nullable|numeric|min:0',
            'image'        => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120', // 5 MB
            'latitude'     => 'nullable|numeric|between:-90,90',
            'longitude'    => 'nullable|numeric|between:-180,180',
        ];
    }
}
