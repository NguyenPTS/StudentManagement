import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Input, Button, message } from "antd";
import {
  UserOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  BookOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import userService from "../../services/userService";
import { useAuth } from "../../context/AuthContext";

const ROLE_HIGHLIGHTS = [
  {
    icon: <SafetyCertificateOutlined />,
    title: "Quản trị viên",
    desc: "Điều phối người dùng, giáo viên, lớp học và theo dõi chỉ số toàn trường.",
  },
  {
    icon: <BookOutlined />,
    title: "Giảng viên",
    desc: "Ghi danh kiểm soát trùng lịch, điểm danh theo buổi và chấm điểm trọng số.",
  },
  {
    icon: <TeamOutlined />,
    title: "Sinh viên",
    desc: "Tra cứu thời khóa biểu tuần, bảng điểm GPA và cảnh báo chuyên cần cá nhân.",
  },
];

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      setLoading(true);
      const response = await userService.login(values);
      login(response.user);
      navigate(response.user.role === "student" ? "/portal" : "/dashboard", {
        replace: true,
      });
    } catch (error: any) {
      message.error(
        error.response?.data?.message || "Đăng nhập thất bại. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-700 via-indigo-600 to-slate-900 text-white">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-lg">
            EF
          </span>
          <span className="text-xl font-bold tracking-tight">EduFlow</span>
        </div>

        <div className="max-w-lg space-y-6">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-white mb-3">
              Nền tảng quản lý đào tạo tinh gọn &amp; minh bạch
            </h1>
            <p className="text-indigo-100 text-base leading-relaxed">
              Kết nối Quản trị viên, Giảng viên và Sinh viên trên cùng một hệ thống
              thời khóa biểu, điểm danh và bảng điểm thời gian thực.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {ROLE_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 p-4"
              >
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center text-lg shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="font-semibold text-white">{item.title}</div>
                  <div className="text-xs text-indigo-100/90 mt-0.5">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-indigo-200/70">
          EduFlow · Student Management System
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-10">
          <div className="flex items-center gap-2 mb-6 lg:hidden">
            <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
              EF
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              EduFlow
            </span>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
              Đăng nhập hệ thống
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 m-0">
              Nhập email và mật khẩu để truy cập không gian làm việc của bạn.
            </p>
          </div>

          <Form
            name="login"
            onFinish={onFinish}
            layout="vertical"
            size="large"
            requiredMark={false}
          >
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: "Vui lòng nhập email!" },
                { type: "email", message: "Email không hợp lệ!" },
              ]}
            >
              <Input prefix={<UserOutlined />} placeholder="name@example.com" />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[{ required: true, message: "Vui lòng nhập mật khẩu!" }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Nhập mật khẩu"
              />
            </Form.Item>

            <div className="flex justify-end mb-5">
              <Link
                to="/reset-password"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                Quên mật khẩu?
              </Link>
            </div>

            <Form.Item className="mb-4">
              <Button
                type="primary"
                htmlType="submit"
                className="w-full font-semibold"
                loading={loading}
              >
                Đăng nhập
              </Button>
            </Form.Item>
          </Form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 m-0">
            Chưa có tài khoản giảng viên?{" "}
            <Link
              to="/register"
              className="font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
