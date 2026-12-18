import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AcademicCatalog,
  AdminInvite,
  AdminRecord,
  ALL_BATCHES,
  ALL_SECTIONS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  CampusRoomCatalogItem,
  DIU_ALL_COURSES,
  DIU_DEPARTMENTS,
  DIU_ROOMS_BY_DEPARTMENT,
  DIU_UNIQUE_CAMPUS_ROOMS,
  DiuDepartment,
  emailToInviteId,
  EXAM_SLOTS,
  Exam,
  ExamRoom,
  ExamSlot,
  findRoomConflicts,
  RoomAvailabilitySummary,
  RoomSeatStatus,
  UserProfile,
  UserRole,
  VALIDATION_LIMITS,
} from '../types/planner';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function generateSafeId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const timePart = Date.now().toString(36);
  const raw = `${prefix}_${timePart}_${randomPart}`;
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, VALIDATION_LIMITS.MAX_ID_LEN);
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) return true;
  } catch {
    // Check email invite fallback next
  }
  if (email) {
    try {
      const inviteId = emailToInviteId(email);
      if (inviteId) {
        const inviteSnap = await getDoc(doc(db, 'admin_invites', inviteId));
        if (inviteSnap.exists()) return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  studentId: string;
  department: string;
  batch: string;
  section: string;
  role: UserRole;
  isNew: boolean;
}): Promise<void> {
  const path = `users/${params.uid}`;
  const fullName = sanitizeString(params.fullName, VALIDATION_LIMITS.MAX_FULL_NAME);
  const studentId = sanitizeString(params.studentId, VALIDATION_LIMITS.MAX_STUDENT_ID);
  const department = sanitizeString(params.department, VALIDATION_LIMITS.MAX_DEPARTMENT);
  const batch = sanitizeString(params.batch, VALIDATION_LIMITS.MAX_BATCH);
  const section = sanitizeString(params.section, VALIDATION_LIMITS.MAX_SECTION);
  const email = sanitizeString(params.email, VALIDATION_LIMITS.MAX_EMAIL);

  try {
    if (params.isNew) {
      await setDoc(doc(db, 'users', params.uid), {
        uid: params.uid,
        fullName,
        studentId,
        email,
        department,
        batch,
        section,
        role: params.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', params.uid), {
        fullName,
        studentId,
        department,
        batch,
        section,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeRegisteredUsers(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'users';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as UserProfile);
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAdmins(
  onData: (admins: AdminRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'admins';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as AdminRecord);
      list.sort((a, b) => a.email.localeCompare(b.email));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAdminInvites(
  onData: (invites: AdminInvite[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'admin_invites';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as AdminInvite);
      list.sort((a, b) => a.email.localeCompare(b.email));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function grantAdminByEmail(emailInput: string, adminUid: string): Promise<void> {
  const normalized = sanitizeString(emailInput.toLowerCase(), VALIDATION_LIMITS.MAX_EMAIL);
  const inviteId = emailToInviteId(normalized);
  if (!inviteId) {
    throw new Error('Invalid email.');
  }
  const path = `admin_invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'admin_invites', inviteId), {
      id: inviteId,
      email: normalized,
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminInvite(inviteId: string): Promise<void> {
  const path = `admin_invites/${inviteId}`;
  try {
    await deleteDoc(doc(db, 'admin_invites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function grantUserAdmin(user: UserProfile, adminUid: string): Promise<void> {
  const normalizedEmail = sanitizeString(user.email.toLowerCase(), VALIDATION_LIMITS.MAX_EMAIL);
  const inviteId = emailToInviteId(normalizedEmail);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'admins', user.uid), {
      uid: user.uid,
      email: normalizedEmail,
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
    if (inviteId) {
      batch.set(doc(db, 'admin_invites', inviteId), {
        id: inviteId,
        email: normalizedEmail,
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', user.uid), {
      role: 'admin',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
  }
}

export async function revokeUserAdmin(user: UserProfile): Promise<void> {
  const inviteId = emailToInviteId(user.email);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admins', user.uid));
    if (inviteId) {
      batch.delete(doc(db, 'admin_invites', inviteId));
    }
    batch.update(doc(db, 'users', user.uid), {
      role: 'student',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
  }
}

export function subscribePublishedCatalog(
  onData: (catalog: AcademicCatalog | null) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'catalogs';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(1));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(null);
      } else {
        onData(snapshot.docs[0].data() as AcademicCatalog);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function saveAcademicCatalog(
  catalog: Pick<AcademicCatalog, 'departments' | 'batches' | 'sections' | 'courses'>,
  adminUid: string
): Promise<void> {
  const path = 'catalogs/academic';
  const departments = Array.from(new Set(catalog.departments.map((s) => sanitizeString(s, 40)).filter(Boolean))).slice(0, 50);
  const batches = Array.from(new Set(catalog.batches.map((s) => sanitizeString(s, 20)).filter(Boolean))).slice(0, 120);
  const sections = Array.from(new Set(catalog.sections.map((s) => sanitizeString(s, 20)).filter(Boolean))).slice(0, 50);
  const courses = Array.from(new Set(catalog.courses.map((s) => sanitizeString(s, 120)).filter(Boolean))).slice(0, 500);

  try {
    await setDoc(doc(db, 'catalogs', 'academic'), {
      departments,
      batches,
      sections,
      courses,
      isPublished: true,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublishedRooms(
  onData: (rooms: ExamRoom[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'rooms';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as ExamRoom);
      list.sort((a, b) => a.name.localeCompare(b.name));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function createRoomWithSeatStatus(
  input: { name: string; columnSeats: number[] },
  adminUid: string
): Promise<string> {
  const roomId = generateSafeId('room');
  const name = sanitizeString(input.name, VALIDATION_LIMITS.MAX_ROOM_NAME);
  const columnSeats = input.columnSeats.map((n) =>
    Math.max(VALIDATION_LIMITS.MIN_ROWS, Math.min(VALIDATION_LIMITS.MAX_ROWS, Math.trunc(n)))
  );
  const columns = columnSeats.length;
  const rows = Math.max(...columnSeats);
  const totalSeats = columnSeats.reduce((sum, n) => sum + n, 0);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rooms', roomId), {
      id: roomId,
      name,
      rows,
      columns,
      columnSeats,
      totalSeats,
      isPublished: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'seat_status', roomId), {
      roomId,
      occupiedSeats: [],
      outOfUseSeats: [],
      isPublished: true,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
  }
}

export async function updateRoomDimensions(
  room: ExamRoom,
  updates: { name: string; columnSeats: number[] },
  currentSeatStatus: RoomSeatStatus | undefined,
  adminUid: string
): Promise<void> {
  const name = sanitizeString(updates.name, VALIDATION_LIMITS.MAX_ROOM_NAME);
  const columnSeats = updates.columnSeats.map((n) =>
    Math.max(VALIDATION_LIMITS.MIN_ROWS, Math.min(VALIDATION_LIMITS.MAX_ROWS, Math.trunc(n)))
  );
  const columns = columnSeats.length;
  const rows = Math.max(...columnSeats);
  const totalSeats = columnSeats.reduce((sum, n) => sum + n, 0);

  const filterInBounds = (keys: string[]) =>
    keys.filter((k) => {
      const [r, c] = k.split('-').map(Number);
      const colLimit = c >= 1 && c <= columns ? columnSeats[c - 1] : 0;
      return r >= 1 && r <= colLimit;
    });

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'rooms', room.id), {
      name,
      rows,
      columns,
      columnSeats,
      totalSeats,
      isPublished: true,
      updatedAt: serverTimestamp(),
    });

    if (currentSeatStatus) {
      batch.update(doc(db, 'seat_status', room.id), {
        occupiedSeats: filterInBounds(currentSeatStatus.occupiedSeats).slice(0, 400),
        outOfUseSeats: filterInBounds(currentSeatStatus.outOfUseSeats).slice(0, 400),
        isPublished: true,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'seat_status', room.id), {
        roomId: room.id,
        occupiedSeats: [],
        outOfUseSeats: [],
        isPublished: true,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
  }
}

export async function deleteRoomCascade(roomId: string, exams: Exam[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'rooms', roomId));
    batch.delete(doc(db, 'seat_status', roomId));

    for (const exam of exams) {
      if (exam.roomIds.includes(roomId)) {
        const nextRoomIds = exam.roomIds.filter((id) => id !== roomId);
        const nextRoomSeats = exam.roomSeats
          ? Object.fromEntries(
              Object.entries(exam.roomSeats).filter(([id]) => id !== roomId)
            )
          : undefined;
        batch.update(doc(db, 'exams', exam.id), {
          roomIds: nextRoomIds,
          ...(nextRoomSeats ? { roomSeats: nextRoomSeats } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}

export async function deleteRoomsCascadeBulk(
  roomIds: string[],
  exams: Exam[]
): Promise<number> {
  const uniqueIds = Array.from(new Set(roomIds)).filter(Boolean);
  if (uniqueIds.length === 0) return 0;

  try {
    const CHUNK_SIZE = 150;
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const slice = uniqueIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const roomId of slice) {
        batch.delete(doc(db, 'rooms', roomId));
        batch.delete(doc(db, 'seat_status', roomId));
      }
      await batch.commit();
    }

    const deletedSet = new Set(uniqueIds);
    const affectedExams = exams.filter((ex) => ex.roomIds.some((id) => deletedSet.has(id)));
    for (let i = 0; i < affectedExams.length; i += 400) {
      const slice = affectedExams.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const ex of slice) {
        const nextRoomIds = ex.roomIds.filter((id) => !deletedSet.has(id));
        const nextRoomSeats = ex.roomSeats
          ? Object.fromEntries(
              Object.entries(ex.roomSeats).filter(([id]) => !deletedSet.has(id))
            )
          : undefined;
        batch.update(doc(db, 'exams', ex.id), {
          roomIds: nextRoomIds,
          ...(nextRoomSeats ? { roomSeats: nextRoomSeats } : {}),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return uniqueIds.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'rooms/bulk_delete');
  }
}

export function subscribePublishedExams(
  onData: (exams: Exam[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'exams';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Exam);
      list.sort(
        (a, b) =>
          a.examDate.localeCompare(b.examDate) ||
          (a.slot || '').localeCompare(b.slot || '') ||
          a.course.localeCompare(b.course)
      );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function saveExam(
  input: {
    id?: string;
    department: string;
    slot?: ExamSlot | '';
    batch: string;
    section: string;
    course: string;
    examDate: string;
    examTime: string;
    roomIds: string[];
    roomSeats?: Record<string, string[]>;
  },
  adminUid: string
): Promise<string> {
  const isNew = !input.id;
  const examId = input.id || generateSafeId('exam');
  const validSlot =
    input.slot && (EXAM_SLOTS as readonly string[]).includes(input.slot)
      ? (input.slot as ExamSlot)
      : undefined;

  const cleanRoomIds = Array.from(new Set(input.roomIds)).slice(0, VALIDATION_LIMITS.MAX_EXAM_ROOMS);
  const cleanRoomSeats: Record<string, string[]> | undefined = input.roomSeats
    ? Object.fromEntries(
        cleanRoomIds
          .filter((rId) => Array.isArray(input.roomSeats?.[rId]))
          .map((rId) => [
            rId,
            Array.from(new Set(input.roomSeats![rId])).slice(0, 400),
          ])
      )
    : undefined;

  const basePayload = {
    department: sanitizeString(input.department, VALIDATION_LIMITS.MAX_DEPARTMENT),
    batch: sanitizeString(input.batch, VALIDATION_LIMITS.MAX_BATCH),
    section: sanitizeString(input.section, VALIDATION_LIMITS.MAX_SECTION),
    course: sanitizeString(input.course, VALIDATION_LIMITS.MAX_COURSE),
    examDate: sanitizeString(input.examDate, VALIDATION_LIMITS.MAX_EXAM_DATE),
    examTime: sanitizeString(input.examTime, VALIDATION_LIMITS.MAX_EXAM_TIME),
    roomIds: cleanRoomIds,
    isPublished: true,
  };

  let sameDateExams: Exam[] = [];
  try {
    const sameDateSnap = await getDocs(
      query(
        collection(db, 'exams'),
        where('examDate', '==', basePayload.examDate),
        limit(100)
      )
    );
    sameDateExams = sameDateSnap.docs.map((d) => d.data() as Exam);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'exams');
  }

  const roomConflicts = findRoomConflicts(
    {
      id: input.id,
      examDate: basePayload.examDate,
      slot: validSlot,
      examTime: basePayload.examTime,
      roomIds: basePayload.roomIds,
      roomSeats: cleanRoomSeats,
    },
    sameDateExams
  );

  if (roomConflicts.size > 0) {
    const conflictingCourses = Array.from(
      new Set(
        Array.from(roomConflicts.values())
          .flat()
          .map(
            (ex) =>
              `${ex.department} ${ex.batch}-${ex.section === 'ALL' ? 'All' : ex.section} (${ex.course})`
          )
      )
    );
    throw new Error(
      `Seat overlap detected on ${basePayload.examDate}${validSlot ? ` (Slot ${validSlot})` : ''}: already assigned to ${conflictingCourses.join(', ')}.`
    );
  }

  try {
    if (isNew) {
      await setDoc(doc(db, 'exams', examId), {
        id: examId,
        ...basePayload,
        ...(validSlot ? { slot: validSlot } : {}),
        ...(cleanRoomSeats ? { roomSeats: cleanRoomSeats } : {}),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'exams', examId), {
        ...basePayload,
        slot: validSlot ? validSlot : deleteField(),
        roomSeats: cleanRoomSeats ? cleanRoomSeats : deleteField(),
        updatedAt: serverTimestamp(),
      });
    }
    return examId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `exams/${examId}`);
  }
}

export async function deleteExamById(examId: string): Promise<void> {
  const path = `exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'exams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePublishedSeatStatuses(
  onData: (map: Record<string, RoomSeatStatus>) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'seat_status';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, RoomSeatStatus> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as RoomSeatStatus;
        map[data.roomId] = data;
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function updateRoomSeatStatus(
  roomId: string,
  occupiedSeats: string[],
  outOfUseSeats: string[],
  adminUid: string
): Promise<void> {
  const path = `seat_status/${roomId}`;
  try {
    await setDoc(doc(db, 'seat_status', roomId), {
      roomId,
      occupiedSeats: Array.from(new Set(occupiedSeats)).slice(0, 400),
      outOfUseSeats: Array.from(new Set(outOfUseSeats)).slice(0, 400),
      isPublished: true,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCampusDepartmentRooms(
  adminUid: string,
  existingRooms: ExamRoom[],
  department?: DiuDepartment
): Promise<number> {
  const sourceList: CampusRoomCatalogItem[] = department
    ? DIU_ROOMS_BY_DEPARTMENT[department]
    : DIU_UNIQUE_CAMPUS_ROOMS;

  const existingNames = new Set(existingRooms.map((r) => r.name.trim().toLowerCase()));
  const seenMissing = new Set<string>();
  const missing: CampusRoomCatalogItem[] = [];

  for (const r of sourceList) {
    const norm = r.name.trim().toLowerCase();
    if (existingNames.has(norm) || seenMissing.has(norm)) continue;
    seenMissing.add(norm);
    missing.push(r);
  }

  if (missing.length === 0) return 0;

  try {
    const CHUNK_SIZE = 150;
    for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
      const slice = missing.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const r of slice) {
        batch.set(doc(db, 'rooms', r.id), {
          id: r.id,
          name: r.name,
          rows: r.rows,
          columns: r.columns,
          totalSeats: r.rows * r.columns,
          isPublished: true,
          createdBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'seat_status', r.id), {
          roomId: r.id,
          occupiedSeats: [],
          outOfUseSeats: [],
          isPublished: true,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_sync_campus_rooms');
  }
}

export async function syncSweDepartmentRooms(
  adminUid: string,
  existingRooms: ExamRoom[]
): Promise<number> {
  return syncCampusDepartmentRooms(adminUid, existingRooms, 'SWE');
}

export async function seedSampleUniversityData(adminUid: string): Promise<void> {
  try {
    const sampleSeatMarks: Record<string, { occupied: string[]; out: string[] }> = {
      swe_601: { occupied: ['1-1', '1-2', '2-3', '3-1'], out: ['5-6'] },
      swe_ab3_104: { occupied: ['1-2', '2-4', '3-2'], out: ['5-6'] },
      swe_annex_106: { occupied: ['1-1', '1-3', '2-2', '3-4'], out: ['5-5'] },
    };

    const CHUNK_SIZE = 150;
    for (let i = 0; i < DIU_UNIQUE_CAMPUS_ROOMS.length; i += CHUNK_SIZE) {
      const slice = DIU_UNIQUE_CAMPUS_ROOMS.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);

      if (i === 0) {
        batch.set(doc(db, 'catalogs', 'academic'), {
          departments: [...DIU_DEPARTMENTS],
          batches: ALL_BATCHES,
          sections: ALL_SECTIONS,
          courses: DIU_ALL_COURSES,
          isPublished: true,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
      }

      for (const r of slice) {
        const marks = sampleSeatMarks[r.id];
        batch.set(doc(db, 'rooms', r.id), {
          id: r.id,
          name: r.name,
          rows: r.rows,
          columns: r.columns,
          totalSeats: r.rows * r.columns,
          isPublished: true,
          createdBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'seat_status', r.id), {
          roomId: r.id,
          occupiedSeats: marks?.occupied || [],
          outOfUseSeats: marks?.out || [],
          isPublished: true,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
      }

      if (i + CHUNK_SIZE >= DIU_UNIQUE_CAMPUS_ROOMS.length) {
        const sampleExams = [
          {
            id: 'exam_se232_43_a',
            department: 'SWE',
            batch: '43',
            section: 'A',
            course: 'SE 232 - Desktop & Web Programming',
            examDate: '2026-12-18',
            examTime: '09:00 AM - 11:00 AM',
            roomIds: ['swe_ab3_104', 'swe_annex_106'],
          },
          {
            id: 'exam_se221_43_b',
            department: 'SWE',
            batch: '43',
            section: 'B',
            course: 'SE 221 - Object Oriented Design',
            examDate: '2026-12-20',
            examTime: '11:30 AM - 01:30 PM',
            roomIds: ['swe_601', 'swe_701a'],
          },
        ];

        for (const ex of sampleExams) {
          batch.set(doc(db, 'exams', ex.id), {
            ...ex,
            isPublished: true,
            createdBy: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

export function exportRoomsOverviewCsv(summaries: RoomAvailabilitySummary[]): void {
  const maxCols = summaries.reduce((max, s) => Math.max(max, s.room.columns), 0);
  const colHeaders = Array.from({ length: maxCols }, (_, i) => `Col ${i + 1} Available`);
  const headers = [
    'Room Name',
    'Rows',
    'Columns',
    'Total Seats',
    'Occupied Seats',
    'Out of Use Seats',
    'Available Seats',
    'Status',
    ...colHeaders,
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val);
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const rows = summaries.map((s) => {
    const colCells = Array.from({ length: maxCols }, (_, i) => {
      const col = s.columns[i];
      return col ? `${col.availableSeats}/${col.totalSeatsInColumn}` : '-';
    });
    return [
      s.room.name,
      s.room.rows,
      s.room.columns,
      s.totalSeats,
      s.occupiedCount,
      s.outOfUseCount,
      s.availableSeats,
      s.isFull ? 'Room Full' : 'Available',
      ...colCells,
    ]
      .map(escapeCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `exam-room-availability-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
