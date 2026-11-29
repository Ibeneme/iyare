// src/pages/AwardsList.tsx
import Select from "../../../components/ui/Select";
import { getCookie } from "../../../utils/cookies";
import React, { useState, useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import { AppDispatch } from "../../../store/index";
import {
  getAwards,
  createAward,
  updateAward,
  deleteAward,
} from "../../../store/features/awards/awards.slice";
import {
  fetchTeacherClasses,
  ClassData as ReduxClassData,
} from "../../../store/features/classes/legacyAdminClasses.slice";
import Loader from "../../../components/common/Loader";
import { PageHeader, Panel, EmptyState, Avatar } from "../../../components/ui";
import { Award as AwardIcon, Plus, Pencil, Trash2, X } from "lucide-react";

interface EnrolledStudent {
  _id: string;
  name: string;
}

interface Award {
  _id: string;
  title?: any;
  description?: string;
  courseId?: string;
  studentId?: string;
  createdAt?: string;
  course?: {
    title: string;
  };
  student?: {
    name?: any;
  };
}

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const formatAwardDate = (raw?: string) => {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const AwardsList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [awards, setAwards] = useState<Award[]>([]);
  const [newAward, setNewAward] = useState<Partial<Award>>({});
  const [month, setMonth] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAward, setEditAward] = useState<Partial<Award>>({});
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [awardToDelete, setAwardToDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [teacherClasses, setTeacherClasses] = useState<ReduxClassData[]>([]);
  const [studentsForSelectedCourse, setStudentsForSelectedCourse] = useState<
    EnrolledStudent[]
  >([]);
  const [teacherData, setTeacherData] = useState<{
    _id: string;
    name: string;
    email: string;
  } | null>(null);
  const [courseData, setCourseData] = useState<{
    _id: string;
    title: string;
  } | null>(null);
  const [studentData, setStudentData] = useState<{
    _id: string;
    name: string;
  } | null>(null);

  const fetchAwards = useCallback(() => {
    setLoading(true);
    dispatch(getAwards())
      .unwrap()
      .then((data) => {
        setAwards(data as any);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || "Failed to fetch awards.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [dispatch]);

  useEffect(() => {
    fetchAwards();
  }, [fetchAwards]);

  useEffect(() => {
    try {
      const storedUser = getCookie("user");
      if (!storedUser) return;
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser?.userType === "teacher") {
        setIsTeacher(true);
        setIsAdmin(false);
        const { _id, name, email } = parsedUser;
        setTeacherData({ _id, name, email });
        if (_id) {
          dispatch(fetchTeacherClasses(_id))
            .unwrap()
            .then(setTeacherClasses)
            .catch(console.error);
        }
      } else if (parsedUser?.userType === "admin") {
        setIsAdmin(true);
        setIsTeacher(false);
      }
    } catch (err) {
      console.error("Failed to parse user:", err);
    }
  }, [dispatch]);

  const handleCreateFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    if (name === "description" && value.length > 1000) {
      setNewAward((prev) => ({ ...prev, [name]: value.substring(0, 1000) }));
    } else {
      setNewAward((prev) => ({ ...prev, [name]: value }));
    }

    if (name === "courseId") {
      const selectedCourse = uniqueCourses.find((c) => c._id === value);
      if (selectedCourse) {
        setCourseData({
          _id: selectedCourse._id,
          title: selectedCourse.title || "",
        });
        const classesForCourse = teacherClasses.filter(
          (cls) => cls.courseId?._id === value,
        );
        const uniqueStudents = new Map<string, EnrolledStudent>();
        classesForCourse.forEach((cls) => {
          cls.enrolledStudents?.forEach(
            (student: { _id: string; name: string }) => {
              if (!uniqueStudents.has(student._id)) {
                uniqueStudents.set(student._id, {
                  _id: student._id,
                  name: student.name,
                });
              }
            },
          );
        });
        setStudentsForSelectedCourse(Array.from(uniqueStudents.values()));
        setStudentData(null);
      }
    } else if (name === "studentId") {
      const selectedStudent = studentsForSelectedCourse.find(
        (s) => s._id === value,
      );
      if (selectedStudent) {
        setStudentData({
          _id: selectedStudent._id,
          name: selectedStudent.name,
        });
      }
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    isEdit = false,
  ) => {
    const { name, value } = e.target;
    const truncated =
      name === "description" && value.length > 1000
        ? value.substring(0, 1000)
        : value;
    if (isEdit) {
      setEditAward((prev) => ({ ...prev, [name]: truncated }));
    } else {
      setNewAward((prev) => ({ ...prev, [name]: truncated }));
    }
  };

  const handleCreate = () => {
    if (
      !newAward.title ||
      !month ||
      !courseData ||
      !studentData ||
      !teacherData
    ) {
      setError("All fields are required.");
      return;
    }

    setLoading(true);
    const awardData = {
      ...newAward,
      title: `${newAward.title} of ${month}`,
      courseId: courseData._id,
      studentId: studentData._id,
      teacherId: teacherData._id,
      awardMonth: month,
    };

    dispatch(createAward(awardData as any))
      .unwrap()
      .then(() => {
        setNewAward({});
        setMonth("");
        setCourseData(null);
        setStudentData(null);
        setIsCreateModalOpen(false);
        fetchAwards();
      })
      .catch((err) => {
        setError(err.message || "Failed to create award.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const startEditing = (award: Award) => {
    setEditingId(award._id);
    setEditAward(award);
  };

  const handleUpdate = () => {
    if (!editingId) return;
    setLoading(true);
    dispatch(updateAward({ id: editingId, data: editAward } as any))
      .unwrap()
      .then(() => {
        setEditingId(null);
        setEditAward({});
        fetchAwards();
      })
      .catch((err) => {
        setError(err.message || "Failed to update award.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const confirmDelete = (id: string) => {
    setAwardToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (!awardToDelete) return;
    setLoading(true);
    dispatch(deleteAward(awardToDelete))
      .unwrap()
      .then(() => {
        setIsDeleteModalOpen(false);
        setAwardToDelete(null);
        fetchAwards();
      })
      .catch((err) => {
        setError(err.message || "Failed to delete award.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const uniqueCourses = Array.from(
    new Map(
      teacherClasses.map((cls) => [cls.courseId?._id, cls.courseId]),
    ).values(),
  ).filter(Boolean);

  return (
    <div className="page space-y-4 sm:space-y-6">
      <PageHeader
        eyebrow="Recognition"
        title="Awards"
        highlight="Awards"
        subtitle="Recognise outstanding performance, improvement, and contribution across classes."
        actions={
          isTeacher ? (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="btn btn-primary inline-flex items-center gap-2"
            >
              <Plus size={16} />
              <span>Issue award</span>
            </button>
          ) : undefined
        }
      />

      {error && (
        <div className="px-4 py-3 rounded-xl bg-[var(--color-danger-bg)] border border-[var(--color-card-border)] text-[var(--color-danger)] text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="p-1 rounded-lg hover:bg-black/10 transition-colors shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <Panel
        title={loading ? "Issued awards" : `Issued awards (${awards.length})`}
      >
        {loading ? (
          <div className="py-10">
            <Loader />
          </div>
        ) : awards.length === 0 ? (
          <EmptyState
            title="No awards yet"
            text="Recognition and student awards will appear here once issued."
          />
        ) : (
          <div className="flex flex-col divide-y divide-[var(--color-card-border)] rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] overflow-hidden">
            {awards.map((award) => {
              const studentName =
                typeof award?.student?.name === "string"
                  ? award.student.name
                  : "Student";
              const dateLabel = formatAwardDate(award.createdAt);

              return (
                <div
                  key={award._id}
                  className="p-4 sm:p-5 transition-colors hover:bg-[var(--row-bg)]/45"
                >
                  {editingId === award._id ? (
                    <div className="space-y-3 max-w-2xl">
                      <input
                        type="text"
                        name="title"
                        value={editAward.title || ""}
                        onChange={(e) => handleChange(e, true)}
                        className="form-input w-full text-sm"
                        placeholder="Award Title"
                      />
                      <textarea
                        name="description"
                        value={editAward.description || ""}
                        onChange={(e) => handleChange(e, true)}
                        maxLength={1000}
                        className="form-input w-full h-24 resize-none text-sm"
                        placeholder="Description"
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditAward({});
                          }}
                          className="btn btn-secondary !min-h-0 !py-2 px-4 text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleUpdate}
                          className="btn btn-primary !min-h-0 !py-2 px-4 text-xs"
                        >
                          Save changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                        <Avatar name={studentName} size={38} />

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-base font-semibold text-[var(--color-primary)]">
                              {award.title}
                            </h3>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--color-brand)]/15 text-[var(--color-brand)]">
                              <AwardIcon size={11} />
                              <span>{studentName}</span>
                            </span>
                          </div>

                          {award.description && (
                            <p className="text-xs sm:text-sm text-[var(--color-muted)] line-clamp-2 leading-relaxed">
                              {award.description}
                            </p>
                          )}

                          <p className="text-xs text-[var(--color-muted)]">
                            {award?.course?.title || "General Course"}
                            {dateLabel ? ` · ${dateLabel}` : ""}
                          </p>
                        </div>
                      </div>

                      {(isTeacher || isAdmin) && (
                        <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--color-card-border)]">
                          <button
                            type="button"
                            onClick={() => startEditing(award)}
                            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-[var(--row-bg)] hover:bg-[var(--color-surface)] text-[var(--color-primary)] text-xs font-medium border border-[var(--color-card-border)] transition-colors"
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => confirmDelete(award._id)}
                              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-[var(--color-danger-bg)] hover:brightness-95 text-[var(--color-danger)] text-xs font-medium transition-colors"
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-2xl shadow-[var(--shadow-elevated)] w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-semibold text-[var(--color-primary)]">
                Create New Award
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--row-bg)] transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="form-label block mb-1">Title</label>
                <input
                  type="text"
                  name="title"
                  value={newAward.title || ""}
                  onChange={handleCreateFormChange}
                  placeholder="e.g. Best Student"
                  className="form-input w-full text-sm"
                />
              </div>

              <div>
                <label className="form-label block mb-1">
                  Description ({newAward.description?.length || 0}/1000)
                </label>
                <textarea
                  name="description"
                  value={newAward.description || ""}
                  onChange={handleCreateFormChange}
                  maxLength={1000}
                  placeholder="Award Description"
                  className="form-input w-full h-24 resize-none text-sm"
                />
              </div>

              <div>
                <label className="form-label block mb-1">Course</label>
                <Select
                  name="courseId"
                  value={courseData?._id || ""}
                  onChange={handleCreateFormChange}
                  className="form-input w-full text-sm"
                >
                  <option value="">Select Course</option>
                  {uniqueCourses.map((course) => (
                    <option key={course._id} value={course._id}>
                      {course.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="form-label block mb-1">Student</label>
                <Select
                  name="studentId"
                  value={studentData?._id || ""}
                  onChange={handleCreateFormChange}
                  disabled={
                    !courseData || studentsForSelectedCourse.length === 0
                  }
                  className="form-input w-full text-sm disabled:opacity-60"
                >
                  <option value="">Select Student</option>
                  {studentsForSelectedCourse.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="form-label block mb-1">Month</label>
                <Select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="form-input w-full text-sm"
                >
                  <option value="">Select Month</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="btn btn-primary flex-1"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-2xl shadow-[var(--shadow-elevated)] p-6 max-w-sm w-full text-center">
            <div className="w-12 h-12 mx-auto mb-3 bg-[var(--color-danger-bg)] rounded-full flex items-center justify-center text-[var(--color-danger)]">
              <Trash2 size={20} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--color-primary)] mb-1">
              Delete Award?
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-muted)] mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setAwardToDelete(null);
                }}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="btn btn-danger flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AwardsList;
