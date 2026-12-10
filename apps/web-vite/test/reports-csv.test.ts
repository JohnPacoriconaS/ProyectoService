import { describe, expect, it } from 'vitest';
import { serializeReportCsv } from '../src/features/admin/views/reports-csv';

describe('CSV report export', () => {
  it('serializes persisted report totals and system distributions as UTF-8 CSV', () => {
    const csv = serializeReportCsv({
      from: '2026-01-01',
      to: '2026-01-31',
      systemId: null,
      totalEvaluations: 3,
      averageRating: 4.33,
      ratings: [
        { rating: 1, total: 0 },
        { rating: 2, total: 1 },
        { rating: 3, total: 0 },
        { rating: 4, total: 0 },
        { rating: 5, total: 2 },
      ],
      systems: [{
        system: {
          id: 'system-1',
          name: 'Biblioteca, central',
          code: 'BIB',
          skippedEvaluations: 1,
          lastEvaluationAt: '2026-01-28T12:00:00.000Z',
          ratings: [{ rating: 2, total: 1 }, { rating: 5, total: 2 }],
        },
        averageRating: 4,
        totalEvaluations: 3,
      }],
    });

    expect(csv.startsWith('\uFEFFTipo,Sistema,Codigo')).toBe(true);
    expect(csv).toContain('GENERAL,Todos los sistemas,,4.33,3,0,1,0,0,2,,,2026-01-01,2026-01-31');
    expect(csv).toContain('"Biblioteca, central",BIB,4,3,0,1,0,0,2,1,2026-01-28T12:00:00.000Z');
  });

  it('escapes quotes and neutralizes spreadsheet formulas in text cells', () => {
    const csv = serializeReportCsv({
      from: null,
      to: null,
      systemId: null,
      totalEvaluations: 0,
      averageRating: 0,
      ratings: [],
      systems: [{
        system: {
          id: 'system-1',
          name: '=IMPORT("unsafe")',
          code: '"CODE"',
          skippedEvaluations: 0,
          lastEvaluationAt: null,
          ratings: [],
        },
        averageRating: 0,
        totalEvaluations: 0,
      }],
    });

    expect(csv).toContain("\"'=IMPORT(\"\"unsafe\"\")\"");
    expect(csv).toContain('"""CODE"""');
  });
});
