export interface CsvColumn<T> {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
}

export const escapeCsvCell = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Mitigate spreadsheet formula injection & properly quote special chars
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

export const buildCsvContent = <T,>(
  columns: CsvColumn<T>[],
  rows: T[]
): string => {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.accessor(row))).join(',')
  );
  // Prefix UTF-8 BOM so Excel renders Vietnamese diacritics accurately
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
};

export const exportToCsv = <T,>(
  filename: string,
  columns: CsvColumn<T>[],
  rows: T[]
): void => {
  const csv = buildCsvContent(columns, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
