import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Grid3X3,
  Monitor,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AcademicCatalog,
  AdminInvite,
  AdminRecord,
  ALL_BATCHES,
  ALL_SECTIONS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  BUILDING_OPTIONS,
  BuildingCode,
  computeRoomAvailability,
  DIU_ALL_COURSES,
  DIU_DEPARTMENTS,
  DiuDepartment,
  emailToInviteId,
  EXAM_SLOT_DEFAULT_TIMES,
  EXAM_SLOTS,
  Exam,
  ExamRoom,
  ExamSlot,
  findRoomConflicts,
  formatBuildingRoomName,
  getCoursesForDepartment,
  getEffectiveBatchList,
  getEffectiveDepartmentList,
  getEffectiveSectionList,
  getRoomAllSeatKeys,
  getRoomColumnSeatCounts,
  getRoomScheduleSeatStatus,
  inferCourseDepartments,
  parseBuildingRoomName,
  RoomAvailabilitySummary,
  RoomScheduleSeatStatus,
  RoomSeatStatus,
  seatKey,
  SeatState,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/planner';
import {
  createRoomWithSeatStatus,
  deleteExamById,
  deleteRoomCascade,
  deleteRoomsCascadeBulk,
  grantAdminByEmail,
  grantUserAdmin,
  revokeAdminInvite,
  revokeUserAdmin,
  saveAcademicCatalog,
  saveExam,
  updateRoomDimensions,
  updateRoomSeatStatus,
} from '../lib/firestoreService';
import { SeatGrid, SeatSign } from './SeatGrid';
import { NoticeBoardPrintView } from './NoticeBoardPrintView';

export type AdminTab = 'rooms' | 'exams' | 'seats' | 'catalog' | 'students';

const TAB_TITLES: Record<AdminTab, { title: string }> = {
  rooms: { title: 'Room' },
  exams: { title: 'Exam' },
  seats: { title: 'Seat Grid' },
  catalog: { title: 'Course' },
  students: { title: 'Admin' },
};

interface AdminConsoleProps {
  adminUid: string;
  adminEmail: string;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  catalog: AcademicCatalog | null;
  rooms: ExamRoom[];
  exams: Exam[];
  seatStatuses: Record<string, RoomSeatStatus>;
  registeredUsers: UserProfile[];
  admins: AdminRecord[];
  adminInvites: AdminInvite[];
}

export function AdminConsole({
  adminUid,
  adminEmail,
  activeTab,
  onTabChange,
  catalog,
  rooms,
  exams,
  seatStatuses,
  registeredUsers,
  admins,
  adminInvites,
}: AdminConsoleProps) {
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const [confirmClearAllRooms, setConfirmClearAllRooms] = useState(false);
  const [roomListQuery, setRoomListQuery] = useState('');

  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomBuilding, setRoomBuilding] = useState<BuildingCode>('AB4');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomColsInput, setRoomColsInput] = useState('6');
  const [roomDefaultColSeatsInput, setRoomDefaultColSeatsInput] = useState('5');
  const [roomColSeatsInputs, setRoomColSeatsInputs] = useState<string[]>(() =>
    Array.from({ length: 6 }, () => '5')
  );

  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examDept, setExamDept] = useState('');
  const [examSlot, setExamSlot] = useState<ExamSlot | ''>('A');
  const [examBatch, setExamBatch] = useState('');
  const [examSection, setExamSection] = useState('');
  const [examCourse, setExamCourse] = useState('');
  const [examDate, setExamDate] = useState('2026-12-18');
  const [examTime, setExamTime] = useState('09:00 AM - 11:00 AM');
  const [examRoomIds, setExamRoomIds] = useState<string[]>([]);
  const [examRoomSeats, setExamRoomSeats] = useState<Record<string, string[]>>({});
  const [activeExamSeatRoomId, setActiveExamSeatRoomId] = useState<string>('');
  const [autoPickSeatsInput, setAutoPickSeatsInput] = useState<string>('');
  const [examRoomQuery, setExamRoomQuery] = useState('');
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const [examListSlotFilter, setExamListSlotFilter] = useState<'ALL' | ExamSlot>('ALL');

  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [seatRoomQuery, setSeatRoomQuery] = useState('');
  const [paintMode, setPaintMode] = useState<SeatState>('occupied');

  const [newDept, setNewDept] = useState('');
  const [newBatch, setNewBatch] = useState('');
  const [newSection, setNewSection] = useState('');
  const [newCourse, setNewCourse] = useState('');
  const [catalogCourseDeptFilter, setCatalogCourseDeptFilter] = useState<'ALL' | DiuDepartment>('ALL');
  const [courseFilterQuery, setCourseFilterQuery] = useState('');
  const [courseScheduleDeptFilter, setCourseScheduleDeptFilter] = useState<string>('ALL');
  const [courseScheduleSlotFilter, setCourseScheduleSlotFilter] = useState<'ALL' | ExamSlot>('ALL');
  const [courseScheduleRoomFilter, setCourseScheduleRoomFilter] = useState<string>('ALL');
  const [courseScheduleQuery, setCourseScheduleQuery] = useState('');
  const [editingCatalogItem, setEditingCatalogItem] = useState<{
    field: 'departments' | 'batches' | 'sections' | 'courses';
    original: string;
    draft: string;
  } | null>(null);

  const [studentSearch, setStudentSearch] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const roomSummaries: RoomAvailabilitySummary[] = useMemo(
    () => rooms.map((r) => computeRoomAvailability(r, seatStatuses[r.id])),
    [rooms, seatStatuses]
  );

  const examsByRoomId = useMemo(() => {
    const map = new Map<string, Exam[]>();
    for (const ex of exams) {
      for (const rId of ex.roomIds) {
        const list = map.get(rId) || [];
        list.push(ex);
        map.set(rId, list);
      }
    }
    return map;
  }, [exams]);

  const filteredRoomsList = useMemo(() => {
    const q = roomListQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) => r.name.toLowerCase().includes(q));
  }, [rooms, roomListQuery]);

  const summaryMap = useMemo(
    () => new Map(roomSummaries.map((s) => [s.room.id, s])),
    [roomSummaries]
  );

  const activeSeatRoomId =
    selectedRoomId && summaryMap.has(selectedRoomId) ? selectedRoomId : rooms[0]?.id || '';

  const activeSeatSummary = activeSeatRoomId ? summaryMap.get(activeSeatRoomId) || null : null;

  const filteredSeatRooms = useMemo(() => {
    const q = seatRoomQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) => r.name.toLowerCase().includes(q));
  }, [rooms, seatRoomQuery]);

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

  const effectiveExamDept =
    examDept && departmentOptions.includes(examDept) ? examDept : departmentOptions[0] || 'CSE';
  const effectiveExamBatch =
    examBatch && batchOptions.includes(examBatch) ? examBatch : batchOptions[0] || '1';
  const effectiveExamSection =
    examSection === 'ALL'
      ? 'ALL'
      : examSection && sectionOptions.includes(examSection)
        ? examSection
        : sectionOptions[0] || 'A';

  const examCourseOptions = useMemo(
    () => getCoursesForDepartment(effectiveExamDept, catalog?.courses),
    [effectiveExamDept, catalog?.courses]
  );

  const effectiveExamCourse =
    examCourse && examCourseOptions.includes(examCourse)
      ? examCourse
      : examCourseOptions[0] || '';

  const filteredExamPickerRooms = useMemo(() => {
    const q = examRoomQuery.trim().toLowerCase();
    return rooms.filter((r) => !q || r.name.toLowerCase().includes(q));
  }, [rooms, examRoomQuery]);

  const roomScheduleStatusMap = useMemo(() => {
    const map = new Map<
      string,
      {
        sched: RoomScheduleSeatStatus;
        selectableKeys: string[];
        isFullyBooked: boolean;
      }
    >();
    for (const r of rooms) {
      const sched = getRoomScheduleSeatStatus(
        {
          id: editingExamId || undefined,
          examDate,
          slot: examSlot,
          examTime,
        },
        r.id,
        exams
      );
      const sum = summaryMap.get(r.id);
      const allKeys = getRoomAllSeatKeys(r);
      const selectableKeys = sched.fullRoomBlocked
        ? []
        : allKeys.filter(
            (k) =>
              !sum?.occupiedSet.has(k) &&
              !sum?.outOfUseSet.has(k) &&
              !sched.bookedSeatOwners.has(k)
          );
      map.set(r.id, {
        sched,
        selectableKeys,
        isFullyBooked: sched.fullRoomBlocked || (sched.bookedSeatOwners.size > 0 && selectableKeys.length === 0),
      });
    }
    return map;
  }, [rooms, editingExamId, examDate, examSlot, examTime, exams, summaryMap]);

  const examRoomConflictsMap = useMemo(
    () =>
      findRoomConflicts(
        {
          id: editingExamId || undefined,
          examDate,
          slot: examSlot,
          examTime,
          roomIds: examRoomIds,
          roomSeats: examRoomSeats,
        },
        exams
      ),
    [editingExamId, examDate, examSlot, examTime, examRoomIds, examRoomSeats, exams]
  );

  const selectedRoomConflicts = useMemo(() => {
    const list: { roomId: string; roomName: string; conflicts: Exam[] }[] = [];
    for (const roomId of examRoomIds) {
      const conflicts = examRoomConflictsMap.get(roomId);
      if (conflicts && conflicts.length > 0) {
        list.push({
          roomId,
          roomName: summaryMap.get(roomId)?.room.name || roomId,
          conflicts,
        });
      }
    }
    return list;
  }, [examRoomIds, examRoomConflictsMap, summaryMap]);

  const bookedRoomCountForSchedule = useMemo(() => {
    let count = 0;
    for (const info of roomScheduleStatusMap.values()) {
      if (info.isFullyBooked) count++;
    }
    return count;
  }, [roomScheduleStatusMap]);

  const effectiveExamSeatRoomId =
    activeExamSeatRoomId && examRoomIds.includes(activeExamSeatRoomId)
      ? activeExamSeatRoomId
      : examRoomIds[0] || '';

  const focusedExamSeatSummary = effectiveExamSeatRoomId
    ? summaryMap.get(effectiveExamSeatRoomId) || null
    : null;

  const focusedExamScheduleInfo = effectiveExamSeatRoomId
    ? roomScheduleStatusMap.get(effectiveExamSeatRoomId) || null
    : null;

  const roomsMissingSeatSelection = useMemo(
    () =>
      examRoomIds
        .filter((rId) => (examRoomSeats[rId]?.length ?? 0) === 0)
        .map((rId) => summaryMap.get(rId)?.room.name || rId),
    [examRoomIds, examRoomSeats, summaryMap]
  );

  const existingExamOverlaps = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const ex of exams) {
      const conflicts = findRoomConflicts(
        {
          id: ex.id,
          examDate: ex.examDate,
          slot: ex.slot || '',
          examTime: ex.examTime,
          roomIds: ex.roomIds,
        },
        exams
      );
      if (conflicts.size > 0) {
        map.set(ex.id, new Set(conflicts.keys()));
      }
    }
    return map;
  }, [exams]);

  const allCourseCount = useMemo(() => {
    if (catalog?.courses && catalog.courses.length >= 60) {
      return catalog.courses.length;
    }
    return DIU_ALL_COURSES.length;
  }, [catalog?.courses]);

  const filteredExams = useMemo(() => {
    const q = examSearchQuery.trim().toLowerCase();
    return exams.filter((ex) => {
      if (examListSlotFilter !== 'ALL' && ex.slot !== examListSlotFilter) return false;
      if (!q) return true;
      const roomNames = ex.roomIds
        .map((id) => summaryMap.get(id)?.room.name || '')
        .join(' ')
        .toLowerCase();
      return (
        ex.course.toLowerCase().includes(q) ||
        ex.department.toLowerCase().includes(q) ||
        (ex.slot ? `slot ${ex.slot}`.toLowerCase().includes(q) : false) ||
        ex.batch.toLowerCase().includes(q) ||
        ex.section.toLowerCase().includes(q) ||
        roomNames.includes(q)
      );
    });
  }, [exams, examSearchQuery, examListSlotFilter, summaryMap]);

  const effectiveCourseRoomFilter =
    courseScheduleRoomFilter === 'ALL' || rooms.some((r) => r.id === courseScheduleRoomFilter)
      ? courseScheduleRoomFilter
      : 'ALL';

  const filteredCourseScheduleExams = useMemo(() => {
    const q = courseScheduleQuery.trim().toLowerCase();
    return exams.filter((ex) => {
      if (courseScheduleDeptFilter !== 'ALL' && ex.department !== courseScheduleDeptFilter) {
        return false;
      }
      if (courseScheduleSlotFilter !== 'ALL' && ex.slot !== courseScheduleSlotFilter) {
        return false;
      }
      if (effectiveCourseRoomFilter !== 'ALL' && !ex.roomIds.includes(effectiveCourseRoomFilter)) {
        return false;
      }
      if (!q) return true;
      const roomNames = ex.roomIds
        .map((id) => summaryMap.get(id)?.room.name || '')
        .join(' ')
        .toLowerCase();
      return (
        ex.course.toLowerCase().includes(q) ||
        ex.department.toLowerCase().includes(q) ||
        (ex.slot ? `slot ${ex.slot}`.toLowerCase().includes(q) : false) ||
        ex.batch.toLowerCase().includes(q) ||
        ex.section.toLowerCase().includes(q) ||
        roomNames.includes(q)
      );
    });
  }, [
    exams,
    courseScheduleDeptFilter,
    courseScheduleSlotFilter,
    effectiveCourseRoomFilter,
    courseScheduleQuery,
    summaryMap,
  ]);

  const examsByCourseName = useMemo(() => {
    const map = new Map<string, Exam[]>();
    for (const ex of exams) {
      const list = map.get(ex.course) || [];
      list.push(ex);
      map.set(ex.course, list);
    }
    return map;
  }, [exams]);

  const examCountsByField = useMemo(() => {
    const departments = new Map<string, number>();
    const batches = new Map<string, number>();
    const sections = new Map<string, number>();
    for (const ex of exams) {
      departments.set(ex.department, (departments.get(ex.department) || 0) + 1);
      batches.set(ex.batch, (batches.get(ex.batch) || 0) + 1);
      sections.set(ex.section, (sections.get(ex.section) || 0) + 1);
    }
    return { departments, batches, sections };
  }, [exams]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return registeredUsers.filter((u) => {
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.studentId.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
      );
    });
  }, [registeredUsers, studentSearch]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const handleClearAllRooms = async () => {
    if (rooms.length === 0) return;
    setFeedback(null);
    setBusy(true);
    try {
      const removed = await deleteRoomsCascadeBulk(
        rooms.map((r) => r.id),
        exams
      );
      setConfirmClearAllRooms(false);
      resetRoomForm();
      showToast('success', `${removed} rooms removed.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to clear rooms.');
    } finally {
      setBusy(false);
    }
  };

  // --- ROOM HANDLERS ---
  const handleColumnsCountChange = (val: string) => {
    setRoomColsInput(val);
    if (!/^\d+$/.test(val.trim())) return;
    const count = Math.max(
      VALIDATION_LIMITS.MIN_COLUMNS,
      Math.min(VALIDATION_LIMITS.MAX_COLUMNS, Number(val.trim()))
    );
    const fill = /^\d+$/.test(roomDefaultColSeatsInput.trim())
      ? roomDefaultColSeatsInput.trim()
      : '5';
    setRoomColSeatsInputs((prev) =>
      Array.from({ length: count }, (_, idx) => prev[idx] ?? fill)
    );
  };

  const handleDefaultColSeatsChange = (val: string) => {
    setRoomDefaultColSeatsInput(val);
    if (!/^\d+$/.test(val.trim())) return;
    const count = /^\d+$/.test(roomColsInput.trim())
      ? Math.max(
          VALIDATION_LIMITS.MIN_COLUMNS,
          Math.min(VALIDATION_LIMITS.MAX_COLUMNS, Number(roomColsInput.trim()))
        )
      : roomColSeatsInputs.length || 6;
    setRoomColSeatsInputs(Array.from({ length: count }, () => val.trim()));
  };

  const handleSingleColSeatsChange = (index: number, val: string) => {
    setRoomColSeatsInputs((prev) => prev.map((item, idx) => (idx === index ? val : item)));
  };

  const resetRoomForm = () => {
    setEditingRoomId(null);
    setRoomBuilding('AB4');
    setRoomNumber('');
    setRoomColsInput('6');
    setRoomDefaultColSeatsInput('5');
    setRoomColSeatsInputs(Array.from({ length: 6 }, () => '5'));
  };

  const handleSaveRoom = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = formatBuildingRoomName(roomBuilding, roomNumber);
    if (!trimmedName) {
      showToast('error', 'Room required.');
      return;
    }

    if (!/^\d+$/.test(roomColsInput.trim())) {
      showToast('error', 'Column must be a number.');
      return;
    }

    const columns = Number(roomColsInput.trim());
    if (columns < VALIDATION_LIMITS.MIN_COLUMNS || columns > VALIDATION_LIMITS.MAX_COLUMNS) {
      showToast('error', 'Column: 1–20.');
      return;
    }

    const activeColInputs = Array.from({ length: columns }, (_, i) =>
      (roomColSeatsInputs[i] ?? roomDefaultColSeatsInput).trim()
    );
    if (activeColInputs.some((v) => !/^\d+$/.test(v))) {
      showToast('error', 'Each column seat count must be a number.');
      return;
    }

    const columnSeats = activeColInputs.map((v) => Number(v));
    if (
      columnSeats.some(
        (n) => n < VALIDATION_LIMITS.MIN_ROWS || n > VALIDATION_LIMITS.MAX_ROWS
      )
    ) {
      showToast('error', 'Seats per column: 1–20.');
      return;
    }

    setBusy(true);
    try {
      if (editingRoomId) {
        const target = rooms.find((r) => r.id === editingRoomId);
        if (!target) {
          showToast('error', 'Room not found.');
          return;
        }
        await updateRoomDimensions(
          target,
          { name: trimmedName, columnSeats },
          seatStatuses[target.id],
          adminUid
        );
        setSelectedRoomId(target.id);
        showToast('success', `${trimmedName} updated.`);
      } else {
        const createdRoomId = await createRoomWithSeatStatus(
          { name: trimmedName, columnSeats },
          adminUid
        );
        setSelectedRoomId(createdRoomId);
        showToast('success', `${trimmedName} added.`);
      }
      resetRoomForm();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save room.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRoom = async (room: ExamRoom) => {
    setFeedback(null);
    setBusy(true);
    try {
      await deleteRoomCascade(room.id, exams);
      if (editingRoomId === room.id) resetRoomForm();
      showToast('success', `${room.name} deleted.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete room.');
    } finally {
      setBusy(false);
    }
  };

  // --- EXAM HANDLERS ---
  const resetExamForm = () => {
    setEditingExamId(null);
    setExamDept('');
    setExamSlot('A');
    setExamBatch('');
    setExamSection('');
    setExamCourse('');
    setExamDate('2026-12-18');
    setExamTime('09:00 AM - 11:00 AM');
    setExamRoomIds([]);
    setExamRoomSeats({});
    setActiveExamSeatRoomId('');
    setAutoPickSeatsInput('');
  };

  const loadExamIntoForm = (ex: Exam) => {
    setEditingExamId(ex.id);
    setExamDept(ex.department);
    setExamSlot(ex.slot || '');
    setExamBatch(ex.batch);
    setExamSection(ex.section);
    setExamCourse(ex.course);
    setExamDate(ex.examDate);
    setExamTime(ex.examTime);
    setExamRoomIds(ex.roomIds);
    const nextSeats: Record<string, string[]> = {};
    for (const rId of ex.roomIds) {
      const existingSeats = ex.roomSeats?.[rId];
      if (Array.isArray(existingSeats)) {
        nextSeats[rId] = [...existingSeats];
      } else {
        const sum = summaryMap.get(rId);
        if (sum) {
          nextSeats[rId] = getRoomAllSeatKeys(sum.room).filter(
            (k) => !sum.occupiedSet.has(k) && !sum.outOfUseSet.has(k)
          );
        } else {
          nextSeats[rId] = [];
        }
      }
    }
    setExamRoomSeats(nextSeats);
    setActiveExamSeatRoomId(ex.roomIds[0] || '');
    setAutoPickSeatsInput('');
  };

  const toggleExamRoomSelection = (roomId: string) => {
    const isAlreadySelected = examRoomIds.includes(roomId);
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!isAlreadySelected && schedInfo?.isFullyBooked) {
      const roomName = summaryMap.get(roomId)?.room.name || roomId;
      const firstConflict =
        schedInfo.sched.blockingWholeRoomExams[0] ||
        Array.from(schedInfo.sched.bookedSeatOwners.values())[0];
      showToast(
        'error',
        firstConflict
          ? `${roomName} has no free seats on ${firstConflict.examDate}${
              firstConflict.slot ? ` (Slot ${firstConflict.slot})` : ''
            }.`
          : `${roomName} has no free seats for this schedule.`
      );
      return;
    }

    if (isAlreadySelected) {
      const nextRoomIds = examRoomIds.filter((id) => id !== roomId);
      setExamRoomIds(nextRoomIds);
      setExamRoomSeats((prev) => {
        const copy = { ...prev };
        delete copy[roomId];
        return copy;
      });
      if (activeExamSeatRoomId === roomId) {
        setActiveExamSeatRoomId(nextRoomIds[0] || '');
      }
    } else {
      setExamRoomIds((prev) => [...prev, roomId]);
      setExamRoomSeats((prev) => ({
        ...prev,
        [roomId]: prev[roomId] ?? [],
      }));
      setActiveExamSeatRoomId(roomId);
    }
  };

  const toggleExamSeat = (roomId: string, row: number, col: number) => {
    const schedInfo = roomScheduleStatusMap.get(roomId);
    const sum = summaryMap.get(roomId);
    const key = seatKey(row, col);
    if (
      schedInfo?.sched.fullRoomBlocked ||
      schedInfo?.sched.bookedSeatOwners.has(key) ||
      sum?.occupiedSet.has(key) ||
      sum?.outOfUseSet.has(key)
    ) {
      return;
    }
    setExamRoomSeats((prev) => {
      const current = prev[roomId] || [];
      const exists = current.includes(key);
      return {
        ...prev,
        [roomId]: exists ? current.filter((k) => k !== key) : [...current, key],
      };
    });
  };

  const toggleExamColumnSeats = (roomId: string, col: number) => {
    const sum = summaryMap.get(roomId);
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!sum || schedInfo?.sched.fullRoomBlocked) return;
    const colLimit = sum.columns[col - 1]?.totalSeatsInColumn ?? sum.room.rows;
    const colSelectable: string[] = [];
    for (let r = 1; r <= colLimit; r++) {
      const k = seatKey(r, col);
      if (
        !sum.occupiedSet.has(k) &&
        !sum.outOfUseSet.has(k) &&
        !schedInfo?.sched.bookedSeatOwners.has(k)
      ) {
        colSelectable.push(k);
      }
    }
    if (colSelectable.length === 0) return;
    setExamRoomSeats((prev) => {
      const currentSet = new Set(prev[roomId] || []);
      const allSelected = colSelectable.every((k) => currentSet.has(k));
      if (allSelected) {
        for (const k of colSelectable) currentSet.delete(k);
      } else {
        for (const k of colSelectable) currentSet.add(k);
      }
      return { ...prev, [roomId]: Array.from(currentSet) };
    });
  };

  const toggleExamRowSeats = (roomId: string, row: number) => {
    const sum = summaryMap.get(roomId);
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!sum || schedInfo?.sched.fullRoomBlocked) return;
    const rowSelectable: string[] = [];
    for (let c = 1; c <= sum.room.columns; c++) {
      const colLimit = sum.columns[c - 1]?.totalSeatsInColumn ?? sum.room.rows;
      if (row > colLimit) continue;
      const k = seatKey(row, c);
      if (
        !sum.occupiedSet.has(k) &&
        !sum.outOfUseSet.has(k) &&
        !schedInfo?.sched.bookedSeatOwners.has(k)
      ) {
        rowSelectable.push(k);
      }
    }
    if (rowSelectable.length === 0) return;
    setExamRoomSeats((prev) => {
      const currentSet = new Set(prev[roomId] || []);
      const allSelected = rowSelectable.every((k) => currentSet.has(k));
      if (allSelected) {
        for (const k of rowSelectable) currentSet.delete(k);
      } else {
        for (const k of rowSelectable) currentSet.add(k);
      }
      return { ...prev, [roomId]: Array.from(currentSet) };
    });
  };

  const selectAllExamRoomSeats = (roomId: string) => {
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!schedInfo) return;
    setExamRoomSeats((prev) => ({
      ...prev,
      [roomId]: [...schedInfo.selectableKeys],
    }));
  };

  const selectAlternateExamRoomSeats = (roomId: string) => {
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!schedInfo) return;
    const altKeys = schedInfo.selectableKeys.filter((k) => {
      const [r, c] = k.split('-').map(Number);
      return (r + c) % 2 === 0;
    });
    setExamRoomSeats((prev) => ({
      ...prev,
      [roomId]: altKeys,
    }));
  };

  const pickCountExamRoomSeats = (roomId: string, countStr: string) => {
    const schedInfo = roomScheduleStatusMap.get(roomId);
    if (!schedInfo) return;
    const n = Math.trunc(Number(countStr));
    if (Number.isNaN(n) || n <= 0) {
      showToast('error', 'Enter a valid seat count.');
      return;
    }
    const picked = schedInfo.selectableKeys.slice(0, n);
    setExamRoomSeats((prev) => ({
      ...prev,
      [roomId]: picked,
    }));
  };

  const clearExamRoomSeats = (roomId: string) => {
    setExamRoomSeats((prev) => ({
      ...prev,
      [roomId]: [],
    }));
  };

  const handleSaveExam = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!effectiveExamDept || !effectiveExamBatch || !effectiveExamSection || !effectiveExamCourse) {
      showToast('error', 'Select course details.');
      return;
    }
    if (!examDate.trim() || !examTime.trim()) {
      showToast('error', 'Date & Time required.');
      return;
    }
    if (examRoomIds.length === 0) {
      showToast('error', 'Select at least one room.');
      return;
    }
    if (roomsMissingSeatSelection.length > 0) {
      showToast(
        'error',
        `Select seats for ${roomsMissingSeatSelection.join(', ')} before assigning the exam.`
      );
      return;
    }
    if (selectedRoomConflicts.length > 0) {
      const summary = selectedRoomConflicts
        .map((c) => `${c.roomName} (${c.conflicts[0].course.split(' - ')[0]})`)
        .join(', ');
      showToast('error', `Seat overlap detected: ${summary}. Uncheck conflicting seats or change Date/Slot/Time.`);
      return;
    }

    setBusy(true);
    try {
      const roomSeatsPayload: Record<string, string[]> = {};
      for (const rId of examRoomIds) {
        roomSeatsPayload[rId] = examRoomSeats[rId] || [];
      }
      await saveExam(
        {
          id: editingExamId || undefined,
          department: effectiveExamDept,
          slot: examSlot,
          batch: effectiveExamBatch,
          section: effectiveExamSection,
          course: effectiveExamCourse,
          examDate: examDate.trim(),
          examTime: examTime.trim(),
          roomIds: examRoomIds,
          roomSeats: roomSeatsPayload,
        },
        adminUid
      );
      const assignedSummaryText = examRoomIds
        .map((id) => {
          const s = summaryMap.get(id);
          const count = roomSeatsPayload[id]?.length ?? 0;
          return s ? `${s.room.name} (${count} seats)` : '';
        })
        .filter(Boolean)
        .join(', ');
      showToast(
        'success',
        assignedSummaryText
          ? `${editingExamId ? 'Exam updated' : 'Exam assigned'} · ${assignedSummaryText}`
          : editingExamId
            ? 'Exam updated.'
            : 'Exam assigned.'
      );
      resetExamForm();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save exam.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      await deleteExamById(examId);
      if (editingExamId === examId) resetExamForm();
      showToast('success', 'Exam deleted.');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete exam.');
    } finally {
      setBusy(false);
    }
  };

  // --- SEAT STATUS HANDLERS ---
  const handleSeatToggle = async (row: number, col: number, currentState: SeatState) => {
    if (!activeSeatSummary) return;
    const key = seatKey(row, col);
    const targetState: SeatState = currentState === paintMode ? 'available' : paintMode;

    const occupied = new Set(activeSeatSummary.occupiedSet);
    const outOfUse = new Set(activeSeatSummary.outOfUseSet);
    occupied.delete(key);
    outOfUse.delete(key);

    if (targetState === 'occupied') {
      occupied.add(key);
    } else if (targetState === 'out_of_use') {
      outOfUse.add(key);
    }

    try {
      await updateRoomSeatStatus(
        activeSeatSummary.room.id,
        Array.from(occupied),
        Array.from(outOfUse),
        adminUid
      );
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update seat.');
    }
  };

  const handleBulkColumnPaint = async (col: number) => {
    if (!activeSeatSummary) return;
    const occupied = new Set(activeSeatSummary.occupiedSet);
    const outOfUse = new Set(activeSeatSummary.outOfUseSet);
    const colLimit =
      activeSeatSummary.columns[col - 1]?.totalSeatsInColumn ?? activeSeatSummary.room.rows;

    for (let r = 1; r <= colLimit; r++) {
      const key = seatKey(r, col);
      occupied.delete(key);
      outOfUse.delete(key);
      if (paintMode === 'occupied') occupied.add(key);
      if (paintMode === 'out_of_use') outOfUse.add(key);
    }

    try {
      await updateRoomSeatStatus(
        activeSeatSummary.room.id,
        Array.from(occupied),
        Array.from(outOfUse),
        adminUid
      );
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update column.');
    }
  };

  const handleBulkRowPaint = async (row: number) => {
    if (!activeSeatSummary) return;
    const occupied = new Set(activeSeatSummary.occupiedSet);
    const outOfUse = new Set(activeSeatSummary.outOfUseSet);

    for (let c = 1; c <= activeSeatSummary.room.columns; c++) {
      const colLimit =
        activeSeatSummary.columns[c - 1]?.totalSeatsInColumn ?? activeSeatSummary.room.rows;
      if (row > colLimit) continue;
      const key = seatKey(row, c);
      occupied.delete(key);
      outOfUse.delete(key);
      if (paintMode === 'occupied') occupied.add(key);
      if (paintMode === 'out_of_use') outOfUse.add(key);
    }

    try {
      await updateRoomSeatStatus(
        activeSeatSummary.room.id,
        Array.from(occupied),
        Array.from(outOfUse),
        adminUid
      );
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update row.');
    }
  };

  const handleAlternateSpacingPattern = async () => {
    if (!activeSeatSummary) return;
    setBusy(true);
    const outOfUse = new Set(activeSeatSummary.outOfUseSet);
    const occupied: string[] = [];
    for (let c = 1; c <= activeSeatSummary.room.columns; c++) {
      const colLimit =
        activeSeatSummary.columns[c - 1]?.totalSeatsInColumn ?? activeSeatSummary.room.rows;
      for (let r = 1; r <= colLimit; r++) {
        const key = seatKey(r, c);
        if ((r + c) % 2 === 0 && !outOfUse.has(key)) {
          occupied.push(key);
        }
      }
    }
    try {
      await updateRoomSeatStatus(
        activeSeatSummary.room.id,
        occupied,
        Array.from(outOfUse),
        adminUid
      );
      showToast('success', `${activeSeatSummary.room.name} alternate applied.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update pattern.');
    } finally {
      setBusy(false);
    }
  };

  const handleFillAllSeats = async () => {
    if (!activeSeatSummary) return;
    setBusy(true);
    const outOfUse = new Set(activeSeatSummary.outOfUseSet);
    const occupied: string[] = [];
    for (let c = 1; c <= activeSeatSummary.room.columns; c++) {
      const colLimit =
        activeSeatSummary.columns[c - 1]?.totalSeatsInColumn ?? activeSeatSummary.room.rows;
      for (let r = 1; r <= colLimit; r++) {
        const key = seatKey(r, c);
        if (!outOfUse.has(key)) {
          occupied.push(key);
        }
      }
    }
    try {
      await updateRoomSeatStatus(
        activeSeatSummary.room.id,
        occupied,
        Array.from(outOfUse),
        adminUid
      );
      showToast('success', `${activeSeatSummary.room.name} filled.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to fill seats.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetRoomSeats = async () => {
    if (!activeSeatSummary) return;
    setBusy(true);
    try {
      await updateRoomSeatStatus(activeSeatSummary.room.id, [], [], adminUid);
      showToast('success', `${activeSeatSummary.room.name} reset.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to reset.');
    } finally {
      setBusy(false);
    }
  };

  // --- CATALOG HANDLERS ---
  const currentCatalog = useMemo(() => {
    const coursesList =
      catalog?.courses && catalog.courses.length >= 60
        ? catalog.courses
        : Array.from(new Set([...DIU_ALL_COURSES, ...(catalog?.courses || [])]));
    return {
      departments: getEffectiveDepartmentList(catalog?.departments),
      batches: getEffectiveBatchList(catalog?.batches),
      sections: getEffectiveSectionList(catalog?.sections),
      courses: coursesList,
      isPublished: true,
      updatedBy: adminUid,
    };
  }, [catalog, adminUid]);

  const handleCatalogAdd = async (
    field: 'departments' | 'batches' | 'sections' | 'courses',
    value: string,
    clearInput: () => void
  ) => {
    let trimmed = value.trim();
    if (!trimmed) return;
    if (field === 'courses' && catalogCourseDeptFilter !== 'ALL') {
      const inferred = inferCourseDepartments(trimmed);
      if (inferred.length === DIU_DEPARTMENTS.length || !inferred.includes(catalogCourseDeptFilter)) {
        trimmed = `[${catalogCourseDeptFilter}] ${trimmed}`;
      }
    }
    if (currentCatalog[field].includes(trimmed)) {
      showToast('error', `"${trimmed}" already exists.`);
      return;
    }
    setBusy(true);
    try {
      await saveAcademicCatalog(
        {
          departments: currentCatalog.departments,
          batches: currentCatalog.batches,
          sections: currentCatalog.sections,
          courses: currentCatalog.courses,
          [field]: [...currentCatalog[field], trimmed],
        },
        adminUid
      );
      clearInput();
      showToast('success', `Added "${trimmed}".`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to add.');
    } finally {
      setBusy(false);
    }
  };

  const handleCatalogRemove = async (
    field: 'departments' | 'batches' | 'sections' | 'courses',
    value: string
  ) => {
    setBusy(true);
    try {
      await saveAcademicCatalog(
        {
          departments: currentCatalog.departments,
          batches: currentCatalog.batches,
          sections: currentCatalog.sections,
          courses: currentCatalog.courses,
          [field]: currentCatalog[field].filter((item) => item !== value),
        },
        adminUid
      );
      showToast('success', `Removed "${value}".`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to remove.');
    } finally {
      setBusy(false);
    }
  };

  const handleCatalogUpdate = async (
    field: 'departments' | 'batches' | 'sections' | 'courses',
    originalValue: string,
    nextValue: string
  ) => {
    const trimmed = nextValue.trim();
    if (!trimmed) return;
    if (trimmed !== originalValue && currentCatalog[field].includes(trimmed)) {
      showToast('error', `"${trimmed}" already exists.`);
      return;
    }
    setBusy(true);
    try {
      await saveAcademicCatalog(
        {
          departments: currentCatalog.departments,
          batches: currentCatalog.batches,
          sections: currentCatalog.sections,
          courses: currentCatalog.courses,
          [field]: currentCatalog[field].map((item) => (item === originalValue ? trimmed : item)),
        },
        adminUid
      );
      setEditingCatalogItem(null);
      showToast('success', `Updated.`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncAllDiuCatalog = async () => {
    setBusy(true);
    try {
      const legacyRemovedCourses = new Set([
        'CIS 322 - System Analysis & Design',
        'MCT 111 - Fundamentals of Multimedia',
        'ITM 201 - Management Information Systems',
        'ICE 211 - Data Communication & Networking',
        'CE 201 - Engineering Mechanics',
        'TE 101 - Introduction to Textile Engineering',
        'LAW 101 - Jurisprudence & Legal Theory',
        'PHARM 101 - Inorganic Pharmacy',
        'ENG 101 - Basic Functional English',
        'SE 221 - Software Engineering',
      ]);
      const preservedCustomCourses = (catalog?.courses || []).filter(
        (c) => !legacyRemovedCourses.has(c)
      );
      await saveAcademicCatalog(
        {
          departments: [...DIU_DEPARTMENTS],
          batches: ALL_BATCHES,
          sections: ALL_SECTIONS,
          courses: Array.from(new Set([...DIU_ALL_COURSES, ...preservedCustomCourses])),
        },
        adminUid
      );
      showToast('success', 'Course catalog synced.');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to sync.');
    } finally {
      setBusy(false);
    }
  };

  const adminUidSet = useMemo(() => new Set(admins.map((a) => a.uid)), [admins]);
  const adminInviteEmailSet = useMemo(
    () => new Set(adminInvites.map((inv) => inv.email.toLowerCase())),
    [adminInvites]
  );

  const isUserAdmin = (u: UserProfile) =>
    u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ||
    adminUidSet.has(u.uid) ||
    adminInviteEmailSet.has(u.email.toLowerCase());

  const adminDirectoryEntries = useMemo(() => {
    const map = new Map<
      string,
      { email: string; uid?: string; inviteId?: string; isPrimary: boolean }
    >();
    map.set(BOOTSTRAPPED_ADMIN_EMAIL, {
      email: BOOTSTRAPPED_ADMIN_EMAIL,
      isPrimary: true,
    });
    for (const inv of adminInvites) {
      const em = inv.email.toLowerCase();
      const prev = map.get(em);
      map.set(em, {
        email: em,
        uid: prev?.uid,
        inviteId: inv.id,
        isPrimary: em === BOOTSTRAPPED_ADMIN_EMAIL,
      });
    }
    for (const rec of admins) {
      const em = rec.email.toLowerCase();
      const prev = map.get(em);
      map.set(em, {
        email: em,
        uid: rec.uid,
        inviteId: prev?.inviteId ?? emailToInviteId(em),
        isPrimary: em === BOOTSTRAPPED_ADMIN_EMAIL,
      });
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.email.localeCompare(b.email);
    });
  }, [admins, adminInvites]);

  const handleAddAdminByEmail = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newAdminEmail.trim().toLowerCase();
    if (!trimmed) {
      showToast('error', 'Enter @diu.edu.bd email.');
      return;
    }
    if (!/^[^\s@]+@diu\.edu\.bd$/i.test(trimmed)) {
      showToast('error', 'Must be @diu.edu.bd email.');
      return;
    }
    if (
      trimmed === BOOTSTRAPPED_ADMIN_EMAIL ||
      adminInviteEmailSet.has(trimmed) ||
      admins.some((a) => a.email.toLowerCase() === trimmed)
    ) {
      showToast('error', 'Already admin.');
      return;
    }

    setBusy(true);
    try {
      const matchedUser = registeredUsers.find((u) => u.email.toLowerCase() === trimmed);
      if (matchedUser) {
        await grantUserAdmin(matchedUser, adminUid);
      } else {
        await grantAdminByEmail(trimmed, adminUid);
      }
      setNewAdminEmail('');
      showToast('success', `Added admin: ${trimmed}`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to add admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeAdminEntry = async (entry: {
    email: string;
    uid?: string;
    inviteId?: string;
    isPrimary: boolean;
  }) => {
    if (entry.isPrimary || entry.email === adminEmail.toLowerCase()) return;
    setBusy(true);
    try {
      const matchedUser =
        registeredUsers.find((u) => u.email.toLowerCase() === entry.email) ||
        (entry.uid
          ? {
              uid: entry.uid,
              email: entry.email,
              fullName: '',
              studentId: '',
              department: '',
              batch: '',
              section: '',
              role: 'admin' as const,
            }
          : null);

      if (matchedUser && registeredUsers.some((u) => u.uid === matchedUser.uid)) {
        await revokeUserAdmin(matchedUser);
      } else if (entry.inviteId) {
        await revokeAdminInvite(entry.inviteId);
      }
      showToast('success', `Removed admin: ${entry.email}`);
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to remove admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleUserAdmin = async (user: UserProfile) => {
    const emailLower = user.email.toLowerCase();
    if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL || user.uid === adminUid) return;
    setBusy(true);
    try {
      if (isUserAdmin(user)) {
        await revokeUserAdmin(user);
        showToast('success', `Removed admin: ${user.email}`);
      } else {
        await grantUserAdmin(user, adminUid);
        showToast('success', `Admin granted: ${user.email}`);
      }
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportStudentsCsv = () => {
    const header = ['Name', 'Student ID', 'Email', 'Department', 'Batch', 'Section', 'Role'];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = filteredStudents.map((u) =>
      [
        u.fullName,
        u.studentId,
        u.email,
        u.department,
        u.batch,
        u.section,
        isUserAdmin(u) ? 'Admin' : 'Student',
      ]
        .map(escape)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registered-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: {
    id: AdminTab;
    label: string;
    mobileLabel: string;
    icon: typeof Building2;
    count?: number;
  }[] = [
    { id: 'rooms', label: 'Room', mobileLabel: 'Room', icon: Building2, count: rooms.length },
    { id: 'exams', label: 'Exam', mobileLabel: 'Exam', icon: Calendar, count: exams.length },
    {
      id: 'catalog',
      label: 'Course',
      mobileLabel: 'Course',
      icon: Database,
      count: exams.length > 0 ? examsByCourseName.size : allCourseCount,
    },
    { id: 'seats', label: 'Seat Grid', mobileLabel: 'Seat Grid', icon: Grid3X3 },
    {
      id: 'students',
      label: 'Admin',
      mobileLabel: 'Admin',
      icon: Users,
      count: registeredUsers.length,
    },
  ];

  const isNumericCols = /^\d+$/.test(roomColsInput.trim());
  const rawPreviewCols = isNumericCols ? Number(roomColsInput.trim()) : 0;
  const isValidColCount =
    isNumericCols &&
    rawPreviewCols >= VALIDATION_LIMITS.MIN_COLUMNS &&
    rawPreviewCols <= VALIDATION_LIMITS.MAX_COLUMNS;
  const previewColSeatCounts = isValidColCount
    ? Array.from({ length: rawPreviewCols }, (_, idx) => {
        const val = (roomColSeatsInputs[idx] ?? roomDefaultColSeatsInput).trim();
        if (!/^\d+$/.test(val)) return null;
        const n = Number(val);
        if (n < VALIDATION_LIMITS.MIN_ROWS || n > VALIDATION_LIMITS.MAX_ROWS) return null;
        return n;
      })
    : [];
  const isValidRoomPreview =
    isValidColCount &&
    previewColSeatCounts.length === rawPreviewCols &&
    previewColSeatCounts.every((n): n is number => n !== null);
  const resolvedPreviewColCounts = isValidRoomPreview
    ? (previewColSeatCounts as number[])
    : [];
  const maxPreviewSeatsInCol =
    resolvedPreviewColCounts.length > 0 ? Math.max(...resolvedPreviewColCounts) : 0;
  const parsedPreviewTotal = isValidRoomPreview
    ? resolvedPreviewColCounts.reduce((sum, n) => sum + n, 0)
    : null;

  const activeMeta = TAB_TITLES[activeTab];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Mobile/Tablet Section Navigation */}
      <div className="lg:hidden bg-[#12151F] border border-zinc-800 rounded-3xl p-3 shadow-xl">
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-medium rounded-2xl border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                    : 'bg-[#090B10] text-zinc-300 border-zinc-800 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:block lg:col-span-3 bg-[#12151F] border border-zinc-800 rounded-3xl p-5 space-y-6 sticky top-6 shadow-xl">
        <div className="px-2 pt-1 pb-4 border-b border-zinc-800">
          <div className="font-display text-base font-bold text-white">Admin</div>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                    : 'border-transparent text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/40'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-[#090B10]/80 font-semibold' : 'text-zinc-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Panel */}
      <div className="lg:col-span-9 space-y-8">
        {/* Contextual Header */}
        <div className="bg-[#12151F] border border-zinc-800 rounded-3xl px-7 py-5 flex items-center justify-between gap-4 shadow-xl">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white [text-wrap:balance]">
            {activeMeta.title}
          </h1>

          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            disabled={roomSummaries.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-2xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-4 rounded-2xl border text-sm flex items-center justify-between gap-4 ${
              feedback.type === 'success'
                ? 'bg-[#E5B85A]/10 border-[#E5B85A]/30 text-[#FDE68A]'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E5B85A]" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-medium px-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              Close
            </button>
          </div>
        )}

        {/* 1. ROOM */}
        {activeTab === 'rooms' && (
          <section className="space-y-8">
            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-6">
                  <h2 className="font-display text-lg font-bold text-white">
                    {editingRoomId ? 'Edit Room' : 'Add Room'}
                  </h2>

                  <form onSubmit={handleSaveRoom} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-2">
                          Building
                        </label>
                        <select
                          value={roomBuilding}
                          onChange={(e) => setRoomBuilding(e.target.value as BuildingCode)}
                          className="w-full px-3.5 py-2.5 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                        >
                          {BUILDING_OPTIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-400 mb-2">
                          Room
                        </label>
                        <div className="flex items-center">
                          {roomBuilding !== 'Direct' && (
                            <span className="px-3 py-2.5 text-sm font-mono font-semibold bg-[#0D1017] border border-r-0 border-zinc-800 rounded-l-xl text-[#E5B85A] shrink-0">
                              {roomBuilding}-
                            </span>
                          )}
                          <input
                            type="text"
                            value={roomNumber}
                            onChange={(e) => setRoomNumber(e.target.value)}
                            maxLength={VALIDATION_LIMITS.MAX_ROOM_NAME}
                            placeholder={roomBuilding === 'Direct' ? '601' : '502'}
                            className={`w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-800 ${
                              roomBuilding === 'Direct' ? 'rounded-xl' : 'rounded-r-xl'
                            } bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-2">
                          Columns
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={roomColsInput}
                          onChange={(e) => handleColumnsCountChange(e.target.value)}
                          placeholder="5"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-2">
                          Default
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={roomDefaultColSeatsInput}
                          onChange={(e) => handleDefaultColSeatsChange(e.target.value)}
                          placeholder="5"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                        />
                      </div>
                    </div>

                    {isValidColCount && (
                      <div className="space-y-3 bg-[#090B10] border border-zinc-800 rounded-2xl p-4">
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span className="font-medium">Per Column</span>
                          <span className="font-mono tabular-nums text-[#E5B85A] font-medium">
                            {rawPreviewCols} Col
                          </span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                          {Array.from({ length: rawPreviewCols }, (_, cIdx) => (
                            <div key={`col-input-${cIdx}`} className="space-y-1">
                              <label className="block text-[11px] font-mono text-zinc-500">
                                C{cIdx + 1}
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={roomColSeatsInputs[cIdx] ?? roomDefaultColSeatsInput}
                                onChange={(e) => handleSingleColSeatsChange(cIdx, e.target.value)}
                                placeholder="5"
                                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-zinc-800">
                      <div className="text-xs text-zinc-400 font-mono tabular-nums">
                        {parsedPreviewTotal !== null
                          ? `${rawPreviewCols} Col · ${parsedPreviewTotal} Seats`
                          : '—'}
                      </div>

                      <div className="flex items-center gap-2.5">
                        {editingRoomId && (
                          <button
                            type="button"
                            onClick={resetRoomForm}
                            className="px-4 py-2.5 border border-zinc-700 bg-[#090B10] text-zinc-300 text-sm font-medium rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#E5B85A] text-[#090B10] text-sm font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{editingRoomId ? 'Update' : 'Add Room'}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                {/* Live Seat Preview */}
                <div className="lg:col-span-6 bg-[#090B10] border border-zinc-800 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-zinc-800 pb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">
                        {formatBuildingRoomName(roomBuilding, roomNumber) || roomBuilding}
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400">Preview</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#E5B85A] font-semibold">
                      {parsedPreviewTotal !== null
                        ? `${rawPreviewCols} Col · ${parsedPreviewTotal} Seats`
                        : '—'}
                    </span>
                  </div>

                  {isValidRoomPreview && (
                    <div className="space-y-3.5 overflow-x-auto pb-1">
                      <div className="w-full py-1.5 px-3 rounded-lg bg-[#12151F] border border-zinc-800 text-center text-[11px] font-medium text-zinc-300 flex items-center justify-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-[#E5B85A]" />
                        <span>Front</span>
                      </div>

                      <div
                        className="grid gap-2 mx-auto w-fit"
                        style={{
                          gridTemplateColumns: `28px repeat(${rawPreviewCols}, minmax(${
                            rawPreviewCols > 8 ? '32px' : '44px'
                          }, 1fr))`,
                        }}
                      >
                        <div className="text-[10px] font-medium text-zinc-500 text-right pr-1 self-end pb-1">
                          Seat
                        </div>
                        {resolvedPreviewColCounts.map((count, cIdx) => (
                          <div
                            key={`col-h-${cIdx}`}
                            className="text-center rounded-md border border-zinc-800 bg-[#12151F] py-1 px-1"
                          >
                            <div className="text-[10px] font-semibold text-zinc-200">
                              C{cIdx + 1}
                            </div>
                            <div className="text-[10px] font-mono tabular-nums font-semibold text-cyan-400">
                              {count}
                            </div>
                            <div className="mt-1 h-0.5 w-full bg-cyan-400 rounded-full" />
                          </div>
                        ))}

                        {Array.from({ length: maxPreviewSeatsInCol }).map((_, rIdx) => {
                          const seatRowNum = rIdx + 1;
                          return (
                            <div key={`row-wrap-${seatRowNum}`} className="contents">
                              <div className="h-8 rounded border border-zinc-800 bg-[#12151F] text-[10px] font-mono tabular-nums text-zinc-400 flex items-center justify-center">
                                S{seatRowNum}
                              </div>
                              {resolvedPreviewColCounts.map((colLimit, cIdx) => {
                                const colNum = cIdx + 1;
                                if (seatRowNum > colLimit) {
                                  return (
                                    <div
                                      key={`empty-${seatRowNum}-${colNum}`}
                                      className="h-8"
                                      aria-hidden="true"
                                    />
                                  );
                                }
                                return (
                                  <div
                                    key={`seat-${seatRowNum}-${colNum}`}
                                    className="relative overflow-hidden h-8 rounded-md border border-cyan-500/35 bg-cyan-500/10 text-cyan-200 flex items-center justify-center font-mono tabular-nums text-[10px] font-medium"
                                  >
                                    <span
                                      className="absolute top-0 inset-x-0 h-0.5 bg-cyan-400"
                                      aria-hidden="true"
                                    />
                                    <span className="mt-0.5">
                                      {seatRowNum}-{colNum}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>

                      {editingRoomId && (
                        <div className="pt-2 border-t border-zinc-800 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRoomId(editingRoomId);
                              onTabChange('seats');
                            }}
                            className="text-xs font-semibold text-[#E5B85A] hover:text-[#F4CF7B] hover:underline cursor-pointer"
                          >
                            Seat Grid
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-white">
                  Rooms ({filteredRoomsList.length})
                </h2>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-44">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={roomListQuery}
                      onChange={(e) => setRoomListQuery(e.target.value)}
                      placeholder="Room..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                    />
                  </div>
                  {rooms.length > 0 && !confirmClearAllRooms && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAllRooms(true)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-semibold rounded-xl hover:bg-rose-600 hover:text-white hover:border-rose-500 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                  {confirmClearAllRooms && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleClearAllRooms}
                        disabled={busy}
                        className="px-3 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-xl hover:bg-rose-500 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {busy ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAllRooms(false)}
                        disabled={busy}
                        className="px-2.5 py-1.5 border border-zinc-700 bg-[#090B10] text-zinc-300 text-xs font-medium rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {filteredRoomsList.length === 0 ? (
                <p className="text-sm text-zinc-400">No rooms.</p>
              ) : (
                <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="sticky top-0 bg-[#12151F]">
                      <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                        <th className="py-3 pr-4 font-medium">Room</th>
                        <th className="py-3 px-3 font-medium">Col</th>
                        <th className="py-3 px-3 font-medium">Per Col</th>
                        <th className="py-3 px-3 font-medium text-right">Seats</th>
                        <th className="py-3 px-3 font-medium text-right">Exam</th>
                        <th className="py-3 pl-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredRoomsList.map((r) => {
                        const linkedCount = (examsByRoomId.get(r.id) || []).length;
                        const colCounts = getRoomColumnSeatCounts(r);
                        const allUniform = colCounts.every((n) => n === colCounts[0]);
                        return (
                          <tr key={r.id} className="hover:bg-zinc-800/35">
                            <td className="py-3.5 pr-4 font-semibold text-white">{r.name}</td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-zinc-300">
                              {r.columns}
                            </td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-cyan-400 text-xs">
                              {allUniform ? `${colCounts[0]}/col` : colCounts.join(', ')}
                            </td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-right font-semibold text-white">
                              {r.totalSeats}
                            </td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-right text-zinc-400">
                              {linkedCount}
                            </td>
                            <td className="py-3.5 pl-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedRoomId(r.id);
                                    onTabChange('seats');
                                  }}
                                  className="px-2 py-1 rounded-lg text-xs font-medium text-cyan-400 hover:bg-cyan-500/15 hover:text-cyan-300 transition-colors cursor-pointer"
                                >
                                  Grid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const parsed = parseBuildingRoomName(r.name);
                                    const counts = getRoomColumnSeatCounts(r);
                                    setEditingRoomId(r.id);
                                    setRoomBuilding(parsed.building);
                                    setRoomNumber(parsed.roomNumber);
                                    setRoomColsInput(String(r.columns));
                                    setRoomDefaultColSeatsInput(String(counts[0] ?? r.rows));
                                    setRoomColSeatsInputs(counts.map(String));
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoom(r)}
                                  disabled={busy}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. EXAM */}
        {activeTab === 'exams' && (
          <section className="space-y-8">
            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingExamId ? 'Edit Exam' : 'Add Exam'}
                </h2>
                <div className="text-xs font-mono text-zinc-400">
                  <span className="font-semibold text-white">{effectiveExamDept}</span>
                  {examSlot && (
                    <>
                      <span className="text-zinc-600"> · </span>
                      <span className="text-[#E5B85A] font-semibold">Slot {examSlot}</span>
                    </>
                  )}
                  <span className="text-zinc-600"> · </span>
                  <span>
                    {effectiveExamBatch}-
                    {effectiveExamSection === 'ALL' ? 'All' : effectiveExamSection}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveExam} className="space-y-5">
                {/* Block 1: Department, Slot, Batch, Section, Date, Time, Course */}
                <div className="bg-[#090B10] border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">
                        Department
                      </label>
                      <select
                        value={effectiveExamDept}
                        onChange={(e) => {
                          const nextDept = e.target.value;
                          setExamDept(nextDept);
                          const nextCourses = getCoursesForDepartment(nextDept, catalog?.courses);
                          setExamCourse(nextCourses[0] || '');
                        }}
                        className="w-full h-[44px] px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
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
                      <div className="grid grid-cols-4 gap-1.5">
                        {EXAM_SLOTS.map((slot) => {
                          const active = examSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => {
                                const nextSlot = examSlot === slot ? '' : slot;
                                setExamSlot(nextSlot);
                                if (
                                  nextSlot &&
                                  (!examTime.trim() ||
                                    Object.values(EXAM_SLOT_DEFAULT_TIMES).includes(examTime.trim()))
                                ) {
                                  setExamTime(EXAM_SLOT_DEFAULT_TIMES[nextSlot]);
                                }
                              }}
                              className={`h-[44px] text-sm font-mono font-semibold rounded-xl border transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#E5B85A]/60 bg-[#E5B85A]/20 text-[#F4CF7B] hover:bg-[#E5B85A]/30 hover:border-[#F4CF7B]'
                                  : 'border-zinc-800 bg-[#12151F] text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">
                        Batch
                      </label>
                      <select
                        value={effectiveExamBatch}
                        onChange={(e) => setExamBatch(e.target.value)}
                        className="w-full h-[44px] px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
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
                        value={effectiveExamSection}
                        onChange={(e) => setExamSection(e.target.value)}
                        className="w-full h-[44px] px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-zinc-800">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">
                        Date
                      </label>
                      <input
                        type="date"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        className="w-full h-[44px] px-3.5 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">
                        Time
                      </label>
                      <input
                        type="text"
                        value={examTime}
                        onChange={(e) => setExamTime(e.target.value)}
                        placeholder="09:00 AM - 11:00 AM"
                        maxLength={VALIDATION_LIMITS.MAX_EXAM_TIME}
                        className="w-full h-[44px] px-3.5 text-sm font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-400 mb-2">
                        Course
                      </label>
                      <select
                        value={effectiveExamCourse}
                        onChange={(e) => setExamCourse(e.target.value)}
                        className="w-full h-[44px] px-3.5 text-sm border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                      >
                        {examCourseOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Block 2: Room Picker */}
                <div className="bg-[#090B10] border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-semibold text-zinc-200">
                        Room ({examRoomIds.length})
                      </label>
                      {examRoomIds.length > 0 && (() => {
                        const totalPickedSeats = examRoomIds.reduce(
                          (sum, id) => sum + (examRoomSeats[id]?.length ?? 0),
                          0
                        );
                        return (
                          <>
                            <span
                              className={`text-xs font-mono tabular-nums font-semibold ${
                                totalPickedSeats > 0 ? 'text-[#F4CF7B]' : 'text-orange-400'
                              }`}
                            >
                              {totalPickedSeats} seats selected
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setExamRoomIds([]);
                                setExamRoomSeats({});
                                setActiveExamSeatRoomId('');
                              }}
                              className="text-xs text-zinc-400 px-2 py-0.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              Clear
                            </button>
                          </>
                        );
                      })()}
                      {bookedRoomCountForSchedule > 0 && (
                        <span className="text-xs font-mono text-orange-400 font-medium">
                          {bookedRoomCountForSchedule} full
                        </span>
                      )}
                      {selectedRoomConflicts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const conflictIds = new Set(selectedRoomConflicts.map((c) => c.roomId));
                            setExamRoomIds((prev) => prev.filter((id) => !conflictIds.has(id)));
                          }}
                          className="text-xs font-medium text-rose-300 px-2 py-0.5 rounded-lg hover:bg-rose-500/25 hover:text-white transition-colors cursor-pointer"
                        >
                          Remove conflicts ({selectedRoomConflicts.length})
                        </button>
                      )}
                    </div>
                    <div className="relative w-full sm:w-52">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={examRoomQuery}
                        onChange={(e) => setExamRoomQuery(e.target.value)}
                        placeholder="Room..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                      />
                    </div>
                  </div>

                  {rooms.length === 0 ? (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <p className="text-xs text-zinc-400">No rooms.</p>
                      <button
                        type="button"
                        onClick={() => onTabChange('rooms')}
                        className="text-xs font-medium text-[#E5B85A] px-2.5 py-1 rounded-lg hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                      >
                        + Add Room
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                      {filteredExamPickerRooms.map((r) => {
                        const checked = examRoomIds.includes(r.id);
                        const schedInfo = roomScheduleStatusMap.get(r.id);
                        const freeCount = schedInfo ? schedInfo.selectableKeys.length : r.totalSeats;
                        const isFullyBooked = Boolean(schedInfo?.isFullyBooked);
                        const hasSelectedConflict = checked && (examRoomConflictsMap.get(r.id)?.length ?? 0) > 0;
                        const partialBookedOwners = schedInfo
                          ? Array.from(new Set(schedInfo.sched.bookedSeatOwners.values()))
                          : [];
                        const firstPartialExam =
                          schedInfo?.sched.blockingWholeRoomExams[0] || partialBookedOwners[0];
                        const lockSelection = isFullyBooked && !checked;
                        const selectedCountInRoom = examRoomSeats[r.id]?.length ?? 0;

                        return (
                          <label
                            key={r.id}
                            title={
                              firstPartialExam
                                ? `${isFullyBooked ? 'Booked' : 'Partially used'} by ${firstPartialExam.department} ${firstPartialExam.batch}-${
                                    firstPartialExam.section === 'ALL' ? 'All' : firstPartialExam.section
                                  } (${firstPartialExam.course}) · ${firstPartialExam.examTime}`
                                : undefined
                            }
                            className={`flex flex-col gap-1 px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                              hasSelectedConflict
                                ? 'border-rose-500/50 bg-rose-500/10 text-rose-200 font-medium cursor-pointer'
                                : lockSelection
                                  ? 'border-orange-500/30 bg-orange-500/10 text-zinc-400 cursor-not-allowed'
                                  : checked
                                    ? 'border-[#E5B85A]/60 bg-[#E5B85A]/15 text-white font-medium cursor-pointer hover:bg-[#E5B85A]/20'
                                    : 'border-zinc-800 bg-[#12151F] text-zinc-300 hover:border-[#E5B85A]/60 hover:bg-[#E5B85A]/10 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 truncate">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={lockSelection}
                                  onChange={() => toggleExamRoomSelection(r.id)}
                                  className="rounded border-zinc-700 accent-[#E5B85A] disabled:opacity-50"
                                />
                                <span className="truncate">{r.name}</span>
                              </span>
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  hasSelectedConflict
                                    ? 'text-rose-400'
                                    : lockSelection
                                      ? 'text-orange-400'
                                      : checked
                                        ? selectedCountInRoom > 0
                                          ? 'text-[#F4CF7B]'
                                          : 'text-orange-400'
                                        : freeCount === 0
                                          ? 'text-rose-400'
                                          : 'text-zinc-400'
                                }`}
                              >
                                {hasSelectedConflict
                                  ? 'Overlap'
                                  : lockSelection
                                    ? 'Booked'
                                    : checked
                                      ? `${selectedCountInRoom}/${freeCount} sel`
                                      : `${freeCount}/${r.totalSeats}`}
                              </span>
                            </div>
                            {firstPartialExam && (
                              <div className="text-[11px] font-mono truncate pl-6 text-orange-400">
                                {schedInfo?.sched.bookedSeatOwners.size
                                  ? `${schedInfo.sched.bookedSeatOwners.size} used · `
                                  : ''}
                                {firstPartialExam.department} {firstPartialExam.batch}-
                                {firstPartialExam.section === 'ALL' ? 'All' : firstPartialExam.section}
                                {firstPartialExam.slot ? ` · Slot ${firstPartialExam.slot}` : ''}
                              </div>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Block 3: Interactive Seat Selection per Selected Room */}
                {examRoomIds.length > 0 && focusedExamSeatSummary && (
                  <div className="bg-[#090B10] border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          Select Seats · {focusedExamSeatSummary.room.name}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Click individual seats, column headers (C1..), or row headers (S1..) to assign seats for this exam.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={autoPickSeatsInput}
                            onChange={(e) => setAutoPickSeatsInput(e.target.value)}
                            placeholder="Count"
                            aria-label="Number of seats to auto-pick"
                            className="w-20 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              pickCountExamRoomSeats(focusedExamSeatSummary.room.id, autoPickSeatsInput)
                            }
                            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#E5B85A]/50 bg-[#E5B85A]/15 text-[#F4CF7B] hover:bg-[#E5B85A] hover:text-[#090B10] hover:border-[#E5B85A] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Pick
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => selectAllExamRoomSeats(focusedExamSeatSummary.room.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-xl border border-zinc-700 bg-[#12151F] text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => selectAlternateExamRoomSeats(focusedExamSeatSummary.room.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-xl border border-zinc-700 bg-[#12151F] text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Alternate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => clearExamRoomSeats(focusedExamSeatSummary.room.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-600 hover:text-white hover:border-rose-500 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Clear Seats
                        </button>
                      </div>
                    </div>

                    {examRoomIds.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {examRoomIds.map((rId) => {
                          const s = summaryMap.get(rId);
                          const info = roomScheduleStatusMap.get(rId);
                          if (!s) return null;
                          const isActive = rId === focusedExamSeatSummary.room.id;
                          const selCount = examRoomSeats[rId]?.length ?? 0;
                          const freeCount = info ? info.selectableKeys.length : s.availableSeats;
                          return (
                            <button
                              key={rId}
                              type="button"
                              onClick={() => setActiveExamSeatRoomId(rId)}
                              className={`px-3.5 py-1.5 rounded-xl border text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                                isActive
                                  ? 'border-[#E5B85A]/60 bg-[#E5B85A]/20 text-[#F4CF7B] font-semibold hover:bg-[#E5B85A]/30'
                                  : selCount === 0
                                    ? 'border-orange-500/40 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20'
                                    : 'border-zinc-800 bg-[#12151F] text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                              }`}
                            >
                              {s.room.name} ({selCount}/{freeCount})
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {(examRoomSeats[focusedExamSeatSummary.room.id]?.length ?? 0) === 0 && (
                      <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl px-4 py-2.5 text-xs text-orange-200 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-orange-400 shrink-0" />
                        <span>
                          No seats selected yet for {focusedExamSeatSummary.room.name}. Pick seats below before saving.
                        </span>
                      </div>
                    )}

                    <SeatGrid
                      summary={focusedExamSeatSummary}
                      mode="interactive"
                      examSelection={{
                        selectedSet: new Set(examRoomSeats[focusedExamSeatSummary.room.id] || []),
                        bookedOtherSet: new Set(
                          focusedExamScheduleInfo?.sched.bookedSeatOwners.keys() || []
                        ),
                        bookedOwnerBySeat: new Map(
                          Array.from(
                            focusedExamScheduleInfo?.sched.bookedSeatOwners.entries() || []
                          ).map(([k, ex]) => [
                            k,
                            `${ex.department} ${ex.batch}-${ex.section === 'ALL' ? 'All' : ex.section}`,
                          ])
                        ),
                      }}
                      onSeatClick={(row, col) =>
                        toggleExamSeat(focusedExamSeatSummary.room.id, row, col)
                      }
                      onColumnClick={(col) =>
                        toggleExamColumnSeats(focusedExamSeatSummary.room.id, col)
                      }
                      onRowClick={(row) =>
                        toggleExamRowSeats(focusedExamSeatSummary.room.id, row)
                      }
                    />
                  </div>
                )}

                {selectedRoomConflicts.length > 0 && (
                  <div
                    role="alert"
                    className="bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-3 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>
                        Seat overlap:{' '}
                        {selectedRoomConflicts
                          .map(
                            (c) =>
                              `${c.roomName} (${c.conflicts[0].department} ${c.conflicts[0].course.split(' - ')[0]})`
                          )
                          .join(', ')}
                        . Uncheck conflicting seats or change Date/Slot/Time.
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy || rooms.length === 0 || selectedRoomConflicts.length > 0}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#E5B85A] text-[#090B10] text-sm font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingExamId ? 'Update Exam' : 'Add Exam'}</span>
                  </button>
                  {editingExamId && (
                    <button
                      type="button"
                      onClick={resetExamForm}
                      className="px-4 py-3 border border-zinc-700 bg-[#090B10] text-zinc-300 text-sm font-medium rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <h2 className="font-display text-lg font-bold text-white">
                  Exam ({filteredExams.length})
                </h2>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-[#090B10] border border-zinc-800 rounded-xl">
                    {(['ALL', ...EXAM_SLOTS] as const).map((slotOpt) => {
                      const active = examListSlotFilter === slotOpt;
                      return (
                        <button
                          key={slotOpt}
                          type="button"
                          onClick={() => setExamListSlotFilter(slotOpt)}
                          className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#E5B85A]/20 text-[#F4CF7B] border border-[#E5B85A]/50 hover:bg-[#E5B85A]/30'
                              : 'text-zinc-400 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] border border-transparent'
                          }`}
                        >
                          {slotOpt === 'ALL' ? 'All' : slotOpt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={examSearchQuery}
                      onChange={(e) => setExamSearchQuery(e.target.value)}
                      placeholder="Search..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                    />
                  </div>
                </div>
              </div>

              {filteredExams.length === 0 ? (
                <p className="text-sm text-zinc-400">No exams.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                        <th className="py-3 pr-3 font-medium">Dept</th>
                        <th className="py-3 px-3 font-medium">Slot</th>
                        <th className="py-3 px-3 font-medium">Batch / Sec</th>
                        <th className="py-3 px-3 font-medium">Date / Time</th>
                        <th className="py-3 px-3 font-medium">Course</th>
                        <th className="py-3 px-3 font-medium">Room</th>
                        <th className="py-3 px-3 font-medium text-right">Seats</th>
                        <th className="py-3 pl-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredExams.map((ex) => {
                        const assigned = ex.roomIds
                          .map((id) => summaryMap.get(id))
                          .filter((s): s is RoomAvailabilitySummary => Boolean(s));
                        const hasCustomSeats = Boolean(
                          ex.roomSeats && Object.keys(ex.roomSeats).length > 0
                        );
                        const customSeatTotal = assigned.reduce(
                          (acc, s) => acc + (ex.roomSeats?.[s.room.id]?.length ?? 0),
                          0
                        );
                        const avail = assigned.reduce((acc, s) => acc + s.availableSeats, 0);
                        const total = assigned.reduce((acc, s) => acc + s.totalSeats, 0);
                        return (
                          <tr key={ex.id} className="hover:bg-zinc-800/35 align-top">
                            <td className="py-4 pr-3 font-semibold text-white whitespace-nowrap">
                              {ex.department}
                            </td>
                            <td className="py-4 px-3 whitespace-nowrap font-mono text-xs font-semibold text-[#E5B85A]">
                              {ex.slot || '—'}
                            </td>
                            <td className="py-4 px-3 text-zinc-300 whitespace-nowrap font-mono text-xs">
                              {ex.batch} · {ex.section === 'ALL' ? 'All' : ex.section}
                            </td>
                            <td className="py-4 px-3 font-mono tabular-nums whitespace-nowrap">
                              <div className="text-xs text-zinc-200">{ex.examDate}</div>
                              <div className="text-[11px] text-zinc-400 mt-0.5">{ex.examTime}</div>
                            </td>
                            <td className="py-4 px-3 font-medium text-zinc-100 max-w-[230px]">
                              {ex.course}
                            </td>
                            <td className="py-4 px-3 font-mono text-xs text-zinc-300">
                              {assigned.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {assigned.map((s) => {
                                    const hasOverlap = existingExamOverlaps.get(ex.id)?.has(s.room.id);
                                    const roomSelCount = ex.roomSeats?.[s.room.id]?.length;
                                    return (
                                      <button
                                        key={s.room.id}
                                        type="button"
                                        title={hasOverlap ? 'Seat overlap with another exam at this date/time' : undefined}
                                        onClick={() => {
                                          setSelectedRoomId(s.room.id);
                                          onTabChange('seats');
                                        }}
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                                          hasOverlap
                                            ? 'border-orange-500/40 bg-orange-500/15 text-orange-300 hover:bg-orange-500/25 hover:border-orange-400'
                                            : typeof roomSelCount === 'number'
                                              ? 'border-[#E5B85A]/50 bg-[#E5B85A]/15 text-[#F4CF7B] hover:bg-[#E5B85A]/30 hover:border-[#F4CF7B]'
                                              : s.availableSeats > 0
                                                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 hover:border-cyan-300'
                                                : 'border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 hover:border-rose-400'
                                        }`}
                                      >
                                        <span className="text-white font-semibold">{s.room.name}</span>
                                        <span>
                                          {hasOverlap
                                            ? 'Overlap'
                                            : typeof roomSelCount === 'number'
                                              ? `${roomSelCount}s`
                                              : s.availableSeats > 0
                                                ? `${s.availableSeats}`
                                                : 'Full'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td
                              className={`py-4 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                                hasCustomSeats
                                  ? 'text-[#F4CF7B]'
                                  : avail === 0
                                    ? 'text-rose-400'
                                    : 'text-cyan-400'
                              }`}
                            >
                              {hasCustomSeats
                                ? `${customSeatTotal}/${total}`
                                : avail > 0
                                  ? `${avail}/${total}`
                                  : 'Full'}
                            </td>
                            <td className="py-4 pl-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => loadExamIntoForm(ex)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExam(ex.id)}
                                  disabled={busy}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4. SEAT GRID */}
        {activeTab === 'seats' && (
          <section className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
            {rooms.length > 0 && (
              <div className="space-y-4 border-b border-zinc-800 pb-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5 flex-1">
                    <div className="relative w-44">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={seatRoomQuery}
                        onChange={(e) => setSeatRoomQuery(e.target.value)}
                        placeholder="Room..."
                        className="w-full pl-8 pr-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                      />
                    </div>
                    <select
                      aria-label="Select room"
                      value={activeSeatRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="px-3.5 py-2 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A] min-w-[200px]"
                    >
                      {filteredSeatRooms.map((r) => {
                        const sum = summaryMap.get(r.id);
                        return (
                          <option key={r.id} value={r.id}>
                            {r.name} ({sum ? `${sum.availableSeats}/${r.totalSeats}` : r.totalSeats})
                          </option>
                        );
                      })}
                    </select>
                    {activeSeatSummary && (
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = parseBuildingRoomName(activeSeatSummary.room.name);
                          const colCounts = getRoomColumnSeatCounts(activeSeatSummary.room);
                          setEditingRoomId(activeSeatSummary.room.id);
                          setRoomBuilding(parsed.building);
                          setRoomNumber(parsed.roomNumber);
                          setRoomColsInput(String(colCounts.length));
                          setRoomDefaultColSeatsInput(String(colCounts[0] || 5));
                          setRoomColSeatsInputs(colCounts.map(String));
                          onTabChange('rooms');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-300 border border-zinc-700 bg-[#090B10] rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  {activeSeatSummary && (
                    <div className="flex flex-wrap items-center gap-5 text-xs font-mono tabular-nums">
                      <span className="text-zinc-400">
                        Total <strong className="text-white">{activeSeatSummary.totalSeats}</strong>
                      </span>
                      <span className="text-cyan-400">
                        Empty <strong>{activeSeatSummary.availableSeats}</strong>
                      </span>
                      <span className="text-violet-400">
                        Occupied <strong>{activeSeatSummary.occupiedCount}</strong>
                      </span>
                      <span className="text-orange-400">
                        Out <strong>{activeSeatSummary.outOfUseCount}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {filteredSeatRooms.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 max-h-24 overflow-y-auto">
                    {filteredSeatRooms.map((r) => {
                      const active = r.id === activeSeatRoomId;
                      const sum = summaryMap.get(r.id);
                      const emptyCount = sum ? sum.availableSeats : r.totalSeats;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedRoomId(r.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono tabular-nums rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#E5B85A]/15 text-[#F4CF7B] border-[#E5B85A]/50 font-semibold hover:bg-[#E5B85A]/25 hover:border-[#F4CF7B]'
                              : 'bg-[#090B10] text-zinc-300 border-zinc-800 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                          }`}
                        >
                          <span>{r.name}</span>
                          <span className={active ? 'text-[#E5B85A]' : 'text-zinc-500'}>
                            {emptyCount}/{r.totalSeats}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {!activeSeatSummary ? (
              <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                <p className="text-sm text-zinc-400">No rooms.</p>
                <button
                  type="button"
                  onClick={() => onTabChange('rooms')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Room</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {(() => {
                  const roomExams = examsByRoomId.get(activeSeatSummary.room.id) || [];
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#090B10] border border-zinc-800 rounded-2xl px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-semibold text-zinc-400">Exam:</span>
                        {roomExams.length === 0 ? (
                          <span className="text-xs text-zinc-500">None</span>
                        ) : (
                          roomExams.map((ex) => (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() => {
                                loadExamIntoForm(ex);
                                onTabChange('exams');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-zinc-800 bg-[#12151F] text-xs text-zinc-300 hover:bg-[#E5B85A]/15 hover:border-[#E5B85A]/60 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                            >
                              <span className="font-semibold text-white">{ex.department}</span>
                              {ex.slot && (
                                <span className="font-mono text-[#E5B85A] font-semibold">{ex.slot}</span>
                              )}
                              <span className="text-zinc-400">
                                {ex.batch}-{ex.section === 'ALL' ? 'All' : ex.section}
                              </span>
                              <span className="text-zinc-200 truncate max-w-[180px]">
                                {ex.course.split(' - ')[0]}
                              </span>
                              <span className="font-mono text-[11px] text-zinc-500">
                                {ex.examDate}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          resetExamForm();
                          setExamRoomIds([activeSeatSummary.room.id]);
                          setExamRoomSeats({ [activeSeatSummary.room.id]: [] });
                          setActiveExamSeatRoomId(activeSeatSummary.room.id);
                          onTabChange('exams');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#E5B85A] hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Exam</span>
                      </button>
                    </div>
                  );
                })()}

                {activeSeatSummary.isFull && (
                  <div
                    role="status"
                    className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{activeSeatSummary.room.name} Full</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#090B10] border border-zinc-800 rounded-2xl p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        {
                          id: 'occupied',
                          label: 'Occupied',
                          activeClass: 'bg-violet-500/25 text-violet-200 border-violet-400/60 hover:bg-violet-500/35',
                          hoverClass: 'hover:bg-violet-500/15 hover:text-violet-200 hover:border-violet-400/60',
                          iconClass: 'text-violet-400',
                        },
                        {
                          id: 'out_of_use',
                          label: 'Out',
                          activeClass: 'bg-orange-500/25 text-orange-200 border-orange-400/60 hover:bg-orange-500/35',
                          hoverClass: 'hover:bg-orange-500/15 hover:text-orange-200 hover:border-orange-400/60',
                          iconClass: 'text-orange-400',
                        },
                        {
                          id: 'available',
                          label: 'Empty',
                          activeClass: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60 hover:bg-cyan-500/35',
                          hoverClass: 'hover:bg-cyan-500/15 hover:text-cyan-200 hover:border-cyan-400/60',
                          iconClass: 'text-cyan-400',
                        },
                      ] as const
                    ).map((mode) => {
                      const active = paintMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPaintMode(mode.id)}
                          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? mode.activeClass
                              : `bg-[#12151F] text-zinc-300 border-zinc-800 ${mode.hoverClass}`
                          }`}
                        >
                          <SeatSign
                            state={mode.id}
                            className={`w-4 h-4 shrink-0 ${active ? '' : mode.iconClass}`}
                          />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleFillAllSeats}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-[#12151F] border border-zinc-700 rounded-xl hover:bg-violet-500/15 hover:text-violet-200 hover:border-violet-400/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <SeatSign state="occupied" className="w-4 h-4 shrink-0" />
                      <span>Fill All</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAlternateSpacingPattern}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-[#12151F] border border-zinc-700 rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Alternate</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetRoomSeats}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-[#12151F] border border-zinc-700 rounded-xl hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-400/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                <SeatGrid
                  summary={activeSeatSummary}
                  mode="interactive"
                  onSeatClick={handleSeatToggle}
                  onColumnClick={handleBulkColumnPaint}
                  onRowClick={handleBulkRowPaint}
                />
              </div>
            )}
          </section>
        )}

        {/* 5. COURSE */}
        {activeTab === 'catalog' && (
          <section className="space-y-8">
            {/* Scheduled Courses */}
            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <h2 className="font-display text-lg font-bold text-white">
                  Course ({filteredCourseScheduleExams.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full lg:w-auto">
                  <select
                    aria-label="Filter by department"
                    value={courseScheduleDeptFilter}
                    onChange={(e) => setCourseScheduleDeptFilter(e.target.value)}
                    className="px-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                  >
                    <option value="ALL">All Dept</option>
                    {departmentOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by slot"
                    value={courseScheduleSlotFilter}
                    onChange={(e) => setCourseScheduleSlotFilter(e.target.value as 'ALL' | ExamSlot)}
                    className="px-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                  >
                    <option value="ALL">All Slot</option>
                    {EXAM_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        Slot {slot}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by room"
                    value={effectiveCourseRoomFilter}
                    onChange={(e) => setCourseScheduleRoomFilter(e.target.value)}
                    className="px-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 focus:outline-none focus:border-[#E5B85A]"
                  >
                    <option value="ALL">All Room</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={courseScheduleQuery}
                      onChange={(e) => setCourseScheduleQuery(e.target.value)}
                      placeholder="Search..."
                      className="w-full pl-8 pr-3 py-2 text-xs border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                    />
                  </div>
                </div>
              </div>

              {filteredCourseScheduleExams.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <p className="text-sm text-zinc-400">
                    {exams.length === 0 ? 'No exam.' : 'No matching course.'}
                  </p>
                  {exams.length === 0 && (
                    <button
                      type="button"
                      onClick={() => onTabChange('exams')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Exam</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                        <th className="py-3 pr-3 font-medium">Course</th>
                        <th className="py-3 px-3 font-medium">Dept</th>
                        <th className="py-3 px-3 font-medium">Slot</th>
                        <th className="py-3 px-3 font-medium">Batch / Sec</th>
                        <th className="py-3 px-3 font-medium">Date / Time</th>
                        <th className="py-3 px-3 font-medium">Room</th>
                        <th className="py-3 px-3 font-medium text-right">Seats</th>
                        <th className="py-3 pl-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredCourseScheduleExams.map((ex) => {
                        const assigned = ex.roomIds
                          .map((id) => summaryMap.get(id))
                          .filter((s): s is RoomAvailabilitySummary => Boolean(s));
                        const hasCustomSeats = Boolean(
                          ex.roomSeats && Object.keys(ex.roomSeats).length > 0
                        );
                        const customSeatTotal = assigned.reduce(
                          (acc, s) => acc + (ex.roomSeats?.[s.room.id]?.length ?? 0),
                          0
                        );
                        const avail = assigned.reduce((acc, s) => acc + s.availableSeats, 0);
                        const total = assigned.reduce((acc, s) => acc + s.totalSeats, 0);
                        return (
                          <tr key={ex.id} className="hover:bg-zinc-800/35">
                            <td className="py-3.5 pr-3 font-semibold text-white">{ex.course}</td>
                            <td className="py-3.5 px-3 text-zinc-300 whitespace-nowrap">
                              {ex.department}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-xs text-[#E5B85A] font-semibold whitespace-nowrap">
                              {ex.slot || '—'}
                            </td>
                            <td className="py-3.5 px-3 text-zinc-300 whitespace-nowrap">
                              {ex.batch} · {ex.section === 'ALL' ? 'All' : ex.section}
                            </td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-xs text-zinc-400 whitespace-nowrap">
                              {ex.examDate} · {ex.examTime}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-xs text-zinc-300">
                              {assigned.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {assigned.map((s) => {
                                    const roomSelCount = ex.roomSeats?.[s.room.id]?.length;
                                    return (
                                      <button
                                        key={s.room.id}
                                        type="button"
                                        onClick={() => {
                                          setSelectedRoomId(s.room.id);
                                          onTabChange('seats');
                                        }}
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                                          typeof roomSelCount === 'number'
                                            ? 'border-[#E5B85A]/50 bg-[#E5B85A]/15 text-[#F4CF7B] hover:bg-[#E5B85A]/30 hover:border-[#F4CF7B]'
                                            : s.availableSeats > 0
                                              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 hover:border-cyan-300'
                                              : 'border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 hover:border-rose-400'
                                        }`}
                                      >
                                        <span className="text-white font-semibold">{s.room.name}</span>
                                        <span>
                                          {typeof roomSelCount === 'number'
                                            ? `${roomSelCount}s`
                                            : s.availableSeats > 0
                                              ? `${s.availableSeats}`
                                              : 'Full'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td
                              className={`py-3.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                                hasCustomSeats
                                  ? 'text-[#F4CF7B]'
                                  : avail === 0
                                    ? 'text-rose-400'
                                    : 'text-cyan-400'
                              }`}
                            >
                              {hasCustomSeats
                                ? `${customSeatTotal}/${total}`
                                : avail > 0
                                  ? `${avail}/${total}`
                                  : 'Full'}
                            </td>
                            <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  loadExamIntoForm(ex);
                                  onTabChange('exams');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#E5B85A] hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Catalog */}
            <div className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <h2 className="font-display text-lg font-bold text-white">Catalog</h2>
                <button
                  type="button"
                  onClick={handleSyncAllDiuCatalog}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-2xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 self-start"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{busy ? 'Syncing...' : 'Sync'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(
                  [
                    {
                      field: 'courses',
                      title: 'Course',
                      placeholder: 'Course...',
                      value: newCourse,
                      setValue: setNewCourse,
                    },
                    {
                      field: 'departments',
                      title: 'Department',
                      placeholder: 'Department...',
                      value: newDept,
                      setValue: setNewDept,
                    },
                    {
                      field: 'batches',
                      title: 'Batch',
                      placeholder: 'Batch...',
                      value: newBatch,
                      setValue: setNewBatch,
                    },
                    {
                      field: 'sections',
                      title: 'Section',
                      placeholder: 'Section...',
                      value: newSection,
                      setValue: setNewSection,
                    },
                  ] as const
                ).map((group) => {
                  const rawList =
                    group.field === 'courses' && catalogCourseDeptFilter !== 'ALL'
                      ? getCoursesForDepartment(catalogCourseDeptFilter, currentCatalog.courses)
                      : currentCatalog[group.field];
                  const displayList =
                    group.field === 'courses' && courseFilterQuery.trim()
                      ? rawList.filter((item) =>
                          item.toLowerCase().includes(courseFilterQuery.trim().toLowerCase())
                        )
                      : rawList;

                  return (
                    <div
                      key={group.field}
                      className="border border-zinc-800 bg-[#090B10] rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-white">
                          {group.title}
                        </h3>
                        <span className="text-xs font-mono tabular-nums text-zinc-400">
                          {rawList.length}
                        </span>
                      </div>

                      {group.field === 'courses' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['ALL', ...DIU_DEPARTMENTS] as const).map((deptFilter) => {
                            const active = catalogCourseDeptFilter === deptFilter;
                            return (
                              <button
                                key={deptFilter}
                                type="button"
                                onClick={() => setCatalogCourseDeptFilter(deptFilter)}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#E5B85A]/20 text-[#F4CF7B] border-[#E5B85A]/50 hover:bg-[#E5B85A]/30 hover:border-[#F4CF7B]'
                                    : 'bg-[#12151F] text-zinc-300 border-zinc-800 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                                }`}
                              >
                                {deptFilter === 'ALL' ? 'All' : deptFilter}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleCatalogAdd(group.field, group.value, () => group.setValue(''));
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={group.value}
                          onChange={(e) => group.setValue(e.target.value)}
                          placeholder={group.placeholder}
                          className="flex-1 px-3 py-2 text-sm border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-3.5 py-2 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_16px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          Add
                        </button>
                      </form>

                      {group.field === 'courses' && rawList.length > 0 && (
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={courseFilterQuery}
                            onChange={(e) => setCourseFilterQuery(e.target.value)}
                            placeholder="Search..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs border border-zinc-800 rounded-xl bg-[#12151F] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                          />
                        </div>
                      )}

                      {displayList.length === 0 ? (
                        <p className="text-xs text-zinc-500">—</p>
                      ) : (
                        <ul className="divide-y divide-zinc-800/80 border-t border-zinc-800 max-h-64 overflow-y-auto">
                          {displayList.map((item) => {
                            const isEditingThis =
                              editingCatalogItem?.field === group.field &&
                              editingCatalogItem.original === item;
                            const courseExams =
                              group.field === 'courses' ? examsByCourseName.get(item) || [] : [];
                            const fieldExamCount =
                              group.field === 'departments'
                                ? examCountsByField.departments.get(item) || 0
                                : group.field === 'batches'
                                  ? examCountsByField.batches.get(item) || 0
                                  : group.field === 'sections'
                                    ? examCountsByField.sections.get(item) || 0
                                    : 0;
                            const assignedRoomNames =
                              courseExams.length > 0
                                ? Array.from(
                                    new Set(
                                      courseExams.flatMap((ex) =>
                                        ex.roomIds
                                          .map((id) => summaryMap.get(id)?.room.name || '')
                                          .filter(Boolean)
                                      )
                                    )
                                  )
                                : [];

                            return (
                              <li
                                key={item}
                                className="py-2.5 flex items-center justify-between gap-2 text-sm text-zinc-200"
                              >
                                {isEditingThis ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      void handleCatalogUpdate(
                                        group.field,
                                        item,
                                        editingCatalogItem.draft
                                      );
                                    }}
                                    className="flex-1 flex items-center gap-2"
                                  >
                                    <input
                                      type="text"
                                      value={editingCatalogItem.draft}
                                      onChange={(e) =>
                                        setEditingCatalogItem({
                                          ...editingCatalogItem,
                                          draft: e.target.value,
                                        })
                                      }
                                      className="flex-1 px-2.5 py-1 text-xs border border-[#E5B85A] rounded bg-[#12151F] text-zinc-100 focus:outline-none"
                                      autoFocus
                                    />
                                    <button
                                      type="submit"
                                      disabled={busy}
                                      className="px-2.5 py-1 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded hover:bg-[#F4CF7B] transition-colors cursor-pointer shrink-0"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCatalogItem(null)}
                                      className="px-2 py-1 text-xs text-zinc-300 rounded hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer shrink-0"
                                    >
                                      Cancel
                                    </button>
                                  </form>
                                ) : (
                                  <>
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate">{item}</div>
                                      {group.field === 'courses' && courseExams.length > 0 && (
                                        <div className="text-[11px] font-mono text-[#E5B85A] truncate mt-0.5">
                                          {courseExams.length} exam
                                          {assignedRoomNames.length > 0
                                            ? ` · ${assignedRoomNames.join(', ')}`
                                            : ''}
                                        </div>
                                      )}
                                      {group.field !== 'courses' && fieldExamCount > 0 && (
                                        <div className="text-[11px] font-mono text-[#E5B85A] mt-0.5">
                                          {fieldExamCount} exam
                                        </div>
                                      )}
                                    </div>
                                    <div className="inline-flex items-center gap-1 shrink-0">
                                      {group.field === 'courses' && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const inferred = inferCourseDepartments(item);
                                            const targetDept =
                                              catalogCourseDeptFilter !== 'ALL' &&
                                              departmentOptions.includes(catalogCourseDeptFilter)
                                                ? catalogCourseDeptFilter
                                                : inferred.find((d) =>
                                                      departmentOptions.includes(d)
                                                    ) ||
                                                  departmentOptions[0] ||
                                                  'CSE';
                                            setEditingExamId(null);
                                            setExamDept(targetDept);
                                            setExamCourse(item);
                                            setExamRoomIds([]);
                                            setExamRoomSeats({});
                                            setActiveExamSeatRoomId('');
                                            onTabChange('exams');
                                          }}
                                          className="px-2 py-0.5 rounded-lg text-xs font-medium text-[#E5B85A] hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                                        >
                                          + Exam
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          setEditingCatalogItem({
                                            field: group.field,
                                            original: item,
                                            draft: item,
                                          })
                                        }
                                        className="px-2 py-0.5 rounded-lg text-xs text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] transition-colors cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleCatalogRemove(group.field, item)}
                                        aria-label={`Remove ${item}`}
                                        className="px-2 py-0.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 6. ADMIN */}
        {activeTab === 'students' && (
          <div className="space-y-8">
            {/* Admin Access Management */}
            <section className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#E5B85A]" />
                  <h2 className="text-base font-semibold text-white">
                    Admin ({adminDirectoryEntries.length})
                  </h2>
                </div>
              </div>

              <form onSubmit={handleAddAdminByEmail} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="teacher-or-id@diu.edu.bd"
                  className="flex-1 h-11 px-4 text-sm font-mono border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                  required
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 bg-[#E5B85A] text-[#090B10] text-xs font-semibold rounded-xl hover:bg-[#F4CF7B] hover:shadow-[0_0_20px_rgba(229,184,90,0.35)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add Admin</span>
                </button>
              </form>

              <div className="divide-y divide-zinc-800/80 border-t border-zinc-800">
                {adminDirectoryEntries.map((entry) => {
                  const isSelf = entry.email === adminEmail.toLowerCase();
                  return (
                    <div
                      key={entry.email}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <span className="text-sm font-mono text-zinc-100 break-all">
                          {entry.email}
                        </span>
                        <span className="text-xs text-zinc-400">
                          · {entry.isPrimary ? 'Primary' : 'Admin'}
                          {isSelf ? ' · You' : ''}
                        </span>
                      </div>

                      {entry.isPrimary || isSelf ? (
                        <span className="text-xs font-medium text-zinc-500">Protected</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRevokeAdminEntry(entry)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 border border-rose-500/40 bg-rose-500/10 rounded-xl hover:bg-rose-600 hover:text-white hover:border-rose-500 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <ShieldOff className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Registered Users & Role Toggle */}
            <section className="bg-[#12151F] border border-zinc-800 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Name, ID, Email, Dept..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-800 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportStudentsCsv}
                  disabled={filteredStudents.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-zinc-700 bg-[#090B10] text-zinc-300 text-xs font-medium rounded-xl hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 self-start"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </div>

              {filteredStudents.length === 0 ? (
                <p className="text-sm text-zinc-400">No users.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                        <th className="py-3 pr-4 font-medium">Name</th>
                        <th className="py-3 px-3 font-medium">ID</th>
                        <th className="py-3 px-3 font-medium">Email</th>
                        <th className="py-3 px-3 font-medium">Dept</th>
                        <th className="py-3 px-3 font-medium">Batch</th>
                        <th className="py-3 px-3 font-medium">Sec</th>
                        <th className="py-3 px-3 font-medium">Role</th>
                        <th className="py-3 pl-3 text-right font-medium">Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredStudents.map((u) => {
                        const userIsAdmin = isUserAdmin(u);
                        const isProtected =
                          u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ||
                          u.uid === adminUid;
                        return (
                          <tr key={u.uid} className="hover:bg-zinc-800/35">
                            <td className="py-3.5 pr-4 font-semibold text-white">
                              {u.fullName}
                            </td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-zinc-300">
                              {u.studentId || '—'}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-xs text-zinc-400">
                              {u.email}
                            </td>
                            <td className="py-3.5 px-3 text-zinc-300">{u.department || '—'}</td>
                            <td className="py-3.5 px-3 font-mono tabular-nums text-zinc-300">
                              {u.batch || '—'}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-zinc-300">
                              {u.section || '—'}
                            </td>
                            <td
                              className={`py-3.5 px-3 text-xs font-semibold ${
                                userIsAdmin ? 'text-[#E5B85A]' : 'text-zinc-400'
                              }`}
                            >
                              {userIsAdmin ? 'Admin' : 'Student'}
                            </td>
                            <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                              {isProtected ? (
                                <span className="text-xs text-zinc-500">—</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleUserAdmin(u)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer disabled:opacity-50 ${
                                    userIsAdmin
                                      ? 'text-rose-300 border-rose-500/40 bg-rose-500/10 hover:bg-rose-600 hover:text-white hover:border-rose-500'
                                      : 'text-[#F4CF7B] border-[#E5B85A]/50 bg-[#E5B85A]/15 hover:bg-[#E5B85A] hover:text-[#090B10] hover:border-[#E5B85A]'
                                  }`}
                                >
                                  {userIsAdmin ? 'Remove Admin' : 'Make Admin'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {showPrintModal && (
        <NoticeBoardPrintView
          summaries={roomSummaries}
          exams={exams}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
}
