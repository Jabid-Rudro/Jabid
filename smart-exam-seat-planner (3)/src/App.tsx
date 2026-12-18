import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AlertTriangle, Eye, LogOut, ShieldCheck } from 'lucide-react';
import { auth } from './lib/firebase';
import {
  checkIsAdmin,
  fetchUserProfile,
  saveUserProfile,
  subscribeAdminInvites,
  subscribeAdmins,
  subscribePublishedCatalog,
  subscribePublishedExams,
  subscribePublishedRooms,
  subscribePublishedSeatStatuses,
  subscribeRegisteredUsers,
} from './lib/firestoreService';
import {
  AcademicCatalog,
  AdminInvite,
  AdminRecord,
  Exam,
  ExamRoom,
  RoomSeatStatus,
  UserProfile,
} from './types/planner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { StudentPortal } from './components/StudentPortal';
import { AdminConsole, AdminTab } from './components/AdminConsole';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

function PlannerWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [workspaceMode, setWorkspaceMode] = useState<'admin' | 'student'>('student');
  const [adminTab, setAdminTab] = useState<AdminTab>('rooms');
  const [studentTab, setStudentTab] = useState<'lookup' | 'profile'>('lookup');

  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [rooms, setRooms] = useState<ExamRoom[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [seatStatuses, setSeatStatuses] = useState<Record<string, RoomSeatStatus>>({});
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsAdmin(false);
        setProfile(null);
        setProfileLoaded(false);
        setWorkspaceMode('student');
        setRegisteredUsers([]);
        setAdmins([]);
        setAdminInvites([]);
        setAuthReady(true);
        return;
      }

      setProfileLoaded(false);
      try {
        const [adminFlag, existingProf] = await Promise.all([
          checkIsAdmin(user.uid, user.email, user.emailVerified),
          fetchUserProfile(user.uid),
        ]);
        let userProf = existingProf;
        if (!userProf && user.email && user.emailVerified) {
          const fallbackName = (user.displayName || user.email.split('@')[0] || 'User').slice(0, 100);
          const initialProfile: UserProfile = {
            uid: user.uid,
            email: user.email,
            fullName: fallbackName,
            studentId: '',
            department: '',
            batch: '',
            section: '',
            role: adminFlag ? 'admin' : 'student',
          };
          await saveUserProfile({
            ...initialProfile,
            isNew: true,
          });
          userProf = initialProfile;
        }
        setIsAdmin(adminFlag);
        setProfile(userProf);
        setWorkspaceMode(adminFlag ? 'admin' : 'student');
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to load user profile.');
      } finally {
        setProfileLoaded(true);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const handleErr = (err: Error) => {
      setSyncError(err.message);
    };

    const unsubCatalog = subscribePublishedCatalog(setCatalog, handleErr);
    const unsubRooms = subscribePublishedRooms(setRooms, handleErr);
    const unsubExams = subscribePublishedExams(setExams, handleErr);
    const unsubSeats = subscribePublishedSeatStatuses(setSeatStatuses, handleErr);

    let unsubUsers = () => {};
    let unsubAdmins = () => {};
    let unsubAdminInvites = () => {};
    if (isAdmin) {
      unsubUsers = subscribeRegisteredUsers(setRegisteredUsers, handleErr);
      unsubAdmins = subscribeAdmins(setAdmins, handleErr);
      unsubAdminInvites = subscribeAdminInvites(setAdminInvites, handleErr);
    }

    return () => {
      unsubCatalog();
      unsubRooms();
      unsubExams();
      unsubSeats();
      unsubUsers();
      unsubAdmins();
      unsubAdminInvites();
    };
  }, [authReady, firebaseUser, isAdmin]);

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady || (firebaseUser && !profileLoaded)) {
    return (
      <div className="min-h-screen bg-[#090B10] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#12151F] border border-zinc-800 rounded-2xl p-7 space-y-4 shadow-xl">
          <div className="h-5 w-48 bg-zinc-800 rounded animate-pulse" />
          <div className="h-4 w-full bg-zinc-800/70 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-zinc-800/70 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthGate />;
  }

  const effectiveMode = isAdmin ? workspaceMode : 'student';

  return (
    <div className="min-h-screen bg-[#090B10] text-zinc-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#0D1017] border-b border-zinc-800/90 no-print">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4 min-h-16 flex flex-wrap items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              if (effectiveMode === 'admin') setAdminTab('rooms');
              else setStudentTab('lookup');
            }}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#F4CF7B] transition-colors"
          >
            Smart Exam Seat Planner
          </a>

          <nav className="hidden md:flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-300">
            {effectiveMode === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={() => setAdminTab('rooms')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminTab === 'rooms'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Room
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('exams')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminTab === 'exams'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Exam
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('catalog')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminTab === 'catalog'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Course
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('seats')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminTab === 'seats'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Seat Grid
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('students')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminTab === 'students'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Admin
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStudentTab('lookup')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    studentTab === 'lookup'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Exam Lookup
                </button>
                <button
                  type="button"
                  onClick={() => setStudentTab('profile')}
                  className={`px-4 py-2 rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    studentTab === 'profile'
                      ? 'bg-[#E5B85A] text-[#090B10] border-[#E5B85A] font-semibold hover:bg-[#F4CF7B] hover:border-[#F4CF7B]'
                      : 'bg-[#090B10] border-zinc-800 text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60'
                  }`}
                >
                  Profile
                </button>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-300 border border-zinc-800 bg-[#090B10] rounded-2xl hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Toolbar */}
      <div className="bg-[#0B0E14] border-b border-zinc-800/80 no-print">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-xs font-semibold text-zinc-100 truncate">
              {profile?.fullName || firebaseUser.displayName || (isAdmin ? 'Administrator' : 'Student')}
            </span>
            {firebaseUser.email && (
              <span className="text-[11px] font-mono text-zinc-400 break-all mt-0.5">
                {firebaseUser.email}
              </span>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-1 p-1 bg-[#090B10] border border-zinc-800 rounded-2xl">
              <button
                type="button"
                onClick={() => setWorkspaceMode('admin')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  workspaceMode === 'admin'
                    ? 'bg-[#E5B85A] text-[#090B10] font-semibold hover:bg-[#F4CF7B]'
                    : 'text-zinc-400 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Console</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('student')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  workspaceMode === 'student'
                    ? 'bg-[#E5B85A] text-[#090B10] font-semibold hover:bg-[#F4CF7B]'
                    : 'text-zinc-400 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Student View</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 sm:px-8 py-10">
        {syncError && (
          <div
            role="alert"
            className="mb-8 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200 flex items-center justify-between gap-4 no-print"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{syncError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="text-xs font-medium px-2.5 py-1 rounded-lg hover:bg-rose-500/20 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              Close
            </button>
          </div>
        )}

        {effectiveMode === 'admin' ? (
          <AdminConsole
            adminUid={firebaseUser.uid}
            adminEmail={firebaseUser.email || ''}
            activeTab={adminTab}
            onTabChange={setAdminTab}
            catalog={catalog}
            rooms={rooms}
            exams={exams}
            seatStatuses={seatStatuses}
            registeredUsers={registeredUsers}
            admins={admins}
            adminInvites={adminInvites}
          />
        ) : (
          <StudentPortal
            uid={firebaseUser.uid}
            email={firebaseUser.email || ''}
            isAdminPreview={isAdmin}
            profile={profile}
            onProfileSaved={(updated) => setProfile(updated)}
            catalog={catalog}
            rooms={rooms}
            exams={exams}
            seatStatuses={seatStatuses}
            activeSectionTab={studentTab}
            onTabChange={setStudentTab}
          />
        )}
      </main>

      <footer className="border-t border-zinc-800/90 bg-[#0D1017] no-print">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4 flex items-center justify-between text-xs text-zinc-400">
          <span>Smart Exam Seat Planner</span>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlannerWorkspace />
    </ErrorBoundary>
  );
}
