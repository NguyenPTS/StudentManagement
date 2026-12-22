import React from 'react';
import {
  Card,
  Col,
  Row,
  Button,
  Space,
  List,
  Tag,
  Empty,
  Skeleton,
  Alert,
} from 'antd';
import {
  UserOutlined,
  BookOutlined,
  CheckSquareOutlined,
  BarChartOutlined,
  PlusOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Column, Pie } from '@ant-design/charts';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import dashboardService from '../../services/dashboardService';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => dashboardService.getOverview(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton.Input active block style={{ height: 112, borderRadius: 16 }} />
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4].map((i) => (
            <Col xs={24} sm={12} xl={6} key={i}>
              <Card className="app-card">
                <Skeleton active paragraph={{ rows: 1 }} />
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert
        type="error"
        showIcon
        message="Không thể tải dữ liệu tổng quan"
        description="Vui lòng kiểm tra kết nối máy chủ và thử lại."
      />
    );
  }

  const { kpis, gradeDistribution, classAttendance, alerts } = data;
  const nonZeroGrades = gradeDistribution.filter((g) => g.count > 0);

  const kpiCards = [
    {
      title: 'Tổng sinh viên',
      value: kpis.totalStudents,
      sub: `${kpis.activeStudents} đang theo học`,
      icon: <UserOutlined />,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
      onClick: () => navigate('/students'),
    },
    {
      title: 'Lớp học phần',
      value: kpis.totalClasses,
      sub: `${kpis.activeClasses} lớp đang mở · ${kpis.totalTeachers} GV`,
      icon: <BookOutlined />,
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400',
      onClick: () => navigate('/classes'),
    },
    {
      title: 'Chuyên cần toàn trường',
      value: `${kpis.overallAttendanceRate.toFixed(1)}%`,
      sub: 'Tỷ lệ có mặt + đi muộn',
      icon: <CheckSquareOutlined />,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
      onClick: () => navigate('/classes'),
    },
    {
      title: 'Điểm trung bình',
      value: kpis.averageGrade.toFixed(2),
      sub: 'Thang điểm 10 toàn hệ thống',
      icon: <BarChartOutlined />,
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
      onClick: () => navigate('/grades'),
    },
  ];

  const pieConfig = {
    data: nonZeroGrades,
    angleField: 'count',
    colorField: 'label',
    innerRadius: 0.62,
    height: 280,
    theme: isDark ? 'classicDark' : 'classic',
    legend: {
      color: {
        position: 'bottom' as const,
        layout: { justifyContent: 'center' },
      },
    },
    label: {
      text: 'count',
      style: { fontWeight: 600 },
    },
  };

  const columnConfig = {
    data: classAttendance,
    xField: 'code',
    yField: 'attendanceRate',
    height: 280,
    theme: isDark ? 'classicDark' : 'classic',
    style: {
      radiusTopLeft: 6,
      radiusTopRight: 6,
      fill: '#4F46E5',
      maxWidth: 44,
    },
    axis: {
      y: {
        title: 'Chuyên cần (%)',
      },
    },
    scale: {
      y: { domain: [0, 100] },
    },
  };

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 p-6 text-white shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-indigo-100 font-medium">
              {user?.role === 'admin' ? 'Bảng điều khiển Quản trị viên' : 'Bảng điều khiển Giảng viên'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1 mb-1 text-white">
              Xin chào, {user?.name || 'Bạn'}
            </h1>
            <p className="text-indigo-100 text-sm m-0">
              Theo dõi nhanh tình hình học tập, điểm số và chuyên cần trên toàn hệ thống.
            </p>
          </div>
          <Space wrap>
            <Button
              icon={<PlusOutlined />}
              onClick={() => navigate('/students/create')}
              className="bg-white/15 border-white/30 text-white hover:bg-white/25"
            >
              Thêm sinh viên
            </Button>
            <Button
              icon={<PlusOutlined />}
              onClick={() => navigate('/classes/create')}
              className="bg-white text-indigo-700 border-0 font-medium"
            >
              Tạo lớp học
            </Button>
          </Space>
        </div>
      </div>

      {/* KPI Row */}
      <Row gutter={[16, 16]}>
        {kpiCards.map((card) => (
          <Col xs={24} sm={12} xl={6} key={card.title}>
            <Card
              className="app-card kpi-card cursor-pointer h-full"
              onClick={card.onClick}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {card.title}
                  </div>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                    {card.value}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {card.sub}
                  </div>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 ${card.iconBg}`}
                >
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title="Tỷ lệ chuyên cần theo lớp (%)"
            className="app-card h-full"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/classes')}>
                Xem lớp học
              </Button>
            }
          >
            {classAttendance.length === 0 ? (
              <Empty description="Chưa có dữ liệu điểm danh lớp học" />
            ) : (
              <Column {...columnConfig} />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title="Phân bố xếp loại điểm"
            className="app-card h-full"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/grades')}>
                Quản lý điểm
              </Button>
            }
          >
            {nonZeroGrades.length === 0 ? (
              <Empty description="Chưa có dữ liệu điểm tổng kết" />
            ) : (
              <Pie {...pieConfig} />
            )}
          </Card>
        </Col>
      </Row>

      {/* Alerts Section */}
      <Card
        title="Cảnh báo cần chú ý"
        className="app-card"
        extra={
          <Tag color={alerts.length > 0 ? 'error' : 'success'}>
            {alerts.length > 0 ? `${alerts.length} cảnh báo` : 'Ổn định'}
          </Tag>
        }
      >
        {alerts.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có cảnh báo chuyên cần hay sĩ số nào"
          />
        ) : (
          <List
            dataSource={alerts}
            renderItem={(item) => (
              <List.Item
                className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg px-3 transition-colors"
                onClick={() => navigate(item.link)}
                actions={[
                  <Button key="go" type="link" size="small" icon={<RightOutlined />}>
                    Xử lý
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    item.severity === 'error' ? (
                      <WarningOutlined className="text-red-500 text-lg mt-1" />
                    ) : (
                      <ExclamationCircleOutlined className="text-amber-500 text-lg mt-1" />
                    )
                  }
                  title={
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.title}
                    </span>
                  }
                  description={item.description}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
