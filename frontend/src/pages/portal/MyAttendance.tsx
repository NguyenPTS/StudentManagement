import React from 'react';
import { Card, Statistic, Table, Tag } from 'antd';
import { WarningOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import studentPortalService, {
  PortalAttendanceResponse,
} from '../../services/studentPortalService';
import type { AttendanceStatus } from '../../services/attendanceService';

const STATUS_TAG: Record<AttendanceStatus, { color: string; label: string }> = {
  present: { color: 'green', label: 'Có mặt' },
  late: { color: 'gold', label: 'Đi muộn' },
  absent: { color: 'red', label: 'Vắng không phép' },
  excused: { color: 'blue', label: 'Vắng có phép' },
};

const MyAttendance: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['student-portal', 'attendance'],
    queryFn: () => studentPortalService.getAttendance(),
  });

  const columns = [
    { title: 'Mã lớp', dataIndex: 'classCode', key: 'classCode' },
    { title: 'Tên lớp', dataIndex: 'className', key: 'className' },
    {
      title: 'Tổng buổi',
      dataIndex: ['summary', 'totalSessions'],
      key: 'totalSessions',
    },
    {
      title: 'Có mặt',
      dataIndex: ['summary', 'present'],
      key: 'present',
    },
    {
      title: 'Đi muộn',
      dataIndex: ['summary', 'late'],
      key: 'late',
    },
    {
      title: 'Vắng KP',
      dataIndex: ['summary', 'absent'],
      key: 'absent',
    },
    {
      title: 'Tỷ lệ chuyên cần',
      dataIndex: ['summary', 'attendanceRate'],
      key: 'attendanceRate',
      render: (rate: number) => `${rate.toFixed(1)}%`,
    },
    {
      title: 'Trạng thái',
      key: 'warning',
      render: (_: unknown, row: PortalAttendanceResponse['classes'][0]) =>
        row.summary.warning ? (
          <Tag color="error" icon={<WarningOutlined />}>
            Cảnh báo vắng {row.summary.absentRate.toFixed(1)}%
          </Tag>
        ) : (
          <Tag color="success">Đạt</Tag>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold m-0">Lịch sử chuyên cần</h1>
        <Card size="small">
          <Statistic
            title="Chuyên cần tổng"
            value={data?.overallAttendanceRate || 0}
            precision={1}
            suffix="%"
          />
        </Card>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={data?.classes || []}
          rowKey="classId"
          loading={isLoading}
          pagination={false}
          expandable={{
            expandedRowRender: (record) => (
              <Table
                size="small"
                pagination={false}
                rowKey={(s) => `${record.classId}-${s.date}`}
                dataSource={record.sessions}
                columns={[
                  { title: 'Ngày học', dataIndex: 'date', key: 'date' },
                  {
                    title: 'Trạng thái',
                    dataIndex: 'status',
                    key: 'status',
                    render: (st: AttendanceStatus) => {
                      const cfg = STATUS_TAG[st] || { color: 'default', label: st };
                      return <Tag color={cfg.color}>{cfg.label}</Tag>;
                    },
                  },
                  {
                    title: 'Ghi chú',
                    dataIndex: 'note',
                    key: 'note',
                    render: (note?: string) => note || '-',
                  },
                ]}
              />
            ),
          }}
        />
      </Card>
    </div>
  );
};

export default MyAttendance;
