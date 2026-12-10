<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\FeedController;
use App\Http\Controllers\DiscoveryController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\PostLikeController;
use App\Http\Controllers\SavedPostController;
use App\Http\Controllers\BadgeController;

// Rutas públicas (con rate limiting para frenar fuerza bruta)
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [PasswordResetController::class, 'forgot']);
    Route::post('/reset-password', [PasswordResetController::class, 'reset']);
});

// Rutas protegidas
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);

    // Usuario
    Route::get('/user', [UserController::class, 'profile']);
    Route::put('/user', [UserController::class, 'update']);
    Route::post('/user/profile-image', [UserController::class, 'uploadProfileImage']);

    // Artistas (para promotores)
    Route::get('/users/artists', [UserController::class, 'artists']);

    // Eventos
    Route::get('/events', [EventController::class, 'index']);
    Route::post('/events', [EventController::class, 'store']);
    Route::get('/events/{id}', [EventController::class, 'show']);
    Route::put('/events/{id}', [EventController::class, 'update']);
    Route::delete('/events/{id}', [EventController::class, 'destroy']);
    Route::post('/events/{id}/cancel', [EventController::class, 'cancel']);

    // Solicitudes a eventos
    Route::post('/events/{id}/apply', [EventController::class, 'apply']);
    Route::get('/events/{id}/applications', [EventController::class, 'applications']);
    Route::patch('/events/{id}/applications/{appId}', [EventController::class, 'updateApplication']);

    // Media (muro de contenido)
    Route::get('/media', [MediaController::class, 'index']);
    Route::post('/media', [MediaController::class, 'store']);
    Route::post('/media/reorder', [MediaController::class, 'reorder']);
    Route::delete('/media/{id}', [MediaController::class, 'destroy']);
    Route::get('/users/{id}/media', [MediaController::class, 'userMedia']);

    // Chat / mensajería privada
    Route::get('/conversations', [ChatController::class, 'index']);
    Route::post('/conversations', [ChatController::class, 'getOrCreate']);
    Route::get('/conversations/unread-count', [ChatController::class, 'unreadCount']);
    Route::get('/conversations/{id}/messages', [ChatController::class, 'messages']);
    Route::post('/conversations/{id}/messages', [ChatController::class, 'send']);
    Route::post('/conversations/{id}/read', [ChatController::class, 'markRead']);

    // Notificaciones (in-app + push)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);
    Route::post('/notifications/register-token', [NotificationController::class, 'registerToken']);
    Route::post('/notifications/unregister-token', [NotificationController::class, 'unregisterToken']);
    Route::post('/notifications/toggle-enabled', [NotificationController::class, 'toggleEnabled']);

    // Valoraciones / reviews
    Route::get('/reviews/pending', [ReviewController::class, 'pending']);
    Route::get('/reviews/pending-count', [ReviewController::class, 'pendingCount']);
    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::get('/users/{userId}/reviews', [ReviewController::class, 'listForUser']);

    // Feed algorítmico + Discovery
    Route::get('/feed', [FeedController::class, 'index']);
    Route::get('/discovery', [DiscoveryController::class, 'index']);

    // Likes + Comentarios (polimórficos: type=media|event)
    Route::post('/posts/{type}/{id}/like', [PostLikeController::class, 'toggle']);
    Route::post('/posts/{type}/{id}/save', [SavedPostController::class, 'toggle']);
    Route::get('/saved-posts', [SavedPostController::class, 'index']);
    Route::get('/posts/{type}/{id}/comments', [CommentController::class, 'index']);
    Route::post('/posts/{type}/{id}/comments', [CommentController::class, 'store']);
    Route::delete('/comments/{id}', [CommentController::class, 'destroy']);

    // Favoritos / Siguiendo
    Route::post('/favorites/toggle', [FavoriteController::class, 'toggle']);
    Route::get('/favorites/ids', [FavoriteController::class, 'ids']);
    Route::get('/favorites/artists', [FavoriteController::class, 'artists']);
    Route::get('/favorites/events', [FavoriteController::class, 'events']);
    Route::get('/favorites/followers-count/{userId}', [FavoriteController::class, 'followersCount']);
    Route::get('/favorites/following-count', [FavoriteController::class, 'followingCount']);

    // Badges / Decoraciones
    Route::get('/badges', [BadgeController::class, 'index']);
    Route::get('/badges/my', [BadgeController::class, 'userBadges']);
    Route::post('/badges/{id}/equip', [BadgeController::class, 'equip']);
    Route::post('/badges/{id}/unequip', [BadgeController::class, 'unequip']);
    Route::post('/badges/unlock-all', [BadgeController::class, 'unlockAll']);
});

// Ruta de prueba
Route::get('/test', function () {
    return response()->json([
        'message' => 'API TFC Red Social Artistas funcionando correctamente',
        'version' => '1.0.0',
        'status' => 'active'
    ]);
});
