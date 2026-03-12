<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Tymon\JWTAuth\Facades\JWTAuth;
use Exception;

class JWTMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        try {
            // validate and authenticate the access token
            JWTAuth::parseToken()->authenticate();
        } catch (Exception $e) {
            return response()->json([
                'message' => 'Unauthorized'
            ], 401);
        }

        // ensure the authenticated user is active
        if (auth('api')->check() && auth('api')->user()->is_active == 0) {
            return response()->json([
                'successful' => false,
                'message' => 'Tài khoản của bạn đã bị khóa',
            ], 403);
        }

        return $next($request);
    }
}
