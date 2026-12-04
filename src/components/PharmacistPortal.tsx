import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { getDrugClassLocalized, getDrugNameLocalized, tr } from '../clinical/i18n';
import { evaluatePrescriptionSafety } from '../clinical/pharmacology';
import {
  AuditLogEntry,
  LabResult,
  Language,
  PatientRecord,
  Prescription,
  VerificationStatus,
} from '../clinical/types';
import { AnkhSanctuarySeal } from './EgyptianMotifs';

export type PharmacistTab = 'queue' | 'reconcile' | 'audit';

interface PharmacistPortalProps {
  lang: Language;
  activeTab: PharmacistTab;
  onChangeTab: (tab: PharmacistTab) => void;
  patients: PatientRecord[];
  prescriptions: Prescription[];
  labResults: LabResult[];
  auditLogs: AuditLogEntry[];
  maskPhi: boolean;
  onVerifyPrescription: (
    prescriptionId: string,
    verificationStatus: VerificationStatus,
    pharmacistName: string,
    pharmacistNote: string
  ) => Promise<void>;
  onDiscontinuePrescription: (
    prescriptionId: string,
    actorName: string,
    actorRole: 'doctor' | 'pharmacist'
  ) => Promise<void>;
}

export function PharmacistPortal({
  lang,
  activeTab,
  onChangeTab,
  patients,
  prescriptions,
  labResults,
  auditLogs,
  maskPhi,
  onVerifyPrescription,
  onDiscontinuePrescription,
}: PharmacistPortalProps) {
  const pharmacistName =
    lang === 'ar' ? 'د. منى عبد الرحمن (صيدلي إكلينيكي)' : 'Dr. Mona Abdelrahman, PharmD';
  const [filterMode, setFilterMode] = useState<'pending' | 'all' | 'held'>('pending');
  const [notesByRx, setNotesByRx] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeRx = useMemo(
    () => prescriptions.filter((rx) => rx.status === 'active'),
    [prescriptions]
  );

  const pendingCount = activeRx.filter(
    (rx) => !rx.verificationStatus || rx.verificationStatus === 'pending_pharmacist'
  ).length;
  const heldCount = activeRx.filter(
    (rx) => rx.verificationStatus === 'held_by_pharmacist'
  ).length;

  const filteredQueue = useMemo(() => {
    if (filterMode === 'pending') {
      return activeRx.filter(
        (rx) => !rx.verificationStatus || rx.verificationStatus === 'pending_pharmacist'
      );
    }
    if (filterMode === 'held') {
      return activeRx.filter((rx) => rx.verificationStatus === 'held_by_pharmacist');
    }
    return activeRx;
  }, [activeRx, filterMode]);

  const ehrSyncedRx = useMemo(
    () => activeRx.filter((rx) => rx.source === 'ehr_sync'),
    [activeRx]
  );

  const handleAction = async (
    rx: Prescription,
    nextStatus: VerificationStatus
  ) => {
    const note =
      notesByRx[rx.prescriptionId] ||
      (nextStatus === 'approved'
        ? tr(lang, 'Verified safe for dispensing per GAHAR protocol.', 'تمت المراجعة والاعتماد وفق معايير GAHAR.')
        : tr(lang, 'Held pending physician clarification.', 'موقوف لحين مراجعة الطبيب المعالج.'));
    await onVerifyPrescription(rx.prescriptionId, nextStatus, pharmacistName, note);
    setFeedback(
      nextStatus === 'approved'
        ? tr(lang, `Approved ${rx.drugName} for dispensing.`, `تم اعتماد صرف ${rx.drugName}.`)
        : tr(lang, `Held ${rx.drugName} and flagged to prescribing physician.`, `تم تعليق ${rx.drugName} وإخطار الطبيب.`)
    );
  };

  return (
    <div className="max-w-[1300px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Summary */}
      <section className="egypt-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AnkhSanctuarySeal size={36} className="shrink-0 mt-0.5 hidden sm:block" />
            <div>
              <h1 className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(
                  lang,
                  'Clinical Pharmacy Verification Console (GAHAR MMU)',
                  'منصة المراجعة الدوائية للصيدلي الإكلينيكي (معايير GAHAR)'
                )}
              </h1>
              <p className="text-sm text-[#57534E] dark:text-[#A9A192] mt-0.5">
                {pharmacistName} ·{' '}
                {tr(
                  lang,
                  'Double-check physician orders, interaction overrides, and UHIA external pharmacy feeds before dispensing.',
                  'مراجعة مزدوجة للوصفات الطبية، وتجاوزات التفاعلات الدوائية، وسجلات التأمين الصحي الشامل قبل الصرف.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm shrink-0 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg px-4 py-2.5">
            <div>
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Pending Review', 'بانتظار المراجعة')}
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-[#B45309] dark:text-[#FCD34D]">
                {pendingCount}
              </div>
            </div>
            <div className="w-px h-8 bg-[#DFD2B8] dark:bg-[#34373D]" />
            <div>
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Held Orders', 'وصفات موقوفة')}
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-[#B91C1C] dark:text-[#FCA5A5]">
                {heldCount}
              </div>
            </div>
            <div className="w-px h-8 bg-[#DFD2B8] dark:bg-[#34373D]" />
            <div>
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Active Orders', 'إجمالي النشطة')}
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]">
                {activeRx.length}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile sub-tabs */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg overflow-x-auto" role="tablist">
          {(
            [
              { id: 'queue', label: tr(lang, 'Rx Queue', 'مراجعة الوصفات') },
              { id: 'reconcile', label: tr(lang, 'EHR Review', 'مطابقة السجلات') },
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

        {feedback && (
          <div
            role="status"
            className="p-3 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 rounded-lg flex items-center gap-2 text-sm text-[#094240] dark:text-[#7CE5D8]"
          >
            <ClipboardCheck className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </section>

      {/* TAB 1: VERIFICATION QUEUE */}
      {activeTab === 'queue' && (
        <section className="egypt-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(lang, 'Medication Verification Queue', 'قائمة فحص واعتماد الوصفات الدوائية')}
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
              {(
                [
                  { id: 'pending', label: tr(lang, `Pending (${pendingCount})`, `قيد الانتظار (${pendingCount})`) },
                  { id: 'held', label: tr(lang, `Held (${heldCount})`, `موقوفة (${heldCount})`) },
                  { id: 'all', label: tr(lang, 'All Active', 'جميع النشطة') },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filterMode === f.id
                      ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs border border-[#C5933A]/40'
                      : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="p-6 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg text-center space-y-1">
              <ShieldCheck className="w-6 h-6 text-[#0E5A58] dark:text-[#4CD4C5] mx-auto" />
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, 'No prescriptions in this verification queue.', 'لا توجد وصفات طبية في هذه القائمة حالياً.')}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQueue.map((rx) => {
                const patient = patients.find((p) => p.patientId === rx.patientId);
                if (!patient) return null;
                const pLabs = labResults.filter((l) => l.patientId === patient.patientId);
                const otherRx = activeRx.filter(
                  (o) => o.patientId === patient.patientId && o.prescriptionId !== rx.prescriptionId
                );
                const check = evaluatePrescriptionSafety(
                  { drugId: rx.drugId, doseMg: rx.doseMg, frequencyPerDay: rx.frequencyPerDay },
                  otherRx,
                  patient,
                  pLabs
                );
                const localized = getDrugNameLocalized(rx.drugId, rx.drugName, rx.genericName, lang);
                const classLabel = getDrugClassLocalized(rx.drugId, rx.drugClass, lang);
                const noteDraft = notesByRx[rx.prescriptionId] ?? rx.pharmacistNote ?? '';
                const vStatus = rx.verificationStatus || 'pending_pharmacist';

                return (
                  <div
                    key={rx.prescriptionId}
                    className="p-4 border border-[#DFD2B8] dark:border-[#34373D] rounded-xl space-y-3 bg-[#FBF8F1]/60 dark:bg-[#1A1F28]/80"
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                            {localized.brand} ({localized.generic})
                          </span>
                          <span className="text-xs font-mono tabular-nums text-[#44403C] dark:text-[#D5CEC0]">
                            {rx.doseMg} {rx.unit} · {rx.frequencyPerDay}x/day ({rx.scheduledTimes.join(', ')})
                          </span>
                        </div>
                        <div className="text-xs text-[#57534E] dark:text-[#A9A192] mt-0.5">
                          {tr(lang, 'Patient', 'المريض')}:{' '}
                          <span className="font-medium text-[#1C1917] dark:text-[#F4EFE4]">{patient.fullName}</span> (
                          <span className="font-mono tabular-nums">
                            {maskPhi ? `EGY-MRN-•••${patient.mrn.slice(-3)}` : patient.mrn}
                          </span>
                          ) · {classLabel} · {tr(lang, 'Ordered by', 'بواسطة')} {rx.prescribedBy}
                        </div>
                      </div>

                      <div className="text-xs font-semibold shrink-0">
                        {vStatus === 'approved' && (
                          <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#6EE7B7]">
                            <CheckCircle2 className="w-4 h-4" />
                            {tr(lang, 'Approved for Dispensing', 'معتمد للصرف')}
                          </span>
                        )}
                        {vStatus === 'pending_pharmacist' && (
                          <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D]">
                            <AlertTriangle className="w-4 h-4" />
                            {tr(lang, 'Pending Pharmacist Review', 'بانتظار مراجعة الصيدلي')}
                          </span>
                        )}
                        {vStatus === 'held_by_pharmacist' && (
                          <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5]">
                            <PauseCircle className="w-4 h-4" />
                            {tr(lang, 'Held by Pharmacist', 'موقوف بواسطة الصيدلي')}
                          </span>
                        )}
                      </div>
                    </div>

                    {rx.overrideReason && (
                      <div className="p-3 bg-[#FEF2F2] dark:bg-[#2D1517] border border-[#FCA5A5] dark:border-[#7F1D1D] rounded-lg text-xs text-[#7F1D1D] dark:text-[#FCA5A5]">
                        <span className="font-semibold">
                          {tr(lang, 'Physician Safety Override:', 'مبرر الطبيب لتجاوز التنبيه:')}
                        </span>{' '}
                        {rx.overrideReason}
                      </div>
                    )}

                    {check.alerts.length > 0 && (
                      <div className="p-3 bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] rounded-lg space-y-1 text-xs text-[#78350F] dark:text-[#FCD34D]">
                        {check.alerts.map((a) => (
                          <div key={a.id} className="flex items-start gap-1.5">
                            <ShieldAlert className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5" />
                            <span>
                              <strong>{a.title}:</strong> {a.recommendation}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        aria-label={`Pharmacist counseling note for ${rx.drugName}`}
                        value={noteDraft}
                        onChange={(e) =>
                          setNotesByRx((prev) => ({
                            ...prev,
                            [rx.prescriptionId]: e.target.value,
                          }))
                        }
                        placeholder={tr(
                          lang,
                          'Add clinical pharmacist verification or patient counseling note...',
                          'أضف ملاحظة الصيدلي الإكلينيكي أو إرشادات الجرعة للمريض...'
                        )}
                        className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAction(rx, 'approved')}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                        >
                          {tr(lang, 'Approve Dispensing', 'اعتماد الصرف')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(rx, 'held_by_pharmacist')}
                          className="px-3 py-1.5 text-xs font-medium text-[#78350F] dark:text-[#FCD34D] bg-[#FFFBEB] dark:bg-[#2A2110] hover:bg-[#FEF3C7] dark:hover:bg-[#3B2E16] border border-[#E6C588] dark:border-[#78541E] rounded-lg transition-colors whitespace-nowrap"
                        >
                          {tr(lang, 'Hold Order', 'تعليق الوصفة')}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onDiscontinuePrescription(rx.prescriptionId, pharmacistName, 'pharmacist')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-white dark:bg-[#161A22] hover:bg-[#FEF2F2] dark:hover:bg-[#3B191C] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {tr(lang, 'Discontinue', 'إلغاء')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: EXTERNAL EHR PHARMACY RECONCILIATION */}
      {activeTab === 'reconcile' && (
        <section className="egypt-card p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(
                lang,
                'UHIA & External EHR Pharmacy Reconciliation',
                'مطابقة الوصفات الواردة من التأمين الصحي الشامل والعيادات الخارجية'
              )}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(
                lang,
                'Medications imported via FHIR R4 / HL7 bridges awaiting clinical pharmacist reconciliation.',
                'الأدوية المسحوبة عبر ربط السجلات الطبية FHIR R4 / HL7 للمطابقة الدوائية.'
              )}
            </p>
          </div>

          <div className="divide-y divide-[#DFD2B8] dark:divide-[#34373D]">
            {ehrSyncedRx.map((rx) => {
              const patient = patients.find((p) => p.patientId === rx.patientId);
              const localized = getDrugNameLocalized(rx.drugId, rx.drugName, rx.genericName, lang);
              return (
                <div
                  key={rx.prescriptionId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {localized.brand} ({localized.generic}) ·{' '}
                      <span className="font-mono tabular-nums">
                        {rx.doseMg} {rx.unit}
                      </span>
                    </div>
                    <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                      {patient?.fullName} · {rx.prescribedBy} · {rx.instructions}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAction(rx, 'approved')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg whitespace-nowrap"
                    >
                      {tr(lang, 'Reconcile & Approve', 'مطابقة واعتماد')}
                    </button>
                  </div>
                </div>
              );
            })}
            {ehrSyncedRx.length === 0 && (
              <p className="py-6 text-sm text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'All external EHR medications have been reconciled.', 'جميع الأدوية الخارجية مطابقة حالياً.')}
              </p>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: AUDIT LOG */}
      {activeTab === 'audit' && (
        <section className="egypt-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/60 dark:bg-[#1E232D]/80 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(lang, 'Medication Safety & Dispensing Audit Trail', 'سجل التدقيق الدوائي وصرف العلاجات')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4] dark:bg-[#1E232D] text-xs font-medium text-[#57534E] dark:text-[#A9A192]">
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Time', 'الوقت')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Actor', 'المستخدم')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Action', 'الإجراء')}</th>
                  <th className="py-2.5 px-4 text-start">{tr(lang, 'Details', 'التفاصيل')}</th>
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
