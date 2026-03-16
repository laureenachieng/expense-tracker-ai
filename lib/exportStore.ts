"use client";

import { useState, useEffect, useCallback } from "react";
import { generateId } from "./utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ExportFormat = "csv" | "json" | "tsv";
export type CloudDestination =
  | "download"
  | "email"
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "icloud";
export type ExportStatus = "success" | "failed" | "running";
export type ScheduleCadence = "daily" | "weekly" | "monthly";
export type CloudConnectionStatus = "disconnected" | "connecting" | "connected";

export interface ExportHistoryEntry {
  id: string;
  timestamp: string;
  templateId: string;
  templateLabel: string;
  format: ExportFormat;
  recordCount: number;
  destination: CloudDestination;
  status: ExportStatus;
  errorMessage?: string;
}

export interface ExportSchedule {
  id: string;
  label: string;
  cadence: ScheduleCadence;
  format: ExportFormat;
  destination: CloudDestination;
  templateId: string;
  enabled: boolean;
  createdAt: string;
  nextRunAt: string;
  lastRunAt?: string;
}

export interface CloudConnection {
  destination: CloudDestination;
  status: CloudConnectionStatus;
  connectedEmail?: string;
  connectedAt?: string;
}

// ─── Storage helpers ──────────────────────────────────────────────────────────

const HISTORY_KEY = "export-hub-history";
const SCHEDULE_KEY = "export-hub-schedules";
const CONNECTIONS_KEY = "export-hub-connections";

function loadKey<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveKey<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

// ─── computeNextRunAt ─────────────────────────────────────────────────────────

export function computeNextRunAt(cadence: ScheduleCadence, from = new Date()): string {
  const d = new Date(from);
  if (cadence === "daily") {
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
  } else if (cadence === "weekly") {
    const dayOfWeek = d.getDay();
    const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    d.setDate(d.getDate() + daysUntilMonday);
    d.setHours(8, 0, 0, 0);
  } else {
    // monthly: 1st of next month at 08:00
    d.setMonth(d.getMonth() + 1, 1);
    d.setHours(8, 0, 0, 0);
  }
  return d.toISOString();
}

// ─── useExportHistory ─────────────────────────────────────────────────────────

export function useExportHistory() {
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);

  useEffect(() => {
    setHistory(loadKey<ExportHistoryEntry>(HISTORY_KEY));
  }, []);

  const addEntry = useCallback((entry: Omit<ExportHistoryEntry, "id" | "timestamp">) => {
    const full: ExportHistoryEntry = {
      ...entry,
      id: generateId(),
      timestamp: new Date().toISOString(),
    };
    setHistory((prev) => {
      const updated = [full, ...prev].slice(0, 50);
      saveKey(HISTORY_KEY, updated);
      return updated;
    });
    return full.id;
  }, []);

  const rerunEntry = useCallback(
    (id: string, onComplete?: () => void) => {
      setHistory((prev) => {
        const source = prev.find((e) => e.id === id);
        if (!source) return prev;
        const running: ExportHistoryEntry = {
          ...source,
          id: generateId(),
          timestamp: new Date().toISOString(),
          status: "running",
        };
        const updated = [running, ...prev].slice(0, 50);
        saveKey(HISTORY_KEY, updated);

        setTimeout(() => {
          setHistory((p) => {
            const finished = p.map((e) =>
              e.id === running.id ? { ...e, status: "success" as ExportStatus } : e
            );
            saveKey(HISTORY_KEY, finished);
            return finished;
          });
          onComplete?.();
        }, 1600);

        return updated;
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveKey(HISTORY_KEY, []);
  }, []);

  return { history, addEntry, rerunEntry, clearHistory };
}

// ─── useExportSchedules ───────────────────────────────────────────────────────

export function useExportSchedules() {
  const [schedules, setSchedules] = useState<ExportSchedule[]>([]);

  useEffect(() => {
    setSchedules(loadKey<ExportSchedule>(SCHEDULE_KEY));
  }, []);

  const addSchedule = useCallback(
    (data: Omit<ExportSchedule, "id" | "createdAt" | "nextRunAt">) => {
      const schedule: ExportSchedule = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
        nextRunAt: computeNextRunAt(data.cadence),
      };
      setSchedules((prev) => {
        const updated = [...prev, schedule];
        saveKey(SCHEDULE_KEY, updated);
        return updated;
      });
    },
    []
  );

  const updateSchedule = useCallback((id: string, patch: Partial<ExportSchedule>) => {
    setSchedules((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
      saveKey(SCHEDULE_KEY, updated);
      return updated;
    });
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveKey(SCHEDULE_KEY, updated);
      return updated;
    });
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    setSchedules((prev) => {
      const updated = prev.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      );
      saveKey(SCHEDULE_KEY, updated);
      return updated;
    });
  }, []);

  return { schedules, addSchedule, updateSchedule, deleteSchedule, toggleSchedule };
}

// ─── useCloudConnections ──────────────────────────────────────────────────────

const ALL_DESTINATIONS: CloudDestination[] = [
  "download",
  "email",
  "google-sheets",
  "dropbox",
  "onedrive",
  "icloud",
];

function defaultConnections(): CloudConnection[] {
  return ALL_DESTINATIONS.map((d) => ({ destination: d, status: "disconnected" }));
}

function mergeConnections(stored: CloudConnection[]): CloudConnection[] {
  return ALL_DESTINATIONS.map((d) => {
    const found = stored.find((c) => c.destination === d);
    return found ?? { destination: d, status: "disconnected" };
  });
}

export function useCloudConnections() {
  const [connections, setConnections] = useState<CloudConnection[]>(defaultConnections());

  useEffect(() => {
    const stored = loadKey<CloudConnection>(CONNECTIONS_KEY);
    setConnections(stored.length ? mergeConnections(stored) : defaultConnections());
  }, []);

  const connect = useCallback((destination: CloudDestination, email?: string) => {
    setConnections((prev) => {
      const updated = prev.map((c) =>
        c.destination === destination ? { ...c, status: "connecting" as CloudConnectionStatus } : c
      );
      saveKey(CONNECTIONS_KEY, updated);

      setTimeout(() => {
        setConnections((p) => {
          const connected = p.map((c) =>
            c.destination === destination
              ? {
                  ...c,
                  status: "connected" as CloudConnectionStatus,
                  connectedAt: new Date().toISOString(),
                  ...(email ? { connectedEmail: email } : {}),
                }
              : c
          );
          saveKey(CONNECTIONS_KEY, connected);
          return connected;
        });
      }, 2000);

      return updated;
    });
  }, []);

  const disconnect = useCallback((destination: CloudDestination) => {
    setConnections((prev) => {
      const updated = prev.map((c) =>
        c.destination === destination
          ? { destination, status: "disconnected" as CloudConnectionStatus }
          : c
      );
      saveKey(CONNECTIONS_KEY, updated);
      return updated;
    });
  }, []);

  return { connections, connect, disconnect };
}
