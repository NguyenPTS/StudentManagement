import React, { useState } from 'react';
import {
  Table,
  Button,
  Space,
  Input,
  Select,
  Tooltip,
  Modal,
  Card,
  Tag,
  Drawer,
  Descriptions,
  Row,
  Col,
  Statistic,
  Empty,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  EditOutlined,
  DeleteOutlined,
  TeamOutlined,
  CalendarOutlined,
  PlusOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import PageHeader from '../../../../components/common/PageHeader';
import classService from '../../../../services/classService';
import type { Class, ClassFilters } from '../../../../types/class';
import { useAuth } from '../../../../context/AuthContext';

const { Search } = Input;
const { Option } = Select;

const DAY_LABELS: Record<number, string> = {
  0: 'CN',
  1: 'T2',
  2: 'T3',
  3: 'T4',
  4: 'T5',
  5: 'T6',
  6: 'T7',
};

const ClassList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filters, setFilters] = useState<ClassFilters>({});
  const [searchText, setSearchText] = useState('');
  const [drawerClass, setDrawerClass] = useState<Class | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['classes', page, limit, filters, searchText],
    queryFn: () =>
      classService.getPaginated({
        ...filters,
        page,
        limit,
        search: searchText || undefined,
      }),
  });

  const { data: drawerStats, isLoading: loadingDrawerStats } = useQuery({
    queryKey: ['class-stats', drawerClass?.id],
    queryFn: () =>
      drawerClass ? classService.getStatistics(drawerClass.id) : null,
    enabled: Boolean(drawerClass?.id),
  });

  const classes = data?.data || [];
  const total = data?.pagination.total || 0;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => classService.delete(id),
    onSuccess: () => {
      message.success('Xóa lớp học thành công');
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setDrawerClass(null);
    },
    onError: () => {
      message.error('Xóa lớp học thất bại');
    },
  });

  const handleDelete = (id: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa lớp học?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: () => deleteMutation.mutate(id),
    });
  };

  const columns: ColumnsType<Class> = [
    {
      title: 'Mã lớp',
      dataIndex: 'code',
      key: 'code',
      render: (code: string) => <Tag color="geekblue">{code}</Tag>,
    },
    {
      title: 'Tên lớp',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record) => (
        <button
          type="button"
          className="text-left font-medium text-indigo-600 dark:text-indigo-400 hover:underline bg-transparent border-0 p-0 cursor-pointer"
          onClick={() => setDrawerClass(record)}
        >
          {name}
        </button>
      ),
    },
    { title: 'Môn học', dataIndex: 'subject', key: 'subject' },
    { title: 'Giảng viên', dataIndex: ['teacher', 'name'], key: 'teacher' },
    {
      title: 'Sĩ số',
      key: 'capacity',
      render: (_, record) => {
        const count = record.students?.length || 0;
        const nearFull =
          record.maxStudents > 0 && count / record.maxStudents >= 0.9;
        return (
          <Tag color={nearFull ? 'warning' : 'default'}>
            {count} / {record.maxStudents}
          </Tag>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? 'Đang mở' : 'Ngừng hoạt động'}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Xem nhanh">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => setDrawerClass(record)}
            />
          </Tooltip>
          <Tooltip title="Danh sách sinh viên & Ghi danh">
            <Button
              size="small"
              icon={<TeamOutlined />}
              onClick={() => navigate(`/classes/${record.id}/students`)}
            />
          </Tooltip>
          <Tooltip title="Điểm danh lớp">
            <Button
              size="small"
              icon={<CalendarOutlined />}
              onClick={() => navigate(`/classes/${record.id}/attendance`)}
            />
          </Tooltip>
          {(user?.role === 'admin' || user?.role === 'teacher') && (
            <Tooltip title="Sửa">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => navigate(`/classes/edit/${record.id}`)}
              />
            </Tooltip>
          )}
          {user?.role === 'admin' && (
            <Tooltip title="Xóa">
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(record.id)}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý lớp học"
        subtitle="Điều phối lớp học phần, ghi danh kiểm soát trùng lịch và điểm danh theo buổi"
        extra={
          (user?.role === 'admin' || user?.role === 'teacher') && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/classes/create')}
            >
              Tạo lớp học mới
            </Button>
          )
        }
      />

      <Card className="app-card">
        <div className="mb-4 flex flex-wrap gap-3">
          <Search
            placeholder="Tìm theo tên, mã lớp hoặc môn học"
            allowClear
            onSearch={(val) => {
              setSearchText(val);
              setPage(1);
            }}
            style={{ width: 280 }}
          />
          <Select
            placeholder="Học kỳ"
            allowClear
            style={{ width: 140 }}
            onChange={(value: number | undefined) => {
              setFilters((prev) => ({ ...prev, semester: value }));
              setPage(1);
            }}
          >
            <Option value={1}>Học kỳ 1</Option>
            <Option value={2}>Học kỳ 2</Option>
          </Select>
          <Select
            placeholder="Trạng thái"
            allowClear
            style={{ width: 160 }}
            onChange={(value: 'active' | 'inactive' | undefined) => {
              setFilters((prev) => ({ ...prev, status: value }));
              setPage(1);
            }}
          >
            <Option value="active">Đang mở</Option>
            <Option value="inactive">Ngừng hoạt động</Option>
          </Select>
        </div>

        <Table
          columns={columns}
          dataSource={classes}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <Empty description="Chưa có lớp học nào khớp bộ lọc">
                <Button
                  type="primary"
                  onClick={() => navigate('/classes/create')}
                >
                  Tạo lớp học đầu tiên
                </Button>
              </Empty>
            ),
          }}
          pagination={{
            current: page,
            pageSize: limit,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} lớp`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setLimit(nextSize);
            },
          }}
        />
      </Card>

      {/* Class Quick Preview Side Drawer */}
      <Drawer
        title={drawerClass ? `${drawerClass.code} — ${drawerClass.name}` : 'Chi tiết lớp'}
        open={Boolean(drawerClass)}
        onClose={() => setDrawerClass(null)}
        width={460}
      >
        {drawerClass && (
          <div className="space-y-5">
            <Row gutter={12}>
              <Col span={8}>
                <Card size="small" className="app-card">
                  <Statistic
                    title="Sĩ số"
                    value={drawerStats?.totalStudents ?? drawerClass.students?.length ?? 0}
                    suffix={`/ ${drawerClass.maxStudents}`}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" className="app-card" loading={loadingDrawerStats}>
                  <Statistic
                    title="Điểm TB"
                    value={drawerStats?.averageScore ?? 0}
                    precision={2}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" className="app-card" loading={loadingDrawerStats}>
                  <Statistic
                    title="Chuyên cần"
                    value={drawerStats?.attendanceRate ?? 0}
                    precision={1}
                    suffix="%"
                  />
                </Card>
              </Col>
            </Row>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Môn học">
                {drawerClass.subject}
              </Descriptions.Item>
              <Descriptions.Item label="Giảng viên">
                {drawerClass.teacher?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Học kỳ / Năm học">
                Học kỳ {drawerClass.semester} ({drawerClass.academicYear})
              </Descriptions.Item>
              <Descriptions.Item label="Lịch học">
                {drawerClass.schedule && drawerClass.schedule.length > 0 ? (
                  <Space wrap>
                    {drawerClass.schedule.map((s, idx) => (
                      <Tag key={idx} color="blue">
                        {DAY_LABELS[s.dayOfWeek] || s.dayOfWeek}: {s.startTime}–
                        {s.endTime}
                      </Tag>
                    ))}
                  </Space>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
              {drawerClass.description && (
                <Descriptions.Item label="Mô tả">
                  {drawerClass.description}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Space wrap className="pt-2">
              <Button
                type="primary"
                icon={<TeamOutlined />}
                onClick={() => navigate(`/classes/${drawerClass.id}/students`)}
              >
                Ghi danh sinh viên
              </Button>
              <Button
                icon={<CalendarOutlined />}
                onClick={() => navigate(`/classes/${drawerClass.id}/attendance`)}
              >
                Điểm danh lớp
              </Button>
              <Button
                icon={<EditOutlined />}
                onClick={() => navigate(`/classes/edit/${drawerClass.id}`)}
              >
                Chỉnh sửa
              </Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default ClassList;
