import React, { useEffect } from 'react';
import { Form, Input, InputNumber, Button, Select, TimePicker, message } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import classService from '../../../../services/classService';
import teacherService, { TeacherRecord } from '../../../../services/teacherService';
import type { CreateClassDTO } from '../../../../types/class';
import dayjs, { Dayjs } from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface ClassFormData {
  name: string;
  code: string;
  description?: string;
  teacherId?: string;
  schedule: {
    dayOfWeek: number;
    startTime: Dayjs;
    endTime: Dayjs;
  };
  semester: number;
  status: 'active' | 'inactive';
  maxStudents: number;
  academicYear: string;
  subject: string;
}

const ClassForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<ClassFormData>();

  const { data: teachers = [] } = useQuery({
    queryKey: ['teachers'],
    queryFn: () => teacherService.getAll(),
  });

  const { data: classData } = useQuery({
    queryKey: ['class', id],
    queryFn: () => (id ? classService.getById(id) : null),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!classData) return;
    const firstSlot = Array.isArray(classData.schedule)
      ? classData.schedule[0]
      : undefined;
    form.setFieldsValue({
      name: classData.name,
      code: classData.code,
      description: classData.description,
      teacherId: classData.teacher?.id,
      semester: classData.semester,
      status: classData.status === 'inactive' ? 'inactive' : 'active',
      maxStudents: classData.maxStudents,
      academicYear: classData.academicYear,
      subject: classData.subject,
      schedule: firstSlot
        ? {
            dayOfWeek: firstSlot.dayOfWeek,
            startTime: dayjs(firstSlot.startTime, 'HH:mm'),
            endTime: dayjs(firstSlot.endTime, 'HH:mm'),
          }
        : undefined,
    });
  }, [classData, form]);

  const toPayload = (values: ClassFormData): CreateClassDTO => ({
    name: values.name,
    code: values.code,
    description: values.description,
    teacherId: values.teacherId,
    subject: values.subject,
    academicYear: values.academicYear,
    semester: Number(values.semester),
    maxStudents: Number(values.maxStudents),
    status: values.status,
    schedule: values.schedule
      ? [
          {
            dayOfWeek: values.schedule.dayOfWeek,
            startTime: values.schedule.startTime.format('HH:mm'),
            endTime: values.schedule.endTime.format('HH:mm'),
          },
        ]
      : [],
  });

  const createMutation = useMutation({
    mutationFn: (values: ClassFormData) => classService.create(toPayload(values)),
    onSuccess: () => {
      message.success('Tạo lớp học thành công');
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      navigate('/classes');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Tạo lớp học thất bại');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (values: ClassFormData) => {
      if (!id) throw new Error('Thiếu ID lớp học');
      return classService.update(id, toPayload(values));
    },
    onSuccess: () => {
      message.success('Cập nhật lớp học thành công');
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      navigate('/classes');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Cập nhật lớp học thất bại');
    },
  });

  const onFinish = (values: ClassFormData) => {
    if (id) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">
        {id ? 'Chỉnh sửa lớp học' : 'Tạo lớp học mới'}
      </h1>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          status: 'active',
          maxStudents: 30,
          semester: 1,
          academicYear: '2025-2026',
        }}
      >
        <Form.Item
          name="name"
          label="Tên lớp"
          rules={[{ required: true, message: 'Vui lòng nhập tên lớp' }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="code"
          label="Mã lớp"
          rules={[{ required: true, message: 'Vui lòng nhập mã lớp' }]}
        >
          <Input />
        </Form.Item>

        <Form.Item name="description" label="Mô tả">
          <TextArea rows={3} />
        </Form.Item>

        <Form.Item
          name="subject"
          label="Môn học"
          rules={[{ required: true, message: 'Vui lòng nhập môn học' }]}
        >
          <Input />
        </Form.Item>

        <Form.Item name="teacherId" label="Giáo viên phụ trách">
          <Select allowClear placeholder="Chọn giáo viên (mặc định là bạn)">
            {teachers.map((teacher: TeacherRecord) => (
              <Option
                key={teacher.id}
                value={teacher.user?._id || teacher.id}
              >
                {teacher.name} ({teacher.email})
              </Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name={['schedule', 'dayOfWeek']}
          label="Thứ trong tuần"
          rules={[{ required: true, message: 'Vui lòng chọn thứ' }]}
        >
          <Select>
            <Option value={1}>Thứ 2</Option>
            <Option value={2}>Thứ 3</Option>
            <Option value={3}>Thứ 4</Option>
            <Option value={4}>Thứ 5</Option>
            <Option value={5}>Thứ 6</Option>
            <Option value={6}>Thứ 7</Option>
            <Option value={0}>Chủ nhật</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name={['schedule', 'startTime']}
          label="Giờ bắt đầu"
          rules={[{ required: true, message: 'Vui lòng chọn giờ bắt đầu' }]}
        >
          <TimePicker format="HH:mm" />
        </Form.Item>

        <Form.Item
          name={['schedule', 'endTime']}
          label="Giờ kết thúc"
          rules={[{ required: true, message: 'Vui lòng chọn giờ kết thúc' }]}
        >
          <TimePicker format="HH:mm" />
        </Form.Item>

        <Form.Item
          name="semester"
          label="Học kỳ"
          rules={[{ required: true, message: 'Vui lòng chọn học kỳ' }]}
        >
          <Select>
            <Option value={1}>Học kỳ 1</Option>
            <Option value={2}>Học kỳ 2</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="academicYear"
          label="Năm học"
          rules={[{ required: true, message: 'Vui lòng nhập năm học' }]}
        >
          <Input placeholder="2025-2026" />
        </Form.Item>

        <Form.Item
          name="maxStudents"
          label="Sĩ số tối đa"
          rules={[{ required: true, message: 'Vui lòng nhập sĩ số tối đa' }]}
        >
          <InputNumber min={1} max={200} className="w-full" />
        </Form.Item>

        <Form.Item
          name="status"
          label="Trạng thái"
          rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
        >
          <Select>
            <Option value="active">Hoạt động</Option>
            <Option value="inactive">Ngừng hoạt động</Option>
          </Select>
        </Form.Item>

        <Form.Item>
          <div className="flex justify-end space-x-4">
            <Button onClick={() => navigate('/classes')}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {id ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </div>
        </Form.Item>
      </Form>
    </div>
  );
};

export default ClassForm;
