import axiosInstance from './axiosInstance';
import type { AuthUser } from '../context/AuthContext';

export type UserStatus = 'active' | 'inactive' | 'blocked';
export type UserRole = 'admin' | 'teacher' | 'student';

export interface User extends AuthUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserDTO {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  status?: UserStatus;
}

export interface UpdateUserDTO {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
}

const userService = {
  // Authentication & self-service
  login: async (data: LoginDTO): Promise<{ token: string; user: User }> => {
    const response = await axiosInstance.post<{ token: string; user: User }>(
      '/auth/login',
      data
    );
    return response.data;
  },

  register: async (data: RegisterDTO): Promise<{ token: string; user: User }> => {
    const response = await axiosInstance.post<{ token: string; user: User }>(
      '/auth/register',
      data
    );
    return response.data;
  },

  logout: async (): Promise<void> => {
    await axiosInstance.post('/auth/logout');
  },

  getMe: async (): Promise<User> => {
    const response = await axiosInstance.get<User>('/auth/me');
    return response.data;
  },

  updateProfile: async (data: { name: string }): Promise<User> => {
    const response = await axiosInstance.patch<User>('/auth/me', data);
    return response.data;
  },

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ message: string }> => {
    const response = await axiosInstance.post<{ message: string }>(
      '/auth/change-password',
      data
    );
    return response.data;
  },

  // Password reset (token flow)
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const response = await axiosInstance.post<{ message: string }>(
      '/password/forgot',
      { email }
    );
    return response.data;
  },

  verifyResetToken: async (
    token: string
  ): Promise<{ message: string; email: string }> => {
    const response = await axiosInstance.get<{ message: string; email: string }>(
      `/password/verify/${encodeURIComponent(token)}`
    );
    return response.data;
  },

  resetPassword: async (data: {
    token: string;
    password: string;
  }): Promise<{ message: string }> => {
    const response = await axiosInstance.post<{ message: string }>(
      '/password/reset',
      data
    );
    return response.data;
  },

  // Admin User Management
  getPaginated: async (
    params?: Record<string, unknown>
  ): Promise<{
    data: User[];
    pagination: { total: number; page: number; limit: number; pages: number };
  }> => {
    const response = await axiosInstance.get('/users', { params });
    const list = Array.isArray(response.data)
      ? response.data
      : response.data?.data || [];
    const pagination = response.data?.pagination || {
      total: list.length,
      page: Number(params?.page) || 1,
      limit: Number(params?.limit) || 10,
      pages: 1,
    };
    return { data: list, pagination };
  },

  getAll: async (params?: Record<string, unknown>): Promise<User[]> => {
    const res = await userService.getPaginated(params);
    return res.data;
  },

  getById: async (id: string): Promise<User> => {
    const response = await axiosInstance.get<User>(`/users/${id}`);
    return response.data;
  },

  create: async (data: CreateUserDTO): Promise<User> => {
    const response = await axiosInstance.post<User>('/users', data);
    return response.data;
  },

  update: async (id: string, data: UpdateUserDTO): Promise<User> => {
    const response = await axiosInstance.put<User>(`/users/${id}`, data);
    return response.data;
  },

  updateStatus: async (id: string, status: UserStatus): Promise<User> => {
    const response = await axiosInstance.put<User>(`/users/${id}`, { status });
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/users/${id}`);
  },
};

export default userService;
