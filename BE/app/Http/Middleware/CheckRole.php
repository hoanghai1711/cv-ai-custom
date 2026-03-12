<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CheckRole
{
    public function handle(Request $request, Closure $next, ...$roles)
    {
        $user = $request->user();
        
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 401);
        }

        // Convert numeric is_admin value to human-readable role name
        // values: 0 = candidate, 1 = recruiter, 2 = admin
        $userRole = 'candidate';
        if ($user->is_admin === 1) {
            $userRole = 'recruiter';
        } elseif ($user->is_admin === 2) {
            $userRole = 'admin';
        }
        
        // if admin, grant access to any role-protected route
        if ($userRole === 'admin') {
            return $next($request);
        }

        if (!in_array($userRole, $roles)) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Required role: ' . implode(' or ', $roles)
            ], 403);
        }

        return $next($request);
    }
}