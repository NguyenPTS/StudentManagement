import React, { useEffect, useState } from 'react';
import {
  Card,
  DatePicker,
  Table,
  Select,
  Input,
  Button,
  Space,
  Tabs,
  Tag,
  Row,
  Col,
  Statistic,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  CheckOutlined,
  SaveOutlined,
  WarningOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import classService from '../../../../services/classService';
import attendanceService, {
  AttendanceStatus,
  StudentAttendanceSummaryRow,
} from '../../../../services/attendanceService';
import { useAuth } from '../../../../context/AuthContext';
import type { Student } from '../../../../types/student';
import { exportToCsv } from '../../../../utils/csv';

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Có mặt' },
  { value: 'late', label: 'Đi muộn' },
  { value: 'absent', label: 'Vắng không phép' },
  { value: 'excused', label: 'Vắng có phép' },
];

const ClassAttendance: React.FC = () => {
  const { id: classId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const dateStr = selectedDate.format('YYYY-MM-DD');

  const [draftRecords, setDraftRecords] = useState<
    Record<string, { status: AttendanceStatus; note: string }>
  >({});

  const { data: classInfo } = useQuery({
    queryKey: ['class', classId],
    queryFn: () => (classId ? classService.getById(classId) : null),
    enabled: Boolean(classId),
  });

  const { data: students = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['class-students', classId],
    queryFn: () => (classId ? classService.getStudents(classId) : []),
    enabled: Boolean(classId),
  });

  const { data: dateSessions = [], isLoading: loadingSession } = useQuery({
    queryKey: ['attendance-session', classId, dateStr],
    queryFn: () =>
      classId ? attendanceService.getClassSessions(classId, dateStr) : [],
    enabled: Boolean(classId),
  });

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['attendance-summary', classId],
    queryFn: () =>
      classId ? attendanceService.getClassSummary(classId) : null,
    enabled: Boolean(classId),
  });

  const canMark =
    user?.role === 'admin' ||
    (user?.role === 'teacher' && classInfo?.teacher?.id === user._id);

  useEffect(() => {
    const existing = dateSessions[0];
    const nextDraft: Record<string, { status: AttendanceStatus; note: string }> =
      {};

    for (const student of students) {
      const found = existing?.records.find((r) => {
        const sid =
          typeof r.studentId === 'string' ? r.studentId : r.studentId._id;
        return sid === student.id;
      });
      nextDraft[student.id] = {
        status: found?.status || 'present',
        note: found?.note || '',
      };
    }

    setDraftRecords(nextDraft);
  }, [students, dateSessions]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!classId) throw new Error('Thiếu ID lớp');
      const records = students.map((s) => ({
        studentId: s.id,
        status: draftRecords[s.id]?.status || 'present',
        note: draftRecords[s.id]?.note?.trim() || undefined,
      }));
      return attendanceService.saveSession(classId, { date: dateStr, records });
    },
    onSuccess: () => {
      message.success(`Đã lưu điểm danh ngày ${dateStr}`);
      queryClient.invalidateQueries({
        queryKey: ['attendance-session', classId, dateStr],
      });
      queryClient.invalidateQueries({
        queryKey: ['attendance-summary', classId],
      });
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || 'Lưu điểm danh thất bại');
    },
  });

  const markAllPresent = () => {
    const updated: Record<string, { status: AttendanceStatus; note: string }> =
      {};
    for (const s of students) {
      updated[s.id] = { status: 'present', note: draftRecords[s.id]?.note || '' };
    }
    setDraftRecords(updated);
  };

  const sessionColumns = [
    { title: 'MSSV', dataIndex: 'mssv', key: 'mssv' },
    { title: 'Họ tên', dataIndex: 'name', key: 'name' },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_: unknown, record: Student) => (
        <Select
          style={{ width: 170 }}
          disabled={!canMark}
          value={draftRecords[record.id]?.status || 'present'}
          options={STATUS_OPTIONS}
          onChange={(val: AttendanceStatus) =>
            setDraftRecords((prev) => ({
              ...prev,
              [record.id]: {
                status: val,
                note: prev[record.id]?.note || '',
              },
            }))
          }
        />
      ),
    },
    {
      title: 'Ghi chú',
      key: 'note',
      render: (_: unknown, record: Student) => (
        <Input
          disabled={!canMark}
          placeholder="Ghi chú (tùy chọn)"
          value={draftRecords[record.id]?.note || ''}
          onChange={(e) =>
            setDraftRecords((prev) => ({
              ...prev,
              [record.id]: {
                status: prev[record.id]?.status || 'present',
                note: e.target.value,
              },
            }))
          }
        />
      ),
    },
  ];

  const summaryColumns = [
    { title: 'MSSV', dataIndex: 'mssv', key: 'mssv' },
    { title: 'Họ tên', dataIndex: 'name', key: 'name' },
    { title: 'Tổng buổi', dataIndex: 'totalSessions', key: 'totalSessions' },
    { title: 'Có mặt', dataIndex: 'present', key: 'present' },
    { title: 'Đi muộn', dataIndex: 'late', key: 'late' },
    { title: 'Vắng KP', dataIndex: 'absent', key: 'absent' },
    { title: 'Vắng CP', dataIndex: 'excused', key: 'excused' },
    {
      title: 'Tỷ lệ chuyên cần',
      dataIndex: 'attendanceRate',
      key: 'attendanceRate',
      render: (rate: number) => `${rate.toFixed(1)}%`,
    },
    {
      title: 'Cảnh báo',
      key: 'warning',
      render: (_: unknown, row: StudentAttendanceSummaryRow) =>
        row.warning ? (
          <Tag color="error" icon={<WarningOutlined />}>
            Vắng {row.absentRate.toFixed(1)}% (&ge;20%)
          </Tag>
        ) : (
          <Tag color="success">Đạt</Tag>
        ),
    },
  ];

  const handleExportSummaryCsv = () => {
    exportToCsv(
      `chuyen-can-${classInfo?.code || 'lop'}.csv`,
      [
        { header: 'MSSV', accessor: (r) => r.mssv },
        { header: 'Họ và tên', accessor: (r) => r.name },
        { header: 'Tổng buổi', accessor: (r) => r.totalSessions },
        { header: 'Có mặt', accessor: (r) => r.present },
        { header: 'Đi muộn', accessor: (r) => r.late },
        { header: 'Vắng không phép', accessor: (r) => r.absent },
        { header: 'Vắng có phép', accessor: (r) => r.excused },
        {
          header: 'Tỷ lệ chuyên cần (%)',
          accessor: (r) => r.attendanceRate.toFixed(1),
        },
        {
          header: 'Cảnh báo',
          accessor: (r) => (r.warning ? 'Cảnh báo (>=20%)' : 'Đạt'),
        },
      ],
      summary?.students || []
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(`/classes/${classId}/students`)}
          >
            Sinh viên lớp
          </Button>
          <h1 className="text-2xl font-bold m-0">
            Điểm danh {classInfo ? `${classInfo.code} - ${classInfo.name}` : ''}
          </h1>
        </Space>
        <Button
          icon={<DownloadOutlined />}
          disabled={!summary || summary.students.length === 0}
          onClick={handleExportSummaryCsv}
        >
          Xuất CSV chuyên cần
        </Button>
      </div>

      <Tabs
        defaultActiveKey="mark"
        items={[
          {
            key: 'mark',
            label: 'Điểm danh theo ngày',
            children: (
              <Card>
                <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                  <Space>
                    <span>Ngày học:</span>
                    <DatePicker
                      value={selectedDate}
                      format="YYYY-MM-DD"
                      allowClear={false}
                      onChange={(d) => d && setSelectedDate(d)}
                    />
                  </Space>
                  {canMark && (
                    <Space>
                      <Button icon={<CheckOutlined />} onClick={markAllPresent}>
                        Có mặt tất cả
                      </Button>
                      <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        disabled={students.length === 0}
                        loading={saveMutation.isPending}
                        onClick={() => saveMutation.mutate()}
                      >
                        Lưu điểm danh
                      </Button>
                    </Space>
                  )}
                </div>

                <Table
                  columns={sessionColumns}
                  dataSource={students}
                  rowKey="id"
                  loading={loadingStudents || loadingSession}
                  pagination={false}
                />
              </Card>
            ),
          },
          {
            key: 'summary',
            label: 'Thống kê & Cảnh báo chuyên cần',
            children: (
              <div className="space-y-4">
                {summary && (
                  <Row gutter={16}>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="Tổng số buổi điểm danh"
                          value={summary.totalSessions}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="Tỷ lệ chuyên cần toàn lớp"
                          value={summary.overallAttendanceRate}
                          precision={1}
                          suffix="%"
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="Sinh viên cảnh báo (vắng ≥ 20%)"
                          value={summary.warningCount}
                          valueStyle={{
                            color: summary.warningCount > 0 ? '#cf1322' : '#3f8600',
                          }}
                        />
                      </Card>
                    </Col>
                  </Row>
                )}

                <Card>
                  <Table
                    columns={summaryColumns}
                    dataSource={summary?.students || []}
                    rowKey="studentId"
                    loading={loadingSummary}
                    pagination={{ pageSize: 10 }}
                  />
                </Card>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};

export default ClassAttendance;
