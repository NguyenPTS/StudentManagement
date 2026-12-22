import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  TeamOutlined,
  BookOutlined,
  BarChartOutlined,
  SolutionOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
} from '@ant-design/icons';

interface SidebarProps {
  role: 'admin' | 'teacher' | 'student';
  collapsed: boolean;
}

const Sidebar = ({ role, collapsed }: SidebarProps) => {
  const location = useLocation();
  const defaultKey = role === 'student' ? '/portal' : '/dashboard';
  const selectedKey =
    '/' + (location.pathname.split('/')[1] || defaultKey.slice(1));

  const staffItems: MenuProps['items'] = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: <Link to="/dashboard">Tổng quan</Link>,
    },
    {
      key: '/students',
      icon: <UserOutlined />,
      label: <Link to="/students">Sinh viên</Link>,
    },
    {
      key: '/classes',
      icon: <BookOutlined />,
      label: <Link to="/classes">Lớp học</Link>,
    },
    {
      key: '/grades',
      icon: <BarChartOutlined />,
      label: <Link to="/grades">Bảng điểm</Link>,
    },
    {
      key: '/teachers',
      icon: <SolutionOutlined />,
      label: <Link to="/teachers">Giáo viên</Link>,
    },
  ];

  const adminOnlyItems: MenuProps['items'] = [
    { type: 'divider' },
    {
      key: '/users',
      icon: <TeamOutlined />,
      label: <Link to="/users">Người dùng</Link>,
    },
  ];

  const studentItems: MenuProps['items'] = [
    {
      key: '/portal',
      icon: <DashboardOutlined />,
      label: <Link to="/portal">Tổng quan</Link>,
    },
    {
      key: '/my-schedule',
      icon: <CalendarOutlined />,
      label: <Link to="/my-schedule">Thời khóa biểu</Link>,
    },
    {
      key: '/my-grades',
      icon: <BarChartOutlined />,
      label: <Link to="/my-grades">Bảng điểm</Link>,
    },
    {
      key: '/my-attendance',
      icon: <CheckSquareOutlined />,
      label: <Link to="/my-attendance">Chuyên cần</Link>,
    },
  ];

  const menuItems =
    role === 'student'
      ? studentItems
      : role === 'admin'
      ? [...staffItems, ...adminOnlyItems]
      : staffItems;

  const sectionLabel =
    role === 'admin'
      ? 'QUẢN TRỊ HỆ THỐNG'
      : role === 'teacher'
      ? 'GIẢNG DẠY & LỚP HỌC'
      : 'CỔNG SINH VIÊN';

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900">
      {!collapsed && (
        <div className="px-5 pt-5 pb-2">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
            {sectionLabel}
          </span>
        </div>
      )}
      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        inlineCollapsed={collapsed}
        className="border-r-0 flex-1 bg-transparent pt-1"
      />
    </div>
  );
};

export default Sidebar;
