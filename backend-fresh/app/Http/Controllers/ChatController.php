<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Services\ExpoPushService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ChatController extends Controller
{
    /**
     * Listar conversaciones del usuario autenticado
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $conversations = Conversation::where('user_a_id', $userId)
            ->orWhere('user_b_id', $userId)
            ->with(['userA:id,name,role,avatar', 'userB:id,name,role,avatar'])
            ->orderByDesc('last_message_at')
            ->orderByDesc('updated_at')
            ->get();

        $data = $conversations->map(function ($conv) use ($userId) {
            $other = $conv->otherUser($userId);
            $unread = Message::where('conversation_id', $conv->id)
                ->where('sender_id', '!=', $userId)
                ->whereNull('read_at')
                ->count();

            return [
                'id'                   => $conv->id,
                'other_user'           => $other ? [
                    'id'     => $other->id,
                    'name'   => $other->name,
                    'role'   => $other->role,
                    'avatar' => $other->avatar,
                ] : null,
                'last_message_preview' => $conv->last_message_preview,
                'last_message_at'      => $conv->last_message_at,
                'unread_count'         => $unread,
                'updated_at'           => $conv->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'data'    => $data,
        ]);
    }

    /**
     * Crear u obtener conversación con otro usuario
     */
    public function getOrCreate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_id' => 'required|integer|exists:users,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Usuario no válido',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $userId = $request->user()->id;
        $otherId = (int) $request->input('user_id');

        if ($userId === $otherId) {
            return response()->json([
                'success' => false,
                'message' => 'No puedes iniciar una conversación contigo mismo',
            ], 422);
        }

        $conv = Conversation::between($userId, $otherId);
        $conv->load(['userA:id,name,role,avatar', 'userB:id,name,role,avatar']);
        $other = $conv->otherUser($userId);

        return response()->json([
            'success' => true,
            'data'    => [
                'id'                   => $conv->id,
                'other_user'           => $other ? [
                    'id'     => $other->id,
                    'name'   => $other->name,
                    'role'   => $other->role,
                    'avatar' => $other->avatar,
                ] : null,
                'last_message_preview' => $conv->last_message_preview,
                'last_message_at'      => $conv->last_message_at,
                'unread_count'         => 0,
            ],
        ]);
    }

    /**
     * Listar mensajes de una conversación
     */
    public function messages(Request $request, $id)
    {
        $userId = $request->user()->id;
        $conv = Conversation::find($id);

        if (!$conv || !$conv->hasParticipant($userId)) {
            return response()->json([
                'success' => false,
                'message' => 'Conversación no encontrada',
            ], 404);
        }

        $messages = Message::where('conversation_id', $conv->id)
            ->orderBy('created_at', 'asc')
            ->get(['id', 'conversation_id', 'sender_id', 'content', 'read_at', 'created_at']);

        $other = $conv->otherUser($userId);

        return response()->json([
            'success' => true,
            'data'    => [
                'conversation' => [
                    'id'         => $conv->id,
                    'other_user' => $other ? [
                        'id'     => $other->id,
                        'name'   => $other->name,
                        'role'   => $other->role,
                        'avatar' => $other->avatar,
                    ] : null,
                ],
                'messages' => $messages,
            ],
        ]);
    }

    /**
     * Enviar mensaje
     */
    public function send(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'content' => 'required|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Mensaje no válido',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $userId = $request->user()->id;
        $conv = Conversation::find($id);

        if (!$conv || !$conv->hasParticipant($userId)) {
            return response()->json([
                'success' => false,
                'message' => 'Conversación no encontrada',
            ], 404);
        }

        $content = trim($request->input('content'));

        $message = DB::transaction(function () use ($conv, $userId, $content) {
            $msg = Message::create([
                'conversation_id' => $conv->id,
                'sender_id'       => $userId,
                'content'         => $content,
            ]);

            $conv->update([
                'last_message_at'      => $msg->created_at,
                'last_message_preview' => mb_substr($content, 0, 120),
            ]);

            return $msg;
        });

        // Notificar al destinatario (no a uno mismo)
        $sender = $request->user();
        $recipientId = ($conv->user_a_id == $userId) ? $conv->user_b_id : $conv->user_a_id;
        ExpoPushService::notify(
            $recipientId,
            'message',
            $sender->name,
            mb_substr($content, 0, 140),
            [
                'conversation_id' => $conv->id,
                'sender_id'       => $sender->id,
                'sender_name'     => $sender->name,
            ]
        );

        return response()->json([
            'success' => true,
            'data'    => [
                'id'              => $message->id,
                'conversation_id' => $message->conversation_id,
                'sender_id'       => $message->sender_id,
                'content'         => $message->content,
                'read_at'         => $message->read_at,
                'created_at'      => $message->created_at,
            ],
        ], 201);
    }

    /**
     * Marcar todos los mensajes de la conversación como leídos
     */
    public function markRead(Request $request, $id)
    {
        $userId = $request->user()->id;
        $conv = Conversation::find($id);

        if (!$conv || !$conv->hasParticipant($userId)) {
            return response()->json([
                'success' => false,
                'message' => 'Conversación no encontrada',
            ], 404);
        }

        Message::where('conversation_id', $conv->id)
            ->where('sender_id', '!=', $userId)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'Mensajes marcados como leídos',
        ]);
    }

    /**
     * Total de mensajes no leídos del usuario (para badge)
     */
    public function unreadCount(Request $request)
    {
        $userId = $request->user()->id;

        $count = Message::join('conversations', 'messages.conversation_id', '=', 'conversations.id')
            ->where(function ($q) use ($userId) {
                $q->where('conversations.user_a_id', $userId)
                  ->orWhere('conversations.user_b_id', $userId);
            })
            ->where('messages.sender_id', '!=', $userId)
            ->whereNull('messages.read_at')
            ->count();

        return response()->json([
            'success' => true,
            'data'    => ['unread_count' => $count],
        ]);
    }
}
