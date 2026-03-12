import api from './api';
import axios from 'axios';

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  birthday?: string;
  gender?: string;
  address?: string;
  company_name?: string;
  company_website?: string;
  company_address?: string;
  company_description?: string;
  is_admin: number;
}

export interface ApiResponse {
  success: boolean;
  message: string;
  data?: unknown;
  errors?: Record<string, string[]>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  is_admin: number;
}

export interface LoginResponse {
  success: boolean;
  access_token: string;
  user: User;
}

export const authApi = {
  register: async (data: RegisterData): Promise<ApiResponse> => {
    try {
      const response = await api.post('/register', data);
      const responseData = response.data as {
        success: boolean;
        message?: string;
        user?: unknown;
        data?: unknown;
        errors?: Record<string, string[]>;
      };

      return {
        success: !!responseData.success,
        message: responseData.message || 'Đăng ký thành công',
        data: responseData.user ?? responseData.data,
        errors: responseData.errors,
      };
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response) {
        const responseData = error.response.data as {
          message?: string;
          errors?: Record<string, string[]>;
        };

        return {
          success: false,
          message: responseData.message || 'Đăng ký thất bại',
          errors: responseData.errors || {},
        };
      }

      return {
        success: false,
        message: 'Lỗi kết nối đến server. Vui lòng kiểm tra kết nối Internet.',
        errors: {},
      };
    }
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/login', {
      email: email.trim(),
      password,
    });

    const data = response.data as LoginResponse;

    return data;
  },

  checkEmailExists: async (email: string): Promise<boolean> => {
    try {
      const response = await api.get(`/check-email`, {
        params: { email },
      });
      return Boolean(response.data?.exists);
    } catch {
      return false;
    }
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    }
  },
};
