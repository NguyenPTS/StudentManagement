import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Input, Button, message } from "antd";
import { UserOutlined, LockOutlined, MailOutlined } from "@ant-design/icons";
import userService from "../../services/userService";

const Register = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const onFinish = async (values: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    try {
      setLoading(true);
      await userService.register({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      message.success("Đăng ký tài khoản giảng viên thành công!");
      navigate("/login");
    } catch (error: any) {
      message.error(
        error.response?.data?.message || "Đăng ký thất bại. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-700 via-indigo-600 to-slate-900 text-white">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-lg">
            EF
          </span>
          <span className="text-xl font-bold tracking-tight">EduFlow</span>
        </div>

        <div className="max-w-md space-y-4">
          <h1 className="text-4xl font-bold leading-tight text-white">
            Bắt đầu quản lý lớp học chỉ trong vài phút
          </h1>
          <p className="text-indigo-100 text-base leading-relaxed">
            Đăng ký tài khoản giảng viên để tạo lớp học phần, điểm danh sinh viên
            theo buổi và quản lý bảng điểm trực quan.
          </p>
        </div>

        <div className="text-xs text-indigo-200/70">
          EduFlow · Student Management System
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-10">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
              Đăng ký tài khoản giảng viên
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 m-0">
              Tài khoản sinh viên sẽ được cấp trực tiếp bởi Quản trị viên hoặc
              Giảng viên.
            </p>
          </div>

          <Form
            form={form}
            name="register"
            onFinish={onFinish}
            layout="vertical"
            size="large"
            requiredMark={false}
          >
            <Form.Item
              name="name"
              label="Họ và tên"
              rules={[{ required: true, message: "Vui lòng nhập họ tên" }]}
            >
              <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" />
            </Form.Item>

            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: "Vui lòng nhập email" },
                { type: "email", message: "Email không hợp lệ" },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="teacher@example.com" />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[
                { required: true, message: "Vui lòng nhập mật khẩu" },
                { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Tối thiểu 6 ký tự"
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Xác nhận mật khẩu"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Vui lòng xác nhận mật khẩu" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error("Mật khẩu không khớp"));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Nhập lại mật khẩu"
              />
            </Form.Item>

            <Form.Item className="mb-4">
              <Button
                type="primary"
                htmlType="submit"
                className="w-full font-semibold"
                loading={loading}
              >
                Tạo tài khoản
              </Button>
            </Form.Item>
          </Form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 m-0">
            Đã có tài khoản?{" "}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
