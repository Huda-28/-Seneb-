import { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { getDrugNameLocalized, tr } from '../clinical/i18n';
import {
  ClinicalAlert,
  DiagnosisRecord,
  DiagnosticFileRecord,
  LabOrder,
  LabResult,
  Language,
  PatientRecord,
  Prescription,
  RecoveryMilestone,
} from '../clinical/types';
import { AnkhSanctuarySeal, EgyptianFrieze } from './EgyptianMotifs';

interface CaseReportModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  patient: PatientRecord;
  diagnoses: DiagnosisRecord[];
  prescriptions: Prescription[];
  labResults: LabResult[];
  labOrders: LabOrder[];
  diagnosticFiles: DiagnosticFileRecord[];
  milestones: RecoveryMilestone[];
  alerts: ClinicalAlert[];
  maskPhi: boolean;
  onLogExport: (format: 'print' | 'txt' | 'copy') => void;
}

export function CaseReportModal({
  lang,
  isOpen,
  onClose,
  patient,
  diagnoses,
  prescriptions,
  labResults,
  labOrders,
  diagnosticFiles,
  milestones,
  alerts,
  maskPhi,
  onLogExport,
}: CaseReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const activeRx = prescriptions.filter((r) => r.status === 'active');
  const maskedMrn = maskPhi ? `••••${patient.mrn.slice(-3)}` : patient.mrn;
  const maskedNid =
    patient.nationalId && maskPhi
      ? `••••${patient.nationalId.slice(-4)}`
      : patient.nationalId || 'N/A';

  const buildPlainTextReport = () => {
    const lines: string[] = [
      '============================================================',
      '𓋹 SENEB MEDICAL CENTER — COMPREHENSIVE CASE REPORT',
      `Generated: ${new Date().toLocaleString()} | PDPL Law 151/2020 & GAHAR`,
      '============================================================',
      `Patient: ${patient.fullName} | MRN: ${maskedMrn} | National ID: ${maskedNid}`,
      `DOB: ${patient.dob} | Blood Type: ${patient.bloodType} | Dept: ${patient.department}`,
      `Attending: ${patient.attendingDoctorName}`,
      `Allergies: ${patient.allergies.length ? patient.allergies.join(', ') : 'NKDA'}`,
      `Conditions: ${patient.conditions.join(', ')}`,
      '',
      '--- PHYSICIAN DIAGNOSES ---',
      ...diagnoses.map(
        (d) =>
          `• [${d.status.toUpperCase()} / ${d.severity}] ${d.conditionName}${
            d.icdCode ? ` (ICD: ${d.icdCode})` : ''
          } — ${d.clinicalNotes} (${d.diagnosedBy})`
      ),
      '',
      '--- ACTIVE MEDICATION REGIMEN ---',
      ...activeRx.map(
        (rx) =>
          `• ${rx.drugName} (${rx.genericName}) — ${rx.doseMg}${rx.unit} @ ${rx.scheduledTimes.join(
            ', '
          )} | Source: ${rx.source || 'hospital'} | Pharmacist: ${rx.verificationStatus || 'pending'}`
      ),
      '',
      '--- AUTOMATED INTERACTION & SAFETY ALERTS ---',
      ...(alerts.length
        ? alerts.map((a) => `• [${a.severity.toUpperCase()}] ${a.title} -> ${a.recommendation}`)
        : ['• No active drug-drug, allergy, or renal threshold conflicts detected.']),
      '',
      '--- LABORATORY RESULTS & PENDING ORDERS ---',
      ...labResults.map(
        (l) => `• ${l.testName} (${l.code}): ${l.value} ${l.unit} [Ref: ${l.referenceRange}] — ${l.flag.toUpperCase()}`
      ),
      ...labOrders
        .filter((o) => o.status === 'pending')
        .map((o) => `• [PENDING ORDER] ${o.testName} (${o.testCode}) — ${o.priority.toUpperCase()}`),
      '',
      '--- RADIOLOGY & AI-INDEXED DIAGNOSTIC FILES ---',
      ...diagnosticFiles.map(
        (f) => `• ${f.modality}: ${f.title} (${f.fileName}) [${f.aiReadyTag}] — ${f.findingsSummary}`
      ),
      '',
      '--- CASE PROGRESSION & RECOVERY MILESTONES ---',
      ...milestones.map(
        (m) => `• ${m.title}: ${m.progressPct}% (${m.status}) — ${m.targetMetric} | Note: ${m.patientNote || 'None'}`
      ),
      '============================================================',
    ];
    return lines.join('\n');
  };

  const handleDownloadTxt = () => {
    const content = buildPlainTextReport();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seneb-case-report-${patient.mrn.toLowerCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onLogExport('txt');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextReport());
      setCopied(true);
      onLogExport('copy');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handlePrint = () => {
    onLogExport('print');
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr(lang, 'Comprehensive Medical Case Report', 'تقرير الحالة الطبية الشامل')}
      className="fixed inset-0 z-50 bg-[#14171D]/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#FBF8F1] dark:bg-[#0E1116] border border-[#C5933A] dark:border-[#D4A24C] rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <EgyptianFrieze className="print:hidden" />
        {/* Report Modal Header */}
        <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] flex flex-wrap items-center justify-between gap-3 bg-[#F6F0E4] dark:bg-[#1E232D]">
          <div className="flex items-center gap-3">
            <AnkhSanctuarySeal size={34} className="shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, 'One-Click Clinical Case Report', 'تقرير الحالة الطبية الشامل بضغطة زر')}
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {patient.fullName} ·{' '}
                <span dir="ltr" className="font-mono">
                  {maskedMrn}
                </span>{' '}
                · {tr(lang, 'PDPL Law 151/2020 & GAHAR Verified', 'متوافق مع قانون ١٥١/٢٠٢٠ ومعايير GAHAR')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              {tr(lang, 'Print / Save PDF', 'طباعة / حفظ PDF')}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F4EFE4] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#222834] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {tr(lang, 'Download (.txt)', 'تحميل ملف التقرير')}
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F4EFE4] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#222834] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#6EE7B7]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? tr(lang, 'Copied', 'تم النسخ') : tr(lang, 'Copy Summary', 'نسخ الملخص')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr(lang, 'Close report modal', 'إغلاق التقرير')}
              className="p-1.5 text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-[#1C1917] dark:text-[#F4EFE4] bg-white dark:bg-[#161A22]">
          {/* Patient Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg text-xs">
            <div>
              <div className="text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'Patient Name', 'اسم المريض')}</div>
              <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4] mt-0.5">{patient.fullName}</div>
            </div>
            <div>
              <div className="text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'MRN / National ID', 'الرقم الطبي / القومي')}</div>
              <div className="font-mono tabular-nums text-[#1C1917] dark:text-[#F4EFE4] mt-0.5" dir="ltr">
                {maskedMrn} · {maskedNid}
              </div>
            </div>
            <div>
              <div className="text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'Department & Attending', 'القسم والطبيب المعالج')}</div>
              <div className="font-medium text-[#1C1917] dark:text-[#F4EFE4] mt-0.5">{patient.attendingDoctorName}</div>
            </div>
            <div>
              <div className="text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'Documented Allergies', 'الحساسية الدوائية')}</div>
              <div className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5] mt-0.5">
                {patient.allergies.length > 0
                  ? patient.allergies.join(', ')
                  : tr(lang, 'None', 'لا يوجد')}
              </div>
            </div>
          </div>

          {/* 1. Diagnoses */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
              {tr(lang, '1. Physician Diagnoses', '١. التشخيصات الطبية المعتمدة')}
            </h3>
            {diagnoses.length === 0 ? (
              <p className="text-xs text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'No formal diagnoses logged.', 'لا توجد تشخيصات مسجلة.')}</p>
            ) : (
              <div className="divide-y divide-[#DFD2B8] dark:divide-[#34373D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
                {diagnoses.map((d) => (
                  <div key={d.diagnosisId} className="p-3 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                        {d.conditionName}{' '}
                        {d.icdCode && (
                          <span className="text-xs font-mono text-[#0E5A58] dark:text-[#4CD4C5]" dir="ltr">
                            [{d.icdCode}]
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-mono text-[#57534E] dark:text-[#A9A192]">
                        {d.status.toUpperCase()} · {d.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">{d.clinicalNotes}</p>
                    <p className="text-[11px] text-[#78716C] dark:text-[#9C9486]">
                      {d.diagnosedBy} · {d.recordedAtLabel}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Medications & Alerts */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
              {tr(lang, '2. Active Medications & Interaction Audit', '٢. الأدوية النشطة وفحص التفاعلات')}
            </h3>
            <div className="border border-[#DFD2B8] dark:border-[#34373D] rounded-lg overflow-hidden">
              <table className="w-full text-start border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F0E4] dark:bg-[#1E232D] border-b border-[#DFD2B8] dark:border-[#34373D] text-[#57534E] dark:text-[#A9A192]">
                    <th className="py-2 px-3 text-start">{tr(lang, 'Medication', 'الدواء')}</th>
                    <th className="py-2 px-3 text-start">{tr(lang, 'Dose & Times', 'الجرعة والمواعيد')}</th>
                    <th className="py-2 px-3 text-start">{tr(lang, 'Origin', 'المصدر')}</th>
                    <th className="py-2 px-3 text-start">{tr(lang, 'Pharmacist Review', 'اعتماد الصيدلي')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD2B8] dark:divide-[#34373D]">
                  {activeRx.map((rx) => {
                    const loc = getDrugNameLocalized(rx.drugId, rx.drugName, rx.genericName, lang);
                    return (
                      <tr key={rx.prescriptionId}>
                        <td className="py-2 px-3 font-medium text-[#1C1917] dark:text-[#F4EFE4]">
                          {loc.brand} ({loc.generic})
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums" dir="ltr">
                          {rx.doseMg} {rx.unit} @ {rx.scheduledTimes.join(', ')}
                        </td>
                        <td className="py-2 px-3 text-[#57534E] dark:text-[#A9A192]">{rx.source || 'hospital'}</td>
                        <td className="py-2 px-3 text-[#44403C] dark:text-[#D5CEC0]">
                          {rx.verificationStatus || 'pending_pharmacist'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {alerts.length > 0 && (
              <div className="p-3 bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] rounded-lg text-xs text-[#78350F] dark:text-[#FCD34D] space-y-1">
                <div className="font-semibold">
                  {tr(lang, 'Active Safety Alerts Requiring Attention:', 'تنبيهات الأمان الدوائي النشطة:')}
                </div>
                {alerts.map((a) => (
                  <p key={a.id}>
                    • [{a.severity.toUpperCase()}] {a.title} — {a.recommendation}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* 3. Labs, Orders & Radiology Files */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
                {tr(lang, '3. Lab Results & Pending Requests', '٣. نتائج التحاليل والطلبات الجارية')}
              </h3>
              <div className="border border-[#DFD2B8] dark:border-[#34373D] rounded-lg divide-y divide-[#DFD2B8] dark:divide-[#34373D] text-xs">
                {labResults.map((l) => (
                  <div key={l.labId} className="p-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-[#1C1917] dark:text-[#F4EFE4]">
                      {l.testName} ({l.code})
                    </span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      {l.value} {l.unit} · {l.flag.toUpperCase()}
                    </span>
                  </div>
                ))}
                {labOrders
                  .filter((o) => o.status === 'pending')
                  .map((o) => (
                    <div key={o.orderId} className="p-2.5 flex items-center justify-between gap-2 bg-[#FFFBEB]/60 dark:bg-[#2A2110]/70">
                      <span className="text-[#1C1917] dark:text-[#F4EFE4]">
                        {tr(lang, 'Pending:', 'مطلوب:')} {o.testName} ({o.testCode})
                      </span>
                      <span className="font-mono text-[#B45309] dark:text-[#FCD34D]">{o.priority.toUpperCase()}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
                {tr(lang, '4. Radiology & Diagnostic Files', '٤. ملفات الأشعة والفحوصات المرفوعة')}
              </h3>
              <div className="border border-[#DFD2B8] dark:border-[#34373D] rounded-lg divide-y divide-[#DFD2B8] dark:divide-[#34373D] text-xs">
                {diagnosticFiles.map((f) => (
                  <div key={f.fileId} className="p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{f.title}</span>
                      <span className="font-mono text-[11px] text-[#0E5A58] dark:text-[#4CD4C5]">{f.aiReadyTag}</span>
                    </div>
                    <p className="text-[#57534E] dark:text-[#A9A192]">{f.findingsSummary}</p>
                  </div>
                ))}
                {diagnosticFiles.length === 0 && (
                  <p className="p-3 text-[#57534E] dark:text-[#A9A192]">{tr(lang, 'No diagnostic files attached.', 'لا توجد ملفات مرفقة.')}</p>
                )}
              </div>
            </div>
          </div>

          {/* 5. Recovery Milestones */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
              {tr(lang, '5. Case Progression & Recovery Milestones', '٥. تطور الحالة ومؤشرات التعافي')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {milestones.map((m) => (
                <div key={m.milestoneId} className="p-3 border border-[#DFD2B8] dark:border-[#34373D] bg-[#FBF8F1] dark:bg-[#0E1116] rounded-lg space-y-1">
                  <div className="flex items-center justify-between gap-2 font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    <span className="truncate">{m.title}</span>
                    <span className="font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]" dir="ltr">
                      {m.progressPct}%
                    </span>
                  </div>
                  <p className="text-[#57534E] dark:text-[#A9A192]">{m.targetMetric}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
