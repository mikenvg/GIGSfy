<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class MediaController extends Controller
{
    /**
     * Listar media del usuario autenticado
     */
    public function index(Request $request)
    {
        $media = Media::where('user_id', $request->user()->id)
            ->orderBy('position')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $media,
        ]);
    }

    /**
     * Subir nuevo media al muro
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type'        => 'required|in:photo,video,audio',
            'title'       => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'file'        => 'nullable|file|max:51200', // 50MB máx
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Error de validación',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $filePath = null;
        $fileUrl  = null;

        if ($request->hasFile('file')) {
            $file     = $request->file('file');
            $path     = $file->store("media/{$request->user()->id}", 'public');
            $filePath = $path;
            $fileUrl  = Storage::disk('public')->url($path);
        }

        $media = Media::create([
            'type'        => $request->type,
            'title'       => $request->title,
            'description' => $request->description,
            'file_path'   => $filePath,
            'file_url'    => $fileUrl,
            'user_id'     => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Contenido subido correctamente',
            'data'    => $media,
        ], 201);
    }

    /**
     * Eliminar media propio
     */
    public function destroy(Request $request, $id)
    {
        $media = Media::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$media) {
            return response()->json([
                'success' => false,
                'message' => 'Contenido no encontrado',
            ], 404);
        }

        if ($media->file_path) {
            Storage::disk('public')->delete($media->file_path);
        }

        $media->delete();

        return response()->json([
            'success' => true,
            'message' => 'Contenido eliminado',
        ]);
    }

    /**
     * Reordenar media del muro propio.
     * Body: { ids: [3, 1, 5, 2] } — array de IDs en el orden deseado.
     */
    public function reorder(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'ids'   => 'required|array|min:1',
            'ids.*' => 'integer',
        ]);
        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => 'Datos no válidos', 'errors' => $validator->errors()], 422);
        }

        $userId = $request->user()->id;
        $ids = $request->input('ids');

        foreach ($ids as $pos => $id) {
            Media::where('id', $id)->where('user_id', $userId)->update(['position' => $pos]);
        }

        return response()->json(['success' => true, 'message' => 'Orden actualizado']);
    }

    /**
     * Listar media de un usuario concreto (para ver perfil ajeno)
     */
    public function userMedia($userId)
    {
        $media = Media::where('user_id', $userId)
            ->orderBy('position')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => $media,
        ]);
    }
}
