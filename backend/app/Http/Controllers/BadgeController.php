<?php

namespace App\Http\Controllers;

use App\Models\Badge;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BadgeController extends Controller
{
    public function index()
    {
        $badges = Badge::orderBy('required_rating_count')->get();
        return response()->json(['success' => true, 'data' => $badges]);
    }

    public function userBadges(Request $request)
    {
        $user = $request->user();
        $this->grantEarnedBadges($user);
        $badges = $user->badges()->withPivot('equipped')->get();
        return response()->json(['success' => true, 'data' => $badges]);
    }

    /** Desbloquea automáticamente las decoraciones alcanzadas sin tocar las equipadas. */
    private function grantEarnedBadges(User $user): void
    {
        $earned = Badge::where('required_rating_count', '<=', $user->rating_count ?? 0)->pluck('id');
        $missing = $earned->diff($user->badges()->pluck('badges.id'));
        if ($missing->isEmpty()) return;

        $now = now();
        $user->badges()->attach(
            $missing->mapWithKeys(fn ($id) => [$id => ['equipped' => false, 'created_at' => $now, 'updated_at' => $now]])->all()
        );
    }

    public function equip(Request $request, $badgeId)
    {
        $user = $request->user();
        $badge = Badge::findOrFail($badgeId);

        // Verificar que el usuario tiene el badge
        if (!$user->badges()->where('badge_id', $badgeId)->exists()) {
            return response()->json(['success' => false, 'message' => 'No tienes este badge'], 403);
        }

        // Desequipar otros del mismo tipo
        DB::table('user_badges')
            ->where('user_id', $user->id)
            ->where('badge_id', $badgeId)
            ->update(['equipped' => true]);

        DB::table('user_badges')
            ->where('user_id', $user->id)
            ->where('badge_id', '!=', $badgeId)
            ->whereIn('badge_id', function ($query) use ($badge) {
                $query->select('id')->from('badges')->where('type', $badge->type);
            })
            ->update(['equipped' => false]);

        return response()->json(['success' => true, 'message' => 'Badge equipado']);
    }

    public function unequip(Request $request, $badgeId)
    {
        $user = $request->user();
        $badge = Badge::findOrFail($badgeId);

        DB::table('user_badges')
            ->where('user_id', $user->id)
            ->where('badge_id', $badgeId)
            ->update(['equipped' => false]);

        return response()->json(['success' => true, 'message' => 'Badge desequipado']);
    }

    public function unlockAll(Request $request)
    {
        $user = $request->user();
        $ratingCount = $user->rating_count ?? 0;

        // Obtener badges que el usuario puede desbloquear
        $availableBadges = Badge::where('required_rating_count', '<=', $ratingCount)->get();

        foreach ($availableBadges as $badge) {
            $user->badges()->syncWithoutDetaching([$badge->id => ['equipped' => false]]);
        }

        // Equipar automáticamente el más alto de cada tipo
        $highestFrame = Badge::where('type', 'frame')
            ->where('required_rating_count', '<=', $ratingCount)
            ->orderBy('required_rating_count', 'desc')
            ->first();

        $highestBadge = Badge::where('type', 'badge')
            ->where('required_rating_count', '<=', $ratingCount)
            ->orderBy('required_rating_count', 'desc')
            ->first();

        if ($highestFrame) {
            DB::table('user_badges')
                ->where('user_id', $user->id)
                ->where('badge_id', $highestFrame->id)
                ->update(['equipped' => true]);
        }

        if ($highestBadge) {
            DB::table('user_badges')
                ->where('user_id', $user->id)
                ->where('badge_id', $highestBadge->id)
                ->update(['equipped' => true]);
        }

        return response()->json(['success' => true, 'message' => 'Badges desbloqueados']);
    }
}
