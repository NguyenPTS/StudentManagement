import axiosInstance from './axiosInstance';

export interface TeacherUserRef {
  _id: string;
  name: string;
  email: string;
}

export interface TeacherRecord {
  id: string;
  _id: string;
  user?: TeacherUserRef;
  name: string;
  email: string;
  specialization: string[];
  qualifications: string[];
  experience: number;
  subjects: string[];
  bio?: string;
  contactNumber?: string;
  address?: string;
  status: 'active' | 'inactive' | 'blocked';
  rating: number;
  totalRatings: number;
  classes?: { _id: string; name: string; code: string }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTeacherPayload {
  user: {
    name: string;
    email: string;
    password: string;
  };
  specialization: string[];
  qualifications: string[];
  experience: number;
  subjects: string[];
  bio?: string;
  contactNumber?: string;
  address?: string;
  status?: 'active' | 'inactive' | 'blocked';
}

export type UpdateTeacherPayload = Partial<Omit<CreateTeacherPayload, 'user'>>;

const normalizeTeacher = (raw: any): TeacherRecord => {
  const userObj = typeof raw.user === 'object' && raw.user !== null ? raw.user : undefined;
  return {
    ...raw,
    id: raw.id || raw._id,
    _id: raw._id || raw.id,
    user: userObj,
    name: userObj?.name || raw.name || '',
    email: userObj?.email || raw.email || '',
    specialization: Array.isArray(raw.specialization) ? raw.specialization : [],
    qualifications: Array.isArray(raw.qualifications) ? raw.qualifications : [],
    subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
    experience: typeof raw.experience === 'number' ? raw.experience : 0,
    rating: typeof raw.rating === 'number' ? raw.rating : 0,
    totalRatings: typeof raw.totalRatings === 'number' ? raw.totalRatings : 0,
  };
};

const teacherService = {
  getPaginated: async (
    params?: Record<string, unknown>
  ): Promise<{
    data: TeacherRecord[];
    pagination: { total: number; page: number; limit: number; pages: number };
  }> => {
    const response = await axiosInstance.get('/teachers', { params });
    const list = Array.isArray(response.data)
      ? response.data
      : response.data?.data || response.data?.teachers || [];
    const pagination = response.data?.pagination || {
      total: list.length,
      page: Number(params?.page) || 1,
      limit: Number(params?.limit) || 10,
      pages: 1,
    };
    return { data: list.map(normalizeTeacher), pagination };
  },

  getAll: async (params?: Record<string, unknown>): Promise<TeacherRecord[]> => {
    const res = await teacherService.getPaginated(params);
    return res.data;
  },

  getById: async (id: string): Promise<TeacherRecord> => {
    const response = await axiosInstance.get(`/teachers/${id}`);
    return normalizeTeacher(response.data);
  },

  create: async (data: CreateTeacherPayload): Promise<TeacherRecord> => {
    const response = await axiosInstance.post('/teachers', data);
    return normalizeTeacher(response.data);
  },

  update: async (id: string, data: UpdateTeacherPayload): Promise<TeacherRecord> => {
    const response = await axiosInstance.put(`/teachers/${id}`, data);
    return normalizeTeacher(response.data);
  },

  delete: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/teachers/${id}`);
  },
};

export default teacherService;
