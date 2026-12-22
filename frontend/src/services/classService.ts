import axiosInstance from './axiosInstance';
import type {
  Class,
  CreateClassDTO,
  UpdateClassDTO,
  ClassFilters,
} from '../types/class';
import type { Student } from '../types/student';

export interface ClassStatsResponse {
  totalStudents: number;
  averageScore: number;
  attendanceRate: number;
}

const transformClass = (data: any): Class => {
  if (!data) return data;
  return {
    ...data,
    id: data.id || data._id,
    teacher: data.teacher
      ? {
          ...data.teacher,
          id: data.teacher.id || data.teacher._id,
        }
      : undefined,
  };
};

const classService = {
  getPaginated: async (
    filters?: ClassFilters & { page?: number; limit?: number; search?: string }
  ): Promise<{
    data: Class[];
    pagination: { total: number; page: number; limit: number; pages: number };
  }> => {
    const response = await axiosInstance.get('/classes', { params: filters });
    const list = Array.isArray(response.data)
      ? response.data
      : response.data?.data || [];
    const pagination = response.data?.pagination || {
      total: list.length,
      page: filters?.page || 1,
      limit: filters?.limit || 10,
      pages: 1,
    };
    return { data: list.map(transformClass), pagination };
  },

  getAll: async (filters?: ClassFilters): Promise<Class[]> => {
    const res = await classService.getPaginated(filters);
    return res.data;
  },

  getById: async (id: string): Promise<Class> => {
    const response = await axiosInstance.get(`/classes/${id}`);
    return transformClass(response.data);
  },

  create: async (data: CreateClassDTO): Promise<Class> => {
    const response = await axiosInstance.post('/classes', data);
    return transformClass(response.data);
  },

  update: async (id: string, data: UpdateClassDTO): Promise<Class> => {
    const response = await axiosInstance.put(`/classes/${id}`, data);
    return transformClass(response.data);
  },

  delete: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/classes/${id}`);
  },

  getStudents: async (classId: string): Promise<Student[]> => {
    const response = await axiosInstance.get(`/classes/${classId}/students`);
    const list = Array.isArray(response.data) ? response.data : response.data?.data || [];
    return list.map((s: any) => ({ ...s, id: s.id || s._id }));
  },

  getStatistics: async (classId: string): Promise<ClassStatsResponse> => {
    const response = await axiosInstance.get<ClassStatsResponse>(
      `/classes/${classId}/stats`
    );
    return response.data;
  },

  addStudent: async (classId: string, studentId: string): Promise<void> => {
    await axiosInstance.post(`/classes/${classId}/students`, { studentId });
  },

  removeStudent: async (classId: string, studentId: string): Promise<void> => {
    await axiosInstance.delete(`/classes/${classId}/students/${studentId}`);
  },
};

export default classService;
