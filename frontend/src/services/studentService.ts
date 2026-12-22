import axiosInstance from './axiosInstance';
import type {
  Student,
  CreateStudentDTO,
  UpdateStudentDTO,
  StudentQueryParams,
} from '../types/student';

export type { Student, CreateStudentDTO, UpdateStudentDTO, StudentQueryParams };

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

const normalizeStudent = (raw: any): Student => ({
  ...raw,
  id: raw.id || raw._id,
  dateOfBirth: raw.dateOfBirth || raw.dob || '',
});

const studentService = {
  getPaginated: async (
    params?: StudentQueryParams
  ): Promise<{ data: Student[]; pagination: PaginationMeta }> => {
    const response = await axiosInstance.get('/students', { params });
    const list = Array.isArray(response.data)
      ? response.data
      : response.data?.data || [];
    const pagination: PaginationMeta = response.data?.pagination || {
      total: list.length,
      page: params?.page || 1,
      limit: params?.limit || 10,
      pages: 1,
    };
    return { data: list.map(normalizeStudent), pagination };
  },

  getAll: async (params?: StudentQueryParams): Promise<Student[]> => {
    const res = await studentService.getPaginated(params);
    return res.data;
  },

  getById: async (id: string): Promise<Student> => {
    const response = await axiosInstance.get(`/students/${id}`);
    return normalizeStudent(response.data);
  },

  create: async (data: CreateStudentDTO): Promise<Student> => {
    const response = await axiosInstance.post('/students', data);
    return normalizeStudent(response.data);
  },

  update: async (id: string, data: UpdateStudentDTO): Promise<Student> => {
    const response = await axiosInstance.put(`/students/${id}`, data);
    return normalizeStudent(response.data);
  },

  delete: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/students/${id}`);
  },

  provisionAccount: async (
    id: string,
    password: string
  ): Promise<{
    student: Student;
    account: { _id: string; email: string; role: string };
  }> => {
    const response = await axiosInstance.post(`/students/${id}/account`, {
      password,
    });
    return {
      ...response.data,
      student: normalizeStudent(response.data.student),
    };
  },
};

export default studentService;
