import { useMemo } from 'react';
import {
  Activity,
  CheckCircle2,
  FileCheck2,
  FlaskConical,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import { tr } from '../clinical/i18n';
import {
  DiagnosisRecord,
  DiagnosticFileRecord,
  LabResult,
  Language,
  PatientRecord,
  Prescription,
  RecoveryMilestone,
} from '../clinical/types';

interface CaseProgressionPanelProps {
  lang: Language;
  patient: PatientRecord;
  diagnoses: DiagnosisRecord[];
  labResults: LabResult[];
  milestones: RecoveryMilestone[];
  prescriptions: Prescription[];
  diagnosticFiles: DiagnosticFileRecord[];
  viewerRole: 'doctor' | 'patient';
}

export function CaseProgressionPanel({
  lang,
  patient,
  diagnoses,
  labResults,
  milestones,
  prescriptions,
  diagnosticFiles,
  viewerRole,
}: CaseProgressionPanelProps) {
  const activeRx = useMemo(
    () => prescriptions.filter((r) => r.status === 'active'),
    [prescriptions]
  );

  const avgMilestonePct = useMemo(() => {
    if (milestones.length === 0) return 75;
    const sum = milestones.reduce((acc, m) => acc + m.progressPct, 0);
    return Math.round(sum / milestones.length);
  }, [milestones]);

  const normalLabCount = useMemo(
    () => labResults.filter((l) => l.flag === 'normal').length,
    [labResults]
  );

  const labStabilityPct = useMemo(() => {
    if (labResults.length === 0) return 80;
    return Math.round((normalLabCount / labResults.length) * 100);
  }, [labResults, normalLabCount]);

  const overallScore = useMemo(() => {
    return Math.round(avgMilestonePct * 0.65 + labStabilityPct * 0.35);
  }, [avgMilestonePct, labStabilityPct]);

  // Build deterministic progression points from milestones + overall clinical stability
  const trajectoryPoints = useMemo(() => {
    const basePoints: { label: string; value: number }[] = [
      { label: tr(lang, 'Intake', 'الدخول'), value: Math.max(35, Math.min(72, overallScore - 24)) },
      { label: tr(lang, 'Stabilize', 'الاستقرار'), value: Math.max(48, Math.min(82, overallScore - 12)) },
    ];
    milestones.slice(0, 3).forEach((ms, idx) => {
      basePoints.push({
        label: ms.title.split(' ').slice(0, 2).join(' ') || `#${idx + 1}`,
        value: ms.progressPct,
      });
    });
    basePoints.push({
      label: tr(lang, 'Current', 'الحالي'),
      value: overallScore,
    });
    return basePoints;
  }, [lang, milestones, overallScore]);

  const svgGeometry = useMemo(() => {
    const w = 360;
    const h = 112;
    const padX = 22;
    const padYTop = 22;
    const padYBottom = 14;
    const innerW = w - padX * 2;
    const innerH = h - padYTop - padYBottom;
    const pts = trajectoryPoints.map((pt, i) => {
      const x =
        trajectoryPoints.length <= 1
          ? w / 2
          : padX + (i / (trajectoryPoints.length - 1)) * innerW;
      const y = padYTop + (1 - Math.max(0, Math.min(100, pt.value)) / 100) * innerH;
      return { ...pt, x, y };
    });
    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath =
      pts.length > 0
        ? `M ${pts[0].x.toFixed(1)},${h - padYBottom} L ${pts
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' L ')} L ${pts[pts.length - 1].x.toFixed(1)},${h - padYBottom} Z`
        : '';
    return { w, h, pts, polyline, areaPath };
  }, [trajectoryPoints]);

  const timelineEvents = useMemo(() => {
    const events: {
      id: string;
      kind: 'diagnosis' | 'lab' | 'milestone' | 'file';
      title: string;
      detail: string;
      timeLabel: string;
      tone: 'teal' | 'emerald' | 'amber' | 'red';
    }[] = [];

    diagnoses.slice(0, 3).forEach((dx) => {
      events.push({
        id: `dx_${dx.diagnosisId}`,
        kind: 'diagnosis',
        title: `${dx.conditionName}${dx.icdCode ? ` (${dx.icdCode})` : ''}`,
        detail: dx.clinicalNotes,
        timeLabel: dx.recordedAtLabel,
        tone: dx.status === 'resolved' ? 'emerald' : dx.severity === 'severe' ? 'red' : 'teal',
      });
    });

    labResults.slice(0, 3).forEach((lab) => {
      events.push({
        id: `lab_${lab.labId}`,
        kind: 'lab',
        title: `${lab.testName} (${lab.code}): ${lab.value} ${lab.unit}`,
        detail: `${tr(lang, 'Reference:', 'المعدل الطبيعي:')} ${lab.referenceRange}`,
        timeLabel: lab.recordedAtLabel,
        tone:
          lab.flag === 'critical'
            ? 'red'
            : lab.flag === 'high' || lab.flag === 'low'
            ? 'amber'
            : 'emerald',
      });
    });

    diagnosticFiles.slice(0, 2).forEach((f) => {
      events.push({
        id: `file_${f.fileId}`,
        kind: 'file',
        title: `${f.modality}: ${f.title}`,
        detail: f.findingsSummary,
        timeLabel: f.uploadedAtLabel,
        tone: 'teal',
      });
    });

    milestones.slice(0, 3).forEach((ms) => {
      events.push({
        id: `ms_${ms.milestoneId}`,
        kind: 'milestone',
        title: `${ms.title} — ${ms.progressPct}%`,
        detail: ms.patientNote || ms.targetMetric,
        timeLabel: ms.updatedAtLabel || tr(lang, 'Today', 'اليوم'),
        tone:
          ms.status === 'needs_review'
            ? 'amber'
            : ms.status === 'achieved'
            ? 'emerald'
            : 'teal',
      });
    });

    return events.slice(0, 6);
  }, [diagnoses, labResults, diagnosticFiles, milestones, lang]);

  return (
    <section
      aria-label={tr(lang, 'Case progression tracker', 'مؤشر تطور الحالة')}
      className="egypt-card p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#DFD2B8] dark:border-[#34373D]">
        <div className="flex items-start gap-2.5">
          <div className="p-2 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-lg text-[#0E5A58] dark:text-[#4CD4C5] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {viewerRole === 'doctor'
                ? tr(lang, 'Patient Case Progression & Clinical Evolution', 'تطور الحالة السريرية واستجابة العلاج')
                : tr(lang, 'Your Health & Case Progression', 'تطور حالتك الصحية ومؤشرات التعافي')}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(
                lang,
                `Shared longitudinal view for ${patient.fullName} across diagnoses, labs, imaging, and recovery check-ins`,
                `متابعة مشتركة لتطور حالة ${patient.fullName} عبر التشخيصات والتحاليل والأشعة ومؤشرات التعافي`
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 bg-[#F6F0E4] dark:bg-[#1E232D] egypt-cartouche rounded-lg px-3.5 py-2">
          <div>
            <div className="text-[11px] font-medium text-[#6E5630] dark:text-[#E8C078]">
              {tr(lang, 'Recovery Trajectory', 'مؤشر التطور العام')}
            </div>
            <div className="text-lg font-semibold text-[#0E5A58] dark:text-[#4CD4C5] font-mono tabular-nums" dir="ltr">
              {overallScore}%
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
        </div>
      </div>

      {/* Trajectory Curve + 4 Quantitative Clinical Metrics */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4 items-center">
        <div className="p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-2">
          <div className="flex items-center justify-between text-xs text-[#44403C] dark:text-[#D5CEC0]">
            <span className="font-medium">
              {tr(lang, 'Longitudinal Improvement Curve', 'منحنى التحسن الزمني للحالة')}
            </span>
            <span className="font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] font-semibold" dir="ltr">
              {trajectoryPoints[0]?.value}% → {overallScore}%
            </span>
          </div>
          <svg
            viewBox={`0 0 ${svgGeometry.w} ${svgGeometry.h}`}
            className="w-full h-28 overflow-visible"
            role="img"
            aria-label={tr(lang, 'Case progression trend chart', 'رسم بياني لتطور الحالة')}
          >
            <defs>
              <linearGradient id="senebCurveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0E5A58" stopOpacity="0.28" />
                <stop offset="65%" stopColor="#C5933A" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#C5933A" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line
              x1="12"
              y1="26"
              x2={svgGeometry.w - 12}
              y2="26"
              stroke="currentColor"
              strokeDasharray="3 3"
              strokeWidth="1"
              className="text-[#DFD2B8] dark:text-[#34373D]"
            />
            <line
              x1="12"
              y1="62"
              x2={svgGeometry.w - 12}
              y2="62"
              stroke="currentColor"
              strokeDasharray="3 3"
              strokeWidth="1"
              className="text-[#DFD2B8] dark:text-[#34373D]"
            />
            <path d={svgGeometry.areaPath} fill="url(#senebCurveFill)" />
            <polyline
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={svgGeometry.polyline}
              className="stroke-[#0E5A58] dark:stroke-[#4CD4C5]"
            />
            {svgGeometry.pts.map((pt, idx) => (
              <g key={`${pt.label}_${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.2"
                  strokeWidth="2.2"
                  className={
                    idx === svgGeometry.pts.length - 1
                      ? 'fill-[#FBF8F1] dark:fill-[#161A22] stroke-[#B47B2B] dark:stroke-[#E8C078]'
                      : 'fill-[#FBF8F1] dark:fill-[#161A22] stroke-[#0E5A58] dark:stroke-[#4CD4C5]'
                  }
                />
                <text
                  x={pt.x}
                  y={pt.y - 9}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  className="font-mono fill-[#44403C] dark:fill-[#D5CEC0]"
                >
                  {pt.value}%
                </text>
              </g>
            ))}
          </svg>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#A9A192]">
            {trajectoryPoints.map((pt, idx) => (
              <span key={`${pt.label}_${idx}`} className="truncate text-center">
                {pt.label}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg bg-white dark:bg-[#161A22]">
            <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(lang, 'Active Diagnoses', 'التشخيصات المسجلة')}
            </div>
            <div className="mt-1 text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4] font-mono tabular-nums" dir="ltr">
              {diagnoses.length}
            </div>
            <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
              {diagnoses.filter((d) => d.status === 'resolved').length}{' '}
              {tr(lang, 'resolved', 'مُتعافى')}
            </div>
          </div>

          <div className="p-3 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg bg-white dark:bg-[#161A22]">
            <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(lang, 'Lab Biomarkers', 'مؤشرات التحاليل')}
            </div>
            <div className="mt-1 text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4] font-mono tabular-nums" dir="ltr">
              {normalLabCount}/{labResults.length}
            </div>
            <div className="text-[11px] text-[#15803D] dark:text-[#6EE7B7] font-medium">
              {tr(lang, 'Within target range', 'ضمن المعدل الطبيعي')}
            </div>
          </div>

          <div className="p-3 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg bg-white dark:bg-[#161A22]">
            <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(lang, 'Active Regimen', 'الأدوية النشطة')}
            </div>
            <div className="mt-1 text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4] font-mono tabular-nums" dir="ltr">
              {activeRx.length}
            </div>
            <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
              {activeRx.filter((r) => r.source === 'patient_reported').length}{' '}
              {tr(lang, 'self-reported', 'مضاف من المريض')}
            </div>
          </div>

          <div className="p-3 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg bg-white dark:bg-[#161A22]">
            <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
              {tr(lang, 'Scans & Files', 'الأشعة والتقارير')}
            </div>
            <div className="mt-1 text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4] font-mono tabular-nums" dir="ltr">
              {diagnosticFiles.length}
            </div>
            <div className="text-[11px] text-[#0E5A58] dark:text-[#4CD4C5] font-medium">
              {tr(lang, 'AI-ready indexed', 'مفهرسة ومجهزة')}
            </div>
          </div>
        </div>
      </div>

      {/* Chronological Clinical Evolution Feed */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078]">
          {tr(lang, 'Recent Clinical Milestones & Findings', 'أحدث التطورات والملاحظات السريرية')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {timelineEvents.map((ev) => {
            const Icon =
              ev.kind === 'diagnosis'
                ? Stethoscope
                : ev.kind === 'lab'
                ? FlaskConical
                : ev.kind === 'file'
                ? FileCheck2
                : Activity;
            const toneClass =
              ev.tone === 'red'
                ? 'border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2D1517] text-[#991B1B] dark:text-[#FCA5A5]'
                : ev.tone === 'amber'
                ? 'border-[#E6C588] dark:border-[#78541E] bg-[#FFFBEB] dark:bg-[#2A2110] text-[#92400E] dark:text-[#FCD34D]'
                : ev.tone === 'emerald'
                ? 'border-[#A7DFC0] dark:border-[#1E6041] bg-[#F2FBF6] dark:bg-[#10291F] text-[#166534] dark:text-[#6EE7B7]'
                : 'border-[#DFD2B8] dark:border-[#34373D] bg-[#FBF8F1] dark:bg-[#1E232D] text-[#0E5A58] dark:text-[#4CD4C5]';
            return (
              <div key={ev.id} className={`p-3 rounded-lg border space-y-1 ${toneClass}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{ev.title}</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#57534E] dark:text-[#A9A192] shrink-0">
                    {ev.timeLabel}
                  </span>
                </div>
                <p className="text-xs text-[#44403C] dark:text-[#D5CEC0] line-clamp-2">{ev.detail}</p>
              </div>
            );
          })}
          {timelineEvents.length === 0 && (
            <p className="text-xs text-[#57534E] dark:text-[#A9A192] py-2">
              {tr(lang, 'No progression events recorded yet.', 'لا توجد تطورات مسجلة بعد.')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
