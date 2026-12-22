import React from 'react';
import { Card, Table, Tag, Empty, Skeleton } from 'antd';
import { ClockCircleOutlined, UserOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import PageHeader from '../../components/common/PageHeader';
import studentPortalService, {
  PortalScheduleItem,
} from '../../services/studentPortalService';

const WEEK_DAYS = [
  { day: 1, label: 'Thứ 2' },
  { day: 2, label: 'Thứ 3' },
  { day: 3, label: 'Thứ 4' },
  { day: 4, label: 'Thứ 5' },
  { day: 5, label: 'Thứ 6' },
  { day: 6, label: 'Thứ 7' },
  { day: 0, label: 'Chủ nhật' },
];

const CARD_PALETTES = [
  'bg-indigo-50 border-indigo-200 text-indigo-900 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-100',
  'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-100',
  'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-100',
  'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/60 dark:border-sky-800 dark:text-sky-100',
  'bg-violet-50 border-violet-200 text-violet-900 dark:bg-violet-950/60 dark:border-violet-800 dark:text-violet-100',
];

const getClassColor = (code: string): string => {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) % CARD_PALETTES.length;
  }
  return CARD_PALETTES[Math.abs(hash) % CARD_PALETTES.length];
};

const MySchedule: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['student-portal', 'schedule'],
    queryFn: () => studentPortalService.getSchedule(),
  });

  const todayDayOfWeek = new Date().getDay();
  const byDay = new Map<number, PortalScheduleItem[]>();
  for (const item of data?.weeklySchedule || []) {
    const arr = byDay.get(item.dayOfWeek) || [];
    arr.push(item);
    byDay.set(item.dayOfWeek, arr);
  }

  const classColumns = [
    {
      title: 'Mã lớp',
      dataIndex: 'code',
      key: 'code',
      render: (code: string) => <Tag color="geekblue">{code}</Tag>,
    },
    { title: 'Tên lớp', dataIndex: 'name', key: 'name' },
    { title: 'Môn học', dataIndex: 'subject', key: 'subject' },
    { title: 'Năm học', dataIndex: 'academicYear', key: 'academicYear' },
    { title: 'Học kỳ', dataIndex: 'semester', key: 'semester' },
    {
      title: 'Giảng viên',
      dataIndex: ['teacher', 'name'],
      key: 'teacher',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thời khóa biểu tuần"
        subtitle="Lịch học các lớp học phần đang ghi danh theo từng ngày trong tuần"
      />

      <Card className="app-card">
        {isLoading ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : (data?.weeklySchedule?.length || 0) === 0 ? (
          <Empty description="Bạn chưa có lịch học nào trong tuần này" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {WEEK_DAYS.map(({ day, label }) => {
              const slots = byDay.get(day) || [];
              const isToday = day === todayDayOfWeek;
              return (
                <div
                  key={day}
                  className={`rounded-xl border p-3 min-h-[180px] flex flex-col ${
                    isToday
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 ring-1 ring-indigo-500/40'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200/80 dark:border-slate-700">
                    <span
                      className={`text-sm font-semibold ${
                        isToday
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {label}
                    </span>
                    {isToday && (
                      <Tag color="geekblue" className="m-0 text-[10px]">
                        Hôm nay
                      </Tag>
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    {slots.length === 0 ? (
                      <div className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">
                        Trống lịch
                      </div>
                    ) : (
                      slots.map((slot) => (
                        <div
                          key={`${slot.classId}-${slot.startTime}`}
                          className={`rounded-lg border p-2.5 text-xs space-y-1 ${getClassColor(
                            slot.classCode
                          )}`}
                        >
                          <div className="font-bold leading-snug">
                            {slot.classCode}
                          </div>
                          <div className="font-medium line-clamp-2">
                            {slot.className}
                          </div>
                          <div className="flex items-center gap-1 opacity-80 pt-1">
                            <ClockCircleOutlined />
                            <span>
                              {slot.startTime} – {slot.endTime}
                            </span>
                          </div>
                          {slot.teacherName && (
                            <div className="flex items-center gap-1 opacity-80 truncate">
                              <UserOutlined />
                              <span className="truncate">{slot.teacherName}</span>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="Danh sách lớp đang ghi danh" className="app-card">
        <Table
          columns={classColumns}
          dataSource={data?.classes || []}
          rowKey="id"
          loading={isLoading}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default MySchedule;
