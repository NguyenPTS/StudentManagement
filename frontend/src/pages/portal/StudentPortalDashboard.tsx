import React from 'react';
import {
  Card,
  Col,
  Row,
  Alert,
  Button,
  Space,
  Descriptions,
  Skeleton,
  Progress,
  Tag,
} from 'antd';
import {
  BookOutlined,
  BarChartOutlined,
  CheckSquareOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import studentPortalService from '../../services/studentPortalService';

const StudentPortalDashboard: React.FC = () => {
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['student-portal', 'summary'],
    queryFn: () => studentPortalService.getSummary(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton.Input active block style={{ height: 112, borderRadius: 16 }} />
        <Row gutter={[16, 16]}>
          {[1, 2, 3].map((k) => (
            <Col xs={24} md={8} key={k}>
              <Card className="app-card">
                <Skeleton active paragraph={{ rows: 2 }} />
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
        type="warning"
        showIcon
        message="Không thể tải thông tin Student Portal"
        description="Tài khoản của bạn có thể chưa được liên kết với hồ sơ sinh viên."
      />
    );
  }

  const gpaPercent = Math.min(100, Math.round((data.gpa / 10) * 100));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 p-6 text-white shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-indigo-100 font-medium">
              Cổng Sinh viên · MSSV {data.student.mssv}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1 mb-1 text-white">
              Xin chào, {data.student.name}
            </h1>
            <p className="text-indigo-100 text-sm m-0">
              Lớp hành chính {data.student.class} · Đang theo học {data.totalClasses}{' '}
              lớp học phần
            </p>
          </div>
          <Space wrap>
            <Button
              icon={<CalendarOutlined />}
              onClick={() => navigate('/my-schedule')}
              className="bg-white/15 border-white/30 text-white hover:bg-white/25"
            >
              Thời khóa biểu
            </Button>
            <Button
              icon={<BarChartOutlined />}
              onClick={() => navigate('/my-grades')}
              className="bg-white/15 border-white/30 text-white hover:bg-white/25"
            >
              Bảng điểm
            </Button>
            <Button
              icon={<CheckSquareOutlined />}
              onClick={() => navigate('/my-attendance')}
              className="bg-white text-indigo-700 border-0 font-medium"
            >
              Chuyên cần
            </Button>
          </Space>
        </div>
      </div>

      {data.warningClasses.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="rounded-xl"
          message="Cảnh báo chuyên cần (vắng không phép ≥ 20%)"
          description={
            <ul className="list-disc pl-5 m-0">
              {data.warningClasses.map((cls) => (
                <li key={cls.classId}>
                  <strong>
                    {cls.code} - {cls.name}
                  </strong>
                  : vắng {cls.absentRate.toFixed(1)}% (chuyên cần{' '}
                  {cls.attendanceRate.toFixed(1)}%)
                </li>
              ))}
            </ul>
          }
        />
      )}

      {/* Visual Progress Rings + Class Count */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card className="app-card kpi-card h-full">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl mb-3">
                <BookOutlined />
              </div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">
                {data.totalClasses}
              </div>
              <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Lớp học đang ghi danh
              </div>
              <Tag color="geekblue" className="mt-3">
                Học kỳ hiện tại
              </Tag>
            </div>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card className="app-card kpi-card h-full">
            <div className="flex flex-col items-center text-center">
              <Progress
                type="dashboard"
                percent={gpaPercent}
                strokeColor="#4F46E5"
                format={() => (
                  <div className="leading-tight">
                    <div className="text-xl font-bold text-slate-900 dark:text-white">
                      {data.gpa.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-500">/ 10</div>
                  </div>
                )}
              />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1">
                Điểm trung bình (GPA)
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card className="app-card kpi-card h-full">
            <div className="flex flex-col items-center text-center">
              <Progress
                type="dashboard"
                percent={Math.round(data.overallAttendanceRate)}
                strokeColor={
                  data.warningClasses.length > 0 ? '#EF4444' : '#10B981'
                }
                format={(p) => (
                  <div className="leading-tight">
                    <div className="text-xl font-bold text-slate-900 dark:text-white">
                      {p}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {data.totalAttendanceSessions} buổi
                    </div>
                  </div>
                )}
              />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1">
                Tỷ lệ chuyên cần tổng
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card title="Hồ sơ sinh viên" className="app-card">
        <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
          <Descriptions.Item label="MSSV">{data.student.mssv}</Descriptions.Item>
          <Descriptions.Item label="Họ và tên">
            {data.student.name}
          </Descriptions.Item>
          <Descriptions.Item label="Email">{data.student.email}</Descriptions.Item>
          <Descriptions.Item label="Lớp hành chính">
            {data.student.class}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            <Tag color={data.student.status === 'active' ? 'success' : 'default'}>
              {data.student.status}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
};

export default StudentPortalDashboard;
