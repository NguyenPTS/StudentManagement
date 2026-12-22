import React, { useState } from 'react';
import {
  Table,
  Button,
  Space,
  Input,
  Select,
  Tooltip,
  Modal,
  Form,
  Tag,
  Card,
  Drawer,
  Descriptions,
  Avatar,
  Empty,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  EditOutlined,
  DeleteOutlined,
  KeyOutlined,
  DownloadOutlined,
  PlusOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import PageHeader from '../../../../components/common/PageHeader';
import studentService from '../../../../services/studentService';
import type { Student } from '../../../../types/student';
import { useAuth } from '../../../../context/AuthContext';
import { exportToCsv } from '../../../../utils/csv';

const { Search } = Input;
const { Option } = Select;

const STATUS_TAG: Record<string, { color: string; label: string }> = {
  active: { color: 'success', label: 'Đang học' },
  inactive: { color: 'warning', label: 'Tạm nghỉ' },
  graduated: { color: 'geekblue', label: 'Đã tốt nghiệp' },
};

const StudentList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [searchText, setSearchText] = useState('');
  const [drawerStudent, setDrawerStudent] = useState<Student | null>(null);
  const [accountTarget, setAccountTarget] = useState<Student | null>(null);
  const [accountForm] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['students', page, limit, statusFilter, searchText],
    queryFn: () =>
      studentService.getPaginated({
        page,
        limit,
        status: statusFilter,
        search: searchText || undefined,
      }),
  });

  const students = data?.data || [];
  const total = data?.pagination.total || 0;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => studentService.delete(id),
    onSuccess: () => {
      message.success('Xóa sinh viên thành công');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setDrawerStudent(null);
    },
    onError: () => {
      message.error('Xóa sinh viên thất bại');
    },
  });

  const provisionMutation = useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      studentService.provisionAccount(id, password),
    onSuccess: (res) => {
      message.success('Đã cấp tài khoản đăng nhập cho sinh viên');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      if (drawerStudent && drawerStudent.id === res.student.id) {
        setDrawerStudent(res.student);
      }
      setAccountTarget(null);
      accountForm.resetFields();
    },
    onError: (err: any) => {
      message.error(
        err.response?.data?.message || 'Không thể cấp tài khoản sinh viên'
      );
    },
  });

  const handleExportCsv = () => {
    exportToCsv(
      'danh-sach-sinh-vien.csv',
      [
        { header: 'MSSV', accessor: (s) => s.mssv },
        { header: 'Họ và tên', accessor: (s) => s.name },
        { header: 'Email', accessor: (s) => s.email },
        { header: 'Lớp', accessor: (s) => s.class || '' },
        { header: 'Số điện thoại', accessor: (s) => s.phone || '' },
        { header: 'Trạng thái', accessor: (s) => s.status },
        {
          header: 'Tài khoản Portal',
          accessor: (s) => (s.user ? 'Đã cấp' : 'Chưa cấp'),
        },
      ],
      students
    );
  };

  const handleDelete = (id: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa sinh viên?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: () => deleteMutation.mutate(id),
    });
  };

  const canManage = user?.role === 'admin' || user?.role === 'teacher';

  const columns: ColumnsType<Student> = [
    {
      title: 'MSSV',
      dataIndex: 'mssv',
      key: 'mssv',
      render: (mssv: string) => <Tag color="geekblue">{mssv}</Tag>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record) => (
        <button
          type="button"
          className="text-left font-medium text-indigo-600 dark:text-indigo-400 hover:underline bg-transparent border-0 p-0 cursor-pointer"
          onClick={() => setDrawerStudent(record)}
        >
          {name}
        </button>
      ),
    },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Lớp', dataIndex: 'class', key: 'class' },
    {
      title: 'Tài khoản Portal',
      key: 'account',
      render: (_, record) =>
        record.user ? (
          <Tag color="green">Đã cấp</Tag>
        ) : (
          <Tag color="default">Chưa cấp</Tag>
        ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const meta = STATUS_TAG[status] || { color: 'default', label: status };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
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
              onClick={() => setDrawerStudent(record)}
            />
          </Tooltip>
          {canManage && !record.user && (
            <Tooltip title="Cấp tài khoản Portal">
              <Button
                size="small"
                icon={<KeyOutlined />}
                onClick={() => {
                  setAccountTarget(record);
                  accountForm.resetFields();
                }}
              />
            </Tooltip>
          )}
          {canManage && (
            <>
              <Tooltip title="Sửa">
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => navigate(`/students/edit/${record.id}`)}
                />
              </Tooltip>
              <Tooltip title="Xóa">
                <Button
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => handleDelete(record.id)}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý sinh viên"
        subtitle="Tra cứu hồ sơ, cấp tài khoản Student Portal và xuất danh sách"
        extra={
          <>
            <Button
              icon={<DownloadOutlined />}
              disabled={students.length === 0}
              onClick={handleExportCsv}
            >
              Xuất CSV
            </Button>
            {canManage && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => navigate('/students/create')}
              >
                Thêm sinh viên
              </Button>
            )}
          </>
        }
      />

      <Card className="app-card">
        <div className="mb-4 flex flex-wrap gap-3">
          <Search
            placeholder="Tìm theo MSSV, tên hoặc email"
            allowClear
            onSearch={(val) => {
              setSearchText(val);
              setPage(1);
            }}
            style={{ width: 300 }}
          />
          <Select
            placeholder="Trạng thái"
            allowClear
            style={{ width: 170 }}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <Option value="active">Đang học</Option>
            <Option value="inactive">Tạm nghỉ</Option>
            <Option value="graduated">Đã tốt nghiệp</Option>
          </Select>
        </div>

        <Table
          columns={columns}
          dataSource={students}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <Empty description="Chưa có sinh viên nào khớp bộ lọc">
                {canManage && (
                  <Button
                    type="primary"
                    onClick={() => navigate('/students/create')}
                  >
                    Thêm sinh viên đầu tiên
                  </Button>
                )}
              </Empty>
            ),
          }}
          pagination={{
            current: page,
            pageSize: limit,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} sinh viên`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setLimit(nextSize);
            },
          }}
        />
      </Card>

      {/* Quick Preview Side Drawer */}
      <Drawer
        title="Hồ sơ sinh viên"
        open={Boolean(drawerStudent)}
        onClose={() => setDrawerStudent(null)}
        width={420}
        extra={
          drawerStudent && canManage ? (
            <Space>
              {!drawerStudent.user && (
                <Button
                  size="small"
                  icon={<KeyOutlined />}
                  onClick={() => {
                    setAccountTarget(drawerStudent);
                    accountForm.resetFields();
                  }}
                >
                  Cấp TK
                </Button>
              )}
              <Button
                type="primary"
                size="small"
                icon={<EditOutlined />}
                onClick={() => navigate(`/students/edit/${drawerStudent.id}`)}
              >
                Sửa
              </Button>
            </Space>
          ) : null
        }
      >
        {drawerStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar
                size={52}
                style={{ backgroundColor: '#4F46E5', fontWeight: 600 }}
              >
                {drawerStudent.name?.slice(0, 1).toUpperCase()}
              </Avatar>
              <div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {drawerStudent.name}
                </div>
                <div className="text-xs text-slate-500">
                  MSSV: {drawerStudent.mssv} · Lớp {drawerStudent.class}
                </div>
              </div>
            </div>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Email">
                {drawerStudent.email}
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                {drawerStudent.phone || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày sinh">
                {drawerStudent.dateOfBirth
                  ? String(drawerStudent.dateOfBirth).slice(0, 10)
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ">
                {drawerStudent.address || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={STATUS_TAG[drawerStudent.status]?.color || 'default'}>
                  {STATUS_TAG[drawerStudent.status]?.label || drawerStudent.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Tài khoản Portal">
                {drawerStudent.user ? (
                  <Tag color="green">Đã cấp ({drawerStudent.email})</Tag>
                ) : (
                  <Tag>Chưa cấp</Tag>
                )}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Drawer>

      {/* Provision Student Account Modal */}
      <Modal
        title={`Cấp tài khoản Portal cho ${accountTarget?.name || ''}`}
        open={Boolean(accountTarget)}
        onOk={async () => {
          if (!accountTarget) return;
          const values = await accountForm.validateFields();
          provisionMutation.mutate({
            id: accountTarget.id,
            password: values.password,
          });
        }}
        onCancel={() => {
          setAccountTarget(null);
          accountForm.resetFields();
        }}
        confirmLoading={provisionMutation.isPending}
        okText="Cấp tài khoản"
        cancelText="Hủy"
      >
        <p className="mb-3 text-slate-600 dark:text-slate-300">
          Email đăng nhập: <strong>{accountTarget?.email}</strong>
        </p>
        <Form form={accountForm} layout="vertical">
          <Form.Item
            name="password"
            label="Mật khẩu khởi tạo"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Tối thiểu 6 ký tự" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StudentList;
