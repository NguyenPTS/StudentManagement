import React, { useState } from 'react';
import { Table, Button, Space, Input, Tag, Popconfirm, Card, Empty, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../../../components/common/PageHeader';
import teacherService, { TeacherRecord } from '../../../../services/teacherService';
import { useAuth } from '../../../../context/AuthContext';

const STATUS_COLOR: Record<string, string> = {
  active: 'green',
  inactive: 'orange',
  blocked: 'red',
};

const TeacherList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['teachers', page, limit, search],
    queryFn: () =>
      teacherService.getPaginated({
        page,
        limit,
        search: search || undefined,
      }),
  });

  const teachers = data?.data || [];
  const total = data?.pagination.total || 0;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => teacherService.delete(id),
    onSuccess: () => {
      message.success('Xóa giáo viên thành công');
      queryClient.invalidateQueries({ queryKey: ['teachers'] });
    },
    onError: () => {
      message.error('Không thể xóa giáo viên');
    },
  });

  const isAdmin = user?.role === 'admin';

  const columns = [
    { title: 'Họ tên', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    {
      title: 'Chuyên môn',
      dataIndex: 'specialization',
      key: 'specialization',
      render: (items: string[]) =>
        items.map((item) => <Tag key={item}>{item}</Tag>),
    },
    {
      title: 'Môn giảng dạy',
      dataIndex: 'subjects',
      key: 'subjects',
      render: (items: string[]) =>
        items.map((item) => (
          <Tag color="blue" key={item}>
            {item}
          </Tag>
        )),
    },
    {
      title: 'Kinh nghiệm (năm)',
      dataIndex: 'experience',
      key: 'experience',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={STATUS_COLOR[status] || 'default'}>{status}</Tag>
      ),
    },
    ...(isAdmin
      ? [
          {
            title: 'Thao tác',
            key: 'actions',
            render: (_: unknown, record: TeacherRecord) => (
              <Space>
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => navigate(`/teachers/edit/${record.id}`)}
                >
                  Sửa
                </Button>
                <Popconfirm
                  title="Xác nhận xóa giáo viên?"
                  onConfirm={() => deleteMutation.mutate(record.id)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />}>
                    Xóa
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý giáo viên"
        subtitle="Danh sách giảng viên, chuyên môn và môn giảng dạy"
        extra={
          isAdmin && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/teachers/create')}
            >
              Thêm giáo viên
            </Button>
          )
        }
      />

      <Card className="app-card">
        <div className="mb-4">
          <Input.Search
            placeholder="Tìm theo tên, môn học, chuyên môn..."
            allowClear
            onSearch={(val) => {
              setSearch(val);
              setPage(1);
            }}
            style={{ width: 300 }}
          />
        </div>

        <Table
          columns={columns}
          dataSource={teachers}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: <Empty description="Không tìm thấy giáo viên nào" />,
          }}
          pagination={{
            current: page,
            pageSize: limit,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} giáo viên`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setLimit(nextSize);
            },
          }}
        />
      </Card>
    </div>
  );
};

export default TeacherList;
