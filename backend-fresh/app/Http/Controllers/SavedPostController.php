<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Media;
use App\Models\SavedPost;
use App\Services\FeedService;
use Illuminate\Http\Request;

class SavedPostController extends Controller
{
    public function __construct(private readonly FeedService $feed)
    {
    }

    public function index(Request $request)
    {
        return response()->json([
            'success' => true,
            'data' => $this->feed->savedFor($request->user()),
        ]);
    }

    public function toggle(Request $request, string $type, int $id)
    {
        $morphClass = match ($type) {
            'media' => Media::class,
            'event' => Event::class,
            default => null,
        };
        if (!$morphClass) {
            return response()->json(['success' => false, 'message' => 'Tipo no soportado'], 422);
        }
        if (!$morphClass::whereKey($id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Recurso no encontrado'], 404);
        }

        $attrs = ['user_id' => $request->user()->id, 'savable_type' => $morphClass, 'savable_id' => $id];
        $existing = SavedPost::where($attrs)->first();

        if ($existing) {
            $existing->delete();
            $saved = false;
        } else {
            SavedPost::create($attrs);
            $saved = true;
        }

        return response()->json(['success' => true, 'data' => ['saved' => $saved]]);
    }
}
