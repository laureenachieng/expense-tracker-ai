"use client";

import { useState, useEffect, useCallback } from "react";
import {
  X,
  LayoutTemplate,
  Cloud,
  Clock,
  History,
  Share2,
  FileText,
  CalendarDays,
  PieChart,
  Archive,
  Download,
  Mail,
  CheckCircle2,
  XCircle,
  Loader2,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Link2,
  QrCode,
  Plus,
  Pause,
  Play,
  ChevronRight,
  Zap,
  PlugZap,
  Unplug,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { Expense } from "@/lib/types";
import {
  ExportFormat,
  CloudDestination,
  ExportSchedule,
  ScheduleCadence,
  CloudConnectionStatus,
  useExportHistory,
  useExportSchedules,
  useCloudConnections,
  computeNextRunAt,
} from "@/lib/exportStore";
import {
  EXPORT_TEMPLATES,
  ExportTemplate,
  runTemplateDownload,
  getTemplate,
} from "@/lib/exportTemplates";
import { generateId } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type HubTab = "templates" | "destinations" | "schedule" | "history" | "share";

const TABS: { id: HubTab; label: string; Icon: React.ElementType }[] = [
  { id: "templates", label: "Templates", Icon: LayoutTemplate },
  { id: "destinations", label: "Cloud", Icon: Cloud },
  { id: "schedule", label: "Schedule", Icon: Clock },
  { id: "history", label: "History", Icon: History },
  { id: "share", label: "Share", Icon: Share2 },
];

const TEMPLATE_ICONS: Record<string, React.ElementType> = {
  FileText,
  CalendarDays,
  PieChart,
  Archive,
};

// ─── Destination metadata ─────────────────────────────────────────────────────

const DESTINATION_META: Record<
  CloudDestination,
  { label: string; subtitle: string; Icon: React.ElementType; color: string }
> = {
  download: {
    label: "Local Download",
    subtitle: "Save directly to your device",
    Icon: Download,
    color: "bg-slate-100 text-slate-600",
  },
  email: {
    label: "Email",
    subtitle: "Send to any email address",
    Icon: Mail,
    color: "bg-blue-100 text-blue-600",
  },
  "google-sheets": {
    label: "Google Sheets",
    subtitle: "Auto-populate a spreadsheet",
    Icon: ({ size }: { size: number }) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="4" y="2" width="16" height="20" rx="2" fill="#34A853" />
        <rect x="7" y="7" width="10" height="1.5" rx="0.5" fill="white" />
        <rect x="7" y="10.5" width="10" height="1.5" rx="0.5" fill="white" />
        <rect x="7" y="14" width="6" height="1.5" rx="0.5" fill="white" />
      </svg>
    ),
    color: "bg-green-100 text-green-600",
  },
  dropbox: {
    label: "Dropbox",
    subtitle: "Upload to your Dropbox folder",
    Icon: ({ size }: { size: number }) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="#0061FE">
        <path d="M12 4.5L6 8.25l6 3.75 6-3.75L12 4.5zM6 15.75l6 3.75 6-3.75-6-3.75-6 3.75zM6 8.25l-6 3.75 6 3.75 6-3.75-6-3.75zM18 8.25l-6 3.75 6 3.75 6-3.75-6-3.75z" />
      </svg>
    ),
    color: "bg-blue-100 text-blue-600",
  },
  onedrive: {
    label: "OneDrive",
    subtitle: "Sync with Microsoft OneDrive",
    Icon: ({ size }: { size: number }) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M13.5 10a5 5 0 00-9.5 2.5H4a4 4 0 000 8h14a3 3 0 000-6h-.5A5 5 0 0013.5 10z"
          fill="#0078D4"
        />
      </svg>
    ),
    color: "bg-sky-100 text-sky-600",
  },
  icloud: {
    label: "iCloud Drive",
    subtitle: "Save to your Apple iCloud",
    Icon: ({ size }: { size: number }) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M17 8a5 5 0 00-9.9-1A4 4 0 007 15h10a3 3 0 000-6h-.05A5.02 5.02 0 0017 8z"
          fill="#3b82f6"
        />
      </svg>
    ),
    color: "bg-sky-100 text-sky-600",
  },
};

// ─── QR Code (pseudo-visual, no library) ─────────────────────────────────────

function pseudoQR(url: string): boolean[][] {
  const SIZE = 21;
  const grid: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

  // Scatter dots based on URL content
  for (let i = 0; i < url.length; i++) {
    const code = url.charCodeAt(i);
    const row = (i * 3 + code) % SIZE;
    const col = (code * 2 + i) % SIZE;
    grid[row][col] = true;
    grid[col % SIZE][row % SIZE] = true;
  }

  // Finder pattern — top-left 7×7 square border (makes it look credibly QR-ish)
  for (let i = 0; i < 7; i++) {
    grid[0][i] = grid[6][i] = grid[i][0] = grid[i][6] = true;
  }
  for (let i = 1; i < 6; i++) grid[3][i] = false; // inner gap
  grid[3][3] = true; // center dot

  // Bottom-left finder
  for (let i = 14; i < SIZE; i++) {
    grid[i][0] = grid[i][6] = true;
  }
  grid[14][0] = grid[20][0] = grid[14][6] = grid[20][6] = true;
  for (let i = 14; i <= 20; i++) {
    grid[14][i % 7] = true;
    grid[20][i % 7] = true;
  }

  return grid;
}

function QRCodeSVG({ url }: { url: string }) {
  const grid = pseudoQR(url);
  const CELL = 7;
  const SIZE = 21 * CELL;
  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="rounded">
      <rect width={SIZE} height={SIZE} fill="white" />
      {grid.map((row, r) =>
        row.map(
          (filled, c) =>
            filled && (
              <rect
                key={`${r}-${c}`}
                x={c * CELL + 0.5}
                y={r * CELL + 0.5}
                width={CELL - 1}
                height={CELL - 1}
                fill="#0f172a"
                rx="1"
              />
            )
        )
      )}
    </svg>
  );
}

// ─── Section: Templates ───────────────────────────────────────────────────────

function TemplatesSection({
  expenses,
  addEntry,
}: {
  expenses: Expense[];
  addEntry: ReturnType<typeof useExportHistory>["addEntry"];
}) {
  const [selectedFormats, setSelectedFormats] = useState<Record<string, ExportFormat>>(
    () => Object.fromEntries(EXPORT_TEMPLATES.map((t) => [t.id, t.defaultFormat]))
  );
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);

  function handleExport(tpl: ExportTemplate) {
    if (expenses.length === 0) return;
    const fmt = selectedFormats[tpl.id];
    setExportingId(tpl.id);

    setTimeout(() => {
      runTemplateDownload(tpl.id, expenses, fmt);
      addEntry({
        templateId: tpl.id,
        templateLabel: tpl.label,
        format: fmt,
        recordCount: expenses.length,
        destination: "download",
        status: "success",
      });
      setExportingId(null);
      setDoneId(tpl.id);
      setTimeout(() => setDoneId((d) => (d === tpl.id ? null : d)), 2000);
    }, 700);
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Pre-configured exports optimized for specific use cases. Pick a template, choose your
          format, and download in one click.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {EXPORT_TEMPLATES.map((tpl) => {
          const Icon = TEMPLATE_ICONS[tpl.iconName] ?? FileText;
          const isExporting = exportingId === tpl.id;
          const isDone = doneId === tpl.id;
          const fmt = selectedFormats[tpl.id];
          const isBackup = tpl.id === "full-backup";

          return (
            <div
              key={tpl.id}
              className="group flex items-start gap-3 p-4 bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all"
            >
              <div className={`shrink-0 p-2 rounded-lg ${tpl.color}`}>
                <Icon size={18} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{tpl.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  {!isBackup && (
                    <select
                      value={fmt}
                      onChange={(e) =>
                        setSelectedFormats((prev) => ({
                          ...prev,
                          [tpl.id]: e.target.value as ExportFormat,
                        }))
                      }
                      className="text-xs border border-slate-200 rounded-md px-2 py-1 text-slate-600 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    >
                      <option value="csv">CSV</option>
                      <option value="json">JSON</option>
                      <option value="tsv">TSV</option>
                    </select>
                  )}
                  {isBackup && (
                    <span className="text-xs bg-violet-50 text-violet-600 border border-violet-200 px-2 py-1 rounded-md font-medium">
                      JSON only
                    </span>
                  )}

                  <button
                    onClick={() => handleExport(tpl)}
                    disabled={isExporting || expenses.length === 0}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                      isDone
                        ? "bg-green-100 text-green-700"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white disabled:bg-indigo-300"
                    } disabled:cursor-not-allowed`}
                  >
                    {isExporting ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        Exporting…
                      </>
                    ) : isDone ? (
                      <>
                        <Check size={12} />
                        Exported!
                      </>
                    ) : (
                      <>
                        <Download size={12} />
                        Export
                      </>
                    )}
                  </button>

                  {expenses.length === 0 && (
                    <span className="text-xs text-slate-400">No data</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {expenses.length > 0 && (
        <p className="text-xs text-slate-400 text-center pt-1">
          {expenses.length} expense{expenses.length !== 1 ? "s" : ""} available to export
        </p>
      )}
    </div>
  );
}

// ─── Section: Destinations ────────────────────────────────────────────────────

function DestinationsSection() {
  const { connections, connect, disconnect } = useCloudConnections();
  const [emailInput, setEmailInput] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);

  function handleConnect(dest: CloudDestination) {
    if (dest === "email") {
      connect(dest, emailInput || undefined);
    } else {
      connect(dest);
    }
  }

  function handleEmailSend() {
    setEmailSaved(true);
    setTimeout(() => setEmailSaved(false), 2000);
  }

  const statuses: Record<CloudDestination, CloudConnectionStatus> = Object.fromEntries(
    connections.map((c) => [c.destination, c.status])
  ) as Record<CloudDestination, CloudConnectionStatus>;

  const destinations: CloudDestination[] = [
    "email",
    "google-sheets",
    "dropbox",
    "onedrive",
    "icloud",
    "download",
  ];

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400 leading-relaxed">
        Connect your accounts to send exports directly to cloud services. Connections are stored
        locally — no credentials leave your device.
      </p>

      {destinations.map((dest) => {
        const meta = DESTINATION_META[dest];
        const status = statuses[dest] ?? "disconnected";
        const conn = connections.find((c) => c.destination === dest);
        const { Icon } = meta;

        return (
          <div
            key={dest}
            className="p-4 bg-white rounded-xl border border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${meta.color}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{meta.label}</p>
                  <p className="text-xs text-slate-400">{meta.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {status === "connected" && (
                  <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                    Connected
                  </span>
                )}
                {status === "connecting" && (
                  <span className="flex items-center gap-1 text-xs text-amber-600">
                    <Loader2 size={12} className="animate-spin" /> Connecting…
                  </span>
                )}

                {dest === "download" ? (
                  <span className="text-xs text-slate-400 italic">Always available</span>
                ) : status === "disconnected" ? (
                  <button
                    onClick={() => handleConnect(dest)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                  >
                    <PlugZap size={12} />
                    Connect
                  </button>
                ) : status === "connected" ? (
                  <button
                    onClick={() => disconnect(dest)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 bg-slate-100 hover:bg-red-50 rounded-lg transition-colors border border-slate-200"
                  >
                    <Unplug size={12} />
                    Disconnect
                  </button>
                ) : null}
              </div>
            </div>

            {/* Extra UI for connected services */}
            {dest === "email" && status === "connected" && (
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="recipient@example.com"
                  className="flex-1 text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700"
                />
                <button
                  onClick={handleEmailSend}
                  disabled={!emailInput}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-lg transition-colors"
                >
                  {emailSaved ? <Check size={12} /> : <Mail size={12} />}
                  {emailSaved ? "Saved!" : "Set"}
                </button>
              </div>
            )}

            {dest === "google-sheets" && status === "connected" && (
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <Zap size={12} className="text-green-500 shrink-0" />
                <p className="text-xs text-slate-500">
                  New exports will auto-append to your connected sheet.{" "}
                  <span className="text-slate-400">(Simulated — no real OAuth)</span>
                </p>
              </div>
            )}

            {(dest === "dropbox" || dest === "onedrive" || dest === "icloud") &&
              status === "connected" && (
                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <CheckCircle2 size={12} className="text-green-500 shrink-0" />
                  <p className="text-xs text-slate-500">
                    Connected{conn?.connectedAt ? ` · ${format(parseISO(conn.connectedAt), "MMM d, yyyy")}` : ""}
                    {" "}· Files saved to{" "}
                    <span className="font-medium text-slate-700">/ExpenseTracker/</span>
                  </p>
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Section: Schedule ────────────────────────────────────────────────────────

function ScheduleSection() {
  const { schedules, addSchedule, deleteSchedule, toggleSchedule } = useExportSchedules();
  const [label, setLabel] = useState("");
  const [templateId, setTemplateId] = useState(EXPORT_TEMPLATES[0].id);
  const [cadence, setCadence] = useState<ScheduleCadence>("weekly");
  const [fmt, setFmt] = useState<ExportFormat>("csv");
  const [showForm, setShowForm] = useState(false);
  const [added, setAdded] = useState(false);

  function handleAdd() {
    if (!label.trim()) return;
    addSchedule({
      label: label.trim(),
      templateId,
      cadence,
      format: fmt,
      destination: "download",
      enabled: true,
    });
    setLabel("");
    setAdded(true);
    setShowForm(false);
    setTimeout(() => setAdded(false), 2000);
  }

  const CADENCE_LABELS: Record<ScheduleCadence, string> = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-slate-400 leading-relaxed flex-1">
          Set up automatic recurring exports. Your device's export history will log each run.
        </p>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
        >
          <Plus size={12} />
          New
        </button>
      </div>

      {added && (
        <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle2 size={13} />
          Schedule added successfully.
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            New Schedule
          </p>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Weekly backup"
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white text-slate-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Template</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 bg-white text-slate-700"
              >
                {EXPORT_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Format</label>
              <select
                value={fmt}
                onChange={(e) => setFmt(e.target.value as ExportFormat)}
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 bg-white text-slate-700"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="tsv">TSV</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5">Cadence</label>
            <div className="flex gap-1.5">
              {(["daily", "weekly", "monthly"] as ScheduleCadence[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCadence(c)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                    cadence === c
                      ? "bg-indigo-600 text-white border-transparent"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {CADENCE_LABELS[c]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!label.trim()}
              className="flex-1 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 rounded-lg transition-colors"
            >
              Add Schedule
            </button>
          </div>
        </div>
      )}

      {/* Schedule list */}
      {schedules.length === 0 && !showForm && (
        <div className="text-center py-10 text-slate-400">
          <Clock size={28} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">No schedules yet.</p>
          <p className="text-xs mt-1">Click "New" to set up a recurring export.</p>
        </div>
      )}

      {schedules.map((s) => {
        const tpl = getTemplate(s.templateId);
        return (
          <div
            key={s.id}
            className={`p-4 rounded-xl border transition-all ${
              s.enabled
                ? "bg-white border-slate-200"
                : "bg-slate-50 border-slate-200 opacity-60"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{s.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tpl?.label ?? s.templateId} · {s.format.toUpperCase()} ·{" "}
                  <span className="capitalize">{s.cadence}</span>
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleSchedule(s.id)}
                  title={s.enabled ? "Pause" : "Resume"}
                  className={`p-1.5 rounded-lg transition-colors ${
                    s.enabled
                      ? "text-amber-500 hover:bg-amber-50"
                      : "text-green-600 hover:bg-green-50"
                  }`}
                >
                  {s.enabled ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                  onClick={() => deleteSchedule(s.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <div
                className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                  s.enabled
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${s.enabled ? "bg-green-500" : "bg-slate-400"}`}
                />
                {s.enabled ? "Active" : "Paused"}
              </div>
              <ChevronRight size={12} className="text-slate-300" />
              <span className="text-xs text-slate-500">
                Next: {format(parseISO(s.nextRunAt), "MMM d, yyyy 'at' h:mm a")}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Section: History ─────────────────────────────────────────────────────────

function HistorySection({
  expenses,
  addEntry,
}: {
  expenses: Expense[];
  addEntry: ReturnType<typeof useExportHistory>["addEntry"];
}) {
  const { history, rerunEntry, clearHistory } = useExportHistory();

  function handleRerun(id: string) {
    rerunEntry(id, () => {
      // After rerun success, also do an actual download
      const entry = history.find((e) => e.id === id);
      if (entry) {
        runTemplateDownload(entry.templateId, expenses, entry.format);
      }
    });
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400">
        <History size={28} className="mx-auto mb-2 opacity-40" />
        <p className="text-sm">No exports yet.</p>
        <p className="text-xs mt-1">Run a template to start building your export history.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">{history.length} export{history.length !== 1 ? "s" : ""} logged</p>
        <button
          onClick={clearHistory}
          className="text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1"
        >
          <Trash2 size={11} />
          Clear history
        </button>
      </div>

      <div className="space-y-2">
        {history.map((entry) => (
          <div
            key={entry.id}
            className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-200"
          >
            {/* Status icon */}
            <div className="mt-0.5 shrink-0">
              {entry.status === "success" && (
                <CheckCircle2 size={16} className="text-green-500" />
              )}
              {entry.status === "failed" && <XCircle size={16} className="text-red-500" />}
              {entry.status === "running" && (
                <Loader2 size={16} className="text-indigo-500 animate-spin" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-slate-800">{entry.templateLabel}</span>
                <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                  {entry.format.toUpperCase()}
                </span>
                <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">
                  {entry.destination}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {format(parseISO(entry.timestamp), "MMM d, yyyy 'at' h:mm a")} ·{" "}
                {entry.recordCount} record{entry.recordCount !== 1 ? "s" : ""}
              </p>
              {entry.errorMessage && (
                <p className="text-xs text-red-500 mt-0.5">{entry.errorMessage}</p>
              )}
            </div>

            {entry.status !== "running" && (
              <button
                onClick={() => handleRerun(entry.id)}
                title="Re-run this export"
                className="shrink-0 p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <RefreshCw size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Section: Share ───────────────────────────────────────────────────────────

type ShareExpiry = "1d" | "7d" | "30d" | "never";
const EXPIRY_LABELS: Record<ShareExpiry, string> = {
  "1d": "1 day",
  "7d": "7 days",
  "30d": "30 days",
  never: "Never",
};

function ShareSection({ expenses }: { expenses: Expense[] }) {
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<ShareExpiry>("7d");
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  function generateLink() {
    setGenerating(true);
    setTimeout(() => {
      const id = generateId();
      setShareLink(`https://expensetracker.app/share/${id}`);
      setGenerating(false);
    }, 800);
  }

  function copyLink() {
    if (!shareLink) return;
    navigator.clipboard.writeText(shareLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function revokeLink() {
    setShareLink(null);
    setCopied(false);
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-400 leading-relaxed">
        Generate a shareable read-only link to your expense data. Links are simulated — no data
        leaves your device.
      </p>

      {/* Expiry selector */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Link Expiry
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {(["1d", "7d", "30d", "never"] as ShareExpiry[]).map((e) => (
            <button
              key={e}
              onClick={() => setExpiry(e)}
              className={`py-2 text-xs font-medium rounded-lg border transition-all ${
                expiry === e
                  ? "bg-indigo-600 text-white border-transparent"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {EXPIRY_LABELS[e]}
            </button>
          ))}
        </div>
      </div>

      {/* Generate button */}
      {!shareLink && (
        <button
          onClick={generateLink}
          disabled={generating || expenses.length === 0}
          className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl transition-colors"
        >
          {generating ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Generating link…
            </>
          ) : (
            <>
              <Link2 size={15} />
              Generate Shareable Link
            </>
          )}
        </button>
      )}

      {/* Link display */}
      {shareLink && (
        <div className="space-y-4">
          {/* URL box */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Your Link
            </p>
            <div className="flex items-stretch gap-0 rounded-xl overflow-hidden border border-slate-200">
              <div className="flex-1 px-3 py-2.5 text-xs text-slate-600 font-mono bg-slate-50 truncate">
                {shareLink}
              </div>
              <button
                onClick={copyLink}
                className={`shrink-0 flex items-center gap-1.5 px-3 text-xs font-medium border-l border-slate-200 transition-all ${
                  copied
                    ? "bg-green-50 text-green-700"
                    : "bg-white hover:bg-slate-50 text-slate-600"
                }`}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Expires: <span className="font-medium">{EXPIRY_LABELS[expiry]}</span> ·{" "}
              {expenses.length} records · Read-only
            </p>
          </div>

          {/* QR Code */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <QrCode size={12} />
              QR Code
            </p>
            <div className="flex items-center justify-center bg-white border border-slate-200 rounded-xl p-4">
              <QRCodeSVG url={shareLink} />
            </div>
            <p className="text-xs text-slate-400 text-center mt-1.5">
              Scan to open the shared report
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={generateLink}
              disabled={generating}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RefreshCw size={12} />
              New Link
            </button>
            <button
              onClick={revokeLink}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
            >
              <XCircle size={12} />
              Revoke
            </button>
          </div>
        </div>
      )}

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
        {[
          { label: "Total Records", value: expenses.length },
          {
            label: "Categories",
            value: new Set(expenses.map((e) => e.category)).size,
          },
          {
            label: "Date Range",
            value:
              expenses.length > 0
                ? `${format(parseISO(expenses[expenses.length - 1].date), "MMM yy")} – ${format(
                    parseISO(expenses[0].date),
                    "MMM yy"
                  )}`
                : "—",
          },
        ].map(({ label, value }) => (
          <div key={label} className="text-center p-2 bg-slate-50 rounded-lg">
            <p className="text-sm font-bold text-slate-700">{value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ExportHub (drawer shell) ─────────────────────────────────────────────────

interface ExportHubProps {
  expenses: Expense[];
  open: boolean;
  onClose: () => void;
}

export default function ExportHub({ expenses, open, onClose }: ExportHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>("templates");
  const { addEntry } = useExportHistory();

  // Body scroll lock
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Escape key
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-indigo-600 rounded-lg">
              <Share2 size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Export & Share</h2>
              <p className="text-xs text-slate-400">
                {expenses.length} expense{expenses.length !== 1 ? "s" : ""} available
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-0 border-b border-slate-200 shrink-0 px-2 overflow-x-auto">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
                activeTab === id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTab === "templates" && (
            <TemplatesSection expenses={expenses} addEntry={addEntry} />
          )}
          {activeTab === "destinations" && <DestinationsSection />}
          {activeTab === "schedule" && <ScheduleSection />}
          {activeTab === "history" && (
            <HistorySection expenses={expenses} addEntry={addEntry} />
          )}
          {activeTab === "share" && <ShareSection expenses={expenses} />}
        </div>
      </div>
    </>
  );
}
