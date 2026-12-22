import React from 'react';
import { Card, Statistic, Table, Tag } from 'antd';
import { useQuery } from '@tanstack/react-query';
import studentPortalService, {
  PortalGradesResponse,
} from '../../services/studentPortalService';

const MyGrades: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['student-portal', 'grades'],
    queryFn: () => studentPortalService.getGrades(),
  });

  const columns = [
    {
      title: 'Mã lớp',
      dataIndex: ['classId', 'code'],
      key: 'code',
    },
    {
      title: 'Tên lớp',
      dataIndex: ['classId', 'name'],
      key: 'name',
    },
    {
      title: 'Môn học',
      dataIndex: ['classId', 'subject'],
      key: 'subject',
    },
    {
      title: 'Học kỳ',
      key: 'term',
      render: (_: unknown, row: PortalGradesResponse['grades'][0]) =>
        `HK${row.classId?.semester || ''} (${row.classId?.academicYear || ''})`,
    },
    {
      title: 'Điểm tổng kết',
      dataIndex: 'finalGrade',
      key: 'finalGrade',
      render: (score?: number) =>
        typeof score === 'number' ? (
          <Tag color={score >= 8 ? 'green' : score >= 5 ? 'blue' : 'red'}>
            {score.toFixed(2)}
          </Tag>
        ) : (
          '-'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold m-0">Bảng điểm cá nhân</h1>
        <Card size="small">
          <Statistic
            title="GPA tích lũy (thang 10)"
            value={data?.gpa || 0}
            precision={2}
          />
        </Card>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={data?.grades || []}
          rowKey="id"
          loading={isLoading}
          pagination={false}
          expandable={{
            expandedRowRender: (record) => (
              <Table
                size="small"
                pagination={false}
                rowKey={(a) => `${record.id}-${a.name}`}
                dataSource={record.assignments}
                columns={[
                  { title: 'Đầu điểm', dataIndex: 'name', key: 'name' },
                  {
                    title: 'Điểm số',
                    key: 'score',
                    render: (_, a) => `${a.score} / ${a.maxScore}`,
                  },
                  {
                    title: 'Trọng số',
                    dataIndex: 'weight',
                    key: 'weight',
                    render: (w: number) => `${(w * 100).toFixed(0)}%`,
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

export default MyGrades;
