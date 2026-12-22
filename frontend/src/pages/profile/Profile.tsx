import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, Tabs, Avatar, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/userService';

const Profile: React.FC = () => {
  const { user, login } = useAuth();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        name: user.name,
        email: user.email,
      });
    }
  }, [user, profileForm]);

  const handleUpdateProfile = async (values: { name: string }) => {
    try {
      setLoading(true);
      const updatedUser = await userService.updateProfile({ name: values.name });
      login(updatedUser);
      message.success('Cập nhật hồ sơ thành công');
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (values: {
    currentPassword: string;
    newPassword: string;
  }) => {
    try {
      setLoading(true);
      await userService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success('Đổi mật khẩu thành công');
      passwordForm.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <div className="text-center mb-6">
          <Avatar size={80} icon={<UserOutlined />} />
          <h1 className="text-2xl font-bold mt-3">{user?.name}</h1>
          <p className="text-gray-500">{user?.email}</p>
          <p className="text-gray-500">
            Vai trò:{' '}
            {user?.role === 'admin'
              ? 'Quản trị viên'
              : user?.role === 'teacher'
              ? 'Giáo viên'
              : 'Sinh viên'}
          </p>
        </div>

        <Tabs
          defaultActiveKey="profile"
          items={[
            {
              key: 'profile',
              label: 'Thông tin cá nhân',
              children: (
                <Form
                  form={profileForm}
                  layout="vertical"
                  onFinish={handleUpdateProfile}
                >
                  <Form.Item
                    name="name"
                    label="Họ và tên"
                    rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
                  >
                    <Input prefix={<UserOutlined />} />
                  </Form.Item>

                  <Form.Item name="email" label="Email">
                    <Input disabled />
                  </Form.Item>

                  <Button type="primary" htmlType="submit" loading={loading} block>
                    Lưu thay đổi
                  </Button>
                </Form>
              ),
            },
            {
              key: 'password',
              label: 'Đổi mật khẩu',
              children: (
                <Form
                  form={passwordForm}
                  layout="vertical"
                  onFinish={handleChangePassword}
                >
                  <Form.Item
                    name="currentPassword"
                    label="Mật khẩu hiện tại"
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu hiện tại' },
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} />
                  </Form.Item>

                  <Form.Item
                    name="newPassword"
                    label="Mật khẩu mới"
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                      { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} />
                  </Form.Item>

                  <Form.Item
                    name="confirmPassword"
                    label="Xác nhận mật khẩu mới"
                    dependencies={['newPassword']}
                    rules={[
                      { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('newPassword') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('Mật khẩu không khớp'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} />
                  </Form.Item>

                  <Button type="primary" htmlType="submit" loading={loading} block>
                    Đổi mật khẩu
                  </Button>
                </Form>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default Profile;
