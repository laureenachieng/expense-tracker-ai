import { format, parseISO } from "date-fns";
import { Expense, Category, CATEGORIES } from "./types";
import type { ExportFormat } from "./exportStore";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExportPayload {
  filename: string;
  mimeType: string;
  content: string;
}

export interface ExportTemplate {
  id: string;
  label: string;
  description: string;
  iconName: string; // Lucide icon name
  defaultFormat: ExportFormat;
  color: string; // Tailwind classes for the icon container
  accentColor: string; // Tailwind classes for accent text
  build: (expenses: Expense[], format: ExportFormat) => ExportPayload;
}

// ─── Serialization helpers ────────────────────────────────────────────────────

function toCSV(headers: string[], rows: (string | number)[][]): string {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
}

function toTSV(headers: string[], rows: (string | number)[][]): string {
  return [
    headers.join("\t"),
    ...rows.map((r) => r.map(String).join("\t")),
  ].join("\n");
}

function serialize(
  headers: string[],
  rows: (string | number)[][],
  jsonData: object,
  fmt: ExportFormat
): { content: string; mimeType: string; ext: string } {
  if (fmt === "json") {
    return { content: JSON.stringify(jsonData, null, 2), mimeType: "application/json", ext: "json" };
  }
  if (fmt === "tsv") {
    return { content: toTSV(headers, rows), mimeType: "text/tab-separated-values", ext: "tsv" };
  }
  return { content: toCSV(headers, rows), mimeType: "text/csv", ext: "csv" };
}

export function triggerDownload(payload: ExportPayload, ext: string): void {
  const blob = new Blob([payload.content], { type: payload.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${payload.filename}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Template builders ────────────────────────────────────────────────────────

function buildTaxReport(expenses: Expense[], fmt: ExportFormat): ExportPayload {
  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  const headers = ["Year", "Category", "Date", "Description", "Amount"];
  const rows = sorted.map((e) => [
    parseISO(e.date).getFullYear(),
    e.category,
    e.date,
    e.description,
    e.amount.toFixed(2),
  ]);

  // Group by year+category for JSON
  const grouped: Record<string, Record<string, number>> = {};
  sorted.forEach((e) => {
    const yr = String(parseISO(e.date).getFullYear());
    grouped[yr] = grouped[yr] ?? {};
    grouped[yr][e.category] = (grouped[yr][e.category] ?? 0) + e.amount;
  });

  const { content, mimeType, ext } = serialize(headers, rows, grouped, fmt);
  const dateTag = format(new Date(), "yyyy");
  return { filename: `tax-report-${dateTag}`, mimeType, content };
}

function buildMonthlySummary(expenses: Expense[], fmt: ExportFormat): ExportPayload {
  const byMonth: Record<string, { total: number; count: number }> = {};
  expenses.forEach((e) => {
    try {
      const key = format(parseISO(e.date), "yyyy-MM");
      byMonth[key] = byMonth[key] ?? { total: 0, count: 0 };
      byMonth[key].total += e.amount;
      byMonth[key].count += 1;
    } catch {
      // skip bad dates
    }
  });

  const months = Object.keys(byMonth).sort();
  const headers = ["Month", "Total", "Count", "Average"];
  const rows = months.map((m) => {
    const { total, count } = byMonth[m];
    return [m, total.toFixed(2), count, (total / count).toFixed(2)];
  });
  const jsonData = months.map((m) => ({
    month: m,
    total: byMonth[m].total,
    count: byMonth[m].count,
    average: byMonth[m].total / byMonth[m].count,
  }));

  const { content, mimeType, ext } = serialize(headers, rows, jsonData, fmt);
  const dateTag = format(new Date(), "yyyy-MM");
  return { filename: `monthly-summary-${dateTag}`, mimeType, content };
}

function buildCategoryAnalysis(expenses: Expense[], fmt: ExportFormat): ExportPayload {
  const grandTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const stats: Record<
    Category,
    { total: number; count: number; min: number; max: number }
  > = {} as never;
  CATEGORIES.forEach((cat) => {
    stats[cat] = { total: 0, count: 0, min: Infinity, max: -Infinity };
  });
  expenses.forEach((e) => {
    const s = stats[e.category];
    s.total += e.amount;
    s.count += 1;
    s.min = Math.min(s.min, e.amount);
    s.max = Math.max(s.max, e.amount);
  });

  const headers = ["Category", "Total", "Count", "Average", "Min", "Max", "% of Spend"];
  const rows = CATEGORIES.map((cat) => {
    const { total, count, min, max } = stats[cat];
    const avg = count > 0 ? total / count : 0;
    const pct = grandTotal > 0 ? ((total / grandTotal) * 100).toFixed(1) : "0.0";
    return [
      cat,
      total.toFixed(2),
      count,
      avg.toFixed(2),
      count > 0 ? min.toFixed(2) : "0.00",
      count > 0 ? max.toFixed(2) : "0.00",
      pct,
    ];
  });
  const jsonData = CATEGORIES.map((cat) => {
    const { total, count, min, max } = stats[cat];
    return {
      category: cat,
      total,
      count,
      average: count > 0 ? total / count : 0,
      min: count > 0 ? min : 0,
      max: count > 0 ? max : 0,
      percentOfSpend: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
    };
  });

  const { content, mimeType, ext } = serialize(headers, rows, jsonData, fmt);
  const dateTag = format(new Date(), "yyyy-MM-dd");
  return { filename: `category-analysis-${dateTag}`, mimeType, content };
}

function buildFullBackup(expenses: Expense[], _fmt: ExportFormat): ExportPayload {
  const content = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: "1.0",
      count: expenses.length,
      expenses,
    },
    null,
    2
  );
  const dateTag = format(new Date(), "yyyy-MM-dd");
  return { filename: `full-backup-${dateTag}`, mimeType: "application/json", content };
}

// ─── Template registry ────────────────────────────────────────────────────────

export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: "tax-report",
    label: "Tax Report",
    description: "All expenses grouped by year and category — ready for your accountant.",
    iconName: "FileText",
    defaultFormat: "csv",
    color: "bg-indigo-100 text-indigo-600",
    accentColor: "text-indigo-600",
    build: buildTaxReport,
  },
  {
    id: "monthly-summary",
    label: "Monthly Summary",
    description: "Month-by-month totals, counts, and averages across your full history.",
    iconName: "CalendarDays",
    defaultFormat: "csv",
    color: "bg-emerald-100 text-emerald-600",
    accentColor: "text-emerald-600",
    build: buildMonthlySummary,
  },
  {
    id: "category-analysis",
    label: "Category Analysis",
    description: "Per-category breakdown with min, max, average, and share of spend.",
    iconName: "PieChart",
    defaultFormat: "csv",
    color: "bg-amber-100 text-amber-600",
    accentColor: "text-amber-600",
    build: buildCategoryAnalysis,
  },
  {
    id: "full-backup",
    label: "Full Backup",
    description: "Complete JSON snapshot of all expense data including metadata.",
    iconName: "Archive",
    defaultFormat: "json",
    color: "bg-violet-100 text-violet-600",
    accentColor: "text-violet-600",
    build: buildFullBackup,
  },
];

export function getTemplate(id: string): ExportTemplate | undefined {
  return EXPORT_TEMPLATES.find((t) => t.id === id);
}

export function runTemplateDownload(
  templateId: string,
  expenses: Expense[],
  fmt: ExportFormat
): void {
  const tpl = getTemplate(templateId);
  if (!tpl) return;
  const payload = tpl.build(expenses, fmt);
  // Full backup is always JSON
  const ext = templateId === "full-backup" ? "json" : fmt;
  triggerDownload(payload, ext);
}
