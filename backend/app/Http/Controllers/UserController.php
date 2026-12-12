<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class UserController extends Controller
{
    /**
     * Subir/Reemplazar/Eliminar avatar o portada del usuario autenticado.
     * Body multipart:
     *   - type: 'avatar' | 'cover'
     *   - image: file (jpg|png|webp, max 5MB) - opcional si remove=1
     *   - remove: '1' para eliminar la imagen actual
     */
    public function uploadProfileImage(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type'   => 'required|in:avatar,cover',
            'image'  => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'remove' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Datos no válidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $type = $request->input('type');
        $column = $type === 'avatar' ? 'avatar' : 'cover_image';

        // Eliminar
        if ($request->boolean('remove')) {
            $this->deleteUserImage($user->{$column});
            $user->update([$column => null]);
            return response()->json([
                'success' => true,
                'message' => 'Imagen eliminada',
                'data'    => $user->fresh(),
            ]);
        }

        if (!$request->hasFile('image')) {
            return response()->json([
                'success' => false,
                'message' => 'Debes adjuntar una imagen',
            ], 422);
        }

        // Reemplazar
        $this->deleteUserImage($user->{$column});
        $path = $this->storeUserImage($request->file('image'), $user->id, $type);
        $user->update([$column => $path]);

        return response()->json([
            'success' => true,
            'message' => 'Imagen actualizada',
            'data'    => $user->fresh(),
        ]);
    }

    private function storeUserImage(UploadedFile $file, int $userId, string $type): string
    {
        return $file->store("users/{$userId}/{$type}", 'public');
    }

    private function deleteUserImage(?string $path): void
    {
        if (!$path) return;
        if (preg_match('#^https?://#i', $path)) return;
        try {
            Storage::disk('public')->delete($path);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('User image delete failed', [
                'path' => $path, 'error' => $e->getMessage(),
            ]);
        }
    }
    /**
     * Perfil del usuario autenticado
     */
    public function profile(Request $request)
    {
        $user = $request->user()
            ->load('applications.event')
            ->load(['equippedFrame', 'equippedBadge']);

        return response()->json([
            'success' => true,
            'data'    => $user,
        ]);
    }

    /**
     * Actualizar perfil del usuario autenticado
     */
    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'      => 'sometimes|required|string|max:255',
            'phone'     => 'nullable|string|max:20',
            'location'  => 'nullable|string|max:255',
            'bio'       => 'nullable|string|max:1000',
            'genres'    => 'nullable|array',
            'latitude'  => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Error de validación',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $user->update($request->only([
            'name', 'phone', 'location', 'bio', 'genres', 'latitude', 'longitude',
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Perfil actualizado correctamente',
            'data'    => $user,
        ]);
    }

    /**
     * Listar todos los artistas (para promotores)
     */
    public function artists(Request $request)
    {
        $query = User::where('role', 'artista');

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('location', 'like', "%{$search}%")
                  ->orWhere('bio', 'like', "%{$search}%");
            });
        }

        if ($request->has('genre') && $request->genre) {
            $query->whereJsonContains('genres', $request->genre);
        }

        $artists = $query->with(['equippedFrame', 'equippedBadge'])->select([
            'id', 'name', 'email', 'location', 'bio', 'genres', 'avatar', 'verified', 'phone',
        ])->get();

        return response()->json([
            'success' => true,
            'data'    => $artists,
        ]);
    }
}
