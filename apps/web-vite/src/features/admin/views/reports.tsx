"use client";

import { useCallback, useState, type FormEvent } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import { adminApi, type PageResult } from "@/lib/admin-api";
import { ReportQuerySchema } from "@satisfaccion/schemas";
import { serializeReportCsv } from "./reports-csv";
import type { System } from "../types";
import { PdfPreviewModal } from "../components/pdf-preview-modal";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  EmptyState,
  ErrorPanel,
  Field,
  Icon,
  SelectInput,
  Spinner,
  TextArea,
  TextInput,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";

type ReportData = {
  from: string | null;
  to: string | null;
  systemId: string | null;
  totalEvaluations: number;
  averageRating: number;
  previousPeriod: { totalEvaluations: number; averageRating: number } | null;
  ratings: { rating: number; total: number }[];
  systems: {
    system: {
      id: string;
      name: string;
      code: string;
      description: string | null;
      baseUrl: string | null;
      integrationActive: boolean;
      triggerMoments: string[];
      frequencyInterval: number | null;
      maxEvaluations: number | null;
      frequencyUnit: string | null;
      skippedEvaluations: number;
      lastEvaluationAt: string | null;
      ratings: { rating: number; total: number }[];
    };
    averageRating: number;
    totalEvaluations: number;
  }[];
};


export function ReportsView({ theme }: { theme: "light" | "dark" }) {
  const [systemId, setSystemId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeObservations, setIncludeObservations] = useState(false);
  const [observations, setObservations] = useState("");
  const [exporting, setExporting] = useState(false);
  const [csvExporting, setCsvExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [pdfPreview, setPdfPreview] = useState<{ url: string; filename: string } | null>(null);
  const [filters, setFilters] = useState({ systemId: "", from: "", to: "" });
  const fetchSystems = useCallback(
    () => adminApi<PageResult<System>>("/systems?page=1&limit=100"),
    [],
  );
  const { data: systemResult } = useAdminQuery(fetchSystems);
  const systems = systemResult?.data ?? [];
  const fetchReport = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.systemId) params.set("systemId", filters.systemId);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    return adminApi<ReportData>(`/reports/custom?${params}`);
  }, [filters]);
  const { data, loading, error, reload } = useAdminQuery(fetchReport);

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    const nextFilters = { systemId, from, to };
    const parsed = ReportQuerySchema.safeParse({
      ...(systemId ? { systemId } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    });
    if (!parsed.success) {
      setExportError(parsed.error.issues[0]?.message ?? "Revisa los filtros del reporte.");
      return;
    }
    setFilters(nextFilters);
    void downloadPdf(nextFilters);
  }

  async function downloadCsv() {
    const parsed = ReportQuerySchema.safeParse({
      ...(systemId ? { systemId } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    });
    if (!parsed.success) {
      setExportError(parsed.error.issues[0]?.message ?? "Revisa los filtros del reporte.");
      return;
    }
    setCsvExporting(true);
    setExportError("");
    try {
      const params = new URLSearchParams(parsed.data);
      const csvData = await adminApi<ReportData>(`/reports/custom?${params}`);
      const blob = new Blob([serializeReportCsv(csvData)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeDate = (value: string, fallback: string) => value.replace(/[^0-9-]/g, "") || fallback;
      anchor.href = url;
      anchor.download = `informe-satisfaccion-${safeDate(from, "inicio")}-${safeDate(to, "actualidad")}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setExportError(caught instanceof Error ? caught.message : "No se pudo exportar el CSV.");
    } finally {
      setCsvExporting(false);
    }
  }

  async function downloadPdf(nextFilters = filters) {
    setExporting(true);
    setExportError("");
    try {
      const params = new URLSearchParams();
      if (nextFilters.systemId) params.set("systemId", nextFilters.systemId);
      if (nextFilters.from) params.set("from", nextFilters.from);
      if (nextFilters.to) params.set("to", nextFilters.to);
      const pdfData = await adminApi<ReportData>(`/reports/custom?${params}`);
      setFilters(nextFilters);
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const left = 17;
      const right = pageWidth - left;
      const width = right - left;
      let y = 13;
      const generatedAt = new Intl.DateTimeFormat("es-BO", { dateStyle: "short" }).format(new Date());
      const loadPublicLogo = (src: string) => new Promise<string | null>((resolve) => {
        const image = new Image();
        image.onload = () => {
          const scale = Math.min(1, 800 / image.naturalWidth);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(image.naturalWidth * scale);
          canvas.height = Math.round(image.naturalHeight * scale);
          const context = canvas.getContext("2d");
          if (!context) return resolve(null);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        };
        image.onerror = () => resolve(null);
        image.src = src;
      });
      const [upeaLogo, satisfactionLogo] = await Promise.all([
        loadPublicLogo("/logo_upea.png"),
        loadPublicLogo("/sistsat.png"),
      ]);
      const period = nextFilters.from || nextFilters.to
        ? `Desde ${nextFilters.from || "-"} hasta ${nextFilters.to || "-"}`
        : "Hist\u00F3rico completo";
      const triggerNames: Record<string, string> = {
        LOGIN: "LOGIN",
        LOGOUT: "LOGOUT",
        DURING: "DURANTE",
        MANUAL: "MANUAL",
      };
      const frequencyNames: Record<string, string> = { DAY: "d\u00EDa(s)", WEEK: "semana(s)", MONTH: "mes(es)", YEAR: "año(s)" };
      const systemsToPrint = pdfData.systems.length ? pdfData.systems : [{
        system: {
          id: "none", name: "Sin resultados", code: "-", description: null, baseUrl: null,
          integrationActive: false, triggerMoments: [], frequencyInterval: null, maxEvaluations: null, frequencyUnit: null,
          skippedEvaluations: 0, lastEvaluationAt: null,
          ratings: [1, 2, 3, 4, 5].map((rating) => ({ rating, total: 0 })),
        },
        averageRating: 0,
        totalEvaluations: 0,
      }];

      const section = (title: string, y: number) => {
        pdf.setTextColor(24, 49, 78);
        pdf.setFont("times", "bold");
        pdf.setFontSize(10);
        pdf.text(title, left, y + 4.5);
        pdf.setDrawColor(178, 157, 110);
        pdf.setLineWidth(.35);
        pdf.line(left, y + 7, right, y + 7);
        return y + 8;
      };
      const tableRow = (label: string, value: string, y: number) => {
        const labelWidth = 54;
        const valueLines = pdf.splitTextToSize(value || "-", width - labelWidth - 5);
        const rowHeight = valueLines.length > 1 ? 8 : 6;
        pdf.setDrawColor(190, 197, 199);
        pdf.setFillColor(247, 247, 245);
        pdf.rect(left, y, labelWidth, rowHeight, "FD");
        pdf.setFillColor(255, 255, 255);
        pdf.rect(left + labelWidth, y, width - labelWidth, rowHeight, "FD");
        pdf.setTextColor(38, 54, 68);
        pdf.setFont("times", "bold");
        pdf.setFontSize(8);
        pdf.text(label, left + 2, y + 4.2);
        pdf.setTextColor(45, 53, 60);
        pdf.setFont("times", "normal");
        pdf.setFontSize(8);
        pdf.text(valueLines.slice(0, 2), left + labelWidth + 2, y + 4.2);
        return y + rowHeight;
      };

      const drawDetailHeader = (headerY: number, title: string, subtitle: string) => {
        if (upeaLogo) pdf.addImage(upeaLogo, "PNG", left + 1, headerY, 16, 16, undefined, "FAST");
        if (satisfactionLogo) pdf.addImage(satisfactionLogo, "PNG", right - 31, headerY, 27, 18, undefined, "FAST");
        pdf.setTextColor(24, 49, 78);
        pdf.setFont("times", "bold");
        pdf.setFontSize(9);
        pdf.text("UNIVERSIDAD PUBLICA DE EL ALTO", pageWidth / 2, headerY + 5, { align: "center" });
        pdf.setFontSize(12);
        pdf.text(pdf.splitTextToSize(title, width - 72).slice(0, 1), pageWidth / 2, headerY + 11, { align: "center" });
        pdf.setTextColor(82, 91, 94);
        pdf.setFont("times", "normal");
        pdf.setFontSize(7);
        pdf.text(pdf.splitTextToSize(subtitle, width - 72).slice(0, 1), pageWidth / 2, headerY + 16, { align: "center" });
        pdf.setDrawColor(178, 157, 110);
        pdf.setLineWidth(.4);
        pdf.line(left, headerY + 20, right, headerY + 20);
      };

      const drawOverviewCover = () => {
        const selectedRow = nextFilters.systemId
          ? pdfData.systems.find((row) => row.system.id === nextFilters.systemId) ?? systemsToPrint[0]
          : null;
        const focusName = selectedRow?.system.name ?? "Todos los sistemas";
        const ratings = selectedRow?.system.ratings ?? pdfData.ratings;
        const total = selectedRow?.totalEvaluations ?? pdfData.totalEvaluations;
        const average = selectedRow?.averageRating ?? pdfData.averageRating;
        const positive = ratings.filter((rating) => rating.rating >= 4).reduce((sum, rating) => sum + rating.total, 0);
        const neutral = ratings.find((rating) => rating.rating === 3)?.total ?? 0;
        const negative = ratings.filter((rating) => rating.rating <= 2).reduce((sum, rating) => sum + rating.total, 0);
        const positivePercent = total ? Math.round((positive / total) * 100) : 0;
        const colors: [number, number, number][] = [
          [174, 86, 76], [196, 126, 67], [196, 165, 88], [105, 144, 126], [46, 105, 91],
        ];
        const drawAnnularSector = (
          cx: number,
          cy: number,
          outerRadius: number,
          innerRadius: number,
          startAngle: number,
          endAngle: number,
          color: [number, number, number],
        ) => {
          const points: [number, number][] = [];
          const steps = Math.max(5, Math.ceil(Math.abs(endAngle - startAngle) * 10));
          for (let step = 0; step <= steps; step += 1) {
            const angle = startAngle + ((endAngle - startAngle) * step) / steps;
            points.push([cx + outerRadius * Math.cos(angle), cy + outerRadius * Math.sin(angle)]);
          }
          for (let step = steps; step >= 0; step -= 1) {
            const angle = startAngle + ((endAngle - startAngle) * step) / steps;
            points.push([cx + innerRadius * Math.cos(angle), cy + innerRadius * Math.sin(angle)]);
          }
          const first = points[0];
          const relative = points.slice(1).map((point, index) => [point[0] - points[index][0], point[1] - points[index][1]]);
          pdf.setFillColor(...color);
          pdf.lines(relative, first[0], first[1], [1, 1], "F", true);
        };
        const drawPanel = (x: number, y: number, w: number, h: number, title: string) => {
          pdf.setDrawColor(190, 197, 199);
          pdf.rect(x, y, w, h, "S");
          pdf.setTextColor(24, 49, 78);
          pdf.setFont("times", "bold");
          pdf.setFontSize(7.3);
          pdf.text(pdf.splitTextToSize(title, w - 5).slice(0, 2), x + w / 2, y + 6, { align: "center" });
          pdf.setDrawColor(178, 157, 110);
          pdf.setLineWidth(.3);
          pdf.line(x + 3, y + 12, x + w - 3, y + 12);
        };

        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");
        if (upeaLogo) pdf.addImage(upeaLogo, "PNG", left + 2, 13, 20, 20, undefined, "FAST");
        if (satisfactionLogo) pdf.addImage(satisfactionLogo, "PNG", right - 39, 13, 37, 24, undefined, "FAST");
        pdf.setTextColor(24, 49, 78);
        pdf.setFont("times", "bold");
        pdf.setFontSize(9);
        pdf.text("UNIVERSIDAD P\u00DABLICA DE EL ALTO", pageWidth / 2, 18, { align: "center" });
        pdf.setFontSize(12);
        pdf.text("Resumen del cuestionario y resultados de satisfacci\u00F3n", pageWidth / 2, 26, { align: "center" });
        pdf.setFont("times", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(75, 82, 85);
        pdf.text("Encuesta de satisfacci\u00F3n del cliente", pageWidth / 2, 33, { align: "center" });
        pdf.setDrawColor(24, 49, 78);
        pdf.setLineWidth(.55);
        pdf.line(left, 39, right, 39);

        const infoY = 46;
        pdf.setDrawColor(150, 157, 158);
        pdf.setLineWidth(.25);
        pdf.rect(left, infoY, width, 13, "S");
        pdf.setTextColor(37, 56, 59);
        pdf.setFont("times", "bold");
        pdf.setFontSize(7.2);
        pdf.text(`Sistema: ${pdf.splitTextToSize(focusName, 86)[0]}`, left + 5, infoY + 5.2);
        pdf.text(`Periodo: ${period}`, right - 5, infoY + 5.2, { align: "right" });
        pdf.setFont("times", "normal");
        pdf.setFontSize(6.2);
        pdf.setTextColor(88, 104, 105);
        pdf.text(`Codigo: ${selectedRow?.system.code ?? "Todos"}`, left + 5, infoY + 10);
        pdf.text(`Respuestas: ${total.toLocaleString("es-BO")}   |   Generado: ${generatedAt}`, right - 5, infoY + 10, { align: "right" });

        const matrixY = 65;
        const matrixH = 51;
        const questionW = 59;
        const tableX = left + questionW;
        const tableW = width - questionW;
        const cellW = tableW / 5;
        pdf.setFillColor(255, 255, 255);
        pdf.setDrawColor(150, 157, 158);
        pdf.rect(left, matrixY, width, matrixH, "S");
        pdf.setTextColor(29, 60, 60);
        pdf.setFont("times", "bold");
        pdf.setFontSize(8.4);
        pdf.text(pdf.splitTextToSize("Satisfaccion general del servicio", questionW - 10).slice(0, 2), left + 5, matrixY + 12);
        pdf.setDrawColor(178, 157, 110);
        pdf.setLineWidth(.5);
        pdf.line(left + 5, matrixY + 22, left + questionW - 5, matrixY + 22);
        pdf.setTextColor(94, 111, 111);
        pdf.setFont("times", "normal");
        pdf.setFontSize(6.2);
        pdf.text(pdf.splitTextToSize("Distribucion de calificaciones de todas las respuestas registradas.", questionW - 10), left + 5, matrixY + 29);
        pdf.setTextColor(29, 60, 60);
        pdf.setFont("times", "bold");
        pdf.setFontSize(6.2);
        pdf.text("ESCALA DE SATISFACCION", left + 5, matrixY + 47);

        const scaleNames = ["1. Muy\ninsatisfecho", "2.\nInsatisfecho", "3. Neutral", "4.\nSatisfecho", "5. Muy\nsatisfecho"];
        const scaleY = matrixY + 5;
        const scaleHeaderH = 20;
        for (let index = 0; index < 5; index += 1) {
          const rating = index + 1;
          const x = tableX + index * cellW;
          pdf.setFillColor(235, 227, 205);
          pdf.setDrawColor(255, 255, 255);
          pdf.rect(x, scaleY, cellW, scaleHeaderH, "FD");
          pdf.setTextColor(36, 48, 48);
          pdf.setFont("times", "bold");
          pdf.setFontSize(5.8);
          pdf.text(scaleNames[index].split("\n"), x + cellW / 2, scaleY + 6, { align: "center" });
          const value = ratings.find((item) => item.rating === rating)?.total ?? 0;
          const percent = total ? Math.round((value / total) * 100) : 0;
          pdf.setFillColor(255, 255, 255);
          pdf.setDrawColor(205, 217, 215);
          pdf.rect(x, scaleY + scaleHeaderH, cellW, 21, "FD");
          pdf.setFillColor(...colors[index]);
          pdf.circle(x + cellW / 2, scaleY + scaleHeaderH + 6, 2.4, "F");
          pdf.setTextColor(40, 62, 61);
          pdf.setFont("times", "bold");
          pdf.setFontSize(8);
          pdf.text(value.toLocaleString("es-BO"), x + cellW / 2, scaleY + scaleHeaderH + 13.5, { align: "center" });
          pdf.setTextColor(102, 117, 116);
          pdf.setFont("times", "normal");
          pdf.setFontSize(5.8);
          pdf.text(`${percent}%`, x + cellW / 2, scaleY + scaleHeaderH + 18, { align: "center" });
        }

        const gridY = 124;
        const cardGap = 3;
        const cardW = (width - cardGap * 3) / 4;
        const cardH = 106;
        const cardXs = [0, 1, 2, 3].map((index) => left + index * (cardW + cardGap));
        drawPanel(cardXs[0], gridY, cardW, cardH, "Satisfaccion promedio");
        drawPanel(cardXs[1], gridY, cardW, cardH, "Respuestas por calificacion");
        drawPanel(cardXs[2], gridY, cardW, cardH, "Percepcion del servicio");
        drawPanel(cardXs[3], gridY, cardW, cardH, "Distribucion por nivel");

        const gaugeCx = cardXs[0] + cardW / 2;
        const gaugeCy = gridY + 50;
        const arcStart = Math.PI + .04;
        const arcEnd = Math.PI * 2 - .04;
        for (let index = 0; index < 5; index += 1) {
          const segment = (arcEnd - arcStart) / 5;
          drawAnnularSector(gaugeCx, gaugeCy, 15, 9, arcStart + index * segment + .025, arcStart + (index + 1) * segment - .025, colors[index]);
        }
        const averageClamped = Math.min(5, Math.max(1, average));
        const needleAngle = Math.PI + ((averageClamped - 1) / 4) * Math.PI;
        pdf.setDrawColor(30, 42, 43);
        pdf.setLineWidth(.8);
        if (total > 0) pdf.line(gaugeCx, gaugeCy, gaugeCx + 13 * Math.cos(needleAngle), gaugeCy + 13 * Math.sin(needleAngle));
        pdf.setFillColor(30, 42, 43);
        pdf.circle(gaugeCx, gaugeCy, 1.7, "F");
        pdf.setTextColor(28, 57, 58);
        pdf.setFont("times", "bold");
        pdf.setFontSize(15);
        pdf.text(total > 0 ? average.toFixed(1) : "—", gaugeCx, gridY + 74, { align: "center" });
        pdf.setTextColor(99, 115, 114);
        pdf.setFont("times", "normal");
        pdf.setFontSize(6.2);
        pdf.text(`de 5.0  |  ${total.toLocaleString("es-BO")} respuestas`, gaugeCx, gridY + 81, { align: "center" });
        pdf.text("1", cardXs[0] + 8, gaugeCy + 3);
        pdf.text("5", cardXs[0] + cardW - 8, gaugeCy + 3, { align: "right" });

        const histX = cardXs[1] + 5;
        const histW = cardW - 10;
        const histBottom = gridY + 78;
        const maxRatingCount = Math.max(1, ...ratings.map((item) => item.total));
        const histGap = 1.7;
        const histBarW = (histW - 4 * histGap) / 5;
        pdf.setDrawColor(217, 227, 225);
        pdf.line(histX, histBottom, histX + histW, histBottom);
        for (let index = 0; index < 5; index += 1) {
          const rating = index + 1;
          const value = ratings.find((item) => item.rating === rating)?.total ?? 0;
          const barH = (value / maxRatingCount) * 39;
          const x = histX + index * (histBarW + histGap);
          pdf.setFillColor(...colors[index]);
          if (barH > 0) pdf.roundedRect(x, histBottom - barH, histBarW, barH, .8, .8, "F");
          pdf.setTextColor(43, 62, 62);
          pdf.setFont("times", "bold");
          pdf.setFontSize(5.5);
          pdf.text(value.toLocaleString("es-BO"), x + histBarW / 2, histBottom - barH - 2, { align: "center" });
          pdf.setTextColor(99, 115, 114);
          pdf.setFont("times", "normal");
          pdf.text(String(rating), x + histBarW / 2, histBottom + 6, { align: "center" });
        }
        pdf.setTextColor(99, 115, 114);
        pdf.setFontSize(5.8);
        pdf.text("Nivel de calificacion", cardXs[1] + cardW / 2, gridY + 93, { align: "center" });

        const sentimentRows = [
          { label: "Negativa", value: negative, color: [174, 86, 76] as [number, number, number] },
          { label: "Neutral", value: neutral, color: [196, 165, 88] as [number, number, number] },
          { label: "Positiva", value: positive, color: [46, 105, 91] as [number, number, number] },
        ];
        const maxSentiment = Math.max(1, ...sentimentRows.map((item) => item.value));
        sentimentRows.forEach((item, index) => {
          const rowY = gridY + 39 + index * 19;
          pdf.setTextColor(54, 73, 73);
          pdf.setFont("times", "normal");
          pdf.setFontSize(5.8);
          pdf.text(item.label, cardXs[2] + 4, rowY);
          pdf.setFillColor(235, 241, 239);
          pdf.roundedRect(cardXs[2] + 4, rowY + 3, cardW - 13, 4, 1.5, 1.5, "F");
          pdf.setFillColor(...item.color);
          const barW = (item.value / maxSentiment) * (cardW - 13);
          if (barW > 0) pdf.roundedRect(cardXs[2] + 4, rowY + 3, barW, 4, 1.5, 1.5, "F");
          pdf.setTextColor(34, 57, 57);
          pdf.setFont("times", "bold");
          pdf.setFontSize(6);
          pdf.text(item.value.toLocaleString("es-BO"), cardXs[2] + cardW - 4, rowY + 6.2, { align: "right" });
        });
        pdf.setTextColor(99, 115, 114);
        pdf.setFont("times", "normal");
        pdf.setFontSize(5.6);
        pdf.text("Negativa: 1-2  |  Neutral: 3  |  Positiva: 4-5", cardXs[2] + cardW / 2, gridY + 99, { align: "center" });

        const donutCx = cardXs[3] + cardW / 2;
        const donutCy = gridY + 42;
        const ratingTotal = Math.max(0, ratings.reduce((sum, item) => sum + item.total, 0));
        let angle = -Math.PI / 2;
        ratings.forEach((item) => {
          const share = ratingTotal ? item.total / ratingTotal : 0;
          if (share > 0) {
            const nextAngle = angle + share * Math.PI * 2;
            drawAnnularSector(donutCx, donutCy, 17, 10, angle + .025, nextAngle - .025, colors[item.rating - 1]);
            angle = nextAngle;
          }
        });
        pdf.setTextColor(34, 57, 57);
        pdf.setFont("times", "bold");
        pdf.setFontSize(8);
        pdf.text(`${positivePercent}%`, donutCx, donutCy + 1, { align: "center" });
        pdf.setTextColor(99, 115, 114);
        pdf.setFont("times", "normal");
        pdf.setFontSize(5.5);
        pdf.text("favorables", donutCx, donutCy + 5, { align: "center" });
        const compactLabels = ["Muy insat.", "Insatis.", "Neutral", "Satis.", "Muy satis."];
        ratings.forEach((item) => {
          const rowY = gridY + 69 + (item.rating - 1) * 7;
          pdf.setFillColor(...colors[item.rating - 1]);
          pdf.circle(cardXs[3] + 5, rowY - 1, 1.1, "F");
          pdf.setTextColor(76, 93, 93);
          pdf.setFont("times", "normal");
          pdf.setFontSize(5.2);
          pdf.text(`${item.rating} ${compactLabels[item.rating - 1]}`, cardXs[3] + 8, rowY);
          const percent = ratingTotal ? Math.round((item.total / ratingTotal) * 100) : 0;
          pdf.setTextColor(35, 58, 58);
          pdf.setFont("times", "bold");
          pdf.text(`${percent}%`, cardXs[3] + cardW - 4, rowY, { align: "right" });
        });

        pdf.setDrawColor(105, 112, 112);
        pdf.setLineWidth(.35);
        pdf.line(left + 45, 246, right - 45, 246);
        pdf.setTextColor(67, 76, 77);
        pdf.setFont("times", "normal");
        pdf.setFontSize(7);
        pdf.text("Firma y sello del responsable del sistema", pageWidth / 2, 251, { align: "center" });
        pdf.setTextColor(112, 119, 120);
        pdf.setFontSize(6);
        pdf.text("Nombre completo y cargo", pageWidth / 2, 256, { align: "center" });
        pdf.setDrawColor(105, 112, 112);
        pdf.setLineWidth(.35);
        pdf.line(left, 278, right, 278);
        pdf.setTextColor(95, 115, 116);
        pdf.setFont("times", "normal");
        pdf.setFontSize(6.2);
        pdf.text(`INFORME DE SATISFACCION  |  ${generatedAt}`, left, 284);
        pdf.text("01", right, 284, { align: "right" });
      };
      drawOverviewCover();
      pdf.addPage();

      if (!nextFilters.systemId) {
        const positiveCount = pdfData.ratings
          .filter((rating) => rating.rating >= 4)
          .reduce((sum, rating) => sum + rating.total, 0);
        const positivePercent = pdfData.totalEvaluations
          ? Math.round(positiveCount / pdfData.totalEvaluations * 100)
          : 0;
        const drawTableHeader = () => {
          pdf.setFillColor(244, 244, 241);
          pdf.setDrawColor(180, 185, 185);
          pdf.rect(left, y, width, 7, "FD");
          pdf.setTextColor(38, 54, 68);
          pdf.setFont("times", "bold");
          pdf.setFontSize(7);
          pdf.text("#", left + 2, y + 4.6);
          pdf.text("Sistema", left + 10, y + 4.6);
          pdf.text("Promedio", left + 101, y + 4.6);
          pdf.text("Respuestas", left + 125, y + 4.6);
          
          pdf.text("Positivas", right - 2, y + 4.6, { align: "right" });
          y += 7;
        };
        const drawFooter = () => {
          const pages = pdf.getNumberOfPages();
          for (let page = 1; page <= pages; page += 1) {
            pdf.setPage(page);
            pdf.setDrawColor(24, 59, 91);
            pdf.line(left, pageHeight - 13, right, pageHeight - 13);
            pdf.setTextColor(95, 106, 113);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(6.5);
            pdf.text("Resumen general de satisfacción", left, pageHeight - 8);
            pdf.text(`Página ${page} de ${pages}`, right, pageHeight - 8, { align: "right" });
          }
        };

        drawDetailHeader(y, "Resumen general de satisfaccion", `${period}  |  Generado: ${generatedAt}`);
        y += 23;

        const gap = 3;
        const metricWidth = (width - gap * 2) / 3;
        const metrics = [
          ["EVALUACIONES", pdfData.totalEvaluations.toLocaleString("es-BO")],
          ["SATISFACCI\\u00D3N PROMEDIO", pdfData.averageRating.toFixed(2) + " / 5"],
          ["OPINIONES FAVORABLES", positivePercent + "%"],
        ];
        metrics.forEach(([label, value], index) => {
          const x = left + index * (metricWidth + gap);
          pdf.setFillColor(255, 255, 255);
          pdf.setDrawColor(180, 185, 185);
          pdf.rect(x, y, metricWidth, 20, "FD");
          pdf.setTextColor(76, 82, 82);
          pdf.setFont("times", "bold");
          pdf.setFontSize(6.5);
          pdf.text(label, x + 3, y + 6);
          pdf.setTextColor(24, 49, 78);
          pdf.setFont("times", "bold");
          pdf.setFontSize(13);
          pdf.text(value, x + 3, y + 15);
        });
        y += 26;
        y = section("RESULTADOS COMPARATIVOS POR SISTEMA", y);
        drawTableHeader();

        if (!pdfData.systems.length) {
          pdf.setDrawColor(158, 180, 198);
          pdf.rect(left, y, width, 9);
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(8);
          pdf.setTextColor(85, 96, 105);
          pdf.text("No hay evaluaciones registradas en el periodo seleccionado.", left + 3, y + 6);
          y += 12;
        } else {
          pdfData.systems.forEach((row, index) => {
            if (y + 6.5 > pageHeight - 21) {
              pdf.addPage();
              drawDetailHeader(12, "Resultados comparativos por sistema", period);
              y = 34;
              drawTableHeader();
            }
            const rowY = y;
            pdf.setDrawColor(190, 204, 215);
            pdf.rect(left, rowY, width, 6.5);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(7);
            pdf.setTextColor(45, 53, 60);
            pdf.text(String(index + 1).padStart(2, "0"), left + 2, rowY + 4.3);
            const systemLabel = `${row.system.name} (${row.system.code})`;
            pdf.text(pdf.splitTextToSize(systemLabel, 82).slice(0, 1), left + 10, rowY + 4.3);
            pdf.setFont("helvetica", "bold");
            pdf.setTextColor(157, 111, 28);
            pdf.text(row.averageRating.toFixed(2), left + 111, rowY + 4.3, { align: "right" });
            pdf.setTextColor(45, 53, 60);
            pdf.setFont("helvetica", "normal");
            pdf.text(row.totalEvaluations.toLocaleString("es-BO"), left + 145, rowY + 4.3, { align: "right" });
            const systemPositive = (row.system.ratings ?? [])
              .filter((rating) => rating.rating >= 4)
              .reduce((sum, rating) => sum + rating.total, 0);
            const systemPositivePercent = row.totalEvaluations
              ? Math.round(systemPositive / row.totalEvaluations * 100)
              : 0;
            pdf.text(`${systemPositivePercent}%`, right - 2, rowY + 4.3, { align: "right" });
            y += 6.5;
          });
        }

        if (y + 23 > pageHeight - 20) {
          pdf.addPage();
          y = 17;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(9);
          pdf.setTextColor(24, 59, 91);
          pdf.text("RESUMEN GENERAL - DISTRIBUCIÓN", left, y);
          y += 7;
        }
        y = section("DISTRIBUCIÓN GENERAL DE CALIFICACIONES", y + 2);
        const ratingWidth = width / 5;
        pdfData.ratings.forEach((rating, index) => {
          const x = left + index * ratingWidth;
          const percent = pdfData.totalEvaluations
            ? Math.round(rating.total / pdfData.totalEvaluations * 100)
            : 0;
          pdf.setFillColor(248, 250, 252);
          pdf.setDrawColor(190, 204, 215);
          pdf.rect(x, y, ratingWidth, 12, "FD");
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(6.5);
          pdf.setTextColor(47, 62, 75);
          pdf.text(`${rating.rating} estrellas`, x + ratingWidth / 2, y + 4.5, { align: "center" });
          pdf.setFont("helvetica", "normal");
          pdf.text(`${rating.total} (${percent}%)`, x + ratingWidth / 2, y + 9, { align: "center" });
        });
        const generalObservation = includeObservations ? observations.trim() : "";
        if (generalObservation) {
          const lines = pdf.splitTextToSize(generalObservation, width - 6);
          if (y + 9 + lines.length * 4 > pageHeight - 19) {
            pdf.addPage();
            y = 17;
          } else {
            y += 16;
          }
          y = section("OBSERVACIONES", y);
          pdf.setTextColor(45, 53, 60);
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(8);
          pdf.text(lines, left + 2, y + 4);
        }
        drawFooter();
        const allSystemsSlug = `informe-satisfaccion-todos-los-sistemas-${nextFilters.from || "inicio"}-${nextFilters.to || "actualidad"}.pdf`;
        const blob = pdf.output("blob");
        setPdfPreview({ url: URL.createObjectURL(blob), filename: allSystemsSlug });
        return;
      }

      for (const [pageIndex, row] of systemsToPrint.entries()) {
        if (pageIndex > 0) pdf.addPage();
        let y = 13;
        drawDetailHeader(y, "Informe individual de satisfaccion", `${row.system.name}  |  ${period}`);
        y += 23;

        y = section("1. DATOS DEL SISTEMA", y + 1);
        y = tableRow("Nombre del sistema", row.system.name, y);
        y = tableRow("C\u00F3digo", row.system.code, y);
        y = tableRow("URL / direcci\u00F3n", row.system.baseUrl ?? "No registrada", y);
        y = tableRow("Descripci\u00F3n", row.system.description ?? "Sin descripci\u00F3n registrada", y);
        y = tableRow("Periodo del informe", period, y);
        y = tableRow("Fecha de generaci\u00F3n", generatedAt, y);
        y += 2;

        y = section("2. DATOS DE INTEGRACI\u00D3N", y);
        y = tableRow("Estado de integraci\u00F3n", row.system.integrationActive ? "Activa" : "Inactiva", y);
        y = tableRow("M\u00E9todo de integraci\u00F3n", row.system.integrationActive ? "Widget web (SDK) mediante API" : "Sin integraci\u00F3n activa", y);
        const triggers = Array.isArray(row.system.triggerMoments) ? row.system.triggerMoments : [];
        y = tableRow("Momento de activaci\u00F3n", triggers.map((trigger) => triggerNames[trigger] ?? trigger).join(" / ") || "No configurado", y);
        const frequency = row.system.frequencyInterval && row.system.frequencyUnit
          ? `Cada ${row.system.frequencyInterval} ${frequencyNames[row.system.frequencyUnit] ?? row.system.frequencyUnit}; máximo ${row.system.maxEvaluations ?? 1}`
          : "No configurada";
        y = tableRow("Frecuencia configurada", frequency, y);
        y += 2;

        y = section("3. RESUMEN DE EVALUACIONES", y);
        y = tableRow("Evaluaciones registradas", row.totalEvaluations.toLocaleString("es-BO"), y);
        y = tableRow("Promedio de satisfacci\u00F3n", `${row.averageRating.toFixed(2)} / 5 estrellas`, y);
        const distribution = Array.isArray(row.system.ratings)
          ? row.system.ratings
          : [1, 2, 3, 4, 5].map((rating) => ({ rating, total: 0 }));
        const rowPositive = distribution.filter((rating) => rating.rating >= 4).reduce((sum, rating) => sum + rating.total, 0);
        const rowPositiveRate = row.totalEvaluations ? Math.round(rowPositive / row.totalEvaluations * 100) : 0;
        y = tableRow("Porcentaje de satisfacci\u00F3n", `${rowPositiveRate}% (calificaciones de 4 y 5)`, y);
        y = tableRow("Evaluaciones omitidas", (row.system.skippedEvaluations ?? 0).toLocaleString("es-BO"), y);
        y = tableRow("\u00DAltima evaluaci\u00F3n registrada", row.system.lastEvaluationAt ? new Intl.DateTimeFormat("es-BO", { dateStyle: "short", timeStyle: "short" }).format(new Date(row.system.lastEvaluationAt)) : "Sin evaluaciones", y);
        y += 2;

        y = section("4. DISTRIBUCI\u00D3N DE CALIFICACIONES", y);
        const countWidth = 55;
        const percentWidth = 30;
        const ratingLabelWidth = width - countWidth - percentWidth;
        const headerHeight = 7;
        pdf.setDrawColor(158, 180, 198);
        pdf.setFillColor(220, 234, 246);
        pdf.rect(left, y, ratingLabelWidth, headerHeight, "FD");
        pdf.rect(left + ratingLabelWidth, y, countWidth, headerHeight, "FD");
        pdf.rect(left + ratingLabelWidth + countWidth, y, percentWidth, headerHeight, "FD");
        pdf.setTextColor(38, 54, 68);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.2);
        pdf.text("Calificaci\u00F3n", left + 2, y + 4.7);
        pdf.text("Cantidad", left + ratingLabelWidth + 2, y + 4.7);
        pdf.text("Porcentaje", left + ratingLabelWidth + countWidth + 2, y + 4.7);
        y += headerHeight;
        for (const rating of [...distribution].sort((a, b) => b.rating - a.rating)) {
          const percent = row.totalEvaluations ? Math.round(rating.total / row.totalEvaluations * 100) : 0;
          for (const [x, cellWidth] of [[left, ratingLabelWidth], [left + ratingLabelWidth, countWidth], [left + ratingLabelWidth + countWidth, percentWidth]]) {
            pdf.setDrawColor(158, 180, 198);
            pdf.setFillColor(255, 255, 255);
            pdf.rect(x, y, cellWidth, 7, "FD");
          }
          pdf.setTextColor(45, 53, 60);
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7.2);
          pdf.text(`${rating.rating} estrella${rating.rating === 1 ? "" : "s"}`, left + 2, y + 4.7);
          pdf.text(rating.total.toLocaleString("es-BO"), left + ratingLabelWidth + 2, y + 4.7);
          pdf.text(`${percent}%`, left + ratingLabelWidth + countWidth + 2, y + 4.7);
          y += 7;
        }
        y += 2;

        const individualObservation = includeObservations ? observations.trim() : "";
        if (individualObservation) {
          const lines = pdf.splitTextToSize(individualObservation, width - 6);
          if (y + 15 + lines.length * 4 > pageHeight - 20) {
            pdf.addPage();
            y = 17;
          }
          y = section("5. OBSERVACIONES Y CONCLUSIÓN", y);
          pdf.setTextColor(45, 53, 60);
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(8);
          pdf.text(lines, left + 2, y + 4);
          y += lines.length * 4 + 7;
        } else {
          y = section("5. OBSERVACIONES Y CONCLUSIÓN", y);
          for (let line = 0; line < 3; line += 1) {
            y += 7;
            pdf.setDrawColor(100, 112, 122);
            pdf.line(left + 2, y, right - 2, y);
          }
        }
        y += 10;
        pdf.setDrawColor(65, 76, 84);
        pdf.line(left + 10, y, left + 67, y);
        pdf.line(right - 67, y, right - 10, y);
        pdf.setTextColor(85, 94, 101);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);
        pdf.text("Responsable del sistema", left + 38.5, y + 4, { align: "center" });
        pdf.text("Responsable U.T.I.C.", right - 38.5, y + 4, { align: "center" });

        pdf.setDrawColor(24, 59, 91);
        pdf.line(left, pageHeight - 13, right, pageHeight - 13);
        pdf.setTextColor(95, 106, 113);
        pdf.setFontSize(6.5);
        pdf.text(`Informe individual - P\u00E1gina ${pageIndex + 1}`, right, pageHeight - 8, { align: "right" });
      }

      const selectedSystemCode = systems.find((system) => system.id === nextFilters.systemId)?.code;
      const slug = (selectedSystemCode ?? "todos-los-sistemas")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9-]+/g, "-").toLowerCase();
      const filename = `informe-satisfaccion-${slug}-${nextFilters.from || "inicio"}-${nextFilters.to || "actualidad"}.pdf`;
      const pdfBlob = pdf.output("blob");
      setPdfPreview({ url: URL.createObjectURL(pdfBlob), filename });
    } catch (error) {
      console.error("No se pudo generar el informe PDF", error);
      setExportError(error instanceof Error ? error.message : "No se pudo generar el PDF.");
    } finally {
      setExporting(false);
    }
  }

  function closePdfPreview() {
    if (pdfPreview) URL.revokeObjectURL(pdfPreview.url);
    setPdfPreview(null);
  }

  function finishPdfDownload() {
    if (!pdfPreview) return;
    const url = pdfPreview.url;
    setPdfPreview(null);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const selectedSystem = systems.find((system) => system.id === filters.systemId);
  const positive = data?.ratings
    .filter((row) => row.rating >= 4)
    .reduce((sum, row) => sum + row.total, 0) ?? 0;
  const positiveRate = data?.totalEvaluations
    ? Math.round((positive / data.totalEvaluations) * 100)
    : 0;
  const ratingTotal = data?.ratings.reduce((sum, row) => sum + row.total, 0) ?? 0;
  const ratingChartData = data?.ratings.map((row) => ({
    label: String(row.rating),
    rating: row.rating,
    total: row.total,
    sentiment: ["Muy insatisfecho", "Insatisfecho", "Neutral", "Satisfecho", "Muy satisfecho"][row.rating - 1],
  })) ?? [];
  const sentimentData = data ? [
    { name: "Positivas", value: data.ratings.filter((row) => row.rating >= 4).reduce((sum, row) => sum + row.total, 0), color: "#16856b" },
    { name: "Neutrales", value: data.ratings.find((row) => row.rating === 3)?.total ?? 0, color: "#e5a72f" },
    { name: "Negativas", value: data.ratings.filter((row) => row.rating <= 2).reduce((sum, row) => sum + row.total, 0), color: "#d86b55" },
  ] : [];
  const systemChartData = data?.systems
    .map((row) => ({ name: row.system.name, promedio: row.averageRating, respuestas: row.totalEvaluations }))
    .sort((a, b) => a.promedio - b.promedio) ?? [];
  const ratingColors = ["#d86b55", "#e89b50", "#e5b83e", "#42a27d", "#16856b"];

  if (loading && !data) return <Spinner />;
  if (error && !data) return <ErrorPanel message={error} retry={() => void reload()} />;

  return (
    <>
      <form className="report-filter surface-card print:hidden grid grid-cols-1 gap-4 rounded-2xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-5 shadow-sm md:grid-cols-2 xl:grid-cols-5" onSubmit={applyFilters}>
        <div className="report-filter-heading flex items-center gap-3 xl:col-span-5">
          <img src={theme === "dark" ? "/sistsat_b.png" : "/sistsat.png"} alt="" aria-hidden="true" width={1536} height={1024} className="h-12 w-[72px] rounded-md object-cover" />
          <span className="grid gap-1"><b className="text-sm font-semibold text-[var(--admin-ink)]">Configura tu reporte</b><small className="text-xs text-[var(--admin-muted)]">Elige uno o todos los sistemas y define el periodo.</small></span>
        </div>
        <Field label="Sistema">
          <SelectInput value={systemId} onChange={(event) => setSystemId(event.target.value)}>
            <option value="">Todos los sistemas</option>
            {systems.map((system) => <option key={system.id} value={system.id}>{system.name} · {system.code}</option>)}
          </SelectInput>
        </Field>
        <Field label="Desde">
          <TextInput type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Hasta">
          <TextInput type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <label className="report-observations-toggle">
          <input
            type="checkbox"
            checked={includeObservations}
            onChange={(event) => setIncludeObservations(event.target.checked)}
          />
          <span>Añadir observaciones</span>
          <small>opcional</small>
        </label>
        {includeObservations && (
          <div className="report-observations-field">
            <Field label="Observaciones para el informe">
              <TextArea
                rows={3}
                maxLength={1200}
                value={observations}
                onChange={(event) => setObservations(event.target.value)}
                placeholder="Escribe aquí comentarios, conclusiones o acciones propuestas."
              />
            </Field>
            <small>{observations.length}/1200 caracteres</small>
          </div>
        )}
        <div className="flex flex-wrap gap-3 xl:col-span-5 xl:justify-self-end">
        <ShadcnButton className="min-h-10 rounded-lg bg-[var(--admin-green)] px-4 text-[var(--admin-on-accent)] hover:bg-[var(--admin-green-hover)]" type="submit" disabled={exporting || csvExporting}>
          <FileDown /> {exporting ? "Preparando PDF…" : "Descargar PDF"}
        </ShadcnButton>
        <ShadcnButton className="min-h-10 rounded-lg" type="button" variant="outline" onClick={() => void downloadCsv()} disabled={exporting || csvExporting}>
          <FileDown /> {csvExporting ? "Preparando CSV…" : "Descargar CSV"}
        </ShadcnButton>
        </div>
      </form>
      {exportError && <p className="report-export-error" role="alert">{exportError}</p>}

      {pdfPreview && (
        <PdfPreviewModal
          url={pdfPreview.url}
          filename={pdfPreview.filename}
          onClose={closePdfPreview}
          onDownload={finishPdfDownload}
        />
      )}

      <section id="printable-report" className="report-document">
        <header className="report-document-header">
          <div>
            <span className="section-kicker">REPORTE DE SATISFACCIÓN</span>
            <h2>{selectedSystem?.name ?? "Todos los sistemas"}</h2>
            <p>{filters.from || filters.to ? `${filters.from || "Inicio"} — ${filters.to || "Hoy"}` : "Histórico completo"}</p>
          </div>
          <div className="report-document-brand"><Icon name="evaluations" size={17} /> Servicio de satisfacción</div>
        </header>

        {loading ? <Spinner /> : error ? (
          <ErrorPanel message={error} retry={() => void reload()} />
        ) : data ? (
          <>
            <div className="report-summary-grid">
              <ReportMetric label="Respuestas" value={data.totalEvaluations.toLocaleString("es-BO")} detail="En el periodo seleccionado" icon="evaluations" />
              <ReportMetric label="Satisfacción promedio" value={data.averageRating.toFixed(1)} detail="Sobre 5.0 puntos" icon="star" />
              <ReportMetric label="Opiniones favorables" value={`${positiveRate}%`} detail="Calificaciones de 4 y 5" icon="spark" />
            </div>
            <section className="report-visual-summary" aria-label="Resumen visual de satisfacción">
              <div className="report-visual-heading">
                <div><span className="section-kicker">VISTA GENERAL</span><h3>¿Cómo se sienten las personas?</h3><p>Resultados para {selectedSystem?.name ?? "todos los sistemas"}.</p></div>
                {data.previousPeriod && <span className={`report-period-change ${data.averageRating >= data.previousPeriod.averageRating ? "is-positive" : "is-negative"}`}>
                  {data.averageRating >= data.previousPeriod.averageRating ? "↑" : "↓"} {Math.abs(data.averageRating - data.previousPeriod.averageRating).toFixed(1)} puntos vs. periodo anterior
                </span>}
              </div>
              <div className="report-chart-grid">
                <article className="report-chart-card report-chart-ratings">
                  <div className="report-chart-title"><div><span>01 / CALIFICACIONES</span><h4>Respuestas por nivel</h4></div><small>{ratingTotal.toLocaleString("es-BO")} respuestas</small></div>
                  {ratingTotal ? <div className="report-chart-canvas report-rating-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratingChartData} margin={{ top: 14, right: 12, left: -18, bottom: 4 }}>
                        <CartesianGrid vertical={false} stroke="var(--admin-line)" strokeDasharray="4 5" />
                        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} />
                        <Tooltip cursor={{ fill: "rgba(22,133,107,.07)" }} formatter={(value) => [`${value} respuestas`, "Cantidad"]} labelFormatter={(label) => `Calificación ${label}`} />
                        <Bar dataKey="total" name="Respuestas" radius={[7, 7, 2, 2]} maxBarSize={54}>
                          {ratingChartData.map((row) => <Cell key={row.rating} fill={ratingColors[row.rating - 1]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div> : <ReportChartEmpty />}
                  <div className="report-rating-labels"><span>1 · Muy insatisfecho</span><span>3 · Neutral</span><span>5 · Muy satisfecho</span></div>
                </article>
                <article className="report-chart-card report-chart-sentiment">
                  <div className="report-chart-title"><div><span>02 / PERCEPCIÓN</span><h4>Opiniones recibidas</h4></div></div>
                  {ratingTotal ? <div className="report-sentiment-content">
                    <div className="report-chart-canvas report-donut-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={sentimentData} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="91%" paddingAngle={3} stroke="none">
                            {sentimentData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                          </Pie>
                          <Tooltip formatter={(value, name) => [`${value} respuestas`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="report-donut-center"><b>{positiveRate}%</b><span>positivas</span></div>
                    </div>
                    <div className="report-sentiment-legend">{sentimentData.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><b>{item.value.toLocaleString("es-BO")}</b></div>)}</div>
                  </div> : <ReportChartEmpty />}
                </article>
              </div>
            </section>
            {!filters.systemId && (
              <section className="report-chart-card report-systems-chart">
                <div className="report-chart-title"><div><span>03 / COMPARACIÓN</span><h4>Satisfacción por sistema</h4></div><small>Promedio sobre 5 · {data.systems.length} sistemas</small></div>
                {systemChartData.length ? <div className="report-chart-canvas report-system-chart-canvas" style={{ height: Math.max(220, systemChartData.length * 56) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={systemChartData} layout="vertical" margin={{ top: 4, right: 34, left: 8, bottom: 4 }}>
                      <CartesianGrid horizontal={false} stroke="var(--admin-line)" strokeDasharray="4 5" />
                      <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tickLine={false} axisLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={140} tickLine={false} axisLine={false} tick={{ fill: "var(--admin-ink)", fontSize: 12 }} />
                      <Tooltip formatter={(value) => [`${Number(value).toFixed(1)} / 5`, "Promedio"]} />
                      <Bar dataKey="promedio" name="Promedio" fill="#16856b" radius={[2, 8, 8, 2]} maxBarSize={25}>
                        {systemChartData.map((row) => <Cell key={row.name} fill={row.promedio >= 4 ? "#16856b" : row.promedio >= 3 ? "#e5a72f" : "#d86b55"} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div> : <EmptyState title="Sin resultados" message="No hay evaluaciones de sistemas en este periodo." />}
              </section>
            )}
            <p className="report-generated">Generado el {new Intl.DateTimeFormat("es-BO", { dateStyle: "long" }).format(new Date())}</p>
          </>
        ) : null}
      </section>
      {exporting && <p className="report-generated">Preparando el informe para descargar…</p>}
    </>
  );
}

function ReportChartEmpty() {
  return <div className="report-chart-empty"><span>—</span><b>Aún no hay respuestas</b><small>El gráfico se completará al recibir evaluaciones.</small></div>;
}

function ReportMetric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: "evaluations" | "star" | "spark" }) {
  return (
    <article className="stat-card">
      <div className="stat-top"><span className="stat-label">{label}</span><span className="stat-icon mint"><Icon name={icon} size={17} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom"><span>{detail}</span></div>
    </article>
  );
}
