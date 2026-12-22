import React, { useState } from 'react';
import {
  Table,
  Select,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Space,
  Card,
  Row,
  Col,
  Statistic,
  message,
} from 'antd';
import {
  PlusOutlined,
  MinusCircleOutlined,
  EditOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../components/common/PageHeader';
import classService from '../../../services/classService';
import gradeService, {
  GradeAssignment,
  GradeRecord,
} from '../../../services/gradeService';
import type { Class } from '../../../types/class';
import type { Student } from '../../../types/student';
import { exportToCsv } from '../../../utils/csv';

const GradeManagement: React.FC = () => {
  const [selectedClass, setSelectedClass] = useState<string>();
  const [editingStudent, setEditingStudent] = useState<{
    studentId: string;
    name: string;
    assignments: GradeAssignment[];
  } | null>(null);
  const [form] = Form.useForm();
  const queryClient = useQueryClient();

  const { data: classes = [] } = useQuery({
    queryKey: ['classes'],
    queryFn: () => classService.getAll(),
  });

  const { data: classStudents = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['class-students', selectedClass],
    queryFn: () => (selectedClass ? classService.getStudents(selectedClass) : []),
    enabled: Boolean(selectedClass),
  });

  const { data: grades = [], isLoading: loadingGrades } = useQuery({
    queryKey: ['grades', selectedClass],
    queryFn: () => (selectedClass ? gradeService.getClassGrades(selectedClass) : []),
    enabled: Boolean(selectedClass),
  });

  const { data: stats } = useQuery({
    queryKey: ['grade-stats', selectedClass],
    queryFn: () =>
      selectedClass ? gradeService.getClassStatistics(selectedClass) : null,
    enabled: Boolean(selectedClass),
  });

  const saveGradeMutation = useMutation({
    mutationFn: (payload: {
      studentId: string;
      classId: string;
      assignments: GradeAssignment[];
    }) => gradeService.saveGrade(payload),
    onSuccess: () => {
      message.success('Lưu điểm thành công');
      queryClient.invalidateQueries({ queryKey: ['grades', selectedClass] });
      queryClient.invalidateQueries({ queryKey: ['grade-stats', selectedClass] });
      setEditingStudent(null);
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Lưu điểm thất bại');
    },
  });

  const gradeByStudentId = new Map<string, GradeRecord>();
  grades.forEach((g) => {
    const sid = typeof g.studentId === 'string' ? g.studentId : g.studentId._id;
    gradeByStudentId.set(sid, g);
  });

  const openEditModal = (student: Student) => {
    const existing = gradeByStudentId.get(student.id);
    const assignments =
      existing?.assignments && existing.assignments.length > 0
        ? existing.assignments
        : [{ name: 'Giữa kỳ', score: 0, maxScore: 10, weight: 0.4 }];
    setEditingStudent({
      studentId: student.id,
      name: student.name,
      assignments,
    });
    form.setFieldsValue({ assignments });
  };

  const handleModalSave = async () => {
    if (!selectedClass || !editingStudent) return;
    const values = await form.validateFields();
    saveGradeMutation.mutate({
      studentId: editingStudent.studentId,
      classId: selectedClass,
      assignments: values.assignments,
    });
  };

  const columns = [
    {
      title: 'MSSV',
      dataIndex: 'mssv',
      key: 'mssv',
    },
    {
      title: 'Họ tên',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Số đầu điểm',
      key: 'assignmentCount',
      render: (_: unknown, record: Student) =>
        gradeByStudentId.get(record.id)?.assignments.length || 0,
    },
    {
      title: 'Điểm tổng kết',
      key: 'finalGrade',
      render: (_: unknown, record: Student) => {
        const finalGrade = gradeByStudentId.get(record.id)?.finalGrade;
        return typeof finalGrade === 'number' ? finalGrade.toFixed(2) : '-';
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: Student) => (
        <Button icon={<EditOutlined />} onClick={() => openEditModal(record)}>
          Nhập / Sửa điểm
        </Button>
      ),
    },
  ];

  const handleExportCsv = () => {
    const cls = classes.find((c) => c.id === selectedClass);
    exportToCsv(
      `bang-diem-${cls?.code || 'lop'}.csv`,
      [
        { header: 'MSSV', accessor: (s) => s.mssv },
        { header: 'Họ và tên', accessor: (s) => s.name },
        {
          header: 'Số đầu điểm',
          accessor: (s) => gradeByStudentId.get(s.id)?.assignments.length || 0,
        },
        {
          header: 'Điểm tổng kết',
          accessor: (s) => {
            const g = gradeByStudentId.get(s.id)?.finalGrade;
            return typeof g === 'number' ? g.toFixed(2) : '';
          },
        },
      ],
      classStudents
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quản lý bảng điểm"
        subtitle="Chọn lớp học để nhập điểm thành phần và xuất bảng điểm CSV"
        extra={
          <>
            <Select
              style={{ width: 280 }}
              placeholder="Chọn lớp học"
              onChange={setSelectedClass}
              value={selectedClass}
              options={classes.map((cls: Class) => ({
                value: cls.id,
                label: `${cls.code} - ${cls.name}`,
              }))}
            />
            <Button
              icon={<DownloadOutlined />}
              disabled={!selectedClass || classStudents.length === 0}
              onClick={handleExportCsv}
            >
              Xuất CSV
            </Button>
          </>
        }
      />

      {stats && (
        <Row gutter={16}>
          <Col xs={12} md={6}>
            <Card>
              <Statistic title="Tổng sinh viên" value={stats.totalStudents} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card>
              <Statistic title="Đã có điểm" value={stats.activeStudents} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card>
              <Statistic
                title="Điểm trung bình"
                value={stats.averageGrade}
                precision={2}
              />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card>
              <Statistic title="Xuất sắc (>=9)" value={stats.excellentCount} />
            </Card>
          </Col>
        </Row>
      )}

      {selectedClass && (
        <Table
          columns={columns}
          dataSource={classStudents}
          rowKey="id"
          loading={loadingStudents || loadingGrades}
          pagination={{ pageSize: 10 }}
        />
      )}

      <Modal
        title={`Bảng điểm: ${editingStudent?.name || ''}`}
        open={Boolean(editingStudent)}
        onOk={handleModalSave}
        onCancel={() => setEditingStudent(null)}
        confirmLoading={saveGradeMutation.isPending}
        okText="Lưu điểm"
        cancelText="Hủy"
        width={680}
      >
        <Form form={form} layout="vertical">
          <Form.List name="assignments">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space
                    key={key}
                    style={{ display: 'flex', marginBottom: 8 }}
                    align="baseline"
                  >
                    <Form.Item
                      {...restField}
                      name={[name, 'name']}
                      rules={[{ required: true, message: 'Tên bài' }]}
                    >
                      <Input placeholder="Tên đầu điểm" />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'score']}
                      rules={[{ required: true, message: 'Điểm' }]}
                    >
                      <InputNumber min={0} placeholder="Điểm" />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'maxScore']}
                      rules={[{ required: true, message: 'Tối đa' }]}
                    >
                      <InputNumber min={1} placeholder="Điểm tối đa" />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'weight']}
                      rules={[{ required: true, message: 'Trọng số' }]}
                    >
                      <InputNumber
                        min={0.01}
                        max={1}
                        step={0.1}
                        placeholder="Trọng số (0-1)"
                      />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} />
                  </Space>
                ))}
                <Button
                  type="dashed"
                  onClick={() =>
                    add({ name: '', score: 0, maxScore: 10, weight: 0.5 })
                  }
                  block
                  icon={<PlusOutlined />}
                >
                  Thêm đầu điểm
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
};

export default GradeManagement;
