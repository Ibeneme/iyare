// src/pages/ClassesMain.tsx
import { useEffect, useState, useMemo } from "react";
import {
  Loader2,
  Calendar,
  Clock,
  PlusCircle,
  Search,
  Repeat,
  BookOpen,
  AlertCircle,
  RotateCcw,
  Info,
  X,
  List,
  LayoutGrid,
  AlignJustify,
} from "lucide-react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { AppDispatch } from "../../../store/index";
import { fetchClassesByUser } from "../../../store/features/classes/classes.slice";
import { useNavigate } from "react-router-dom";
import { getUserType } from "../../../utils/userType";
import {
  PageHeader,
  Panel,
  EmptyState,
  StatusPill,
  Avatar,
} from "../../../components/ui";

/* ---------- Schedule types (mirrors backend Class model) ---------- */

type Frequency = "daily" | "weekly" | "monthly" | "none";

interface TimeSlot {
  startTime: string;
  endTime: string;
}

interface DayOfWeekEntry {
  day: number;
  timeSlots: TimeSlot[];
}

interface DayOfMonthEntry {
  day: number;
  timeSlots: TimeSlot[];
}

interface SpecificDateEntry {
  date: string;
  timeSlots: TimeSlot[];
}

interface ScheduleItem {
  frequency: Frequency;
  timeSlots?: TimeSlot[];
  daysOfWeek?: DayOfWeekEntry[] | number[];
  daysOfMonth?: DayOfMonthEntry[] | number[];
  specificDates?: SpecificDateEntry[] | string[];
  startDate?: string;
  endDate?: string;
}

type ClassStatus = "upcoming" | "ongoing" | "finished";
type FilterStatus = ClassStatus | "all";
type AppearanceMode = "list" | "grid" | "compact";

const APPEARANCE_STORAGE_KEY = "classes_registry_appearance";

interface ClassModel {
  _id: string;
  title: string;
  subjectId: {
    _id: string;
    name: string;
    code: string;
  } | null;
  teacherId: {
    _id: string;
    firstName: string;
    lastName: string;
  } | null;
  date?: string;
  time?: string;
  duration?: number;
  schedules?: ScheduleItem[];
  status?: ClassStatus;
  studentCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/** One concrete session instance shown in the registry */
interface SessionInstance {
  key: string;
  classId: string;
  title: string;
  subjectId: ClassModel["subjectId"];
  teacherId: ClassModel["teacherId"];
  status: ClassStatus;
  whenLabel: string;
  scheduleHint?: string;
  isRecurring: boolean;
  startTime: string;
  endTime: string;
  dateKey: string;
}

type RegistryRoleInfo = {
  roleLabel: string;
  subtitle: string;
  description: string;
};

const REGISTRY_ROLE_INFO: Record<
  "student" | "parent" | "teacher" | "admin",
  RegistryRoleInfo
> = {
  student: {
    roleLabel: "Student",
    subtitle:
      "Join live classes, check upcoming times, and see your recurring sessions.",
    description:
      "This page lists your enrolled class sessions across subjects. Switch between List, Grid, or Compact view, filter by status, and join live or upcoming classes.",
  },
  parent: {
    roleLabel: "Parent",
    subtitle:
      "Check live lessons, upcoming class times, and recurring schedules for your child.",
    description:
      "This page shows scheduled class sessions for your child's subjects, including live status, upcoming start times, assigned teachers, and recurring schedule rules.",
  },
  teacher: {
    roleLabel: "Teacher",
    subtitle:
      "Enter live classrooms, track upcoming sessions, and review class schedules.",
    description:
      "This page groups your scheduled class sessions into Live now, Upcoming sessions, and Completed today & recent—with List, Grid, and Compact layouts.",
  },
  admin: {
    roleLabel: "Admin",
    subtitle:
      "Monitor live classes, upcoming sessions, and recurring schedules across subjects.",
    description:
      "This registry shows expanded class occurrences across subjects—with List, Grid, and Compact appearance modes, search, and status filters.",
  },
};

const getRegistryRoleInfo = (rawType?: string | null): RegistryRoleInfo => {
  const normalized = (rawType || "").trim().toLowerCase();
  if (normalized === "student") return REGISTRY_ROLE_INFO.student;
  if (normalized === "parent") return REGISTRY_ROLE_INFO.parent;
  if (normalized === "teacher") return REGISTRY_ROLE_INFO.teacher;
  if (
    normalized === "admin" ||
    normalized === "superadmin" ||
    normalized.includes("admin")
  ) {
    return REGISTRY_ROLE_INFO.admin;
  }
  return {
    roleLabel: "Registry",
    subtitle:
      "Join live lessons, check upcoming times, and review recurring schedules.",
    description:
      "This page shows scheduled class sessions across your subjects, with List, Grid, and Compact views plus search and status filters.",
  };
};

const getSavedAppearance = (): AppearanceMode => {
  if (typeof window === "undefined") return "list";
  const saved = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
  if (saved === "list" || saved === "grid" || saved === "compact") {
    return saved;
  }
  return "compact";
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const normalizeTimeSlots = (slots: any): TimeSlot[] => {
  if (!Array.isArray(slots) || slots.length === 0) return [];
  return slots
    .filter((t) => t && t.startTime && t.endTime)
    .map((t) => ({
      startTime: String(t.startTime).slice(0, 5),
      endTime: String(t.endTime).slice(0, 5),
    }));
};

const formatDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatTimeSlots = (slots: TimeSlot[]): string => {
  if (!slots.length) return "";
  return slots.map((t) => `${t.startTime}–${t.endTime}`).join(", ");
};

const summarizeSchedules = (
  schedules: ScheduleItem[] | undefined,
): string | null => {
  if (!schedules || schedules.length === 0) return null;

  const parts = schedules.map((raw) => {
    const frequency = (raw.frequency as Frequency) || "none";

    if (frequency === "daily") {
      const times = formatTimeSlots(normalizeTimeSlots(raw.timeSlots));
      return times ? `Daily · ${times}` : "Daily";
    }

    if (frequency === "weekly") {
      const daysRaw = raw.daysOfWeek || [];
      if (daysRaw.length === 0) return "Weekly";

      if (typeof (daysRaw as any[])[0] === "object") {
        const entries = (daysRaw as DayOfWeekEntry[])
          .slice()
          .sort((a, b) => a.day - b.day)
          .map((d) => {
            const times = formatTimeSlots(normalizeTimeSlots(d.timeSlots));
            return times ? `${DAY_NAMES[d.day]} ${times}` : DAY_NAMES[d.day];
          });
        return `Weekly · ${entries.join(", ")}`;
      }

      const shared = formatTimeSlots(normalizeTimeSlots(raw.timeSlots));
      const days = (daysRaw as number[])
        .slice()
        .sort((a, b) => a - b)
        .map((d) => DAY_NAMES[d])
        .join(", ");
      return shared ? `Weekly on ${days} · ${shared}` : `Weekly on ${days}`;
    }

    if (frequency === "monthly") {
      const daysRaw = raw.daysOfMonth || [];
      if (daysRaw.length === 0) return "Monthly";

      if (typeof (daysRaw as any[])[0] === "object") {
        const entries = (daysRaw as DayOfMonthEntry[])
          .slice()
          .sort((a, b) => a.day - b.day)
          .map((d) => {
            const times = formatTimeSlots(normalizeTimeSlots(d.timeSlots));
            return times ? `day ${d.day} ${times}` : `day ${d.day}`;
          });
        return `Monthly · ${entries.join(", ")}`;
      }

      const shared = formatTimeSlots(normalizeTimeSlots(raw.timeSlots));
      const days = (daysRaw as number[])
        .slice()
        .sort((a, b) => a - b)
        .join(", ");
      return shared
        ? `Monthly on day ${days} · ${shared}`
        : `Monthly on day ${days}`;
    }

    const datesRaw = raw.specificDates || [];
    if (datesRaw.length === 0) return "One-off";

    if (typeof (datesRaw as any[])[0] === "object") {
      const entries = (datesRaw as SpecificDateEntry[]).map((d) => {
        const label = d.date
          ? new Date(
              String(d.date).split("T")[0] + "T00:00:00",
            ).toLocaleDateString()
          : "—";
        const times = formatTimeSlots(normalizeTimeSlots(d.timeSlots));
        return times ? `${label} ${times}` : label;
      });
      return `On ${entries.join(", ")}`;
    }

    const shared = formatTimeSlots(normalizeTimeSlots(raw.timeSlots));
    const dates = (datesRaw as string[])
      .map((d) =>
        new Date(String(d).split("T")[0] + "T00:00:00").toLocaleDateString(),
      )
      .join(", ");
    return shared ? `On ${dates} · ${shared}` : `On ${dates}`;
  });

  return parts.filter(Boolean).join("  |  ") || null;
};

const isRecurringClass = (cls: ClassModel): boolean =>
  Array.isArray(cls.schedules) &&
  cls.schedules.some((s) => s.frequency && s.frequency !== "none");

const occurrenceStatus = (
  dateKey: string,
  startTime: string,
  endTime: string,
  now: Date,
): ClassStatus => {
  const start = new Date(`${dateKey}T${startTime}:00`);
  const end = new Date(`${dateKey}T${endTime}:00`);
  if (now < start) return "upcoming";
  if (now >= start && now <= end) return "ongoing";
  return "finished";
};

const formatWhenLabel = (
  dateKey: string,
  startTime: string,
  endTime: string,
  now: Date,
): string => {
  const todayKey = formatDateKey(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = formatDateKey(tomorrow);

  const timeRange = `${startTime}–${endTime}`;
  if (dateKey === todayKey) return `Today · ${timeRange}`;
  if (dateKey === tomorrowKey) return `Tomorrow · ${timeRange}`;

  const d = new Date(dateKey + "T00:00:00");
  const dayName = DAY_NAMES[d.getDay()];
  return `${dayName} ${d.toLocaleDateString()} · ${timeRange}`;
};

const collectOccurrences = (
  cls: ClassModel,
  from: Date,
  to: Date,
): Array<{ dateKey: string; startTime: string; endTime: string }> => {
  const result: Array<{
    dateKey: string;
    startTime: string;
    endTime: string;
  }> = [];
  const fromKey = formatDateKey(from);
  const toKey = formatDateKey(to);

  const push = (dateKey: string, slot: TimeSlot) => {
    if (dateKey < fromKey || dateKey > toKey) return;
    result.push({
      dateKey,
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
  };

  if (Array.isArray(cls.schedules) && cls.schedules.length > 0) {
    for (const raw of cls.schedules) {
      const frequency = (raw.frequency as Frequency) || "none";
      const ruleStart = raw.startDate
        ? new Date(String(raw.startDate).split("T")[0] + "T00:00:00")
        : null;
      const ruleEnd = raw.endDate
        ? new Date(String(raw.endDate).split("T")[0] + "T23:59:59")
        : null;

      let windowStart = new Date(from);
      let windowEnd = new Date(to);
      if (ruleStart && ruleStart > windowStart) windowStart = ruleStart;
      if (ruleEnd && ruleEnd < windowEnd) windowEnd = ruleEnd;
      if (windowStart > windowEnd) continue;

      if (frequency === "daily") {
        const slots = normalizeTimeSlots(raw.timeSlots);
        const cursor = new Date(windowStart);
        while (cursor <= windowEnd) {
          const key = formatDateKey(cursor);
          for (const slot of slots) push(key, slot);
          cursor.setDate(cursor.getDate() + 1);
        }
      } else if (frequency === "weekly") {
        const daysRaw = raw.daysOfWeek || [];
        type WeekEntry = { day: number; timeSlots: TimeSlot[] };
        let entries: WeekEntry[] = [];

        if (daysRaw.length > 0 && typeof (daysRaw as any[])[0] === "object") {
          entries = (daysRaw as DayOfWeekEntry[]).map((d) => ({
            day: d.day,
            timeSlots: normalizeTimeSlots(d.timeSlots),
          }));
        } else {
          const shared = normalizeTimeSlots(raw.timeSlots);
          entries = (daysRaw as number[]).map((day) => ({
            day,
            timeSlots: shared,
          }));
        }

        const byDay = new Map(entries.map((e) => [e.day, e.timeSlots]));
        const cursor = new Date(windowStart);
        while (cursor <= windowEnd) {
          const slots = byDay.get(cursor.getDay());
          if (slots) {
            const key = formatDateKey(cursor);
            for (const slot of slots) push(key, slot);
          }
          cursor.setDate(cursor.getDate() + 1);
        }
      } else if (frequency === "monthly") {
        const daysRaw = raw.daysOfMonth || [];
        type MonthEntry = { day: number; timeSlots: TimeSlot[] };
        let entries: MonthEntry[] = [];

        if (daysRaw.length > 0 && typeof (daysRaw as any[])[0] === "object") {
          entries = (daysRaw as DayOfMonthEntry[]).map((d) => ({
            day: d.day,
            timeSlots: normalizeTimeSlots(d.timeSlots),
          }));
        } else {
          const shared = normalizeTimeSlots(raw.timeSlots);
          entries = (daysRaw as number[]).map((day) => ({
            day,
            timeSlots: shared,
          }));
        }

        const byDay = new Map(entries.map((e) => [e.day, e.timeSlots]));
        const cursor = new Date(windowStart);
        while (cursor <= windowEnd) {
          const slots = byDay.get(cursor.getDate());
          if (slots) {
            const key = formatDateKey(cursor);
            for (const slot of slots) push(key, slot);
          }
          cursor.setDate(cursor.getDate() + 1);
        }
      } else if (frequency === "none") {
        const datesRaw = raw.specificDates || [];
        if (datesRaw.length > 0 && typeof (datesRaw as any[])[0] === "object") {
          for (const entry of datesRaw as SpecificDateEntry[]) {
            if (!entry.date) continue;
            const key = String(entry.date).split("T")[0];
            for (const slot of normalizeTimeSlots(entry.timeSlots)) {
              push(key, slot);
            }
          }
        } else {
          const shared = normalizeTimeSlots(raw.timeSlots);
          for (const d of datesRaw as string[]) {
            if (!d) continue;
            const key = String(d).split("T")[0];
            for (const slot of shared) push(key, slot);
          }
        }
      }
    }
  } else if (cls.date && cls.time) {
    const dateKey = cls.date.split("T")[0];
    const startTime = cls.time.slice(0, 5);
    const duration = cls.duration && cls.duration > 0 ? cls.duration : 60;
    const [h, m] = startTime.split(":").map(Number);
    const endMinutes = h * 60 + m + duration;
    const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, "0");
    const endM = String(endMinutes % 60).padStart(2, "0");
    push(dateKey, { startTime, endTime: `${endH}:${endM}` });
  }

  result.sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    return a.startTime.localeCompare(b.startTime);
  });

  return result;
};

const expandClassToSessions = (
  cls: ClassModel,
  now: Date,
): SessionInstance[] => {
  const from = new Date(now);
  from.setDate(from.getDate() - 1);
  from.setHours(0, 0, 0, 0);

  const to = new Date(now);
  to.setDate(to.getDate() + 56);
  to.setHours(23, 59, 59, 999);

  const occs = collectOccurrences(cls, from, to);
  const todayKey = formatDateKey(now);
  const scheduleHint = summarizeSchedules(cls.schedules) || undefined;
  const recurring = isRecurringClass(cls);

  if (occs.length === 0) {
    return [
      {
        key: `${cls._id}-none`,
        classId: cls._id,
        title: cls.title,
        subjectId: cls.subjectId,
        teacherId: cls.teacherId,
        status: cls.status || "upcoming",
        whenLabel: scheduleHint || "No schedule set",
        scheduleHint: undefined,
        isRecurring: recurring,
        startTime: "",
        endTime: "",
        dateKey: "",
      },
    ];
  }

  const withStatus = occs.map((o) => ({
    ...o,
    status: occurrenceStatus(o.dateKey, o.startTime, o.endTime, now),
  }));

  const todayFinished = withStatus.filter(
    (o) => o.dateKey === todayKey && o.status === "finished",
  );
  const ongoing = withStatus.filter((o) => o.status === "ongoing");
  const nextUpcoming = withStatus.find((o) => o.status === "upcoming");
  const allFinished = withStatus.filter((o) => o.status === "finished");
  const mostRecentFinished =
    allFinished.length > 0 ? allFinished[allFinished.length - 1] : null;

  const selected: typeof withStatus = [];

  for (const f of todayFinished) selected.push(f);

  for (const o of ongoing) {
    if (
      !selected.some(
        (s) =>
          s.dateKey === o.dateKey &&
          s.startTime === o.startTime &&
          s.endTime === o.endTime,
      )
    ) {
      selected.push(o);
    }
  }

  if (nextUpcoming) {
    if (
      !selected.some(
        (s) =>
          s.dateKey === nextUpcoming.dateKey &&
          s.startTime === nextUpcoming.startTime &&
          s.endTime === nextUpcoming.endTime,
      )
    ) {
      selected.push(nextUpcoming);
    }
  }

  if (selected.length === 0 && mostRecentFinished) {
    selected.push(mostRecentFinished);
  }

  if (selected.length === 0 && withStatus[0]) {
    selected.push(withStatus[0]);
  }

  return selected.map((o) => ({
    key: `${cls._id}-${o.dateKey}-${o.startTime}-${o.endTime}`,
    classId: cls._id,
    title: cls.title,
    subjectId: cls.subjectId,
    teacherId: cls.teacherId,
    status: o.status,
    whenLabel: formatWhenLabel(o.dateKey, o.startTime, o.endTime, now),
    scheduleHint: recurring ? scheduleHint : undefined,
    isRecurring: recurring,
    startTime: o.startTime,
    endTime: o.endTime,
    dateKey: o.dateKey,
  }));
};

const FILTER_TABS: { key: FilterStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ongoing", label: "Live" },
  { key: "upcoming", label: "Upcoming" },
  { key: "finished", label: "Finished" },
];

const APPEARANCE_OPTIONS: {
  mode: AppearanceMode;
  label: string;
  Icon: typeof List;
}[] = [
  { mode: "list", label: "List", Icon: List },
  { mode: "grid", label: "Grid", Icon: LayoutGrid },
  { mode: "compact", label: "Compact", Icon: AlignJustify },
];

export default function ClassesMain() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const userType = getUserType();
  const roleInfo = getRegistryRoleInfo(userType);

  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [appearance, setAppearance] =
    useState<AppearanceMode>(getSavedAppearance);
  const [showPageInfo, setShowPageInfo] = useState(false);

  const handleAppearanceChange = (next: AppearanceMode) => {
    setAppearance(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, next);
    }
  };

  const loadClasses = () => {
    setLoading(true);
    setError(null);
    dispatch(fetchClassesByUser())
      .unwrap()
      .then((data: any[]) => {
        setClasses(data || []);
        setLoading(false);
      })
      .catch((err: any) => {
        const msg = err?.message || err || "Failed to load classes";
        setError(String(msg));
        toast.error(String(msg));
        setLoading(false);
      });
  };

  useEffect(() => {
    loadClasses();
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const sessions = useMemo(() => {
    const now = new Date();
    const all: SessionInstance[] = [];
    for (const cls of classes) {
      all.push(...expandClassToSessions(cls, now));
    }
    const rank = (s: ClassStatus) =>
      s === "ongoing" ? 0 : s === "upcoming" ? 1 : 2;
    all.sort((a, b) => {
      const r = rank(a.status) - rank(b.status);
      if (r !== 0) return r;
      if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
      return a.startTime.localeCompare(b.startTime);
    });
    return all;
  }, [classes]);

  const counts = useMemo(
    () => ({
      all: sessions.length,
      ongoing: sessions.filter((s) => s.status === "ongoing").length,
      upcoming: sessions.filter((s) => s.status === "upcoming").length,
      finished: sessions.filter((s) => s.status === "finished").length,
    }),
    [sessions],
  );

  const filteredSessions = useMemo(() => {
    let filtered = sessions;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((s) => {
        const title = s.title.toLowerCase();
        const subject = s.subjectId?.name?.toLowerCase() || "";
        const code = s.subjectId?.code?.toLowerCase() || "";
        const teacher = s.teacherId
          ? `${s.teacherId.firstName} ${s.teacherId.lastName}`.toLowerCase()
          : "";
        const when = s.whenLabel.toLowerCase();
        const hint = s.scheduleHint?.toLowerCase() || "";
        return (
          title.includes(query) ||
          subject.includes(query) ||
          code.includes(query) ||
          teacher.includes(query) ||
          when.includes(query) ||
          hint.includes(query)
        );
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((s) => s.status === statusFilter);
    }

    return filtered;
  }, [sessions, searchQuery, statusFilter]);

  const groupedSections = useMemo(() => {
    const order: ClassStatus[] = ["ongoing", "upcoming", "finished"];
    const titles: Record<
      ClassStatus,
      { heading: string; description: string }
    > = {
      ongoing: {
        heading: "Live now",
        description: "Sessions currently in progress.",
      },
      upcoming: {
        heading: "Upcoming sessions",
        description: "Next scheduled classes on your timetable.",
      },
      finished: {
        heading: "Completed today & recent",
        description: "Sessions that have already wrapped up.",
      },
    };

    return order
      .map((st) => ({
        status: st,
        ...titles[st],
        items: filteredSessions.filter((s) => s.status === st),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredSessions]);

  const renderSessionAction = (session: SessionInstance, fullWidth = false) => {
    const { status } = session;
    const subjectName = session.subjectId?.name || "General";

    const buttonToneClass =
      status === "finished"
        ? "bg-[var(--row-bg)] text-[var(--color-muted)] border border-[var(--color-card-border)] opacity-60 cursor-not-allowed"
        : status === "ongoing"
          ? "bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-white dark:text-emerald-200 border border-emerald-700/30 dark:border-emerald-400/40 shadow-xs"
          : "bg-[var(--color-card)] hover:bg-[var(--row-bg)] text-[var(--color-primary)] border border-[var(--color-card-border)] shadow-2xs";

    return (
      <button
        type="button"
        onClick={() =>
          navigate(
            `/app/live/${session.classId}/${encodeURIComponent(
              session.title,
            )}/${encodeURIComponent(subjectName)}`,
          )
        }
        disabled={status === "finished"}
        className={`btn !min-h-0 !py-2 !px-3.5 text-xs font-medium rounded-xl transition-colors ${
          fullWidth ? "w-full" : "w-full sm:w-auto"
        } justify-center inline-flex items-center gap-1.5 ${buttonToneClass}`}
      >
        <PlusCircle size={14} />
        <span>
          {status === "ongoing"
            ? "Join live class"
            : status === "finished"
              ? "Session ended"
              : "Enter classroom"}
        </span>
      </button>
    );
  };

  const getRowSurfaceClass = (status: ClassStatus) => {
    if (status === "ongoing") {
      return "border-emerald-600/35 dark:border-emerald-500/40 bg-emerald-50/80 dark:bg-emerald-950/35 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 ring-1 ring-emerald-600/15 dark:ring-emerald-400/20";
    }
    if (status === "finished") {
      return "border-[var(--color-card-border)] bg-[var(--row-bg)]/45 dark:bg-white/[0.015] hover:bg-[var(--row-bg)]/70 dark:hover:bg-white/[0.03] opacity-85";
    }
    return "border-[var(--color-card-border)] bg-[var(--color-card)] dark:bg-white/[0.03] hover:bg-[var(--row-bg)]/55 dark:hover:bg-white/[0.055]";
  };

  const renderSessionItem = (session: SessionInstance) => {
    const { status } = session;
    const subjectName = session.subjectId?.name || "General";
    const subjectCode = session.subjectId?.code;
    const teacherName = session.teacherId
      ? `${session.teacherId.firstName} ${session.teacherId.lastName}`.trim()
      : null;

    if (appearance === "compact") {
      return (
        <div
          key={session.key}
          className={`rounded-xl border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 transition-colors ${getRowSurfaceClass(status)}`}
        >
          <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-md bg-[var(--row-bg)] dark:bg-white/[0.06] border border-[var(--color-card-border)] dark:border-white/10 text-[var(--color-muted)] font-medium">
                <BookOpen
                  size={11}
                  className="text-emerald-700 dark:text-emerald-400/80"
                />
                <span className="truncate">{subjectCode || subjectName}</span>
              </span>
              <StatusPill status={status} />
            </div>

            <span className="font-semibold text-xs sm:text-sm text-[var(--color-primary)] truncate">
              {session.title}
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted)] md:ml-auto shrink-0">
              {session.isRecurring ? (
                <Repeat
                  size={12}
                  className="shrink-0 text-emerald-700 dark:text-emerald-400/75"
                />
              ) : (
                <Calendar size={12} className="shrink-0 opacity-75" />
              )}
              <span>{session.whenLabel}</span>
              {teacherName && (
                <span className="hidden xl:inline text-[var(--color-muted)]/80 truncate max-w-[140px]">
                  · {teacherName}
                </span>
              )}
            </span>
          </div>

          <div className="shrink-0">{renderSessionAction(session)}</div>
        </div>
      );
    }

    if (appearance === "grid") {
      return (
        <div
          key={session.key}
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition-colors ${getRowSurfaceClass(status)}`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wide px-2.5 py-0.5 rounded-md bg-[var(--row-bg)] dark:bg-white/[0.06] border border-[var(--color-card-border)] dark:border-white/10 text-[var(--color-muted)] font-medium">
                <BookOpen
                  size={12}
                  className="text-emerald-700 dark:text-emerald-400/80"
                />
                <span className="truncate">{subjectCode || subjectName}</span>
              </span>
              <StatusPill status={status} />
            </div>

            <div>
              <h3 className="font-semibold text-base text-[var(--color-primary)] leading-snug">
                {session.title}
              </h3>
              <p className="text-xs text-[var(--color-muted)] mt-0.5">
                {subjectName}
                {subjectCode && subjectCode !== subjectName
                  ? ` · ${subjectCode}`
                  : ""}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--color-card-border)] space-y-2 text-xs sm:text-sm">
              <div className="flex items-start gap-2 font-medium text-[var(--color-primary)]">
                {session.isRecurring ? (
                  <Repeat
                    size={15}
                    className="text-emerald-700 dark:text-emerald-400/80 shrink-0 mt-0.5"
                  />
                ) : (
                  <Calendar
                    size={15}
                    className="text-[var(--color-muted)] shrink-0 mt-0.5"
                  />
                )}
                <span>{session.whenLabel}</span>
              </div>

              {session.scheduleHint && (
                <div className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <Clock size={13} className="shrink-0 mt-0.5" />
                  <span>{session.scheduleHint}</span>
                </div>
              )}

              {teacherName && (
                <div className="flex items-center gap-2 pt-1">
                  <Avatar name={teacherName} size={22} />
                  <span className="text-xs font-medium text-[var(--color-muted)] truncate">
                    {teacherName}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-card-border)]/60">
            {renderSessionAction(session, true)}
          </div>
        </div>
      );
    }

    // Default: "list"
    return (
      <div
        key={session.key}
        className={`rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 transition-colors ${getRowSurfaceClass(status)}`}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wide px-2.5 py-0.5 rounded-md bg-[var(--row-bg)] dark:bg-white/[0.06] border border-[var(--color-card-border)] dark:border-white/10 text-[var(--color-muted)] font-medium">
              <BookOpen
                size={11}
                className="text-emerald-700 dark:text-emerald-400/80"
              />
              <span className="truncate">{subjectCode || subjectName}</span>
            </span>
            <StatusPill status={status} />
            {subjectCode && subjectCode !== subjectName && (
              <span className="text-xs text-[var(--color-muted)] truncate">
                {subjectName}
              </span>
            )}
          </div>

          <h3 className="font-semibold text-sm sm:text-base text-[var(--color-primary)] truncate">
            {session.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--color-muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-primary)]">
              {session.isRecurring ? (
                <Repeat
                  size={13}
                  className="text-emerald-700 dark:text-emerald-400/80 shrink-0"
                />
              ) : (
                <Calendar
                  size={13}
                  className="text-[var(--color-muted)] shrink-0"
                />
              )}
              <span>{session.whenLabel}</span>
            </span>

            {session.scheduleHint && (
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Clock size={12} className="shrink-0" />
                <span className="truncate">{session.scheduleHint}</span>
              </span>
            )}

            {teacherName && (
              <span className="inline-flex items-center gap-1.5">
                <Avatar name={teacherName} size={20} />
                <span className="font-medium truncate">{teacherName}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end shrink-0">
          {renderSessionAction(session)}
        </div>
      </div>
    );
  };

  const containerClass =
    appearance === "grid"
      ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      : appearance === "compact"
        ? "space-y-2"
        : "space-y-3";

  return (
    <div className="page space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] px-2.5 py-1 rounded-lg bg-[var(--row-bg)] dark:bg-white/[0.03] border border-[var(--color-card-border)]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          <span>Timetable · {roleInfo.roleLabel} view</span>
        </span>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Choose layout appearance"
            className="inline-flex items-center rounded-xl border border-[var(--color-card-border)] bg-[var(--row-bg)] dark:bg-white/[0.03] p-0.5"
          >
            {APPEARANCE_OPTIONS.map(({ mode, label, Icon }) => {
              const active = appearance === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleAppearanceChange(mode)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-emerald-700 text-white dark:bg-emerald-950/90 dark:text-emerald-200 border border-emerald-800/30 dark:border-emerald-500/35 shadow-2xs"
                      : "text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)]/70 dark:hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowPageInfo((prev) => !prev)}
            aria-expanded={showPageInfo}
            aria-label="Toggle page information"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-card-border)] bg-[var(--color-card)] hover:bg-[var(--row-bg)] dark:bg-white/[0.03] dark:hover:bg-white/[0.07] text-[var(--color-muted)] hover:text-[var(--color-primary)] py-1.5 px-3 text-xs font-medium transition-colors"
          >
            <Info size={14} />
            <span>Info</span>
          </button>
        </div>
      </div>

      {showPageInfo && (
        <div className="p-3.5 sm:px-4 bg-[var(--row-bg)] dark:bg-white/[0.03] border border-[var(--color-card-border)] rounded-2xl flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-[var(--color-muted)]">
            <Info
              size={16}
              className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0"
            />
            <span>
              <strong className="font-medium text-[var(--color-primary)]">
                About this page ({roleInfo.roleLabel}):
              </strong>{" "}
              {roleInfo.description}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowPageInfo(false)}
            aria-label="Close page information"
            className="p-1 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] dark:hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <PageHeader
        eyebrow="Timetable"
        title="Class registry"
        highlight="registry"
        subtitle={roleInfo.subtitle}
      />

      {!loading && error && sessions.length === 0 && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/30 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm font-medium text-rose-800 dark:text-rose-200">
            <AlertCircle
              size={18}
              className="shrink-0 text-rose-600 dark:text-rose-400"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadClasses}
            className="btn btn-secondary inline-flex items-center gap-1.5 shrink-0"
          >
            <RotateCcw size={14} /> Retry
          </button>
        </div>
      )}

      <Panel
        title={
          loading
            ? "Scheduled sessions"
            : `Scheduled sessions (${filteredSessions.length}${
                searchQuery.trim() || statusFilter !== "all"
                  ? ` of ${sessions.length}`
                  : ""
              })`
        }
        actions={
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search title, subject, teacher…"
                aria-label="Search classes"
                className="form-input w-full !pl-9 !min-h-0 !py-1.5 text-sm bg-[var(--color-card)] dark:bg-white/[0.03] border-[var(--color-card-border)]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter sessions by status"
              className="flex items-center gap-1 rounded-xl border border-[var(--color-card-border)] bg-[var(--row-bg)] dark:bg-white/[0.03] p-0.5 overflow-x-auto"
            >
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`!min-h-0 !py-1.5 !px-3 text-xs font-medium rounded-lg whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? "bg-emerald-700 text-white dark:bg-emerald-950/90 dark:text-emerald-200 border border-emerald-800/30 dark:border-emerald-500/35"
                        : "text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)]/70 dark:hover:bg-white/[0.04] border border-transparent"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[11px] opacity-80">
                      ({counts[tab.key]})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        }
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-[var(--color-muted)]">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-700 dark:text-emerald-400" />
            <p className="text-xs font-medium">Loading schedule…</p>
          </div>
        ) : filteredSessions.length === 0 ? (
          <EmptyState
            title="No matching classes"
            text={
              searchQuery.trim() || statusFilter !== "all"
                ? "Try clearing your search query or switching status filters."
                : "No classes are scheduled on your timetable yet."
            }
          />
        ) : statusFilter === "all" ? (
          <div className="divide-y divide-[var(--color-card-border)]">
            {groupedSections.map((group, idx) => (
              <section
                key={group.status}
                className={`space-y-3 ${
                  idx === 0
                    ? "pb-6"
                    : idx === groupedSections.length - 1
                      ? "pt-6"
                      : "py-6"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {group.status === "ongoing" && (
                      <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse shrink-0" />
                    )}
                    <div>
                      <h2 className="text-sm sm:text-base font-semibold text-[var(--color-primary)]">
                        {group.heading}
                      </h2>
                      <p className="text-xs text-[var(--color-muted)]">
                        {group.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[var(--color-muted)] px-2.5 py-0.5 rounded-full bg-[var(--row-bg)] dark:bg-white/[0.04] border border-[var(--color-card-border)] shrink-0">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "session" : "sessions"}
                  </span>
                </div>

                <div className={containerClass}>
                  {group.items.map(renderSessionItem)}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className={containerClass}>
            {filteredSessions.map(renderSessionItem)}
          </div>
        )}
      </Panel>
    </div>
  );
}
