import { FormEvent, MouseEvent, useRef, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, ArrowRight, GraduationCap, Mail } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

const DIU_CAMPUS_BG = '/assets/aistudio/Modern_Tower_Framed_by_Trees_428016a7.png';

export function AuthGate() {
  const [universityEmail, setUniversityEmail] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleCardMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-py * 9).toFixed(2);
    const ry = (px * 10).toFixed(2);
    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
  };

  const handleCardLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '3deg');
    el.style.setProperty('--ry', '-3deg');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = universityEmail.trim().toLowerCase();
    if (!trimmed) {
      setErrorMsg('Enter your @diu.edu.bd university email.');
      return;
    }

    if (!/^[^\s@]+@diu\.edu\.bd$/i.test(trimmed)) {
      setErrorMsg('Use a valid email ending with @diu.edu.bd.');
      return;
    }

    setSigningIn(true);
    try {
      googleProvider.setCustomParameters({
        login_hint: trimmed,
        prompt: 'select_account',
      });
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Sign-in window was closed.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-zinc-100 relative overflow-hidden flex flex-col items-center justify-center px-6 py-12">
      {/* Exact original campus photo as full-bleed background */}
      <img
        src={DIU_CAMPUS_BG}
        alt="Daffodil International University campus"
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Deep obsidian contrast overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07080C]/80 via-[#090B10]/68 to-[#07080C]/88"
      />

      <div className="relative z-10 w-full max-w-md space-y-8 login-3d-stage">
        {/* Centered Heading with subtle 3D emblem */}
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#F4CF7B] via-[#E5B85A] to-[#C89434] border-t border-white/50 border-b-[5px] border-b-[#8A6118] shadow-[0_12px_28px_-6px_rgba(229,184,90,0.45),0_6px_14px_rgba(0,0,0,0.6)] flex items-center justify-center transform-gpu [transform:perspective(600px)_rotateX(10deg)_rotateY(-8deg)]">
            <GraduationCap className="w-7 h-7 text-[#090B10]" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-center [text-shadow:0_2px_16px_rgba(0,0,0,0.8)] [text-wrap:balance]">
            Smart Exam Seat Planner
          </h1>
        </div>

        {/* 3D Layered Dark Card */}
        <div
          ref={cardRef}
          onMouseMove={handleCardMove}
          onMouseLeave={handleCardLeave}
          className="login-3d-card relative rounded-3xl p-8 sm:p-9 bg-[#12151F]/92 backdrop-blur-xl border border-zinc-700/80 border-b-[5px] border-b-zinc-950 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.8),0_0_32px_rgba(229,184,90,0.08)]"
        >
          {/* Physical 3D backing depth plate */}
          <div
            aria-hidden="true"
            className="login-3d-z-back pointer-events-none absolute inset-0 rounded-3xl bg-[#07080C]/65 border border-[#E5B85A]/20"
          />

          <div className="relative space-y-6 [transform-style:preserve-3d]">
            <p className="login-3d-z-mid text-sm text-zinc-300 text-center font-medium">
              @diu.edu.bd Login
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="login-3d-z-mid p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2.5 shadow-sm"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5 [transform-style:preserve-3d]">
              <div className="login-3d-z-mid">
                <label
                  htmlFor="university-email"
                  className="block text-xs font-medium text-zinc-300 mb-2"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="university-email"
                    type="email"
                    value={universityEmail}
                    onChange={(e) => setUniversityEmail(e.target.value)}
                    placeholder="251-35-261@diu.edu.bd"
                    autoComplete="email"
                    className="w-full pl-10 pr-3.5 py-3 text-sm font-mono border border-zinc-700/90 rounded-xl bg-[#090B10] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B85A] focus:ring-2 focus:ring-[#E5B85A]/20 transition-all"
                    required
                  />
                </div>
              </div>

              <div className="login-3d-z-front pt-0.5">
                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-b from-[#F4CF7B] to-[#E5B85A] hover:from-[#FDE68A] hover:to-[#F4CF7B] hover:border-b-[#A16207] text-[#090B10] text-sm font-bold rounded-xl border-b-[3px] border-b-[#9A6B1E] shadow-sm hover:shadow-[0_0_24px_rgba(229,184,90,0.4)] active:translate-y-[1px] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{signingIn ? 'Signing In...' : 'Login'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
        {/* Install App shortcut on login screen when supported */}
        <div className="flex justify-center">
          <PWAInstallButton />
        </div>
      </div>
      <OfflineIndicator />
    </div>
  );
}
