import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Globe,
  Lock,
  Menu,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { tr, UI_TEXT } from './clinical/i18n';
import { useClinicalStore } from './clinical/useClinicalStore';
import { Language, UserRole } from './clinical/types';
import type { AdminTab } from './components/AdminPortal';
import type { DoctorTab } from './components/DoctorPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AnkhSanctuarySeal, EgyptianFrieze } from './components/EgyptianMotifs';
import { HipaaLockOverlay } from './components/HipaaLockOverlay';
import type { PatientTab } from './components/PatientPortal';
import type { PharmacistTab } from './components/PharmacistPortal';
import { signInWithGooglePopup, signOutUser } from './firebase/client';

const DoctorPortal = lazy(() =>
  import('./components/DoctorPortal').then((m) => ({ default: m.DoctorPortal }))
);
const PharmacistPortal = lazy(() =>
  import('./components/PharmacistPortal').then((m) => ({ default: m.PharmacistPortal }))
);
const PatientPortal = lazy(() =>
  import('./components/PatientPortal').then((m) => ({ default: m.PatientPortal }))
);
const AdminPortal = lazy(() =>
  import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ClinicalWorkspace() {
  const store = useClinicalStore();
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('seneb_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });
  const [role, setRole] = useState<UserRole>('doctor');
  const [doctorTab, setDoctorTab] = useState<DoctorTab>('overview');
  const [pharmacistTab, setPharmacistTab] = useState<PharmacistTab>('queue');
  const [patientTab, setPatientTab] = useState<PatientTab>('schedule');
  const [adminTab, setAdminTab] = useState<AdminTab>('governance');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('pat_thorne');
  const [maskPhi, setMaskPhi] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const timeoutSeconds = Math.max(
    60,
    (store.hospitalPolicy?.sessionTimeoutMinutes || 15) * 60
  );
  const [idleRemaining, setIdleRemaining] = useState<number>(timeoutSeconds);
  const [authError, setAuthError] = useState<string | null>(null);

  const copy = UI_TEXT[lang];

  // Sync HTML dir and lang attributes for seamless Arabic RTL / English LTR switching
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Sync light/dark theme class on <html> and persist preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('seneb_theme', theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  // Reset idle timer when admin updates sessionTimeoutMinutes
  useEffect(() => {
    setIdleRemaining(timeoutSeconds);
  }, [timeoutSeconds]);

  const resolvedPatientId = useMemo(() => {
    if (store.patients.some((p) => p.patientId === selectedPatientId)) {
      return selectedPatientId;
    }
    return store.patients[0]?.patientId || 'pat_thorne';
  }, [store.patients, selectedPatientId]);

  const activePatient = useMemo(
    () => store.patients.find((p) => p.patientId === resolvedPatientId) || store.patients[0],
    [store.patients, resolvedPatientId]
  );

  // Automatic PDPL / HIPAA session lock timer on inactivity
  useEffect(() => {
    if (isLocked) return;
    const resetTimer = () => setIdleRemaining(timeoutSeconds);
    window.addEventListener('pointerdown', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer, { passive: true });

    const interval = window.setInterval(() => {
      setIdleRemaining((prev) => {
        if (prev <= 1) {
          setIsLocked(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.clearInterval(interval);
    };
  }, [isLocked, timeoutSeconds]);

  const handleAuthAction = async () => {
    setAuthError(null);
    try {
      if (store.user) {
        await signOutUser();
      } else {
        await signInWithGooglePopup();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete authentication.');
    }
  };

  const navItems: { id: string; label: string }[] =
    role === 'doctor'
      ? [
          { id: 'overview', label: copy.navOverview },
          { id: 'prescribe', label: copy.navPrescribe },
          { id: 'schedule', label: copy.navSchedule },
          { id: 'messages', label: copy.navMessages },
          { id: 'audit', label: copy.navAudit },
        ]
      : role === 'pharmacist'
      ? [
          { id: 'queue', label: copy.navVerification },
          { id: 'reconcile', label: copy.navReconcile },
          { id: 'audit', label: copy.navAudit },
        ]
      : role === 'admin'
      ? [
          { id: 'governance', label: copy.navGovernance },
          { id: 'staff', label: copy.navStaff },
          { id: 'policies', label: copy.navPolicies },
          { id: 'audit', label: copy.navAudit },
        ]
      : [
          { id: 'schedule', label: copy.navSchedule },
          { id: 'medications', label: copy.navMedications },
          { id: 'appointments', label: copy.navAppointments },
          { id: 'messages', label: copy.navMessages },
        ];

  const isNavItemActive = (id: string) => {
    if (role === 'doctor') return doctorTab === id;
    if (role === 'pharmacist') return pharmacistTab === id;
    if (role === 'admin') return adminTab === id;
    return patientTab === id;
  };

  const handleNavClick = (id: string) => {
    if (role === 'doctor') setDoctorTab(id as DoctorTab);
    else if (role === 'pharmacist') setPharmacistTab(id as PharmacistTab);
    else if (role === 'admin') setAdminTab(id as AdminTab);
    else setPatientTab(id as PatientTab);
  };

  const actorLabel =
    role === 'doctor'
      ? tr(lang, 'Dr. Salma El-Manshawy, MD (Attending)', 'د. سلمى المنشاوي (الطبيب المعالج)')
      : role === 'pharmacist'
      ? tr(lang, 'Dr. Mona Abdelrahman, PharmD (Pharmacist)', 'د. منى عبد الرحمن (الصيدلي الإكلينيكي)')
      : role === 'admin'
      ? tr(lang, 'Eng. Omar Hassan (Hospital Admin)', 'م. عمر حسن (مدير النظام)')
      : `${activePatient?.fullName || tr(lang, 'Patient', 'المريض')} (${copy.rolePatient})`;

  const activeRoleLabel =
    role === 'doctor'
      ? copy.roleDoctor
      : role === 'pharmacist'
      ? copy.rolePharmacist
      : role === 'admin'
      ? copy.roleAdmin
      : copy.rolePatient;

  const activeNavLabel = navItems.find((item) => isNavItemActive(item.id))?.label || navItems[0]?.label || '';

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F1] dark:bg-[#0E1116] egypt-papyrus-glow text-[#1C1917] dark:text-[#F4EFE4] transition-colors duration-200">
      {/* Fixed Top Navigation Bar & Fixed Workspace Menu */}
      <div className="sticky top-0 z-40 shadow-xs">
        <EgyptianFrieze />
        {/* Top Bar: Strict 3-Zone Contract */}
        <header className="bg-white/95 dark:bg-[#161A22]/95 backdrop-blur-md border-b border-[#DFD2B8] dark:border-[#34373D] px-4 sm:px-6 py-2.5 sm:py-3">
          <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                if (role === 'doctor') setDoctorTab('overview');
                else if (role === 'pharmacist') setPharmacistTab('queue');
                else if (role === 'admin') setAdminTab('governance');
                else setPatientTab('schedule');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
            >
              <AnkhSanctuarySeal size={30} className="shrink-0" />
              <span className="font-monumental text-lg font-bold tracking-wide text-[#0E5A58] dark:text-[#4CD4C5] group-hover:text-[#094240] dark:group-hover:text-[#7CE5D8] transition-colors">
                Seneb
              </span>
            </a>

            <nav
              aria-label={tr(lang, 'Primary clinical navigation', 'التنقل السريري الرئيسي')}
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#A9A192]"
            >
              {navItems.map((item) => {
                const isActive = isNavItemActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                      isActive
                        ? 'text-[#0E5A58] dark:text-[#4CD4C5] font-semibold border-[#C5933A] dark:border-[#D4A24C]'
                        : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:border-[#DFD2B8] dark:hover:border-[#4A4E58]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={handleAuthAction}
                className="px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] border border-[#C5933A]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                {store.user ? copy.signOut : copy.signIn}
              </button>
            </div>
          </div>
        </header>

        {/* Fixed Workspace Control Menu (Desktop Full Row + Mobile Compact Strip <=15% Cap) */}
        <div className="bg-[#F6F0E4]/95 dark:bg-[#1C212B]/95 backdrop-blur-md border-b border-[#DFD2B8] dark:border-[#34373D] px-4 sm:px-6 py-2">
          {/* Desktop Fixed Menu Bar */}
          <div className="max-w-[1400px] mx-auto hidden md:flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg shrink-0"
                role="group"
                aria-label={tr(lang, 'Hospital role perspective', 'اختيار الدور الوظيفي')}
              >
                {(
                  [
                    { id: 'doctor', label: copy.roleDoctor },
                    { id: 'pharmacist', label: copy.rolePharmacist },
                    { id: 'patient', label: copy.rolePatient },
                    { id: 'admin', label: copy.roleAdmin },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      role === r.id
                        ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs border border-[#C5933A]/50'
                        : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#57534E] dark:text-[#A9A192] truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
                <span className="truncate">
                  {store.syncStatus === 'live'
                    ? `${copy.liveStatus} (${store.user?.email})`
                    : copy.sandboxStatus}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={
                  theme === 'dark'
                    ? tr(lang, 'Switch to light theme', 'التبديل إلى الوضع النهاري')
                    : tr(lang, 'Switch to dark theme', 'التبديل إلى الوضع الليلي')
                }
                title={
                  theme === 'dark'
                    ? tr(lang, 'Light theme', 'الوضع النهاري')
                    : tr(lang, 'Dark theme', 'الوضع الليلي')
                }
                aria-pressed={theme === 'dark'}
                className="inline-flex items-center justify-center w-8 h-8 text-[#B47B2B] dark:text-[#F6D38D] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
                aria-label={tr(lang, 'Switch language to Arabic', 'التبديل إلى اللغة الإنجليزية')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] hover:bg-[#D8ECE7] dark:hover:bg-[#183C3A] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[#0E5A58] dark:text-[#4CD4C5]" />
                <span>{lang === 'en' ? 'العربية' : 'English'}</span>
              </button>

              {!store.user && (
                <button
                  type="button"
                  onClick={store.resetSandbox}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:bg-[#EAE0CC]/70 dark:hover:bg-[#252B37] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {copy.resetDemo}
                </button>
              )}

              <button
                type="button"
                onClick={() => setMaskPhi((v) => !v)}
                aria-pressed={maskPhi}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  maskPhi
                    ? 'bg-[#1C1917] text-[#FBF8F1] border-[#C5933A] dark:bg-[#C5933A] dark:text-[#101318]'
                    : 'bg-white dark:bg-[#161A22] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#FBF8F1] dark:hover:bg-[#252B37]'
                }`}
              >
                {maskPhi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {maskPhi ? copy.phiMasked : copy.maskPhi}
              </button>

              <button
                type="button"
                onClick={() => setIsLocked(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#B47B2B] dark:text-[#E8C078]" />
                <span>{copy.lockSession}</span>
                <span className="font-mono tabular-nums text-[#78716C] dark:text-[#9C9486]" dir="ltr">
                  {formatTimer(idleRemaining)}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Single-Row Compact Fixed Menu Trigger + Theme + Language */}
          <div className="flex md:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={tr(lang, 'Toggle navigation menu', 'فتح أو إغلاق قائمة التنقل')}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#F4EFE4] bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-md min-w-0"
            >
              {mobileMenuOpen ? (
                <X className="w-3.5 h-3.5 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
              ) : (
                <Menu className="w-3.5 h-3.5 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
              )}
              <span className="truncate">
                {activeRoleLabel} · {activeNavLabel}
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={
                  theme === 'dark'
                    ? tr(lang, 'Switch to light theme', 'التبديل إلى الوضع النهاري')
                    : tr(lang, 'Switch to dark theme', 'التبديل إلى الوضع الليلي')
                }
                aria-pressed={theme === 'dark'}
                className="inline-flex items-center justify-center w-8 h-8 text-[#B47B2B] dark:text-[#F6D38D] bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
                aria-label={tr(lang, 'Switch language to Arabic', 'التبديل إلى اللغة الإنجليزية')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-md whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Expandable Fixed Menu Panel */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-2 pt-2.5 pb-1 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-2.5">
              <div
                className="grid grid-cols-4 gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg"
                role="group"
                aria-label={tr(lang, 'Hospital role perspective mobile', 'اختيار الدور الوظيفي')}
              >
                {(
                  [
                    { id: 'doctor', label: copy.roleDoctor },
                    { id: 'pharmacist', label: copy.rolePharmacist },
                    { id: 'patient', label: copy.rolePatient },
                    { id: 'admin', label: copy.roleAdmin },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRole(r.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`px-2 py-1.5 text-[11px] font-medium rounded-md truncate ${
                      role === r.id
                        ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs border border-[#C5933A]/50'
                        : 'text-[#57534E] dark:text-[#A9A192]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {navItems.map((item) => {
                  const isActive = isNavItemActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        handleNavClick(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                        isActive
                          ? 'bg-[#0E5A58] text-white border-[#C5933A]/60'
                          : 'bg-white dark:bg-[#161A22] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!store.user && (
                  <button
                    type="button"
                    onClick={() => {
                      store.resetSandbox();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#A9A192] bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-md"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {copy.resetDemo}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMaskPhi((v) => !v)}
                  aria-pressed={maskPhi}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border ${
                    maskPhi
                      ? 'bg-[#1C1917] text-[#FBF8F1] border-[#C5933A] dark:bg-[#C5933A] dark:text-[#101318]'
                      : 'bg-white dark:bg-[#161A22] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D]'
                  }`}
                >
                  {maskPhi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {maskPhi ? copy.phiMasked : copy.maskPhi}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsLocked(true);
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-md"
                >
                  <Lock className="w-3.5 h-3.5 text-[#B47B2B] dark:text-[#E8C078]" />
                  <span className="font-mono tabular-nums" dir="ltr">
                    {formatTimer(idleRemaining)}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {authError && (
        <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 pt-4">
          <div className="p-3 bg-red-50 dark:bg-[#2D1517] border border-red-200 dark:border-[#7F1D1D] rounded-lg text-xs text-red-900 dark:text-[#FCA5A5]">
            {authError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#57534E] dark:text-[#A9A192]">
              {tr(lang, 'Loading clinical sanctuary portal…', 'جاري تحميل البوابة الطبية…')}
            </div>
          }
        >
          {role === 'doctor' && (
            <DoctorPortal
              lang={lang}
              activeTab={doctorTab}
              onChangeTab={setDoctorTab}
              patients={store.patients}
              selectedPatientId={resolvedPatientId}
              onSelectPatient={setSelectedPatientId}
              prescriptions={store.prescriptions}
              labResults={store.labResults}
              diagnoses={store.diagnoses}
              labOrders={store.labOrders}
              diagnosticFiles={store.diagnosticFiles}
              appointments={store.appointments}
              messages={store.messages}
              milestones={store.milestones}
              auditLogs={store.auditLogs}
              maskPhi={maskPhi}
              strictBlockContraindicated={store.hospitalPolicy.strictBlockContraindicated}
              onAddPrescription={store.addPrescription}
              onDiscontinuePrescription={store.discontinuePrescription}
              onSyncEhr={store.syncPatientEhr}
              onAddDiagnosis={store.addDiagnosis}
              onUpdateDiagnosisStatus={store.updateDiagnosisStatus}
              onOrderLabTests={store.orderLabTests}
              onAddLabResult={store.addLabResult}
              onUploadDiagnosticFile={store.uploadDiagnosticFile}
              onUpdateAppointment={store.updateAppointmentStatus}
              onSendMessage={store.sendMessage}
              onLogAudit={store.appendAuditLog}
            />
          )}

          {role === 'pharmacist' && (
            <PharmacistPortal
              lang={lang}
              activeTab={pharmacistTab}
              onChangeTab={setPharmacistTab}
              patients={store.patients}
              prescriptions={store.prescriptions}
              labResults={store.labResults}
              auditLogs={store.auditLogs}
              maskPhi={maskPhi}
              onVerifyPrescription={store.verifyPrescription}
              onDiscontinuePrescription={store.discontinuePrescription}
            />
          )}

          {role === 'admin' && (
            <AdminPortal
              lang={lang}
              activeTab={adminTab}
              onChangeTab={setAdminTab}
              patients={store.patients}
              prescriptions={store.prescriptions}
              staffMembers={store.staffMembers}
              hospitalPolicy={store.hospitalPolicy}
              auditLogs={store.auditLogs}
              onAddStaff={store.addStaffMember}
              onToggleStaffStatus={store.toggleStaffStatus}
              onUpdatePolicy={store.updateHospitalPolicy}
            />
          )}

          {role === 'patient' && activePatient && (
            <PatientPortal
              lang={lang}
              activeTab={patientTab}
              onChangeTab={setPatientTab}
              patient={activePatient}
              prescriptions={store.prescriptions.filter(
                (rx) => rx.patientId === activePatient.patientId
              )}
              diagnoses={store.diagnoses.filter(
                (dx) => dx.patientId === activePatient.patientId
              )}
              labResults={store.labResults.filter(
                (l) => l.patientId === activePatient.patientId
              )}
              labOrders={store.labOrders.filter(
                (o) => o.patientId === activePatient.patientId
              )}
              diagnosticFiles={store.diagnosticFiles.filter(
                (f) => f.patientId === activePatient.patientId
              )}
              appointments={store.appointments}
              messages={store.messages.filter(
                (m) => m.patientId === activePatient.patientId
              )}
              milestones={store.milestones.filter(
                (m) => m.patientId === activePatient.patientId
              )}
              doseLogs={store.doseLogs}
              maskPhi={maskPhi}
              onMarkDose={store.markDoseStatus}
              onRescheduleDose={store.updateDoseScheduleTime}
              onAddSelfMedication={store.addPatientReportedMedication}
              onDiscontinueSelfMedication={store.discontinuePrescription}
              onBookAppointment={store.bookAppointment}
              onSendMessage={store.sendMessage}
              onUpdateMilestone={store.updateMilestoneStatus}
            />
          )}
        </Suspense>
      </main>

      <footer className="border-t border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4] dark:bg-[#161A22] px-4 sm:px-6 py-4 mt-8">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#A9A192]">
          <span className="font-medium text-[#44403C] dark:text-[#D5CEC0]">{copy.footerLeft}</span>
          <span>{copy.footerRight}</span>
        </div>
      </footer>

      <HipaaLockOverlay
        lang={lang}
        isLocked={isLocked}
        onUnlock={() => {
          setIsLocked(false);
          setIdleRemaining(timeoutSeconds);
        }}
        actorLabel={actorLabel}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClinicalWorkspace />
    </ErrorBoundary>
  );
}
