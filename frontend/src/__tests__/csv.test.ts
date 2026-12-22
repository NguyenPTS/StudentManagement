import { buildCsvContent, escapeCsvCell } from '../utils/csv';

describe('CSV export utilities', () => {
  it('escapes commas, quotes, newlines and neutralizes spreadsheet formulas', () => {
    expect(escapeCsvCell('Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(escapeCsvCell('Lớp A, B')).toBe('"Lớp A, B"');
    expect(escapeCsvCell('Say "Hi"')).toBe('"Say ""Hi"""');
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('+123')).toBe("'+123");
  });

  it('prepends UTF-8 BOM and formats headers and rows cleanly', () => {
    const csv = buildCsvContent(
      [
        { header: 'MSSV', accessor: (r: { id: string; name: string }) => r.id },
        { header: 'Họ tên', accessor: (r: { id: string; name: string }) => r.name },
      ],
      [{ id: '20210001', name: 'Trần Thị Y' }]
    );

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toBe('\uFEFFMSSV,Họ tên\r\n20210001,Trần Thị Y');
  });
});
