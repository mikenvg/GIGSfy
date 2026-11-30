<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación pública de un usuario en la API.
 *
 * Parte de la serialización del modelo (que ya respeta $hidden y $appends,
 * por lo que password/remember_token/expo_push_token quedan excluidos) y
 * mantiene el contrato existente con el frontend.
 */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request);
    }
}
