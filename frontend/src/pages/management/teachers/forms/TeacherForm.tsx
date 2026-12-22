import React, { useEffect } from 'react';
import { Form, Input, InputNumber, Button, Select, Card, message } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import teacherService, {
  CreateTeacherPayload,
  UpdateTeacherPayload,
} from '../../../../services/teacherService';

const TeacherForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();

  const { data: teacher, isLoading } = useQuery({
    queryKey: ['teacher', id],
    queryFn: () => (id ? teacherService.getById(id) : null),
    enabled: isEdit,
  });

  useEffect(() => {
    if (teacher) {
      form.setFieldsValue({
        name: teacher.name,
        email: teacher.email,
        specialization: teacher.specialization,
        qualifications: teacher.qualifications,
        subjects: teacher.subjects,
        experience: teacher.experience,
        contactNumber: teacher.contactNumber,
        address: teacher.address,
        status: teacher.status,
      });
    }
  }, [teacher, form]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateTeacherPayload) => teacherService.create(payload),
    onSuccess: () => {
      message.success('Tạo giáo viên thành công');
      queryClient.invalidateQueries({ queryKey: ['teachers'] });
      navigate('/teachers');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Tạo giáo viên thất bại');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateTeacherPayload) => {
      if (!id) throw new Error('Thiếu ID giáo viên');
      return teacherService.update(id, payload);
    },
    onSuccess: () => {
      message.success('Cập nhật giáo viên thành công');
      queryClient.invalidateQueries({ queryKey: ['teachers'] });
      navigate('/teachers');
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Cập nhật giáo viên thất bại');
    },
  });

  const onFinish = (values: any) => {
    const profileFields: UpdateTeacherPayload = {
      specialization: values.specialization || [],
      qualifications: values.qualifications || [],
      subjects: values.subjects || [],
      experience: Number(values.experience) || 0,
      contactNumber: values.contactNumber,
      address: values.address,
      status: values.status || 'active',
    };

    if (isEdit) {
      updateMutation.mutate(profileFields);
    } else {
      createMutation.mutate({
        user: {
          name: values.name,
          email: values.email,
          password: values.password,
        },
        ...profileFields,
        specialization: profileFields.specialization || [],
        qualifications: profileFields.qualifications || [],
        subjects: profileFields.subjects || [],
        experience: profileFields.experience || 0,
      });
    }
  };

  return (
    <Card
      title={isEdit ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới'}
      loading={isEdit && isLoading}
      className="max-w-2xl mx-auto"
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{ status: 'active', experience: 0 }}
      >
        <Form.Item
          name="name"
          label="Họ tên"
          rules={[{ required: !isEdit, message: 'Vui lòng nhập họ tên' }]}
        >
          <Input disabled={isEdit} />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: !isEdit, message: 'Vui lòng nhập email' },
            { type: 'email', message: 'Email không hợp lệ' },
          ]}
        >
          <Input disabled={isEdit} />
        </Form.Item>

        {!isEdit && (
          <Form.Item
            name="password"
            label="Mật khẩu khởi tạo"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password />
          </Form.Item>
        )}

        <Form.Item name="specialization" label="Chuyên môn">
          <Select mode="tags" placeholder="Nhập và nhấn Enter" />
        </Form.Item>

        <Form.Item name="qualifications" label="Bằng cấp">
          <Select mode="tags" placeholder="Nhập và nhấn Enter" />
        </Form.Item>

        <Form.Item name="subjects" label="Môn giảng dạy">
          <Select mode="tags" placeholder="Nhập và nhấn Enter" />
        </Form.Item>

        <Form.Item name="experience" label="Số năm kinh nghiệm">
          <InputNumber min={0} max={60} className="w-full" />
        </Form.Item>

        <Form.Item name="contactNumber" label="Số điện thoại">
          <Input />
        </Form.Item>

        <Form.Item name="address" label="Địa chỉ">
          <Input />
        </Form.Item>

        <Form.Item name="status" label="Trạng thái">
          <Select
            options={[
              { value: 'active', label: 'Hoạt động' },
              { value: 'inactive', label: 'Ngừng hoạt động' },
              { value: 'blocked', label: 'Bị khóa' },
            ]}
          />
        </Form.Item>

        <div className="flex gap-2">
          <Button
            type="primary"
            htmlType="submit"
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {isEdit ? 'Cập nhật' : 'Tạo mới'}
          </Button>
          <Button onClick={() => navigate('/teachers')}>Hủy</Button>
        </div>
      </Form>
    </Card>
  );
};

export default TeacherForm;
