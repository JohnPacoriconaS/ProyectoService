export type CsvReport = {
  from: string | null;
  to: string | null;
  systemId: string | null;
  totalEvaluations: number;
  averageRating: number;
  ratings: { rating: number; total: number }[];
  systems: {
    system: {
      id: string;
      name: string;
      code: string;
      skippedEvaluations: number;
      lastEvaluationAt: string | null;
      ratings: { rating: number; total: number }[];
    };
    averageRating: number;
    totalEvaluations: number;
  }[];
};

function cell(value: string | number | null | undefined): string {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function counts(ratings: { rating: number; total: number }[]): number[] {
  return [1, 2, 3, 4, 5].map((rating) => ratings.find((row) => row.rating === rating)?.total ?? 0);
}

export function serializeReportCsv(report: CsvReport): string {
  const header = [
    'Tipo', 'Sistema', 'Codigo', 'Promedio', 'Total evaluaciones',
    'Calificacion 1', 'Calificacion 2', 'Calificacion 3', 'Calificacion 4', 'Calificacion 5',
    'Omitidas', 'Ultima evaluacion', 'Desde', 'Hasta',
  ];
  const summarySystem = report.systems.find((row) => row.system.id === report.systemId);
  const rows: (string | number | null)[][] = [[
    'GENERAL',
    summarySystem?.system.name ?? (report.systemId ? '' : 'Todos los sistemas'),
    summarySystem?.system.code ?? '',
    report.averageRating,
    report.totalEvaluations,
    ...counts(report.ratings),
    null,
    null,
    report.from,
    report.to,
  ]];

  for (const row of report.systems) {
    rows.push([
      'SISTEMA',
      row.system.name,
      row.system.code,
      row.averageRating,
      row.totalEvaluations,
      ...counts(row.system.ratings),
      row.system.skippedEvaluations,
      row.system.lastEvaluationAt,
      report.from,
      report.to,
    ]);
  }

  return `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
