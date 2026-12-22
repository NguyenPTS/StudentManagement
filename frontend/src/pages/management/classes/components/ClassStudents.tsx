import React, { useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Select,
  Popconfirm,
  Tag,
  Card,
  message,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  CalendarOutlined,
  ArrowLeftOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import classService from '../../../../services/classService';
import studentService from '../../../../services/studentService';
import { useAuth } from '../../../../context/AuthContext';
import type { Student } from '../../../../types/student';

const ClassStudents: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>();

  const { data: classInfo } = useQuery({
    queryKey: ['class', id],
    queryFn: () => (id ? classService.getById(id) : null),
    enabled: Boolean(id),
  });

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['class-students', id],
    queryFn: () => (id ? classService.getStudents(id) : []),
    enabled: Boolean(id),
  });

  const { data: allStudents = [] } = useQuery({
    queryKey: ['students', 'enrollment-options'],
    queryFn: () => studentService.getAll({ limit: 100 }),
    enabled: addModalOpen,
  });

  const canManage =
    user?.role === 'admin' ||
    (user?.role === 'teacher' && classInfo?.teacher?.id === user._id);

  const enrolledIds = new Set(students.map((s) => s.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  const addMutation = useMutation({
    mutationFn: (studentId: string) => {
      if (!id) throw new Error('Thiếu ID lớp');
      return classService.addStudent(id, studentId);
    },
    onSuccess: () => {
      message.success('Ghi danh sinh viên vào lớp thành công');
      queryClient.invalidateQueries({ queryKey: ['class-students', id] });
      queryClient.invalidateQueries({ queryKey: ['class', id] });
      setSelectedStudentId(undefined);
      setAddModalOpen(false);
    },
    onError: (err: any) => {
      message.error(
        err.response?.data?.message || 'Không thể ghi danh sinh viên vào lớp'
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (studentId: string) => {
      if (!id) throw new Error('Thiếu ID lớp');
      return classService.removeStudent(id, studentId);
    },
    onSuccess: () => {
      message.success('Đã gỡ sinh viên khỏi lớp');
      queryClient.invalidateQueries({ queryKey: ['class-students', id] });
      queryClient.invalidateQueries({ queryKey: ['class', id] });
    },
    onError: (err: any) => {
      message.error(
        err.response?.data?.message || 'Không thể gỡ sinh viên khỏi lớp'
      );
    },
  });

  const columns = [
    { title: 'MSSV', dataIndex: 'mssv', key: 'mssv' },
    { title: 'Họ tên', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Lớp hành chính', dataIndex: 'class', key: 'class' },
    ...(canManage
      ? [
          {
            title: 'Thao tác',
            key: 'actions',
            render: (_: unknown, record: Student) => (
              <Popconfirm
                title="Gỡ sinh viên khỏi lớp?"
                okText="Gỡ"
                cancelText="Hủy"
                onConfirm={() => removeMutation.mutate(record.id)}
              >
                <Button danger size="small" icon={<DeleteOutlined />}>
                  Gỡ khỏi lớp
                </Button>
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  const isFull =
    typeof classInfo?.maxStudents === 'number' &&
    students.length >= classInfo.maxStudents;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/classes')}
          >
            Danh sách lớp
          </Button>
          <h1 className="text-2xl font-bold m-0">
            Sinh viên lớp {classInfo ? `${classInfo.code} - ${classInfo.name}` : ''}
          </h1>
          {classInfo && (
            <Tag color={isFull ? 'red' : 'blue'}>
              Sĩ số: {students.length} / {classInfo.maxStudents}
            </Tag>
          )}
        </Space>

        <Space>
          {id && (
            <Button
              icon={<CalendarOutlined />}
              onClick={() => navigate(`/classes/${id}/attendance`)}
            >
              Điểm danh lớp
            </Button>
          )}
          {canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={isFull}
              onClick={() => setAddModalOpen(true)}
            >
              Thêm sinh viên
            </Button>
          )}
        </Space>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={students}
          rowKey="id"
          loading={isLoading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Tổng ${total} sinh viên`,
          }}
        />
      </Card>

      <Modal
        title="Ghi danh sinh viên vào lớp"
        open={addModalOpen}
        onOk={() => {
          if (!selectedStudentId) {
            message.warning('Vui lòng chọn sinh viên');
            return;
          }
          addMutation.mutate(selectedStudentId);
        }}
        onCancel={() => {
          setAddModalOpen(false);
          setSelectedStudentId(undefined);
        }}
        confirmLoading={addMutation.isPending}
        okText="Ghi danh"
        cancelText="Hủy"
      >
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Chọn sinh viên cần ghi danh"
          style={{ width: '100%' }}
          value={selectedStudentId}
          onChange={setSelectedStudentId}
          options={availableStudents.map((s) => ({
            value: s.id,
            label: `${s.mssv} - ${s.name} (${s.email})`,
          }))}
        />
      </Modal>
    </div>
  );
};

export default ClassStudents;
