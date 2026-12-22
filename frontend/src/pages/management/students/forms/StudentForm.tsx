import React, { useEffect } from 'react';
import { Form, Input, Button, Select, DatePicker, message } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import studentService from '../../../../services/studentService';
import type { CreateStudentDTO, UpdateStudentDTO } from '../../../../types/student';
import dayjs, { Dayjs } from 'dayjs';

const { Option } = Select;

interface StudentFormValues {
  name: string;
  email: string;
  mssv: string;
  class: string;
  phone?: string;
  dob: Dayjs;
  address?: string;
  status: 'active' | 'inactive' | 'graduated';
  accountPassword?: string;
}

const StudentForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<StudentFormValues>();

  const { data: student } = useQuery({
    queryKey: ['student', id],
    queryFn: () => (id ? studentService.getById(id) : null),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!student) return;
    form.setFieldsValue({
      name: student.name,
      email: student.email,
      mssv: student.mssv,
      class: student.class || '',
      phone: student.phone,
      address: student.address,
      status: student.status as StudentFormValues['status'],
      dob: student.dateOfBirth ? dayjs(student.dateOfBirth) : undefined,
    });
  }, [student, form]);

  const toPayload = (values: StudentFormValues): CreateStudentDTO => ({
    name: values.name,
    email: values.email,
    mssv: values.mssv,
    class: values.class,
    phone: values.phone || '',
    address: values.address || '',
    dob: values.dob.format('YYYY-MM-DD'),
    gender: 'other',
    ...(values.accountPassword ? { accountPassword: values.accountPassword } : {}),
  });

  const createMutation = useMutation({
    mutationFn: (values: StudentFormValues) =>
      studentService.create(toPayload(values)),
    onSuccess: () => {
      message.success('Thêm sinh viên thành công');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      navigate('/students');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Thêm sinh viên thất bại');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (values: StudentFormValues) => {
      if (!id) throw new Error('Thiếu ID sinh viên');
      const payload: UpdateStudentDTO & { status?: string } = {
        ...toPayload(values),
        status: values.status,
      };
      return studentService.update(id, payload);
    },
    onSuccess: () => {
      message.success('Cập nhật sinh viên thành công');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      navigate('/students');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Cập nhật sinh viên thất bại');
    },
  });

  const onFinish = (values: StudentFormValues) => {
    if (id) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">
        {id ? 'Chỉnh sửa sinh viên' : 'Thêm sinh viên mới'}
      </h1>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{ status: 'active' }}
      >
        <Form.Item
          name="name"
          label="Họ và tên"
          rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="mssv"
          label="MSSV"
          rules={[{ required: true, message: 'Vui lòng nhập MSSV' }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, message: 'Vui lòng nhập email' },
            { type: 'email', message: 'Email không hợp lệ' },
          ]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="class"
          label="Lớp"
          rules={[{ required: true, message: 'Vui lòng nhập lớp' }]}
        >
          <Input placeholder="VD: 10A1" />
        </Form.Item>

        <Form.Item
          name="dob"
          label="Ngày sinh"
          rules={[{ required: true, message: 'Vui lòng chọn ngày sinh' }]}
        >
          <DatePicker format="YYYY-MM-DD" className="w-full" />
        </Form.Item>

        <Form.Item
          name="phone"
          label="Số điện thoại"
          rules={[
            { pattern: /^[0-9]{10}$/, message: 'Số điện thoại phải gồm 10 chữ số' },
          ]}
        >
          <Input />
        </Form.Item>

        <Form.Item name="address" label="Địa chỉ">
          <Input.TextArea rows={3} />
        </Form.Item>

        <Form.Item name="status" label="Trạng thái">
          <Select>
            <Option value="active">Đang học</Option>
            <Option value="inactive">Tạm nghỉ</Option>
            <Option value="graduated">Đã tốt nghiệp</Option>
          </Select>
        </Form.Item>

        {!id && (
          <Form.Item
            name="accountPassword"
            label="Mật khẩu tài khoản Student Portal (tùy chọn)"
            rules={[
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Để trống nếu chưa cấp tài khoản ngay" />
          </Form.Item>
        )}

        <Form.Item>
          <div className="flex justify-end space-x-4">
            <Button onClick={() => navigate('/students')}>Hủy</Button>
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

export default StudentForm;
