import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Form, Input, Button, Card, Alert, message } from 'antd';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import userService from '../../services/userService';

const ResetPassword: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(Boolean(token));
  const [tokenValid, setTokenValid] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const verify = async () => {
      try {
        await userService.verifyResetToken(token);
        if (active) setTokenValid(true);
      } catch {
        if (active) setTokenValid(false);
      } finally {
        if (active) setVerifying(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  const handleRequestReset = async (values: { email: string }) => {
    try {
      setLoading(true);
      await userService.forgotPassword(values.email);
      setEmailSent(true);
      message.success('Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi.');
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể gửi yêu cầu đặt lại mật khẩu'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (values: { password: string }) => {
    if (!token) return;
    try {
      setLoading(true);
      await userService.resetPassword({ token, password: values.password });
      message.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập.');
      navigate('/login');
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Token không hợp lệ hoặc đã hết hạn'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card
        title={token ? 'Đặt lại mật khẩu mới' : 'Quên mật khẩu'}
        className="w-full max-w-md shadow-md"
        loading={verifying}
      >
        {!token ? (
          emailSent ? (
            <Alert
              type="success"
              showIcon
              message="Đã gửi hướng dẫn đặt lại mật khẩu"
              description="Vui lòng kiểm tra hộp thư và nhấp vào liên kết để tạo mật khẩu mới."
            />
          ) : (
            <Form layout="vertical" onFinish={handleRequestReset}>
              <Form.Item
                name="email"
                label="Email tài khoản"
                rules={[
                  { required: true, message: 'Vui lòng nhập email' },
                  { type: 'email', message: 'Email không hợp lệ' },
                ]}
              >
                <Input prefix={<MailOutlined />} placeholder="you@example.com" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block>
                Gửi liên kết đặt lại mật khẩu
              </Button>
            </Form>
          )
        ) : !tokenValid ? (
          <Alert
            type="error"
            showIcon
            message="Liên kết không hợp lệ hoặc đã hết hạn"
            description="Vui lòng yêu cầu gửi lại email đặt lại mật khẩu."
          />
        ) : (
          <Form layout="vertical" onFinish={handleConfirmReset}>
            <Form.Item
              name="password"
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
              dependencies={['password']}
              rules={[
                { required: true, message: 'Vui lòng xác nhận mật khẩu' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                  },
                }),
              ]}
            >
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>

            <Button type="primary" htmlType="submit" loading={loading} block>
              Cập nhật mật khẩu
            </Button>
          </Form>
        )}

        <div className="text-center mt-4">
          <Link to="/login" className="text-blue-600 hover:text-blue-800">
            Quay lại đăng nhập
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default ResetPassword;
