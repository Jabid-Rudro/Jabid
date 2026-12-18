import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AcademicCatalog,
  computeRoomAvailability,
  Exam,
  EXAM_SLOTS,
  ExamRoom,
  ExamSlot,
  getCoursesForDepartment,
  getEffectiveBatchList,
  getEffectiveDepartmentList,
  getEffectiveSectionList,
  getRoomScheduleSeatStatus,
  RoomAvailabilitySummary,
  RoomSeatStatus,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/planner';
import { saveUserProfile } from '../lib/firestoreService';
import { SeatGrid } from './SeatGrid';

interface StudentPortalProps {
  uid: string;
  email: string;
  isAdminPreview?: boolean;
  profile: UserProfile | null;
  onProfileSaved: (updated: UserProfile) => void;
  catalog: AcademicCatalog | null;
  rooms: ExamRoom[];
  exams: Exam[];
  seatStatuses: Record<string, RoomSeatStatus>;
  activeSectionTab: 'lookup' | 'profile';
  onTabChange: (tab: 'lookup' | 'profile') => void;
}

export function StudentPortal({
  uid,
  email,
  profile,
  onProfileSaved,
  catalog,
  rooms,
  exams,
  seatStatuses,
  activeSectionTab,
  onTabChange,
}: StudentPortalProps) {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [profDept, setProfDept] = useState(profile?.department || catalog?.departments[0] || '');
  const [profBatch, setProfBatch] = useState(profile?.batch || catalog?.batches[0] || '');
  const [profSection, setProfSection] = useState(profile?.section || catalog?.sections[0] || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [dept, setDept] = useState(profile?.department || catalog?.departments[0] || '');
  const [slotFilter, setSlotFilter] = useState<'ALL' | ExamSlot>('ALL');
  const [batch, setBatch] = useState(profile?.batch || catalog?.batches[0] || '');
  const [section, setSection] = useState(profile?.section || 'ALL');
  const [course, setCourse] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [selectedRoomIdx, setSelectedRoomIdx] = useState<number>(0);
  const [readOnlyNotice, setReadOnlyNotice] = useState<string | null>(null);

  const [browseSlotFilter, setBrowseSlotFilter] = useState<'ALL' | ExamSlot>('ALL');
  const [browseQuery, setBrowseQuery] = useState('');

  const departmentOptions = useMemo(
    () => getEffectiveDepartmentList(catalog?.departments),
    [catalog?.departments]
  );
  const batchOptions = useMemo(
    () => getEffectiveBatchList(catalog?.batches),
    [catalog?.batches]
  );
  const sectionOptions = useMemo(
    () => getEffectiveSectionList(catalog?.sections),
    [catalog?.sections]
  );

  const effectiveDept =
    dept && departmentOptions.includes(dept) ? dept : departmentOptions[0] || 'CSE';
  const effectiveBatch = batch && batchOptions.includes(batch) ? batch : batchOptions[0] || '1';
  const effectiveSection =
    section === 'ALL'
      ? 'ALL'
      : section && sectionOptions.includes(section)
        ? section
        : 'ALL';

  const courseOptions = useMemo(() => {
    const scheduledCourses = exams
      .filter(
        (ex) =>
          ex.department === effectiveDept &&
          (slotFilter === 'ALL' || ex.slot === slotFilter)
      )
      .map((ex) => ex.course);
    const catalogCourses = getCoursesForDepartment(effectiveDept, catalog?.courses);
    return Array.from(new Set([...scheduledCourses, ...catalogCourses]));
  }, [exams, effectiveDept, slotFilter, catalog?.courses]);

  const effectiveCourse =
    course && courseOptions.includes(course) ? course : courseOptions[0] || '';

  const roomMap = useMemo(() => {
    const map: Record<string, ExamRoom> = {};
    for (const r of rooms) map[r.id] = r;
    return map;
  }, [rooms]);

  const liveMatchedExam = useMemo(() => {
    if (!selectedExamId) return null;
    return exams.find((e) => e.id === selectedExamId) || null;
  }, [exams, selectedExamId]);

  useEffect(() => {
    if (!selectedExamId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedExamId(null);
        setReadOnlyNotice(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedExamId]);

  const assignedRoomSummaries: RoomAvailabilitySummary[] = useMemo(() => {
    if (!liveMatchedExam) return [];
    return liveMatchedExam.roomIds
      .map((id) => roomMap[id])
      .filter((r): r is ExamRoom => Boolean(r))
      .map((room) => computeRoomAvailability(room, seatStatuses[room.id]));
  }, [liveMatchedExam, roomMap, seatStatuses]);

  const liveExamHasCustomSeats = Boolean(
    liveMatchedExam?.roomSeats && Object.keys(liveMatchedExam.roomSeats).length > 0
  );

  const totalExamAssignedSeats = useMemo(() => {
    if (!liveMatchedExam) return 0;
    return assignedRoomSummaries.reduce(
      (sum, s) => sum + (liveMatchedExam.roomSeats?.[s.room.id]?.length ?? 0),
      0
    );
  }, [liveMatchedExam, assignedRoomSummaries]);

  const totalExamAvailableSeats = useMemo(
    () => assignedRoomSummaries.reduce((sum, s) => sum + s.availableSeats, 0),
    [assignedRoomSummaries]
  );

  const totalExamCapacity = useMemo(
    () => assignedRoomSummaries.reduce((sum, s) => sum + s.totalSeats, 0),
    [assignedRoomSummaries]
  );

  const safeRoomIdx =
    selectedRoomIdx >= 0 && selectedRoomIdx < assignedRoomSummaries.length ? selectedRoomIdx : 0;
  const focusedRoomSummary = assignedRoomSummaries[safeRoomIdx] || null;

  const focusedRoomExamSelection = useMemo(() => {
    if (!liveMatchedExam || !focusedRoomSummary) return undefined;
    const assignedArr = liveMatchedExam.roomSeats?.[focusedRoomSummary.room.id];
    if (!assignedArr) return undefined;
    const sched = getRoomScheduleSeatStatus(
      {
        id: liveMatchedExam.id,
        examDate: liveMatchedExam.examDate,
        slot: liveMatchedExam.slot || '',
        examTime: liveMatchedExam.examTime,
      },
      focusedRoomSummary.room.id,
      exams
    );
    return {
      selectedSet: new Set(assignedArr),
      bookedOtherSet: new Set(sched.bookedSeatOwners.keys()),
    };
  }, [liveMatchedExam, focusedRoomSummary, exams]);

  const filteredBrowseExams = useMemo(() => {
    const q = browseQuery.trim().toLowerCase();
    return exams.filter((ex) => {
      if (browseSlotFilter !== 'ALL' && ex.slot !== browseSlotFilter) return false;
      if (!q) return true;
      const roomNames = ex.roomIds
        .map((id) => roomMap[id]?.name || '')
        .join(' ')
        .toLowerCase();
      return (
        ex.department.toLowerCase().includes(q) ||
        ex.course.toLowerCase().includes(q) ||
        ex.batch.toLowerCase().includes(q) ||
        ex.section.toLowerCase().includes(q) ||
        (ex.slot || '').toLowerCase().includes(q) ||
        ex.examDate.toLowerCase().includes(q) ||
        roomNames.includes(q)
      );
    });
  }, [exams, browseSlotFilter, browseQuery, roomMap]);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);

    const trimmedName = fullName.trim();
    const trimmedId = studentId.trim();

    if (!trimmedName) {
      setProfileFeedback({ type: 'error', text: 'Name required.' });
      return;
    }
    if (!trimmedId) {
      setProfileFeedback({ type: 'error', text: 'ID required.' });
      return;
    }
    if (trimmedName.length > VALIDATION_LIMITS.MAX_FULL_NAME) {
      setProfileFeedback({
        type: 'error',
        text: `Max ${VALIDATION_LIMITS.MAX_FULL_NAME} chars.`,
      });
      return;
    }
    if (trimmedId.length > VALIDATION_LIMITS.MAX_STUDENT_ID) {
      setProfileFeedback({
        type: 'error',
        text: `Max ${VALIDATION_LIMITS.MAX_STUDENT_ID} chars.`,
      });
      return;
    }

    setSavingProfile(true);
    try {
      const nextDept = profDept || departmentOptions[0] || '';
      const nextBatch = profBatch || batchOptions[0] || '';
      const nextSection = profSection || sectionOptions[0] || '';

      await saveUserProfile({
        uid,
        email,
        fullName: trimmedName,
        studentId: trimmedId,
        department: nextDept,
        batch: nextBatch,
        section: nextSection,
        role: profile?.role || 'student',
        isNew: !profile,
      });

      const updated: UserProfile = {
        uid,
        email,
        fullName: trimmedName,
        studentId: trimmedId,
        department: nextDept,
        batch: nextBatch,
        section: nextSection,
        role: profile?.role || 'student',
      };
      onProfileSaved(updated);
      setDept(nextDept);
      setBatch(nextBatch);
      setSection(nextSection);
      setProfileFeedback({
        type: 'success',
        text: 'Saved.',
      });
    } catch (err: unknown) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Save failed.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const selectExam = (ex: Exam) => {
    setDept(ex.department);
    setSlotFilter(ex.slot || 'ALL');
    setBatch(ex.batch);
    setSection(ex.section);
    setCourse(ex.course);
    setSelectedExamId(ex.id);
    setSelectedRoomIdx(0);
    setHasSearched(true);
    setLookupError(null);
    setReadOnlyNotice(null);
  };

  const handleFindExam = (e: FormEvent) => {
    e.preventDefault();
    setReadOnlyNotice(null);
    setHasSearched(true);
    setLookupError(null);
    setSelectedRoomIdx(0);

    if (!effectiveDept || !effectiveBatch || !effectiveSection || !effectiveCourse) {
      setSelectedExamId(null);
      setLookupError('Select all fields.');
      return;
    }

    const found = exams.find(
      (ex) =>
        ex.department === effectiveDept &&
        (slotFilter === 'ALL' || ex.slot === slotFilter) &&
        ex.batch === effectiveBatch &&
        (effectiveSection === 'ALL' || ex.section === 'ALL' || ex.section === effectiveSection) &&
        ex.course === effectiveCourse
    );

    if (!found) {
      setSelectedExamId(null);
      setLookupError('No matching exam.');
      return;
    }

    setSelectedExamId(found.id);
  };

  if (activeSectionTab === 'profile') {
    return (
      <div className="max-w-3xl mx-auto min-h-[70vh] py-4 space-y-8">
        <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-10 space-y-8 shadow-xl">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-5">
            <h1 className="font-display text-2xl font-bold text-white">Profile</h1>
            <button
              type="button"
              onClick={() => onTabChange('lookup')}
              className="px-4 py-2 text-xs font-medium text-zinc-300 border border-zinc-700 bg-[#090B10] rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back
            </button>
          </div>

          {profileFeedback && (
            <div
              role="status"
              className={`p-4 rounded-2xl border text-sm flex items-center gap-2.5 ${
                profileFeedback.type === 'success'
                  ? 'bg-[#E5B85A]/10 border-[#E5B85A]/30 text-[#F4CF7B]'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              {profileFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E5B85A]" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={VALIDATION_LIMITS.MAX_FULL_NAME}
                  placeholder="Samiha Afroz"
                  className="w-full h-12 px-4 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Student ID
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  maxLength={VALIDATION_LIMITS.MAX_STUDENT_ID}
                  placeholder="251-35-250"
                  className="w-full h-12 px-4 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full h-12 px-4 text-sm border border-zinc-800 rounded-xl bg-[#090B10]/60 text-zinc-400 cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Department
                </label>
                <select
                  value={profDept && departmentOptions.includes(profDept) ? profDept : departmentOptions[0] || 'CSE'}
                  onChange={(e) => setProfDept(e.target.value)}
                  className="w-full h-12 px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                >
                  {departmentOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Batch
                </label>
                <select
                  value={profBatch && batchOptions.includes(profBatch) ? profBatch : batchOptions[0] || '1'}
                  onChange={(e) => setProfBatch(e.target.value)}
                  className="w-full h-12 px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                >
                  {batchOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Section
                </label>
                <select
                  value={profSection && sectionOptions.includes(profSection) ? profSection : sectionOptions[0] || 'A'}
                  onChange={(e) => setProfSection(e.target.value)}
                  className="w-full h-12 px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                >
                  {sectionOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#E5B85A] text-[#090B10] text-sm font-bold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-4 h-4" />
                <span>{savingProfile ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto min-h-[75vh] py-4 space-y-8">
      {/* Lookup Card */}
      <section className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-7 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
            Exam Lookup
          </h1>

          <button
            type="button"
            onClick={() => onTabChange('profile')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-700 bg-[#090B10] text-xs font-medium text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#E5B85A]" />
            <span>{profile?.studentId || 'Profile'}</span>
          </button>
        </div>

        <form onSubmit={handleFindExam} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Department
              </label>
              <select
                value={effectiveDept}
                onChange={(e) => {
                  const nextDept = e.target.value;
                  setDept(nextDept);
                  const nextCourses = getCoursesForDepartment(nextDept, catalog?.courses);
                  setCourse(nextCourses[0] || '');
                }}
                className="w-full h-12 px-4 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
              >
                {departmentOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Slot
              </label>
              <select
                value={slotFilter}
                onChange={(e) => setSlotFilter(e.target.value as 'ALL' | ExamSlot)}
                className="w-full h-12 px-4 text-sm font-mono border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
              >
                <option value="ALL">All</option>
                {EXAM_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    Slot {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Batch
              </label>
              <select
                value={effectiveBatch}
                onChange={(e) => setBatch(e.target.value)}
                className="w-full h-12 px-4 text-sm font-mono border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
              >
                {batchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Section
              </label>
              <select
                value={effectiveSection}
                onChange={(e) => setSection(e.target.value)}
                className="w-full h-12 px-4 text-sm font-mono border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
              >
                <option value="ALL">All</option>
                {sectionOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Course
              </label>
              <select
                value={effectiveCourse}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full h-12 px-4 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
              >
                {courseOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {hasSearched && lookupError && (
              <div
                role="alert"
                className="bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-sm text-rose-200"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{lookupError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 inline-flex items-center justify-center gap-2 px-6 bg-[#E5B85A] text-[#090B10] text-sm font-bold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Show Seats</span>
            </button>
          </div>
        </form>
      </section>

      {/* Scheduled Exams Card */}
      <section className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <h2 className="font-display text-lg font-bold text-white">
            Exams ({filteredBrowseExams.length})
          </h2>

          {exams.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#090B10] border border-zinc-800 rounded-xl">
                {(['ALL', ...EXAM_SLOTS] as const).map((sOpt) => {
                  const active = browseSlotFilter === sOpt;
                  return (
                    <button
                      key={sOpt}
                      type="button"
                      onClick={() => setBrowseSlotFilter(sOpt)}
                      className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E5B85A]/20 text-[#F4CF7B] border border-[#E5B85A]/50 hover:bg-[#E5B85A]/30'
                          : 'text-zinc-400 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] border border-transparent'
                      }`}
                    >
                      {sOpt === 'ALL' ? 'All' : sOpt}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={browseQuery}
                  onChange={(e) => setBrowseQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-9 pr-3.5 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                />
              </div>
            </div>
          )}
        </div>

        {exams.length === 0 ? (
          <p className="text-sm text-zinc-400 py-2">No exams.</p>
        ) : filteredBrowseExams.length === 0 ? (
          <p className="text-sm text-zinc-400 py-2">No matching exam.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredBrowseExams.map((ex) => {
              const isSelected = liveMatchedExam?.id === ex.id;
              const exRooms = ex.roomIds
                .map((id) => roomMap[id])
                .filter((r): r is ExamRoom => Boolean(r));
              const exSummaries = exRooms.map((r) =>
                computeRoomAvailability(r, seatStatuses[r.id])
              );
              const hasCustomSeats = Boolean(ex.roomSeats && Object.keys(ex.roomSeats).length > 0);
              const exAssigned = exSummaries.reduce(
                (acc, s) => acc + (ex.roomSeats?.[s.room.id]?.length ?? 0),
                0
              );
              const exEmpty = exSummaries.reduce((acc, s) => acc + s.availableSeats, 0);
              const exTotal = exSummaries.reduce((acc, s) => acc + s.totalSeats, 0);

              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExam(ex)}
                  className={`text-left p-5 sm:p-6 rounded-2xl border transition-all cursor-pointer space-y-3.5 ${
                    isSelected
                      ? 'border-[#E5B85A]/70 bg-[#E5B85A]/10 hover:bg-[#E5B85A]/15'
                      : 'border-zinc-800 bg-[#090B10]/85 hover:bg-[#E5B85A]/10 hover:border-[#E5B85A]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-semibold text-zinc-100">{ex.department}</span>
                      {ex.slot && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#F4CF7B]">
                            Slot {ex.slot}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {ex.batch}-{ex.section === 'ALL' ? 'All' : ex.section}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
                        hasCustomSeats
                          ? 'text-[#F4CF7B]'
                          : exEmpty === 0
                            ? 'text-rose-400'
                            : 'text-cyan-400'
                      }`}
                    >
                      {hasCustomSeats
                        ? `${exAssigned}/${exTotal} seats`
                        : exTotal > 0
                          ? `${exEmpty}/${exTotal}`
                          : '—'}
                    </span>
                  </div>

                  <div className="text-sm sm:text-base font-semibold text-white leading-snug">
                    {ex.course}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono tabular-nums text-zinc-400 pt-0.5">
                    <div className="flex flex-wrap items-center gap-5">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#E5B85A]" />
                        {ex.examDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#E5B85A]" />
                        {ex.examTime}
                      </span>
                    </div>

                    <div className="text-zinc-200 font-medium">
                      {exSummaries.length > 0
                        ? exSummaries
                            .map((s) => {
                              const customCount = ex.roomSeats?.[s.room.id]?.length;
                              return typeof customCount === 'number'
                                ? `${s.room.name} (${customCount}/${s.totalSeats} seats)`
                                : `${s.room.name} (${s.availableSeats}/${s.totalSeats})`;
                            })
                            .join(' · ')
                        : 'No room'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Seat Preview Modal (opened on Show Seats or Exam click) */}
      {liveMatchedExam && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => {
            setSelectedExamId(null);
            setReadOnlyNotice(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="seat-preview-title"
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#12151F] border border-zinc-700/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-5">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-100">{liveMatchedExam.department}</span>
                  {liveMatchedExam.slot && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-[#F4CF7B]">
                        Slot {liveMatchedExam.slot}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {liveMatchedExam.batch}-
                    {liveMatchedExam.section === 'ALL' ? 'All' : liveMatchedExam.section}
                  </span>
                </div>

                <h2
                  id="seat-preview-title"
                  className="font-display text-lg sm:text-xl font-bold text-white"
                >
                  {liveMatchedExam.course}
                </h2>

                <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E5B85A]" />
                    {liveMatchedExam.examDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E5B85A]" />
                    {liveMatchedExam.examTime}
                  </span>
                  <span
                    className={`font-semibold ${
                      liveExamHasCustomSeats
                        ? 'text-[#F4CF7B]'
                        : totalExamAvailableSeats === 0
                          ? 'text-rose-400'
                          : 'text-cyan-400'
                    }`}
                  >
                    {liveExamHasCustomSeats
                      ? `${totalExamAssignedSeats}/${totalExamCapacity} assigned`
                      : `${totalExamAvailableSeats}/${totalExamCapacity} empty`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedExamId(null);
                  setReadOnlyNotice(null);
                }}
                aria-label="Close seat preview"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-700 bg-[#090B10] text-xs font-medium text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>

            {readOnlyNotice && (
              <div
                role="status"
                className="bg-[#090B10] border border-zinc-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-zinc-300"
              >
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#E5B85A] shrink-0" />
                  <span>{readOnlyNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReadOnlyNotice(null)}
                  className="text-xs font-medium text-zinc-400 px-2.5 py-1 rounded-lg hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Close
                </button>
              </div>
            )}

            {assignedRoomSummaries.length === 0 ? (
              <p className="text-sm text-zinc-400 py-4">No rooms assigned.</p>
            ) : (
              <>
                {assignedRoomSummaries.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {assignedRoomSummaries.map((s, idx) => {
                      const isActive = idx === safeRoomIdx;
                      const customCount = liveMatchedExam.roomSeats?.[s.room.id]?.length;
                      return (
                        <button
                          key={s.room.id}
                          type="button"
                          onClick={() => setSelectedRoomIdx(idx)}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'border-[#E5B85A]/60 bg-[#E5B85A]/15 text-[#F4CF7B] font-semibold hover:bg-[#E5B85A]/25 hover:border-[#F4CF7B]'
                              : 'border-zinc-800 bg-[#090B10] text-zinc-400 hover:bg-[#E5B85A]/15 hover:border-[#E5B85A]/60 hover:text-[#F4CF7B]'
                          }`}
                        >
                          {s.room.name} (
                          {typeof customCount === 'number'
                            ? `${customCount}/${s.totalSeats}`
                            : `${s.availableSeats}/${s.totalSeats}`}
                          )
                        </button>
                      );
                    })}
                  </div>
                )}

                {focusedRoomSummary && (
                  <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-display text-lg font-bold text-white">
                            {focusedRoomSummary.room.name}
                          </h3>
                          {focusedRoomExamSelection ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F4CF7B]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {focusedRoomExamSelection.selectedSet.size} Seats Assigned
                            </span>
                          ) : focusedRoomSummary.isFull ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Full
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Available
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 font-mono tabular-nums">
                          {focusedRoomSummary.room.columns} Col · {focusedRoomSummary.totalSeats} Seats
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-6 text-right font-mono tabular-nums">
                        {focusedRoomExamSelection ? (
                          <>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Assigned</div>
                              <div className="text-lg font-bold text-[#F4CF7B] mt-0.5">
                                {focusedRoomExamSelection.selectedSet.size}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Empty</div>
                              <div className="text-lg font-bold text-cyan-400 mt-0.5">
                                {Math.max(
                                  0,
                                  focusedRoomSummary.totalSeats -
                                    focusedRoomExamSelection.selectedSet.size -
                                    focusedRoomExamSelection.bookedOtherSet.size -
                                    focusedRoomSummary.occupiedCount -
                                    focusedRoomSummary.outOfUseCount
                                )}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Out</div>
                              <div className="text-lg font-bold text-orange-400 mt-0.5">
                                {focusedRoomSummary.outOfUseCount}
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Empty</div>
                              <div
                                className={`text-lg font-bold mt-0.5 ${
                                  focusedRoomSummary.isFull ? 'text-rose-400' : 'text-cyan-400'
                                }`}
                              >
                                {focusedRoomSummary.availableSeats}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Occupied</div>
                              <div className="text-lg font-bold text-violet-400 mt-0.5">
                                {focusedRoomSummary.occupiedCount}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-400 font-sans">Out</div>
                              <div className="text-lg font-bold text-orange-400 mt-0.5">
                                {focusedRoomSummary.outOfUseCount}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <SeatGrid
                      summary={focusedRoomSummary}
                      mode="readonly"
                      examSelection={focusedRoomExamSelection}
                      onReadOnlyClick={() => setReadOnlyNotice('Read-only.')}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
