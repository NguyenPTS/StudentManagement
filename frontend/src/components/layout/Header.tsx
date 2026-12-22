import React from 'react';
import {
  Layout,
  Button,
  Avatar,
  Dropdown,
  Breadcrumb,
  Badge,
  Popover,
  List,
  Tag,
  Empty,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  UserOutlined,
  LogoutOutlined,
  MenuOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SunOutlined,
  MoonOutlined,
  BellOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Theme } from '../../context/ThemeContext';
import dashboardService, { DashboardAlert } from '../../services/dashboardService';
import studentPortalService from '../../services/studentPortalService';

interface HeaderProps {
  onToggleTheme: () => void;
  theme: Theme;
  onToggleMobileMenu: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

const { Header: AntHeader } = Layout;

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Tổng quan',
  students: 'Sinh viên',
  classes: 'Lớp học',
  teachers: 'Giáo viên',
  grades: 'Bảng điểm',
  users: 'Người dùng',
  portal: 'Cổng Sinh viên',
  'my-schedule': 'Thời khóa biểu',
  'my-grades': 'Bảng điểm cá nhân',
  'my-attendance': 'Chuyên cần',
  profile: 'Hồ sơ cá nhân',
  create: 'Tạo mới',
  edit: 'Chỉnh sửa',
  attendance: 'Điểm danh',
};

const ROLE_BADGE: Record<string, { color: string; label: string }> = {
  admin: { color: 'geekblue', label: 'Admin' },
  teacher: { color: 'purple', label: 'Giáo viên' },
  student: { color: 'cyan', label: 'Sinh viên' },
};

const Header: React.FC<HeaderProps> = ({
  onToggleTheme,
  theme,
  onToggleMobileMenu,
  sidebarCollapsed,
  onToggleSidebar,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isStaff = user?.role === 'admin' || user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const { data: staffOverview } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => dashboardService.getOverview(),
    enabled: isStaff,
    staleTime: 60_000,
  });

  const { data: studentSummary } = useQuery({
    queryKey: ['student-portal', 'summary'],
    queryFn: () => studentPortalService.getSummary(),
    enabled: isStudent,
    staleTime: 60_000,
  });

  const alerts: DashboardAlert[] = isStaff
    ? staffOverview?.alerts || []
    : (studentSummary?.warningClasses || []).map((cls) => ({
        id: `student-warn-${cls.classId}`,
        type: 'absence_warning',
        severity: 'error',
        title: `Cảnh báo chuyên cần: ${cls.code}`,
        description: `Bạn đã vắng không phép ${cls.absentRate.toFixed(1)}% ở lớp ${cls.name}.`,
        link: '/my-attendance',
      }));

  const segments = location.pathname.split('/').filter(Boolean);
  const breadcrumbItems = segments
    .filter((seg) => !/^[a-fA-F0-9]{24}$/.test(seg))
    .map((seg, idx, arr) => {
      const label = ROUTE_LABELS[seg] || seg;
      const isLast = idx === arr.length - 1;
      return {
        title: isLast ? (
          <span className="font-medium text-slate-800 dark:text-slate-100">
            {label}
          </span>
        ) : (
          <Link to={`/${seg}`}>{label}</Link>
        ),
      };
    });

  const initials = (user?.name || 'U')
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const roleMeta = user?.role ? ROLE_BADGE[user.role] : undefined;

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to="/profile">Hồ sơ cá nhân</Link>,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: 'Đăng xuất',
      onClick: () => {
        void logout();
      },
    },
  ];

  const notificationContent = (
    <div className="w-80">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-700">
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          Cảnh báo &amp; Thông báo
        </span>
        <Tag color={alerts.length > 0 ? 'error' : 'default'}>
          {alerts.length} mục
        </Tag>
      </div>
      {alerts.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Không có cảnh báo nào"
        />
      ) : (
        <List
          size="small"
          dataSource={alerts}
          renderItem={(item) => (
            <List.Item
              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 rounded px-2 transition-colors"
              onClick={() => navigate(item.link)}
            >
              <List.Item.Meta
                avatar={
                  item.severity === 'error' ? (
                    <WarningOutlined className="text-red-500 text-base mt-1" />
                  ) : (
                    <ExclamationCircleOutlined className="text-amber-500 text-base mt-1" />
                  )
                }
                title={
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {item.title}
                  </span>
                }
                description={
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {item.description}
                  </span>
                }
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );

  return (
    <AntHeader className="fixed top-0 left-0 right-0 z-40 px-4 h-16 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="text"
          icon={<MenuOutlined />}
          onClick={onToggleMobileMenu}
          className="md:hidden dark:text-slate-100"
          aria-label="Mở menu điều hướng"
        />
        <Button
          type="text"
          icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={onToggleSidebar}
          className="hidden md:inline-flex items-center justify-center dark:text-slate-100"
          aria-label="Thu gọn hoặc mở rộng thanh bên"
        />

        <Link
          to={isStudent ? '/portal' : '/dashboard'}
          className="flex items-center gap-2 shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
            EF
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white hidden sm:inline">
            EduFlow
          </span>
        </Link>

        {breadcrumbItems.length > 0 && (
          <div className="hidden lg:flex items-center pl-3 ml-1 border-l border-slate-200 dark:border-slate-700">
            <Breadcrumb items={breadcrumbItems} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Popover
          content={notificationContent}
          trigger="click"
          placement="bottomRight"
        >
          <Button
            type="text"
            aria-label="Xem thông báo cảnh báo"
            className="flex items-center justify-center dark:text-slate-100"
            icon={
              <Badge count={alerts.length} size="small" overflowCount={9}>
                <BellOutlined className="text-lg text-slate-700 dark:text-slate-200" />
              </Badge>
            }
          />
        </Popover>

        <Button
          type="text"
          icon={theme === 'dark' ? <SunOutlined /> : <MoonOutlined />}
          onClick={onToggleTheme}
          className="dark:text-slate-100"
          aria-label="Đổi giao diện sáng tối"
        />

        {user && (
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <div className="flex items-center gap-2.5 cursor-pointer pl-2 py-1 pr-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Avatar
                style={{
                  backgroundColor: '#4F46E5',
                  fontWeight: 600,
                }}
              >
                {initials}
              </Avatar>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {user.name}
                </span>
                {roleMeta && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {roleMeta.label}
                  </span>
                )}
              </div>
              {roleMeta && (
                <Tag
                  color={roleMeta.color}
                  className="hidden md:inline-flex m-0 text-xs"
                >
                  {roleMeta.label}
                </Tag>
              )}
            </div>
          </Dropdown>
        )}
      </div>
    </AntHeader>
  );
};

export default Header;
