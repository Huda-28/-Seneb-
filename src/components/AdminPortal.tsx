import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { tr } from '../clinical/i18n';
import {
  AuditLogEntry,
  HospitalPolicy,
  Language,
  PatientRecord,
  Prescription,
  StaffMember,
} from '../clinical/types';
import { AnkhSanctuarySeal } from './EgyptianMotifs';

export type AdminTab = 'governance' | 'staff' | 'policies' | 'audit';

interface AdminPortalProps {
  lang: Language;
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  patients: PatientRecord[];
  prescriptions: Prescription[];
  staffMembers: StaffMember[];
  hospitalPolicy: HospitalPolicy;
  auditLogs: AuditLogEntry[];
  onAddStaff: (input: {
    fullName: string;
    role: 'doctor' | 'pharmacist' | 'admin';
    department: string;
    licenseNumber: string;
    actorName: string;
  }) => Promise<void>;
  onToggleStaffStatus: (
    staffId: string,
    nextStatus: 'active' | 'suspended',
    actorName: string
  ) => Promise<void>;
  onUpdatePolicy: (
    updates: {
      strictBlockContraindicated: boolean;
      requirePharmacistReview: boolean;
      sessionTimeoutMinutes: number;
      facilityName: string;
    },
    actorName: string
  ) => Promise<void>;
}

export function AdminPortal({
  lang,
  activeTab,
  onChangeTab,
  patients,
  prescriptions,
  staffMembers,
  hospitalPolicy,
  auditLogs,
  onAddStaff,
  onToggleStaffStatus,
  onUpdatePolicy,
}: AdminPortalProps) {
  const adminName =
    lang === 'ar' ? 'م. عمر حسن (مدير النظام)' : 'Eng. Omar Hassan (Hospital Admin)';

  // Add staff form
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<'doctor' | 'pharmacist' | 'admin'>('doctor');
  const [staffDept, setStaffDept] = useState('Cardiology');
  const [staffLicense, setStaffLicense] = useState('');
  const [staffFeedback, setStaffFeedback] = useState<string | null>(null);

  // Policy draft
  const [facilityDraft, setFacilityDraft] = useState(hospitalPolicy.facilityName);
  const [strictBlock, setStrictBlock] = useState(hospitalPolicy.strictBlockContraindicated);
  const [requirePharm, setRequirePharm] = useState(hospitalPolicy.requirePharmacistReview);
  const [timeoutMin, setTimeoutMin] = useState(hospitalPolicy.sessionTimeoutMinutes);
  const [policySaved, setPolicySaved] = useState<string | null>(null);

  const activeRx = prescriptions.filter((r) => r.status === 'active');
  const overrideRx = activeRx.filter((r) => Boolean(r.overrideReason));
  const pendingPharm = activeRx.filter(
    (r) => !r.verificationStatus || r.verificationStatus === 'pending_pharmacist'
  );

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffLicense.trim()) return;
    await onAddStaff({
      fullName: staffName.trim(),
      role: staffRole,
      department: staffDept.trim() || 'General Medicine',
      licenseNumber: staffLicense.trim().toUpperCase(),
      actorName: adminName,
    });
    setStaffFeedback(
      tr(
        lang,
        `Added ${staffName.trim()} to active hospital staff directory.`,
        `تمت إضافة ${staffName.trim()} إلى قائمة الطاقم الطبي المعتمدة.`
      )
    );
    setStaffName('');
    setStaffLicense('');
  };

  const handleSavePolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdatePolicy(
      {
        facilityName: facilityDraft.trim() || hospitalPolicy.facilityName,
        strictBlockContraindicated: strictBlock,
        requirePharmacistReview: requirePharm,
        sessionTimeoutMinutes: timeoutMin,
      },
      adminName
    );
    setPolicySaved(
      tr(
        lang,
        'Hospital safety & Egypt PDPL compliance policies saved.',
        'تم حفظ سياسات الأمان الدوائي وحماية البيانات الطبية بنجاح.'
      )
    );
  };

  return (
    <div className="max-w-[1300px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <section className="egypt-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AnkhSanctuarySeal size={36} className="shrink-0 mt-0.5 hidden sm:block" />
            <div>
              <h1 className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(
                  lang,
                  'Hospital Governance & PDPL Compliance Admin',
                  'لوحة إدارة المستشفى وحوكمة الأمان الدوائي (PDPL / GAHAR)'
                )}
              </h1>
              <p className="text-sm text-[#57534E] dark:text-[#A9A192] mt-0.5">
                {hospitalPolicy.facilityName} · {adminName}
              </p>
            </div>
          </div>
          <div className="text-xs text-[#0E5A58] dark:text-[#4CD4C5] font-semibold inline-flex items-center gap-1.5 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-lg px-3 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {tr(
                lang,
                'Egypt Law 151/2020 (PDPL) & UHIA Bridge Active',
                'متوافق مع قانون حماية البيانات ١٥١/٢٠٢٠ والتأمين الصحي الشامل'
              )}
            </span>
          </div>
        </div>

        {/* Mobile sub-tabs */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg overflow-x-auto" role="tablist">
          {(
            [
              { id: 'governance', label: tr(lang, 'Governance', 'الحوكمة') },
              { id: 'staff', label: tr(lang, 'Staff & Roles', 'الطاقم والصلاحيات') },
              { id: 'policies', label: tr(lang, 'Safety Rules', 'قواعد الأمان') },
              { id: 'audit', label: tr(lang, 'Audit Log', 'سجل التدقيق') },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => onChangeTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                activeTab === t.id ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs' : 'text-[#57534E] dark:text-[#A9A192]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* TAB 1: GOVERNANCE KPI & OVERRIDE OVERVIEW */}
      {activeTab === 'governance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="egypt-card p-4">
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Registered Patients', 'المرضى المسجلون')}
              </div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#1C1917] dark:text-[#F4EFE4]">
                {patients.length}
              </div>
            </div>
            <div className="egypt-card p-4">
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Active Staff Licenses', 'التراخيص الطبية النشطة')}
              </div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]">
                {staffMembers.filter((s) => s.status === 'active').length} / {staffMembers.length}
              </div>
            </div>
            <div className="egypt-card p-4">
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Pending Pharmacist Checks', 'بانتظار مراجعة الصيدلي')}
              </div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#B45309] dark:text-[#FCD34D]">
                {pendingPharm.length}
              </div>
            </div>
            <div className="egypt-card p-4">
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Safety Overrides Logged', 'حالات تجاوز التنبيهات')}
              </div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#B91C1C] dark:text-[#FCA5A5]">
                {overrideRx.length}
              </div>
            </div>
          </div>

          <section className="egypt-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(
                lang,
                'Physician Interaction Override Log (GAHAR Review)',
                'سجل تجاوزات التنبيهات الدوائية (مراجعة الجودة الطبية GAHAR)'
              )}
            </h2>
            {overrideRx.length === 0 ? (
              <p className="text-sm text-[#57534E] dark:text-[#A9A192]">
                {tr(
                  lang,
                  'Zero interaction overrides recorded across active prescriptions.',
                  'لا توجد حالات تجاوز لتنبيهات التفاعلات الدوائية في الوصفات النشطة حالياً.'
                )}
              </p>
            ) : (
              <div className="divide-y divide-[#DFD2B8] dark:divide-[#34373D]">
                {overrideRx.map((rx) => (
                  <div key={rx.prescriptionId} className="py-3 text-sm space-y-1">
                    <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {rx.drugName} ({rx.genericName}) — {rx.prescribedBy}
                    </div>
                    <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{rx.overrideReason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="egypt-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, 'Recent Governance & Safety Activity', 'أحدث نشاطات الحوكمة والأمان السريري')}
              </h2>
              <button
                type="button"
                onClick={() => onChangeTab('audit')}
                className="text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] hover:underline whitespace-nowrap"
              >
                {tr(lang, 'Open Full Audit Log', 'عرض السجل الكامل')}
              </button>
            </div>
            <div className="divide-y divide-[#DFD2B8] dark:divide-[#34373D]">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.logId} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{log.actorName}</span>
                    <span aria-hidden="true" className="mx-1.5 text-[#C5933A]">·</span>
                    <span className="font-mono text-[#0E5A58] dark:text-[#4CD4C5]">{log.action}</span>
                    <p className="text-[#57534E] dark:text-[#A9A192] truncate mt-0.5">{log.summary}</p>
                  </div>
                  <span className="font-mono tabular-nums text-[#78716C] dark:text-[#9C9486] shrink-0" dir="ltr">
                    {log.timestampLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: STAFF & ROLE PERMISSIONS */}
      {activeTab === 'staff' && (
        <section className="egypt-card p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(
                lang,
                'Egyptian Medical Syndicate Staff & Access Control',
                'إدارة الطاقم الطبي وتراخيص النقابة وصلاحيات الوصول'
              )}
            </h2>
          </div>

          <form
            onSubmit={handleAddStaff}
            className="grid grid-cols-1 md:grid-cols-[1.3fr_150px_1fr_150px_auto] gap-3 items-end p-4 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg"
          >
            <div>
              <label htmlFor="staff-name" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(lang, 'Full Name', 'الاسم الكامل')}
              </label>
              <input
                id="staff-name"
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder={tr(lang, 'e.g. Dr. Hoda Nabil', 'مثال: د. هدى نبيل')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              />
            </div>
            <div>
              <label htmlFor="staff-role" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(lang, 'Role', 'الدور')}
              </label>
              <select
                id="staff-role"
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as 'doctor' | 'pharmacist' | 'admin')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              >
                <option value="doctor">{tr(lang, 'Doctor', 'طبيب')}</option>
                <option value="pharmacist">{tr(lang, 'Clinical Pharmacist', 'صيدلي إكلينيكي')}</option>
                <option value="admin">{tr(lang, 'Hospital Admin', 'مدير نظام')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="staff-dept" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(lang, 'Department', 'القسم')}
              </label>
              <input
                id="staff-dept"
                type="text"
                value={staffDept}
                onChange={(e) => setStaffDept(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              />
            </div>
            <div>
              <label htmlFor="staff-license" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(lang, 'Syndicate License', 'رقم القيد بالنقابة')}
              </label>
              <input
                id="staff-license"
                type="text"
                value={staffLicense}
                onChange={(e) => setStaffLicense(e.target.value)}
                placeholder="EMS-60412"
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              {tr(lang, 'Add Staff', 'إضافة عضو')}
            </button>
          </form>

          {staffFeedback && (
            <p role="status" className="text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
              {staffFeedback}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/70 dark:bg-[#1E232D]/80 text-xs font-medium text-[#57534E] dark:text-[#A9A192]">
                  <th className="py-2.5 px-3 text-start">{tr(lang, 'Staff Member', 'العضو')}</th>
                  <th className="py-2.5 px-3 text-start">{tr(lang, 'Role', 'الدور')}</th>
                  <th className="py-2.5 px-3 text-start">{tr(lang, 'Department', 'القسم')}</th>
                  <th className="py-2.5 px-3 text-start">{tr(lang, 'License', 'الترخيص')}</th>
                  <th className="py-2.5 px-3 text-start">{tr(lang, 'Status', 'الحالة')}</th>
                  <th className="py-2.5 px-3 text-end">{tr(lang, 'Action', 'إجراء')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD2B8] dark:divide-[#34373D] text-sm">
                {staffMembers.map((member) => (
                  <tr key={member.staffId} className="hover:bg-[#FBF8F1] dark:hover:bg-[#222834]">
                    <td className="py-3 px-3 font-medium text-[#1C1917] dark:text-[#F4EFE4]">{member.fullName}</td>
                    <td className="py-3 px-3 text-[#44403C] dark:text-[#D5CEC0] capitalize">{member.role}</td>
                    <td className="py-3 px-3 text-[#57534E] dark:text-[#A9A192]">{member.department}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-[#44403C] dark:text-[#D5CEC0]">
                      {member.licenseNumber}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium">
                      {member.status === 'active' ? (
                        <span className="text-[#15803D] dark:text-[#6EE7B7]">{tr(lang, 'Active', 'نشط')}</span>
                      ) : (
                        <span className="text-[#B91C1C] dark:text-[#FCA5A5]">{tr(lang, 'Suspended', 'موقوف')}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-end">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleStaffStatus(
                            member.staffId,
                            member.status === 'active' ? 'suspended' : 'active',
                            adminName
                          )
                        }
                        className="px-3 py-1 text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] border border-[#DFD2B8] dark:border-[#34373D] rounded-md whitespace-nowrap"
                      >
                        {member.status === 'active'
                          ? tr(lang, 'Suspend Access', 'إيقاف الصلاحية')
                          : tr(lang, 'Restore Access', 'تفعيل الصلاحية')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: HOSPITAL SAFETY & PDPL POLICIES */}
      {activeTab === 'policies' && (
        <section className="egypt-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(
                lang,
                'Hospital Safety Engine & Egypt PDPL Governance Rules',
                'سياسات الأمان الدوائي وقواعد الخصوصية الطبية بالمستشفى'
              )}
            </h2>
          </div>

          <form onSubmit={handleSavePolicies} className="space-y-4 max-w-2xl">
            <div>
              <label htmlFor="facility-name" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(lang, 'Hospital Facility Name', 'اسم المنشأة الطبية')}
              </label>
              <input
                id="facility-name"
                type="text"
                value={facilityDraft}
                onChange={(e) => setFacilityDraft(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={strictBlock}
                onChange={(e) => setStrictBlock(e.target.checked)}
                className="mt-1 rounded border-[#DFD2B8] dark:border-[#34373D] text-[#0E5A58] dark:text-[#4CD4C5] focus:ring-[#0E5A58]"
              />
              <div>
                <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(
                    lang,
                    'Strict Contraindication Hard-Block (Zero Override)',
                    'حظر صرف الأدوية المتعارضة قطعياً (منع التجاوز)'
                  )}
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Prevents physicians from overriding Contraindicated orders (duplicate therapy, severe hemorrhage, or allergy conflict).',
                    'يمنع الأطباء من تجاوز التنبيهات الحرجة (تكرار الدواء، النزيف الشديد، أو الحساسية الموثقة).'
                  )}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={requirePharm}
                onChange={(e) => setRequirePharm(e.target.checked)}
                className="mt-1 rounded border-[#DFD2B8] dark:border-[#34373D] text-[#0E5A58] dark:text-[#4CD4C5] focus:ring-[#0E5A58]"
              />
              <div>
                <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(
                    lang,
                    'Require Clinical Pharmacist Double-Check (GAHAR Standard)',
                    'إلزام اعتماد الصيدلي الإكلينيكي قبل الصرف (معيار GAHAR)'
                  )}
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Routes all newly prescribed inpatient and external EHR orders through the Clinical Pharmacist verification queue.',
                    'يوجه كافة الوصفات الجديدة والسجلات المتزامنة تلقائياً إلى قائمة مراجعة الصيدلي الإكلينيكي.'
                  )}
                </p>
              </div>
            </label>

            <div>
              <label htmlFor="session-timeout" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                {tr(
                  lang,
                  'Automatic Privacy Screen Lock Timeout (Minutes)',
                  'مدة القفل التلقائي للشاشة لحماية البيانات (بالدقائق)'
                )}
              </label>
              <select
                id="session-timeout"
                value={timeoutMin}
                onChange={(e) => setTimeoutMin(Number(e.target.value))}
                className="w-48 px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
              >
                <option value={5}>5 {tr(lang, 'minutes', 'دقائق')}</option>
                <option value={10}>10 {tr(lang, 'minutes', 'دقائق')}</option>
                <option value={15}>15 {tr(lang, 'minutes', 'دقائق')}</option>
                <option value={30}>30 {tr(lang, 'minutes', 'دقيقة')}</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg whitespace-nowrap"
            >
              {tr(lang, 'Save Governance Policy', 'حفظ سياسة المنظومة')}
            </button>

            {policySaved && (
              <div role="status" className="flex items-center gap-2 text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
                <CheckCircle2 className="w-4 h-4" />
                <span>{policySaved}</span>
              </div>
            )}
          </form>
        </section>
      )}

      {/* TAB 4: AUDIT LOG */}
      {activeTab === 'audit' && (
        <section className="egypt-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/60 dark:bg-[#1E232D]/80 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(lang, 'Immutable System-Wide Audit Trail', 'سجل التدقيق الشامل غير القابل للتعديل')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4] dark:bg-[#1E232D] text-xs font-medium text-[#57534E] dark:text-[#A9A192]">
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Time', 'الوقت')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Actor', 'المستخدم')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Action', 'الإجراء')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Summary', 'الملخص')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD2B8] dark:divide-[#34373D] text-xs">
                {auditLogs.map((log) => (
                  <tr key={log.logId} className="hover:bg-[#FBF8F1] dark:hover:bg-[#222834]">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#57534E] dark:text-[#A9A192] whitespace-nowrap">
                      {log.timestampLabel}
                    </td>
                    <td className="py-2.5 px-4 text-[#1C1917] dark:text-[#F4EFE4] whitespace-nowrap">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#0E5A58] dark:text-[#4CD4C5] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-[#44403C] dark:text-[#D5CEC0]">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
