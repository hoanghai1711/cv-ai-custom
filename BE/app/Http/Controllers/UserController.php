<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Get all users (candidates or recruiters) for admin
     */
    public function adminList(Request $request)
    {
        $type = $request->query('type', 'all'); // 'candidate', 'recruiter', 'all'
        $search = $request->query('search', '');
        $page = $request->query('page', 1);
        $limit = $request->query('limit', 15);

        $query = User::query();

        if ($type === 'candidate') {
            $query->where('is_admin', 0);
        } elseif ($type === 'recruiter') {
            $query->where('is_admin', 1);
        } elseif ($type === 'admin') {
            $query->where('is_admin', 2);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%$search%")
                  ->orWhere('email', 'like', "%$search%");
            });
        }

        $total = $query->count();
        $users = $query->skip(($page - 1) * $limit)
                       ->take($limit)
                       ->select('id', 'name', 'email', 'is_admin', 'is_active', 'created_at')
                       ->orderBy('created_at', 'desc')
                       ->get();

        $data = $users->map(function ($u) {
            // convert numeric is_admin to descriptive type string
            $typeStr = 'candidate';
            if ($u->is_admin === 1) {
                $typeStr = 'recruiter';
            } elseif ($u->is_admin === 2) {
                $typeStr = 'admin';
            }

            return [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'type' => $typeStr,
                'is_active' => $u->is_active,
                'created_at' => $u->created_at->format('Y-m-d H:i:s'),
            ];
        });

        return response()->json([
            'successful' => true,
            'message' => 'Danh sách người dùng',
            'data' => [
                'data' => $data,
                'total' => $total,
                'page' => $page,
                'limit' => $limit,
                'pages' => ceil($total / $limit)
            ]
        ]);
    }

    /**
     * Lock user account (set is_active = 0)
     */
    public function lock(Request $request, $id)
    {
        // Check admin
        $admin = auth('api')->user();
        if (!$admin || $admin->is_admin !== 2) {
            return response()->json([
                'successful' => false,
                'message' => 'Chỉ admin mới có quyền khóa tài khoản'
            ], 403);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json([
                'successful' => false,
                'message' => 'Người dùng không tồn tại'
            ], 404);
        }

        $reason = $request->input('reason', 'Bị khóa bởi quản trị viên');

        $user->update(['is_active' => 0]);

        return response()->json([
            'successful' => true,
            'message' => 'Tài khoản đã bị khóa',
            'data' => $user
        ]);
    }

    /**
     * Unlock user account (set is_active = 1)
     */
    public function unlock(Request $request, $id)
    {
        // Check admin
        $admin = auth('api')->user();
        if (!$admin || $admin->is_admin !== 2) {
            return response()->json([
                'successful' => false,
                'message' => 'Chỉ admin mới có quyền mở khóa tài khoản'
            ], 403);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json([
                'successful' => false,
                'message' => 'Người dùng không tồn tại'
            ], 404);
        }

        $user->update(['is_active' => 1]);

        return response()->json([
            'successful' => true,
            'message' => 'Tài khoản đã được mở khóa',
            'data' => $user
        ]);
    }
}
