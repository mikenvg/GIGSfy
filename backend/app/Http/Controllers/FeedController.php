<?php

namespace App\Http\Controllers;

use App\Services\FeedService;
use Illuminate\Http\Request;

/**
 * Feed algorítmico unificado (controlador delgado).
 *
 * La lógica de negocio (carga de candidatos, scoring, filtros y paginación)
 * vive en {@see FeedService}. Este controlador solo traduce la petición HTTP.
 */
class FeedController extends Controller
{
    public function __construct(private readonly FeedService $feed)
    {
    }

    public function index(Request $request)
    {
        $result = $this->feed->build(
            user: $request->user(),
            cursor: (int) $request->query('cursor', 0),
            limit: (int) $request->query('limit', FeedService::PAGE_SIZE),
            filter: (string) $request->query('filter', 'foryou'),
        );

        return response()->json([
            'success' => true,
            'data' => $result['data'],
            'meta' => $result['meta'],
        ]);
    }
}
