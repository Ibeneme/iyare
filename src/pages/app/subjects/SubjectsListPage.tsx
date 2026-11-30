import Select from "../../../components/ui/Select";
import { getCookie } from "../../../utils/cookies";
import React, {
  useEffect,
  useState,
  useCallback,
  FormEvent,
  ChangeEvent,
} from "react";
import {
  Loader2,
  Plus,
  Trash2,
  X,
  Check,
  AlertCircle,
  Search,
  Eye,
  ChevronDown,
  ChevronRight,
  Pencil,
  RotateCcw,
  ArrowUpDown,
  Info,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { AppDispatch } from "../../../store/index";
import {
  fetchSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} from "../../../store/features/subjects/subjects.slice";
import axios from "axios";
import { BASE_URL } from "../../../lib/baseUrl";
import { useNavigate } from "react-router-dom";
import { getUserType } from "../../../utils/userType";
import RankShowcaseCard from "../../../components/ranks/RankShowcaseCard";
import FeatureHint from "../../../components/common/FeatureHint";
import { KeyRound, Medal, Sparkles, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { PATHS } from "../../../routes/paths";
import { useMyAvatarState } from "../../../components/avatar/myAvatar";
import {
  PageHeader,
  Panel,
  EmptyState,
  StatusPill,
  Avatar,
} from "../../../components/ui";

const GRADES_API = `${BASE_URL}/api/grades/grades`;
const TEACHERS_API = `${BASE_URL}/api/grades/grades/teachers/all`;

/* ------------------------------------------------- Types ------------------------------------------------- */

interface Grade {
  _id: string;
  title: string;
  description: string;
}

interface Teacher {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
}

type SubjectForm = {
  name: string;
  code: string;
  description: string;
  gradeLevel: string;
  isActive: boolean;
  teachers: string[];
};

type Subject = {
  _id: string;
  name: string;
  code: string;
  description?: string;
  gradeLevelTitle?: string;
  gradeLevelId: string;
  isActive: boolean;
  teachers: Teacher[];
  children: any[];
  classes: any[];
  createdAt: string;
  updatedAt: string;
};

type SortField = "alphabetical" | "createdAt" | "students" | "teachers";
type SortDirection = "asc" | "desc";

type RoleInfoConfig = {
  eyebrow: string;
  subtitle: string;
  description: string;
};

/* ------------------------------------------------- Helpers ------------------------------------------------- */

const ROLE_PAGE_INFO: Record<
  "student" | "parent" | "teacher" | "admin",
  RoleInfoConfig
> = {
  student: {
    eyebrow: "Student",
    subtitle:
      "Browse your subjects, see who teaches each module, and open course details.",
    description:
      "Here you can view available subjects and modules, check assigned teachers and enrollment counts, search or sort the list, and click Open to access your course details and learning materials.",
  },
  parent: {
    eyebrow: "Parent",
    subtitle:
      "Explore subjects, check assigned teachers, and open course details.",
    description:
      "Here you can browse curriculum subjects and modules, see which teachers are assigned, check student enrollment counts, sort or search subjects, and click Open to inspect course details.",
  },
  teacher: {
    eyebrow: "Teacher",
    subtitle:
      "View subjects, check assigned teachers and student counts, and open course details.",
    description:
      "This page lists curriculum subjects and modules along with assigned teachers, student counts, and status. Search or sort to find a subject quickly, and click Open to view course details.",
  },
  admin: {
    eyebrow: "Admin",
    subtitle:
      "Browse subjects, view assigned teachers, and manage or open course details.",
    description:
      "This directory lists all curriculum subjects and modules with assigned teachers, enrolled student counts, and catalog status. Use search or sorting to filter the list, click Open to view subject details, or use Add, Edit, and Delete to manage subjects.",
  },
};

const getRolePageInfo = (rawUserType?: string | null): RoleInfoConfig => {
  const normalized = (rawUserType || "").trim().toLowerCase();
  if (normalized === "student") return ROLE_PAGE_INFO.student;
  if (normalized === "parent") return ROLE_PAGE_INFO.parent;
  if (normalized === "teacher") return ROLE_PAGE_INFO.teacher;
  if (normalized === "admin" || normalized.includes("admin")) {
    return ROLE_PAGE_INFO.admin;
  }
  return {
    eyebrow: "Curriculum",
    subtitle:
      "Browse subjects, view assigned teachers, and open course details.",
    description:
      "This directory lists curriculum subjects and modules along with assigned teachers, student counts, and catalog status. Search or sort the list, and click Open to view subject details.",
  };
};

const compareBySubjectName = (
  a: { name?: string },
  b: { name?: string },
): number =>
  (a.name || "").trim().localeCompare((b.name || "").trim(), undefined, {
    sensitivity: "base",
  });

const getCreatedTimestamp = (s: Subject): number => {
  const raw = s.createdAt || s.updatedAt;
  if (!raw) return 0;
  const time = Date.parse(raw);
  return Number.isNaN(time) ? 0 : time;
};

const compareSubjects = (
  a: Subject,
  b: Subject,
  sortField: SortField,
  sortDirection: SortDirection,
): number => {
  const dir = sortDirection === "asc" ? 1 : -1;

  if (sortField === "alphabetical") {
    return compareBySubjectName(a, b) * dir;
  }

  if (sortField === "createdAt") {
    const diff = getCreatedTimestamp(a) - getCreatedTimestamp(b);
    return (diff !== 0 ? diff : compareBySubjectName(a, b)) * dir;
  }

  if (sortField === "students") {
    const diff = (a.children?.length ?? 0) - (b.children?.length ?? 0);
    return (diff !== 0 ? diff : compareBySubjectName(a, b)) * dir;
  }

  const diff = (a.teachers?.length ?? 0) - (b.teachers?.length ?? 0);
  return (diff !== 0 ? diff : compareBySubjectName(a, b)) * dir;
};

const formatTeacherName = (teacher: Partial<Teacher>): string => {
  const fullName =
    `${teacher.firstName || ""} ${teacher.lastName || ""}`.trim();
  return fullName || teacher.email || "Assigned Teacher";
};

const normalizeTeachers = (
  rawTeachers: any[] | undefined,
  knownTeachers: Teacher[],
): Teacher[] => {
  if (!Array.isArray(rawTeachers)) return [];
  const knownById = new Map(knownTeachers.map((t) => [String(t._id), t]));
  const result: Teacher[] = [];
  const seen = new Set<string>();

  for (const raw of rawTeachers) {
    if (!raw) continue;
    if (typeof raw === "string") {
      const id = raw.trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const match = knownById.get(id);
      result.push(
        match || {
          _id: id,
          firstName: "",
          lastName: "",
        },
      );
      continue;
    }

    if (typeof raw === "object") {
      const id = String(raw._id || raw.id || "").trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const match = knownById.get(id);
      result.push({
        _id: id,
        firstName: raw.firstName ?? match?.firstName ?? "",
        lastName: raw.lastName ?? match?.lastName ?? "",
        email: raw.email ?? match?.email,
      });
    }
  }

  return result;
};

/* ------------------------------------------------- Component ------------------------------------------------- */

export default function SubjectsManager() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const token = getCookie("token") || "";
  const userType = getUserType();
  const isAdmin =
    (userType || "").trim().toLowerCase() === "admin" ||
    (userType || "").trim().toLowerCase().includes("admin");
  const roleInfo = getRolePageInfo(userType);
  const { teenActive } = useMyAvatarState();
  // The Ranks card on this page can be hidden; the choice is remembered on this device.
  const [ranksHidden, setRanksHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem("yare:ranks-card-hidden") === "1";
    } catch {
      return false;
    }
  });
  const setRanksHiddenPersist = (hide: boolean) => {
    setRanksHidden(hide);
    try {
      if (hide) localStorage.setItem("yare:ranks-card-hidden", "1");
      else localStorage.removeItem("yare:ranks-card-hidden");
    } catch {
      /* private mode: just hide for this visit */
    }
  };

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingGrades, setLoadingGrades] = useState(true);
  const [loadingTeachers, setLoadingTeachers] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPageInfo, setShowPageInfo] = useState(false);

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("alphabetical");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [submitted, setSubmitted] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [teacherDropdownOpen, setTeacherDropdownOpen] = useState(false);
  const [formStep, setFormStep] = useState<1 | 2>(1);

  const [form, setForm] = useState<SubjectForm>({
    name: "",
    code: "",
    description: "",
    gradeLevel: "",
    isActive: true,
    teachers: [],
  });

  const normalizeSubjectItem = useCallback(
    (s: any, teacherCatalog: Teacher[], gradeCatalog: Grade[]): Subject => {
      const primaryGrade = s.gradeLevel?.[0] || s.grades?.[0];
      const gradeId =
        typeof primaryGrade === "string"
          ? primaryGrade
          : primaryGrade?._id || primaryGrade?.id || "";
      const gradeTitle =
        (typeof primaryGrade === "object" ? primaryGrade?.title : undefined) ||
        gradeCatalog.find((g) => g._id === gradeId)?.title ||
        "—";

      return {
        _id: s._id,
        name: s.name || "",
        code: s.code || "",
        description: s.description,
        gradeLevelTitle: gradeTitle,
        gradeLevelId: gradeId,
        isActive: s.isActive ?? true,
        teachers: normalizeTeachers(s.teachers, teacherCatalog),
        children: s.children ?? [],
        classes: s.classes ?? [],
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      };
    },
    [],
  );

  /* ---------- Load Subjects ---------- */
  const loadSubjects = useCallback(() => {
    setLoading(true);
    setError(null);
    dispatch(fetchSubjects())
      .unwrap()
      .then((subjectsFromApi: any[]) => {
        const normalized = subjectsFromApi.map((s) =>
          normalizeSubjectItem(s, teachers, grades),
        );
        setSubjects(normalized);
        setLoading(false);
      })
      .catch((err: any) => {
        const msg = err?.message || "Failed to load subjects";
        setError(msg);
        toast.error(msg);
        setLoading(false);
      });
  }, [dispatch, normalizeSubjectItem, teachers, grades]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  /* ---------- Load Grades ---------- */
  useEffect(() => {
    if (!token) {
      setLoadingGrades(false);
      return;
    }
    const fetchGrades = async () => {
      try {
        setLoadingGrades(true);
        const res = await axios.get(GRADES_API, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const fetched = res.data.data || res.data || [];
        setGrades(fetched);
      } catch (err: any) {
        const msg =
          err.response?.data?.message || "Failed to load grade levels";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoadingGrades(false);
      }
    };
    fetchGrades();
  }, [token]);

  /* ---------- Load Teachers ---------- */
  useEffect(() => {
    if (!token) {
      setLoadingTeachers(false);
      return;
    }
    const fetchTeachers = async () => {
      try {
        setLoadingTeachers(true);
        const res = await axios.get(TEACHERS_API, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const fetched = res.data.data || res.data || [];
        setTeachers(fetched);
      } catch (err: any) {
        const msg = err.response?.data?.message || "Failed to load teachers";
        toast.error(msg);
      } finally {
        setLoadingTeachers(false);
      }
    };
    fetchTeachers();
  }, [token]);

  /* ---------- Sync Form when Editing ---------- */
  useEffect(() => {
    if (editingSubject) {
      setForm({
        name: editingSubject.name,
        code: editingSubject.code,
        description: editingSubject.description ?? "",
        gradeLevel: editingSubject.gradeLevelId,
        isActive: editingSubject.isActive,
        teachers: editingSubject.teachers.map((t) => t._id),
      });
    } else {
      setForm({
        name: "",
        code: "",
        description: "",
        gradeLevel: "",
        isActive: true,
        teachers: [],
      });
    }
    setFormStep(1);
  }, [editingSubject]);

  /* ---------- Handlers ---------- */
  const openAddEdit = (subject?: Subject) => {
    setEditingSubject(subject ?? null);
    setFormStep(1);
    setIsAddEditOpen(true);
  };

  const closeAddEdit = () => {
    setIsAddEditOpen(false);
    setEditingSubject(null);
    setSubmitted(false);
    setFormLoading(false);
    setTeacherDropdownOpen(false);
    setFormStep(1);
  };

  const openSubjectDetails = (subjectId: string) => {
    navigate(`/app/subjects/${subjectId}`);
  };

  const openDeleteConfirm = (id: string) => {
    setSubjectToDelete(id);
    setIsDeleteOpen(true);
  };

  const closeDeleteConfirm = () => {
    setIsDeleteOpen(false);
    setSubjectToDelete(null);
  };

  const handleChange = (
    e:
      | ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
      | any,
  ) => {
    const { name, value } = e.target;
    if (!name) return;
    setForm((p) => ({ ...p, [name]: value }));
  };
  const handleActiveToggle = () => {
    setForm((p) => ({ ...p, isActive: !p.isActive }));
  };

  const toggleTeacher = (teacherId: string) => {
    setForm((prev) => ({
      ...prev,
      teachers: prev.teachers.includes(teacherId)
        ? prev.teachers.filter((id) => id !== teacherId)
        : [...prev.teachers, teacherId],
    }));
  };

  const goToStep2 = () => {
    setSubmitted(true);
    if (!form.name.trim() || !form.code.trim()) return;
    setSubmitted(false);
    setFormStep(2);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!form.name.trim() || !form.code.trim()) {
      setFormStep(1);
      return;
    }
    setFormLoading(true);

    const hasGrade = Boolean(form.gradeLevel);
    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim() || undefined,
      gradeLevel: hasGrade ? [form.gradeLevel] : [],
      teachers: form.teachers,
      isActive: form.isActive,
    };

    const action = editingSubject
      ? updateSubject({ id: editingSubject._id, data: payload as any })
      : createSubject(payload as any);

    try {
      const result: any = await dispatch(action as any).unwrap();
      const rawSubject = result?.data || result;
      const mergedRaw = {
        ...payload,
        ...rawSubject,
        createdAt: rawSubject?.createdAt || new Date().toISOString(),
        teachers:
          Array.isArray(rawSubject?.teachers) && rawSubject.teachers.length > 0
            ? rawSubject.teachers
            : form.teachers,
        gradeLevel:
          Array.isArray(rawSubject?.gradeLevel) &&
          rawSubject.gradeLevel.length > 0
            ? rawSubject.gradeLevel
            : hasGrade
              ? [form.gradeLevel]
              : [],
      };
      const normalizedResult = normalizeSubjectItem(
        mergedRaw,
        teachers,
        grades,
      );

      if (editingSubject) {
        setSubjects((prev) =>
          prev.map((s) =>
            s._id === editingSubject._id ? normalizedResult : s,
          ),
        );
        toast.success("Subject updated!");
      } else {
        setSubjects((prev) => [...prev, normalizedResult]);
        toast.success("Subject created!");
      }
      closeAddEdit();
    } catch (err: any) {
      const msg = err || "Operation failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!subjectToDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteSubject(subjectToDelete)).unwrap();
      setSubjects((prev) => prev.filter((s) => s._id !== subjectToDelete));
      toast.success("Subject deleted");
    } catch (err: any) {
      const msg = err?.message || "Delete failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
      closeDeleteConfirm();
    }
  };

  const handleSortFieldChange = (nextField: SortField) => {
    setSortField(nextField);
    if (
      nextField === "createdAt" ||
      nextField === "students" ||
      nextField === "teachers"
    ) {
      setSortDirection("desc");
    } else {
      setSortDirection("asc");
    }
  };

  const toggleSortDirection = () => {
    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const filteredSubjects = React.useMemo(() => {
    let result = subjects;
    const term = search?.trim()?.toLowerCase();
    if (term) {
      result = result.filter((s) => {
        const name = s.name?.toLowerCase() ?? "";
        const code = s.code?.toLowerCase() ?? "";
        return name.includes(term) || code.includes(term);
      });
    }
    return [...result].sort((a, b) =>
      compareSubjects(a, b, sortField, sortDirection),
    );
  }, [subjects, search, sortField, sortDirection]);

  const getEmptyMessage = () => {
    if (search) return "No subjects match your search query.";
    return "No subjects are available yet.";
  };

  const isInitialLoading = loading || loadingGrades || loadingTeachers;

  const renderSubjectActions = (subject: Subject) => (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={() => openSubjectDetails(subject._id)}
        className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-xs inline-flex items-center gap-1.5"
      >
        <Eye size={13} />
        <span>Open</span>
      </button>
      {isAdmin && (
        <>
          <button
            type="button"
            onClick={() => openAddEdit(subject)}
            aria-label={`Edit ${subject.name}`}
            className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--row-bg)] transition-colors"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => openDeleteConfirm(subject._id)}
            aria-label={`Delete ${subject.name}`}
            className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="page space-y-4 sm:space-y-6">
      <PageHeader
        eyebrow={roleInfo.eyebrow}
        title="Subjects & modules"
        highlight="modules"
        subtitle={roleInfo.subtitle}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPageInfo((prev) => !prev)}
              aria-expanded={showPageInfo}
              aria-label="Toggle page information"
              className="btn btn-secondary inline-flex items-center gap-1.5"
            >
              <Info size={15} />
              <span>Info</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openAddEdit()}
                className="btn btn-primary inline-flex items-center gap-1.5"
              >
                <Plus size={16} /> Add subject
              </button>
            )}
          </div>
        }
      />

      {showPageInfo && (
        <div className="p-3.5 sm:px-4 bg-[var(--row-bg)] border border-[var(--color-card-border)] rounded-2xl flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-[var(--color-muted)]">
            <Info
              size={16}
              className="text-[var(--color-text)] shrink-0 mt-0.5 sm:mt-0"
            />
            <span>
              <strong className="font-medium text-[var(--color-text)]">
                About this page ({roleInfo.eyebrow}):
              </strong>{" "}
              {roleInfo.description}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowPageInfo(false)}
            aria-label="Close page information"
            className="p-1 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-card)] transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Ranks & Badges (students, parents, teachers; admins have no rank) */}
      {!isAdmin && (
        <>
          <FeatureHint id="ranks-and-badges" title="New: Ranks & Badges" icon={<Medal className="w-4 h-4" />}>
            You now earn XP and badges from real activity: joining or teaching classes, streaks, check-ins and more. Hover a
            locked badge to see how to unlock it.
          </FeatureHint>
          {ranksHidden ? (
            <p className="text-sm text-[var(--color-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <button type="button" onClick={() => setRanksHiddenPersist(false)} className="font-semibold text-[var(--color-text)] underline underline-offset-2">
                Show Ranks
              </button>
              <span aria-hidden="true">·</span>
              <Link to={PATHS.ranks} className="font-semibold text-[var(--color-text)] underline underline-offset-2">
                Open Ranks & Badges
              </Link>
            </p>
          ) : (
            <RankShowcaseCard compact onClose={() => setRanksHiddenPersist(true)} />
          )}
        </>
      )}
      {/* Teen Mode is a page design style: on by default for students, opt-in for everyone else */}
      <FeatureHint
        id={teenActive ? "teen-mode-ui-on" : "teen-mode-ui-try"}
        title={teenActive ? "Teen Mode is on ✨ (a playful page design)" : "Try Teen Mode: a playful new look"}
        icon={<Sparkles className="w-4 h-4" />}
        action={
          <button type="button" onClick={() => navigate("/app/account")} className="text-sm font-semibold text-[var(--color-text)] underline underline-offset-2">
            {teenActive ? "Switch Teen Mode off or on" : "Turn on Teen Mode"}
          </button>
        }
      >
        {teenActive
          ? "Your dashboard and pages are using the lively Teen UI: bright gradients, bold cards, fun shapes and bouncy buttons. Prefer the classic clean look? Switch Teen Mode off any time in your Account settings."
          : "Give your dashboard and pages a brighter, bolder design with gradients, sticker shapes and bouncy buttons. Turn Teen Mode on or off any time in your Account settings."}
      </FeatureHint>
      <FeatureHint
        id="quick-pin-setup"
        title="Faster sign-in with a Quick PIN"
        icon={<KeyRound className="w-4 h-4" />}
        action={
          <button type="button" onClick={() => navigate("/app/account")} className="text-sm font-semibold text-[var(--color-text)] underline underline-offset-2">
            Set up your PIN
          </button>
        }
      >
        Optional: set a 4-digit PIN and a @username, then sign in with your email, username or ID plus the PIN. Your password keeps working.
      </FeatureHint>

      {error && subjects.length === 0 && !isInitialLoading && (
        <div className="p-4 bg-[var(--color-danger-bg)] border border-[var(--color-card-border)] rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm font-medium text-[var(--color-danger)]">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadSubjects}
            className="btn btn-secondary inline-flex items-center gap-1.5 shrink-0"
          >
            <RotateCcw size={14} /> Retry
          </button>
        </div>
      )}

      <Panel
        title={
          isInitialLoading
            ? "Subjects"
            : `Subjects (${filteredSubjects.length}${
                search ? ` of ${subjects.length}` : ""
              })`
        }
        actions={
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search subject or code…"
                aria-label="Search subjects"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input w-full !pl-9 !min-h-0 !py-1.5 text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Sort subjects by"
                  value={sortField}
                  onChange={(e) =>
                    handleSortFieldChange(e.target.value as SortField)
                  }
                  className="form-input w-full !min-h-0 !py-1.5 text-sm"
                >
                  <option value="alphabetical">Alphabetical (A–Z)</option>
                  <option value="createdAt">Latest created</option>
                  <option value="students">Student count</option>
                  <option value="teachers">Teacher count</option>
                </Select>
              </div>

              <button
                type="button"
                onClick={toggleSortDirection}
                aria-label={`Sort order: ${
                  sortDirection === "asc" ? "Ascending" : "Descending"
                }`}
                title={
                  sortDirection === "asc"
                    ? "Ascending (click for Descending)"
                    : "Descending (click for Ascending)"
                }
                className="btn btn-secondary !min-h-0 !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1 shrink-0"
              >
                <ArrowUpDown size={13} />
                <span>{sortDirection === "asc" ? "Asc" : "Desc"}</span>
              </button>
            </div>

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-xs"
              >
                Reset
              </button>
            )}
          </div>
        }
      >
        {isInitialLoading ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-[var(--color-muted)]">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--color-text)]" />
            <p className="text-xs font-medium">Loading subjects…</p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <EmptyState title="No subjects found" text={getEmptyMessage()} />
        ) : (
          <>
            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-[var(--color-card-border)]">
              {filteredSubjects.map((subject) => {
                const teachersLabel =
                  subject.teachers.length > 0
                    ? subject.teachers.map(formatTeacherName).join(", ")
                    : "Unassigned";

                return (
                  <div
                    key={subject._id}
                    className="py-3.5 first:pt-1 last:pb-1 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-[var(--color-text)] break-words">
                          {subject.name}
                        </p>
                        <p className="text-xs text-[var(--color-muted)] mt-0.5">
                          {subject.code}
                        </p>
                      </div>
                      <StatusPill
                        status={subject.isActive ? "active" : "inactive"}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={teachersLabel} size={26} />
                        <span className="text-xs text-[var(--color-muted)] truncate">
                          {teachersLabel}
                        </span>
                      </div>
                      {renderSubjectActions(subject)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop / tablet table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-2 pr-4">Subject</th>
                    <th className="py-2 px-4">Teachers</th>
                    <th className="py-2 px-4 whitespace-nowrap">Students</th>
                    <th className="py-2 px-4 whitespace-nowrap">Status</th>
                    <th className="py-2 pl-4 whitespace-nowrap text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-card-border)]">
                  {filteredSubjects.map((subject) => {
                    const teachersLabel =
                      subject.teachers.length > 0
                        ? subject.teachers.map(formatTeacherName).join(", ")
                        : "Unassigned";

                    return (
                      <tr key={subject._id}>
                        <td className="py-3 pr-4">
                          <div className="leading-tight">
                            <div className="font-medium text-[var(--color-text)]">
                              {subject.name}
                            </div>
                            <div className="text-xs text-[var(--color-muted)] mt-0.5">
                              {subject.code}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-2 align-middle">
                            <Avatar name={teachersLabel} size={26} />
                            <span className="text-xs sm:text-sm font-medium truncate max-w-[200px]">
                              {teachersLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[var(--color-muted)]">
                          {subject.children.length}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusPill
                            status={subject.isActive ? "active" : "inactive"}
                          />
                        </td>
                        <td className="py-3 pl-4 whitespace-nowrap text-right">
                          {renderSubjectActions(subject)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      {/* ==================== ADD / EDIT MODAL (2 STEPS) ==================== */}
      <AnimatePresence>
        {isAddEditOpen && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeAddEdit}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 12 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="relative bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-t-3xl sm:rounded-3xl shadow-[var(--shadow-elevated)] w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[var(--color-card-border)] flex items-center justify-between gap-4 shrink-0">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[var(--color-text)]">
                    {editingSubject ? "Edit subject" : "New subject"}
                  </h2>
                  <p className="text-xs text-[var(--color-muted)] mt-0.5">
                    Step {formStep} of 2
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeAddEdit}
                  aria-label="Close modal"
                  className="p-2 rounded-xl text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--row-bg)] transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4"
              >
                {formStep === 1 && (
                  <>
                    <div className="space-y-1.5">
                      <label className="form-label block">Subject title</label>
                      <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className="form-input w-full"
                        placeholder="e.g. Further Mathematics"
                      />
                      {submitted && !form.name.trim() && (
                        <p className="text-[var(--color-danger)] text-xs font-medium">
                          Title is required
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="form-label block">Subject code</label>
                      <input
                        type="text"
                        name="code"
                        value={form.code}
                        onChange={handleChange}
                        required
                        className="form-input w-full"
                        placeholder="MTH201"
                      />
                      {submitted && !form.code.trim() && (
                        <p className="text-[var(--color-danger)] text-xs font-medium">
                          Code is required
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="form-label block">
                          Grade level{" "}
                          <span className="text-[var(--color-muted)] font-normal">
                            (optional)
                          </span>
                        </label>
                      </div>
                      <Select
                        name="gradeLevel"
                        value={form.gradeLevel}
                        onChange={handleChange}
                        className="form-input w-full"
                      >
                        <option value="">No grade / General (optional)</option>
                        {grades.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.title}
                          </option>
                        ))}
                      </Select>
                      <p className="text-[11px] text-[var(--color-muted)]">
                        Leave blank to create a general subject not tied to a
                        specific grade level.
                      </p>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeAddEdit}
                        className="btn btn-secondary flex-1 justify-center"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={goToStep2}
                        className="btn btn-primary flex-1 justify-center inline-flex items-center gap-1.5"
                      >
                        <span>Next</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </>
                )}

                {formStep === 2 && (
                  <>
                    <div className="relative space-y-1.5">
                      <label className="form-label block">
                        Assign teachers{" "}
                        <span className="text-[var(--color-muted)] font-normal">
                          (optional)
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setTeacherDropdownOpen(!teacherDropdownOpen)
                        }
                        className="form-input w-full flex justify-between items-center text-left"
                      >
                        <span
                          className={
                            form.teachers.length === 0
                              ? "text-[var(--color-muted)]"
                              : "text-[var(--color-text)]"
                          }
                        >
                          {form.teachers.length === 0
                            ? "Select teachers (optional)…"
                            : `${form.teachers.length} teacher${
                                form.teachers.length === 1 ? "" : "s"
                              } selected`}
                        </span>
                        <ChevronDown
                          size={16}
                          className="text-[var(--color-muted)]"
                        />
                      </button>

                      {teacherDropdownOpen && (
                        <div className="mt-1.5 bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-2xl max-h-44 overflow-y-auto divide-y divide-[var(--color-card-border)]">
                          {teachers.map((teacher) => {
                            const isSelected = form.teachers.includes(
                              teacher._id,
                            );
                            return (
                              <button
                                key={teacher._id}
                                type="button"
                                onClick={() => toggleTeacher(teacher._id)}
                                className={`w-full flex items-center justify-between gap-2 p-2.5 text-left text-xs font-medium transition-colors ${
                                  isSelected
                                    ? "bg-[var(--row-bg)] text-[var(--color-text)]"
                                    : "text-[var(--color-text)] hover:bg-[var(--row-bg)]/60"
                                }`}
                              >
                                <span>{formatTeacherName(teacher)}</span>
                                {isSelected && <Check size={14} />}
                              </button>
                            );
                          })}
                          {teachers.length === 0 && (
                            <p className="text-xs text-[var(--color-muted)] p-3 text-center">
                              No teachers available
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="form-label block">
                        Syllabus notes{" "}
                        <span className="text-[var(--color-muted)] font-normal">
                          (optional)
                        </span>
                      </label>
                      <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows={3}
                        className="form-input w-full resize-none"
                        placeholder="Topics covered, prerequisites, or notes…"
                      />
                    </div>

                    <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer select-none pt-1">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={handleActiveToggle}
                      />
                      <span className="font-medium text-[var(--color-text)]">
                        Active in catalog
                      </span>
                    </label>

                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setFormStep(1)}
                        className="btn btn-secondary flex-1 justify-center"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={formLoading}
                        className="btn btn-primary flex-1 justify-center inline-flex items-center gap-2"
                      >
                        {formLoading ? (
                          <Loader2 className="animate-spin" size={15} />
                        ) : editingSubject ? (
                          <Check size={15} />
                        ) : (
                          <Plus size={15} />
                        )}
                        <span>
                          {editingSubject ? "Save changes" : "Create subject"}
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== DELETE CONFIRM MODAL ==================== */}
      <AnimatePresence>
        {isDeleteOpen && (
          <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDeleteConfirm}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 12 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="relative bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-t-3xl sm:rounded-3xl shadow-[var(--shadow-elevated)] w-full max-w-md p-6 text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger)] flex items-center justify-center mx-auto">
                <AlertCircle size={22} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--color-text)]">
                  Delete subject?
                </h3>
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  This action is permanent and will remove this subject.
                </p>
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeDeleteConfirm}
                  className="btn btn-secondary flex-1 justify-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="btn btn-danger flex-1 justify-center inline-flex items-center gap-2"
                >
                  {deleting && <Loader2 className="animate-spin" size={15} />}
                  <span>Delete subject</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
