<?php

namespace App\Http\Controllers\auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        try {
            // name increased max and password max expanded, enforce stronger email rule
            $validated = $request->validate([
                'name' => 'required|string|min:2|max:255',
                'email' => 'required|email:rfc,dns|unique:users,email|max:255',
                'password' => 'required|min:6|max:50|string',
                'confirmPassword' => 'required|same:password',
                'is_admin' => 'required|in:0,1',
            ], [
                'name.required' => 'Họ và tên là bắt buộc',
                'name.min' => 'Họ và tên phải có ít nhất 2 ký tự',
                'email.required' => 'Email là bắt buộc',
                'email.email' => 'Email không hợp lệ',
                'email.unique' => 'Email này đã được đăng ký',
                'password.required' => 'Mật khẩu là bắt buộc',
                'password.min' => 'Mật khẩu phải có ít nhất 6 ký tự',
                'confirmPassword.same' => 'Mật khẩu không khớp',
            ]);

            $userData = [
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'is_admin' => $validated['is_admin'],
            ];

            if ($validated['is_admin'] == 0) {
                $candidateData = $request->validate([
                    'phone' => 'nullable|string|max:20|min:10',
                    // require birthdate and ensure at least 15 years old
                    'birthday' => 'required|date|before:-15 years',
                    'gender' => 'nullable|in:0,1,2',
                    'address' => 'required|string|max:255',
                ]);
                $userData += $candidateData;
            }

            if ($validated['is_admin'] == 1) {
                $companyValidated = $request->validate([
                    'company_name' => 'required|string|min:2|max:255',
                    'company_address' => 'required|string|min:5|max:500',
                    'company_website' => 'nullable|url',
                    'company_description' => 'required|string|max:2000',
                ], [
                    'company_name.required' => 'Tên công ty là bắt buộc',
                    'company_address.required' => 'Địa chỉ công ty là bắt buộc',
                    'company_website.url' => 'Website không hợp lệ',
                ]);
                $userData += $companyValidated;
            }
            $user = User::create($userData);

            return response()->json([
                'success' => true,
                'message' => 'Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác thực.',
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_admin' => $user->is_admin,
                ]
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu nhập vào không hợp lệ',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi server: ' . $e->getMessage()
            ], 500);
        }
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|min:6'
        ]);

        if (!$token = auth('api')->attempt($credentials)) {
            return $this->errorResponse('Email hoặc mật khẩu không chính xác', null, 401);
        }

        $user = auth('api')->user();

        // Check if account is locked
        if (!$user->is_active) {
            auth('api')->logout();
            return $this->errorResponse('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ với quản trị viên.', null, 403);
        }

        // standardized access-token-only response
        return response()->json([
            'success'      => true,
            'access_token' => $token,
            'user'         => $user,
        ]);
    }

    public function me()
    {
        return response()->json(auth('api')->user());
    }

    public function logout()
    {
        auth('api')->logout();
        return response()->json([
            'success' => true,
            'message' => 'Đăng xuất thành công'
        ]);
    }
}
