import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  extra?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, extra }) => (
  <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 m-0">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
          {subtitle}
        </p>
      )}
    </div>
    {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
  </div>
);

export default PageHeader;
