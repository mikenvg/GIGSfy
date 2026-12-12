<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación pública de un evento en la API.
 *
 * Mantiene el contrato existente (incluye image_url y relaciones cargadas
 * como promotor/applications) y, cuando el promotor está cargado, lo expone
 * mediante UserResource para una serialización coherente.
 */
class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);

        if ($this->relationLoaded('promotor') && $this->promotor) {
            $data['promotor'] = (new UserResource($this->promotor))->toArray($request);
        }

        return $data;
    }
}
