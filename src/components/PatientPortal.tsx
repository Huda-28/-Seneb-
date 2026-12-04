import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  FlaskConical,
  Lock,
  MessageSquare,
  PauseCircle,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import {
  DRUG_AR_LABELS,
  getDrugNameLocalized,
  tr,
} from '../clinical/i18n';
import {
  DRUG_FORMULARY,
  evaluatePrescriptionSafety,
  evaluateScheduleMove,
  findInteractionBetween,
  getDrugById,
  hhmmToMinutes,
  registerDynamicDrugDefinitions,
  resolveCatalogDrugToSafetyDefinition,
  searchDrugs,
} from '../clinical/pharmacology';
import { fetchFdaClinicalInfo, useEgyptDrugSearch } from '../clinical/useEgyptDrugSearch';
import { DOCTORS_DIRECTORY } from '../clinical/seedData';
import {
  Appointment,
  CareMessage,
  ClinicalAlert,
  DiagnosisRecord,
  DiagnosticFileRecord,
  DoseLogState,
  DrugDefinition,
  EgyptCatalogDrug,
  FdaMonographInfo,
  LabOrder,
  LabResult,
  Language,
  PackageAppearance,
  PatientRecord,
  Prescription,
  RecoveryMilestone,
} from '../clinical/types';
import { CaseProgressionPanel } from './CaseProgressionPanel';
import { AnkhSanctuarySeal } from './EgyptianMotifs';

export type PatientTab = 'schedule' | 'medications' | 'appointments' | 'messages';

interface PatientPortalProps {
  lang: Language;
  activeTab: PatientTab;
  onChangeTab: (tab: PatientTab) => void;
  patient: PatientRecord;
  prescriptions: Prescription[];
  diagnoses: DiagnosisRecord[];
  labResults: LabResult[];
  labOrders: LabOrder[];
  diagnosticFiles: DiagnosticFileRecord[];
  appointments: Appointment[];
  messages: CareMessage[];
  milestones: RecoveryMilestone[];
  doseLogs: Record<string, DoseLogState>;
  maskPhi: boolean;
  onMarkDose: (prescriptionId: string, doseIndex: number, status: 'taken' | 'snoozed' | 'pending') => void;
  onRescheduleDose: (
    prescriptionId: string,
    doseIndex: number,
    newTimeHHmm: string,
    actorName: string,
    warningNote?: string
  ) => Promise<void>;
  onAddSelfMedication: (input: {
    patientId: string;
    drugId: string;
    doseMg: number;
    frequencyPerDay: number;
    scheduledTimes: string[];
    patientName: string;
    instructions: string;
    drugOverride?: DrugDefinition;
  }) => Promise<void>;
  onDiscontinueSelfMedication: (
    prescriptionId: string,
    actorName: string,
    actorRole?: 'doctor' | 'pharmacist' | 'patient'
  ) => Promise<void>;
  onBookAppointment: (input: {
    patientId: string;
    patientName: string;
    doctorId: string;
    doctorName: string;
    specialty: string;
    slotLabel: string;
    reason: string;
    actorRole: 'doctor' | 'patient';
  }) => Promise<void>;
  onSendMessage: (input: {
    patientId: string;
    senderRole: 'doctor' | 'patient';
    senderName: string;
    body: string;
  }) => Promise<void>;
  onUpdateMilestone: (input: {
    milestoneId: string;
    progressPct: number;
    status: 'on_track' | 'needs_review' | 'achieved';
    patientNote: string;
    actorName: string;
    actorRole: 'doctor' | 'patient';
  }) => Promise<void>;
}

interface TimelineDoseItem {
  key: string;
  prescription: Prescription;
  doseIndex: number;
  timeHHmm: string;
  minutes: number;
}

function getSolarPhase(minutes: number, lang: Language): { key: string; label: string } {
  if (minutes >= 240 && minutes < 720) {
    return { key: 'dawn', label: tr(lang, 'Solar Dawn (04:00 – 11:59)', 'فجر الشمس (٠٤:٠٠ – ١١:٥٩)') };
  }
  if (minutes >= 720 && minutes < 1020) {
    return { key: 'midday', label: tr(lang, 'High Sun (12:00 – 16:59)', 'ذروة النهار (١٢:٠٠ – ١٦:٥٩)') };
  }
  if (minutes >= 1020 && minutes < 1260) {
    return { key: 'sunset', label: tr(lang, 'Nile Sunset (17:00 – 20:59)', 'غروب النيل (١٧:٠٠ – ٢٠:٥٩)') };
  }
  return { key: 'night', label: tr(lang, 'Starry Night (21:00 – 03:59)', 'سكون الليل (٢١:٠٠ – ٠٣:٥٩)') };
}

const BOX_COLOR_FILTERS: {
  key: PackageAppearance['boxColorKey'] | 'all';
  labelEn: string;
  labelAr: string;
  swatchPrimary: string;
  swatchSecondary: string;
}[] = [
  { key: 'all', labelEn: 'All Packs', labelAr: 'كل العلب', swatchPrimary: '#FBF8F1', swatchSecondary: '#78716C' },
  { key: 'blue_silver', labelEn: 'Blue / Silver', labelAr: 'أزرق / فضي', swatchPrimary: '#E0F2FE', swatchSecondary: '#0369A1' },
  { key: 'white_green', labelEn: 'White / Green', labelAr: 'أبيض / أخضر', swatchPrimary: '#FFFFFF', swatchSecondary: '#0E5A58' },
  { key: 'pink_white', labelEn: 'Pink / Red', labelAr: 'وردي / أحمر', swatchPrimary: '#FDF2F8', swatchSecondary: '#DB2777' },
  { key: 'white_purple', labelEn: 'White / Purple', labelAr: 'أبيض / موف', swatchPrimary: '#FAF5FF', swatchSecondary: '#7E22CE' },
  { key: 'amber_white', labelEn: 'Amber / Gold', labelAr: 'ذهبي / برتقالي', swatchPrimary: '#FFF7ED', swatchSecondary: '#C5933A' },
  { key: 'teal_white', labelEn: 'Teal / White', labelAr: 'تركواز / أبيض', swatchPrimary: '#F0FDFA', swatchSecondary: '#0D9488' },
];

export function PatientPortal({
  lang,
  activeTab,
  onChangeTab,
  patient,
  prescriptions,
  diagnoses,
  labResults,
  labOrders,
  diagnosticFiles,
  appointments,
  messages,
  milestones,
  doseLogs,
  maskPhi,
  onMarkDose,
  onRescheduleDose,
  onAddSelfMedication,
  onDiscontinueSelfMedication,
  onBookAppointment,
  onSendMessage,
  onUpdateMilestone,
}: PatientPortalProps) {
  const [editingDose, setEditingDose] = useState<{
    prescription: Prescription;
    doseIndex: number;
    candidateTime: string;
    acknowledgeWarning: boolean;
  } | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  // Drug Effect / Side Effects / Package Box Appearance Lookup + Full Egypt Registry + Self-Reported Med
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupScope, setLookupScope] = useState<'curated' | 'egypt_all'>('curated');
  const [boxColorFilter, setBoxColorFilter] = useState<PackageAppearance['boxColorKey'] | 'all'>('all');
  const [selectedLookupDrugId, setSelectedLookupDrugId] = useState<string>('levothyroxine');
  const [selectedEgyptDrugDef, setSelectedEgyptDrugDef] = useState<DrugDefinition | null>(null);
  const [patientFdaInfo, setPatientFdaInfo] = useState<FdaMonographInfo | null>(null);
  const [patientFdaLoading, setPatientFdaLoading] = useState(false);
  const [boxPhotoPreview, setBoxPhotoPreview] = useState<string | null>(null);
  const [selfMedTime, setSelfMedTime] = useState<string>('14:00');
  const [selfMedNotice, setSelfMedNotice] = useState<string | null>(null);

  // Recovery Milestone update state
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>(
    milestones[0]?.milestoneId || ''
  );
  const [statusLevel, setStatusLevel] = useState<'on_track' | 'needs_review' | 'achieved'>('on_track');
  const [progressInput, setProgressInput] = useState<number>(
    milestones[0]?.progressPct ?? 85
  );
  const [statusNote, setStatusNote] = useState<string>('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Specialty-first appointment booking state
  const specialties = useMemo(
    () =>
      Array.from(
        new Map(
          DOCTORS_DIRECTORY.map((d) => [
            d.specialty,
            { en: d.specialty, ar: d.specialtyAr },
          ])
        ).entries()
      ).map(([key, labels]) => ({ key, ...labels })),
    []
  );
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [availableTodayOnly, setAvailableTodayOnly] = useState<boolean>(false);
  const filteredDoctors = useMemo(() => {
    return DOCTORS_DIRECTORY.filter((d) => {
      if (selectedSpecialty !== 'all' && d.specialty !== selectedSpecialty) return false;
      if (availableTodayOnly && !d.availableToday) return false;
      return true;
    });
  }, [selectedSpecialty, availableTodayOnly]);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(DOCTORS_DIRECTORY[0].doctorId);
  const activeDoctorSelection = useMemo(
    () =>
      filteredDoctors.find((d) => d.doctorId === selectedDoctorId) ||
      filteredDoctors[0] ||
      DOCTORS_DIRECTORY[0],
    [filteredDoctors, selectedDoctorId]
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(
    DOCTORS_DIRECTORY[0].availableSlots[0]
  );
  const [visitReason, setVisitReason] = useState<string>('');
  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);

  const [msgDraft, setMsgDraft] = useState<string>('');

  const activeRx = useMemo(
    () => prescriptions.filter((r) => r.status === 'active'),
    [prescriptions]
  );

  const pendingLabOrders = useMemo(
    () => labOrders.filter((o) => o.status === 'pending'),
    [labOrders]
  );

  // Detect any active drug-drug interactions across the patient's current regimen (including self-reported meds!)
  const regimenInteractions = useMemo(() => {
    const conflicts: ClinicalAlert[] = [];
    for (let i = 0; i < activeRx.length; i += 1) {
      for (let j = i + 1; j < activeRx.length; j += 1) {
        const a = activeRx[i];
        const b = activeRx[j];
        const rule = findInteractionBetween(
          { drugId: a.drugId, drugClass: a.drugClass, genericName: a.genericName },
          { drugId: b.drugId, drugClass: b.drugClass, genericName: b.genericName }
        );
        if (rule) {
          conflicts.push({
            id: `pat_int_${a.prescriptionId}_${b.prescriptionId}`,
            category: 'interaction',
            severity: rule.severity,
            title: `${a.drugName} + ${b.drugName}: ${rule.title}`,
            detail: rule.mechanism,
            recommendation: rule.recommendation,
          });
        }
      }
    }
    return conflicts;
  }, [activeRx]);

  const lookupResults = useMemo(
    () => searchDrugs(lookupQuery, boxColorFilter),
    [lookupQuery, boxColorFilter]
  );

  const egyptSearch = useEgyptDrugSearch(lookupQuery, lookupScope === 'egypt_all');

  const inspectedDrug = useMemo(
    () =>
      (selectedEgyptDrugDef?.id === selectedLookupDrugId ? selectedEgyptDrugDef : undefined) ||
      getDrugById(selectedLookupDrugId) ||
      lookupResults[0] ||
      getDrugById('levothyroxine')!,
    [selectedEgyptDrugDef, selectedLookupDrugId, lookupResults]
  );

  const inspectedSafety = useMemo(() => {
    return evaluatePrescriptionSafety(
      {
        drugId: inspectedDrug.id,
        doseMg: inspectedDrug.defaultDoseMg,
        frequencyPerDay: inspectedDrug.defaultTimes.length,
        drugDefinition: inspectedDrug,
      },
      activeRx,
      patient,
      labResults
    );
  }, [inspectedDrug, activeRx, patient, labResults]);

  const timelineDoses = useMemo<TimelineDoseItem[]>(() => {
    const items: TimelineDoseItem[] = [];
    for (const rx of activeRx) {
      rx.scheduledTimes.forEach((timeHHmm, doseIndex) => {
        items.push({
          key: `${rx.prescriptionId}_${doseIndex}`,
          prescription: rx,
          doseIndex,
          timeHHmm,
          minutes: hhmmToMinutes(timeHHmm),
        });
      });
    }
    return items.sort((a, b) => a.minutes - b.minutes);
  }, [activeRx]);

  const takenCount = timelineDoses.filter(
    (d) => doseLogs[d.key]?.status === 'taken'
  ).length;

  const nextDueDose = useMemo(
    () => timelineDoses.find((d) => doseLogs[d.key]?.status !== 'taken') || null,
    [timelineDoses, doseLogs]
  );

  const moveEvaluation = useMemo(() => {
    if (!editingDose) return null;
    return evaluateScheduleMove(
      editingDose.prescription,
      editingDose.doseIndex,
      editingDose.candidateTime,
      activeRx
    );
  }, [editingDose, activeRx]);

  const handleBoxPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBoxPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPatientEgyptDrug = (item: EgyptCatalogDrug) => {
    const mapped = resolveCatalogDrugToSafetyDefinition(item);
    registerDynamicDrugDefinitions([mapped]);
    setSelectedEgyptDrugDef(mapped);
    setSelectedLookupDrugId(mapped.id);
    setPatientFdaInfo(null);
    setSelfMedNotice(null);
  };

  const handleLoadPatientFdaInfo = async () => {
    setPatientFdaLoading(true);
    const info = await fetchFdaClinicalInfo(inspectedDrug.genericName);
    setPatientFdaInfo(info);
    setPatientFdaLoading(false);
  };

  const handleAddSelfMed = async () => {
    setSelfMedNotice(null);
    const alreadyActive = activeRx.some((r) => r.drugId === inspectedDrug.id);
    if (alreadyActive) {
      setSelfMedNotice(
        tr(
          lang,
          `${inspectedDrug.brandName} is already on your active medication list.`,
          `دواء ${DRUG_AR_LABELS[inspectedDrug.id]?.brandAr || inspectedDrug.arabicBrandName || inspectedDrug.brandName} موجود بالفعل في قائمة أدويتك الحالية.`
        )
      );
      return;
    }

    await onAddSelfMedication({
      patientId: patient.patientId,
      drugId: inspectedDrug.id,
      doseMg: inspectedDrug.defaultDoseMg,
      frequencyPerDay: 1,
      scheduledTimes: [selfMedTime || inspectedDrug.defaultTimes[0] || '14:00'],
      patientName: patient.fullName,
      instructions:
        lang === 'ar'
          ? inspectedDrug.absorptionAdviceAr
          : inspectedDrug.absorptionAdviceEn,
      drugOverride: inspectedDrug.egyptRegistryId ? inspectedDrug : undefined,
    });

    const loc = getDrugNameLocalized(
      inspectedDrug.id,
      inspectedDrug.brandName,
      inspectedDrug.genericName,
      lang
    );
    setSelfMedNotice(
      inspectedSafety.alerts.length > 0
        ? tr(
            lang,
            `Added ${loc.brand} to your medication list with ${inspectedSafety.alerts.length} safety/interaction alert(s) flagged for review.`,
            `تمت إضافة ${loc.brand} لقائمة أدويتك مع إظهار ${inspectedSafety.alerts.length} تنبيه تعارض/أمان لمراجعة الطبيب.`
          )
        : tr(
            lang,
            `Added ${loc.brand} to your medication list with absorption reminders.`,
            `تمت إضافة ${loc.brand} لقائمة أدويتك مع تفعيله في التذكيرات ونصائح الامتصاص.`
          )
    );
  };

  const handleConfirmMove = async () => {
    if (!editingDose || !moveEvaluation) return;
    if (moveEvaluation.blocked) return;
    if (!moveEvaluation.isSafe && !editingDose.acknowledgeWarning) return;

    const warningNote = moveEvaluation.warnings.map((w) => w.title).join('; ');
    await onRescheduleDose(
      editingDose.prescription.prescriptionId,
      editingDose.doseIndex,
      editingDose.candidateTime,
      patient.fullName,
      warningNote || undefined
    );

    if (warningNote) {
      await onSendMessage({
        patientId: patient.patientId,
        senderRole: 'patient',
        senderName: patient.fullName,
        body: `Schedule Alert: I moved ${editingDose.prescription.drugName} to ${editingDose.candidateTime} (${warningNote}). Please let me know if any adjustment is needed.`,
      });
    }

    const loc = getDrugNameLocalized(
      editingDose.prescription.drugId,
      editingDose.prescription.drugName,
      editingDose.prescription.genericName,
      lang
    );
    setScheduleNotice(
      tr(
        lang,
        `Updated ${loc.brand} dose time to ${editingDose.candidateTime}.`,
        `تم تعديل موعد جرعة ${loc.brand} إلى ${editingDose.candidateTime}.`
      )
    );
    setEditingDose(null);
  };

  const handleMilestoneUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedMilestoneId || milestones[0]?.milestoneId;
    if (!targetId || !statusNote.trim()) return;
    await onUpdateMilestone({
      milestoneId: targetId,
      progressPct: progressInput,
      status: statusLevel,
      patientNote: statusNote.trim(),
      actorName: patient.fullName,
      actorRole: 'patient',
    });
    setStatusNote('');
    setStatusFeedback(
      tr(
        lang,
        'Recovery status check-in shared with your doctor.',
        'تم إرسال تحديث حالتك الصحية إلى الطبيب المعالج.'
      )
    );
  };

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitReason.trim() || !activeDoctorSelection) return;
    const slotToUse = activeDoctorSelection.availableSlots.includes(selectedSlot)
      ? selectedSlot
      : activeDoctorSelection.availableSlots[0];
    await onBookAppointment({
      patientId: patient.patientId,
      patientName: patient.fullName,
      doctorId: activeDoctorSelection.doctorId,
      doctorName: activeDoctorSelection.name,
      specialty: activeDoctorSelection.specialty,
      slotLabel: slotToUse,
      reason: visitReason.trim(),
      actorRole: 'patient',
    });
    setVisitReason('');
    const docDisplay = lang === 'ar' ? activeDoctorSelection.nameAr : activeDoctorSelection.name;
    setBookingFeedback(
      tr(
        lang,
        `Confirmed appointment with ${docDisplay} on ${slotToUse}.`,
        `تم تأكيد الحجز مع ${docDisplay} في موعد ${slotToUse}.`
      )
    );
  };

  const handleSendPatientMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgDraft.trim()) return;
    await onSendMessage({
      patientId: patient.patientId,
      senderRole: 'patient',
      senderName: patient.fullName,
      body: msgDraft.trim(),
    });
    setMsgDraft('');
  };

  const patientAppointments = appointments.filter((a) => a.patientId === patient.patientId);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Patient Welcome & Privacy Banner */}
      <section className="egypt-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            {patient.avatarUrl ? (
              <img
                src={patient.avatarUrl}
                alt={patient.fullName}
                referrerPolicy="no-referrer"
                className="w-13 h-13 rounded-xl object-cover bg-[#F6F0E4] dark:bg-[#1E232D] ring-2 ring-[#C5933A]/60 shrink-0"
              />
            ) : (
              <AnkhSanctuarySeal size={44} className="shrink-0" />
            )}
            <div>
              <h1 className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, `Welcome back, ${patient.fullName}`, `مرحباً، ${patient.fullName}`)}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A9A192]">
                <span>
                  {tr(lang, 'Attending:', 'الطبيب المعالج:')} {patient.attendingDoctorName}
                </span>
                <span aria-hidden="true" className="text-[#C5933A]">·</span>
                <span className="font-mono tabular-nums" dir="ltr">
                  {maskPhi ? `••••${patient.mrn.slice(-3)}` : patient.mrn}
                </span>
                {patient.nationalId && (
                  <>
                    <span aria-hidden="true" className="text-[#C5933A]">·</span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      {tr(lang, 'NID', 'قومي')}:{' '}
                      {maskPhi ? `••••${patient.nationalId.slice(-4)}` : patient.nationalId}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#C5933A]">·</span>
                <span className="inline-flex items-center gap-1 text-[#0E5A58] dark:text-[#4CD4C5] font-medium">
                  <Lock className="w-3 h-3" />{' '}
                  {tr(lang, 'PDPL / HIPAA Protected Portal', 'بوابة محمية ومشفرة')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg px-4 py-2.5 shrink-0">
            <div>
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, "Today's Adherence", 'الالتزام اليوم')}
              </div>
              <div className="text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                <span className="font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]" dir="ltr">
                  {takenCount}/{timelineDoses.length}
                </span>{' '}
                {tr(lang, 'doses', 'جرعة')}
              </div>
            </div>
            <div className="w-px h-8 bg-[#DFD2B8] dark:bg-[#34373D]" />
            <div>
              <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Upcoming Visit', 'الزيارة القادمة')}
              </div>
              <div className="text-sm font-medium font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]">
                {patientAppointments[0]?.slotLabel || tr(lang, 'None scheduled', 'لا يوجد')}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs (mobile only; desktop uses Top Bar nav) */}
        <div className="grid grid-cols-2 sm:hidden gap-1.5 p-1.5 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg" role="tablist">
          {(
            [
              { id: 'schedule', label: tr(lang, 'Daily Schedule', 'جدول الجرعات'), icon: Clock },
              { id: 'medications', label: tr(lang, 'Medications', 'الأدوية والتعافي'), icon: TrendingUp },
              { id: 'appointments', label: tr(lang, 'Appointments', 'حجز موعد'), icon: Calendar },
              { id: 'messages', label: tr(lang, 'Messages', 'الرسائل'), icon: MessageSquare },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs border border-[#C5933A]/40'
                    : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: DAILY MEDICATION SCHEDULE, ABSORPTION TIPS & REQUESTED TESTS */}
      {activeTab === 'schedule' && (
        <div className="space-y-6">
          {/* Doctor-Requested Lab / Radiology Orders Alert */}
          {pendingLabOrders.length > 0 && (
            <section
              aria-label={tr(lang, 'Requested labs and imaging', 'التحاليل والأشعة المطلوبة')}
              className="bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] rounded-xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#78350F] dark:text-[#FCD34D]">
                  <FlaskConical className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" />
                  <span>
                    {tr(
                      lang,
                      'Tests Requested by Your Physician',
                      'تحاليل وأشعة مطلوبة من طبيبك'
                    )}
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#92400E] dark:text-[#FCD34D]" dir="ltr">
                  {pendingLabOrders.length} {tr(lang, 'pending', 'قيد التنفيذ')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pendingLabOrders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="p-2.5 bg-white dark:bg-[#161A22] border border-[#E6C588] dark:border-[#78541E] rounded-lg text-xs flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                        {ord.testName} ({ord.testCode})
                      </div>
                      <div className="text-[#57534E] dark:text-[#A9A192]" dir="auto">
                        {ord.notes || ord.section}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded border border-[#E6C588] dark:border-[#78541E] bg-[#FFFBEB] dark:bg-[#2A2110] text-[#92400E] dark:text-[#FCD34D] font-mono text-[10px] shrink-0">
                      {ord.priority === 'urgent'
                        ? tr(lang, 'URGENT', 'عاجل')
                        : tr(lang, 'ROUTINE', 'روتيني')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Timely Notification Reminder Card */}
          {nextDueDose ? (
            <section
              aria-label={tr(lang, 'Upcoming medication reminder', 'تنبيه الجرعة القادمة')}
              className="bg-[#E8F4F1] dark:bg-[#122D2C] egypt-cartouche rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-white dark:bg-[#161A22] border border-[#C5933A]/50 rounded-lg text-[#0E5A58] dark:text-[#4CD4C5] shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5]">
                    {tr(lang, 'Timely Dosage Reminder · Scheduled', 'تنبيه موعد الجرعة · الساعة')}{' '}
                    <span dir="ltr" className="font-mono tabular-nums">
                      {nextDueDose.timeHHmm}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4] mt-0.5">
                    {(() => {
                      const loc = getDrugNameLocalized(
                        nextDueDose.prescription.drugId,
                        nextDueDose.prescription.drugName,
                        nextDueDose.prescription.genericName,
                        lang
                      );
                      return `${loc.brand} (${loc.generic})`;
                    })()}{' '}
                    <span className="font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5]" dir="ltr">
                      {nextDueDose.prescription.doseMg} {nextDueDose.prescription.unit}
                    </span>
                  </h2>
                  <p className="text-xs text-[#44403C] dark:text-[#D5CEC0] mt-0.5">
                    {(() => {
                      const d = getDrugById(nextDueDose.prescription.drugId);
                      if (d) {
                        return lang === 'ar' ? d.absorptionAdviceAr : d.absorptionAdviceEn;
                      }
                      return nextDueDose.prescription.instructions;
                    })()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onMarkDose(nextDueDose.prescription.prescriptionId, nextDueDose.doseIndex, 'taken')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  {tr(lang, 'Mark Taken', 'تم تناول الجرعة')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMarkDose(nextDueDose.prescription.prescriptionId, nextDueDose.doseIndex, 'snoozed')
                  }
                  className="px-3 py-2 text-sm font-medium text-[#44403C] dark:text-[#D5CEC0] bg-white dark:bg-[#161A22] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
                >
                  {tr(lang, 'Snooze 30m', 'تأجيل ٣٠ د')}
                </button>
              </div>
            </section>
          ) : (
            <section className="bg-[#F2FBF6] dark:bg-[#10291F] border border-[#A7DFC0] dark:border-[#1E6041] rounded-xl p-4 flex items-center gap-3 text-sm text-[#166534] dark:text-[#6EE7B7]">
              <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#6EE7B7] shrink-0" />
              <span>
                {tr(
                  lang,
                  'All scheduled medication doses for today are marked as taken.',
                  'تم تسجيل تناول جميع الجرعات المقررة لهذا اليوم.'
                )}
              </span>
            </section>
          )}

          {scheduleNotice && (
            <div
              role="status"
              className="p-3.5 bg-white dark:bg-[#161A22] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 rounded-lg flex items-center gap-2 text-sm text-[#0E5A58] dark:text-[#4CD4C5]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
              <span>{scheduleNotice}</span>
            </div>
          )}

          {/* Move Dose Time Interactive Safety Evaluator */}
          {editingDose && moveEvaluation && (
            <section
              aria-label={tr(lang, 'Adjust dose time safety check', 'تعديل موعد الجرعة وفحص الأمان')}
              className="egypt-card border-[#C5933A] dark:border-[#D4A24C] p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#DFD2B8] dark:border-[#34373D]">
                <div>
                  <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    {tr(lang, 'Adjust Time for', 'تعديل موعد دواء')}{' '}
                    {
                      getDrugNameLocalized(
                        editingDose.prescription.drugId,
                        editingDose.prescription.drugName,
                        editingDose.prescription.genericName,
                        lang
                      ).brand
                    }{' '}
                    ({editingDose.prescription.doseMg} {editingDose.prescription.unit})
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                    {tr(lang, 'Current scheduled time:', 'الموعد الحالي:')}{' '}
                    <span dir="ltr" className="font-mono text-[#0E5A58] dark:text-[#4CD4C5] font-semibold">
                      {editingDose.prescription.scheduledTimes[editingDose.doseIndex]}
                    </span>{' '}
                    ·{' '}
                    {tr(
                      lang,
                      'Automatically checks interaction windows & dosage spacing',
                      'يفحص تلقائياً فترات التباعد عن الأدوية المتعارضة والحد الأقصى للجرعة'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDose(null)}
                  className="text-xs font-medium text-[#6E5630] dark:text-[#E8C078] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] self-start sm:self-center"
                >
                  {tr(lang, 'Close Editor', 'إغلاق')}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div>
                  <label htmlFor="move-dose-time" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, 'Choose New Time', 'اختر الموعد الجديد')}
                  </label>
                  <input
                    id="move-dose-time"
                    type="time"
                    dir="ltr"
                    value={editingDose.candidateTime}
                    onChange={(e) =>
                      setEditingDose((prev) =>
                        prev
                          ? { ...prev, candidateTime: e.target.value, acknowledgeWarning: false }
                          : null
                      )
                    }
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[#57534E] dark:text-[#A9A192] me-1">
                    {tr(lang, 'Quick shifts:', 'اختيارات سريعة:')}
                  </span>
                  {['06:00', '08:00', '10:30', '13:00', '19:30', '21:30'].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      dir="ltr"
                      onClick={() =>
                        setEditingDose((prev) =>
                          prev ? { ...prev, candidateTime: slot, acknowledgeWarning: false } : null
                        )
                      }
                      className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                        editingDose.candidateTime === slot
                          ? 'bg-[#0E5A58] text-white border-[#0E5A58] dark:border-[#2DD4BF]'
                          : 'bg-[#F6F0E4] dark:bg-[#1E232D] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {moveEvaluation.isSafe ? (
                <div className="p-3.5 bg-[#F2FBF6] dark:bg-[#10291F] border border-[#A7DFC0] dark:border-[#1E6041] rounded-lg flex items-center gap-2.5 text-sm text-[#15803D] dark:text-[#6EE7B7]">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#6EE7B7] shrink-0" />
                  <span>
                    {tr(
                      lang,
                      `Safe timing verified: ${editingDose.candidateTime} maintains proper separation from all interacting medications and daily dosage intervals.`,
                      `توقيت آمن: الموعد ${editingDose.candidateTime} يحافظ على المسافة الزمنية الآمنة عن الأدوية المتعارضة.`
                    )}
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5" role="alert">
                  {moveEvaluation.warnings.map((w, idx) => (
                    <div
                      key={`${w.type}_${idx}`}
                      className={`p-3.5 rounded-lg border space-y-1 ${
                        w.severity === 'critical'
                          ? 'bg-[#FEF2F2] dark:bg-[#2D1517] border-[#F5B7B1] dark:border-[#7F1D1D] text-[#7F1D1D] dark:text-[#FCA5A5]'
                          : 'bg-[#FFFBEB] dark:bg-[#2A2110] border-[#E6C588] dark:border-[#78541E] text-[#92400E] dark:text-[#FCD34D]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <ShieldAlert
                          className={`w-4 h-4 shrink-0 ${
                            w.severity === 'critical' ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#B45309] dark:text-[#FCD34D]'
                          }`}
                        />
                        <span>{w.title}</span>
                      </div>
                      <p className="text-xs leading-relaxed">{w.detail}</p>
                    </div>
                  ))}

                  {moveEvaluation.suggestedSafeTime && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDose((prev) =>
                          prev && moveEvaluation.suggestedSafeTime
                            ? {
                                ...prev,
                                candidateTime: moveEvaluation.suggestedSafeTime,
                                acknowledgeWarning: false,
                              }
                            : null
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 hover:bg-[#D9EFEA] dark:hover:bg-[#183C3A] rounded-md transition-colors whitespace-nowrap"
                    >
                      {tr(lang, 'Use Safe Recommended Time:', 'استخدم الموعد الآمن المقترح:')}{' '}
                      <span dir="ltr" className="font-mono">
                        {moveEvaluation.suggestedSafeTime}
                      </span>
                    </button>
                  )}

                  {!moveEvaluation.blocked && (
                    <label className="flex items-start gap-2 text-xs text-[#44403C] dark:text-[#D5CEC0] pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingDose.acknowledgeWarning}
                        onChange={(e) =>
                          setEditingDose((prev) =>
                            prev ? { ...prev, acknowledgeWarning: e.target.checked } : null
                          )
                        }
                        className="mt-0.5 rounded border-[#DFD2B8] dark:border-[#34373D] text-[#0E5A58] dark:text-[#4CD4C5] focus:ring-[#0E5A58]"
                      />
                      <span>
                        {tr(
                          lang,
                          'I understand this timing overlap warning and want to proceed (your physician will be automatically notified).',
                          'أتفهم تحذير تداخل المواعيد وأرغب في المتابعة (سيتم إخطار الطبيب تلقائياً).'
                        )}
                      </span>
                    </label>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={
                    moveEvaluation.blocked ||
                    (!moveEvaluation.isSafe && !editingDose.acknowledgeWarning)
                  }
                  onClick={handleConfirmMove}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {moveEvaluation.blocked
                    ? tr(lang, 'Blocked: Critical Dosage Limit', 'محظور: تجاوز حد الأمان الزمني')
                    : tr(lang, 'Save New Dose Time', 'حفظ الموعد الجديد')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDose(null)}
                  className="px-4 py-2 text-sm font-medium text-[#44403C] dark:text-[#D5CEC0] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37] rounded-lg transition-colors whitespace-nowrap"
                >
                  {tr(lang, 'Cancel', 'إلغاء')}
                </button>
              </div>
            </section>
          )}

          {/* Chronological Daily Schedule Grouped by Egyptian Solar Cycle */}
          <section className="egypt-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/60 dark:bg-[#1E232D]/80 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Daily Medication Timeline', 'الجدول الزمني اليومي للأدوية')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Organized by daily solar phases with food/drink absorption alerts — adjust dose times safely around your meals',
                    'مرتب حسب فترات اليوم مع تنبيهات الأكل والمشروبات لتعزيز الامتصاص — عدّل المواعيد بأمان حسب يومك'
                  )}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] font-semibold">
                {timelineDoses.length} {tr(lang, 'scheduled doses', 'جرعات مجدولة')}
              </span>
            </div>

            <div className="divide-y divide-[#DFD2B8] dark:divide-[#34373D]">
              {timelineDoses.map((item, idx) => {
                const logState = doseLogs[item.key]?.status || 'pending';
                const drugInfo = getDrugById(item.prescription.drugId);
                const loc = getDrugNameLocalized(
                  item.prescription.drugId,
                  item.prescription.drugName,
                  item.prescription.genericName,
                  lang
                );
                const adviceText = drugInfo
                  ? lang === 'ar'
                    ? drugInfo.absorptionAdviceAr
                    : drugInfo.absorptionAdviceEn
                  : item.prescription.instructions;
                const phase = getSolarPhase(item.minutes, lang);
                const prevPhase =
                  idx > 0 ? getSolarPhase(timelineDoses[idx - 1].minutes, lang) : null;
                const showPhaseHeader = !prevPhase || prevPhase.key !== phase.key;
                return (
                  <React.Fragment key={item.key}>
                    {showPhaseHeader && (
                      <div className="px-5 py-2 bg-[#F6F0E4] dark:bg-[#1E232D] text-[11px] font-semibold uppercase tracking-wide text-[#6E5630] dark:text-[#E8C078] flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-xs bg-[#C5933A]" />
                        <span>{phase.label}</span>
                      </div>
                    )}
                    <div className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[#FBF8F1] dark:hover:bg-[#222834]">
                      <div className="flex items-start gap-4">
                        <div
                          dir="ltr"
                          className="font-mono tabular-nums text-base font-semibold text-[#0E5A58] dark:text-[#4CD4C5] w-14 shrink-0 pt-0.5"
                        >
                          {item.timeHHmm}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                              {loc.brand} ({loc.generic})
                            </span>
                            <span className="text-xs font-mono tabular-nums text-[#44403C] dark:text-[#D5CEC0]" dir="ltr">
                              {item.prescription.doseMg} {item.prescription.unit}
                            </span>
                            {item.prescription.source === 'patient_reported' && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] text-[#92400E] dark:text-[#FCD34D] rounded">
                                {tr(lang, 'Self-Reported', 'أضفته بنفسك')}
                              </span>
                            )}
                            <span aria-hidden="true" className="text-[#C5933A]">
                              ·
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                logState === 'taken'
                                  ? 'text-[#15803D] dark:text-[#6EE7B7]'
                                  : logState === 'snoozed'
                                  ? 'text-[#B45309] dark:text-[#FCD34D]'
                                  : 'text-[#57534E] dark:text-[#A9A192]'
                              }`}
                            >
                              {logState === 'taken'
                                ? tr(lang, 'Taken', 'تم التناول')
                                : logState === 'snoozed'
                                ? tr(lang, 'Snoozed', 'مؤجل')
                                : tr(lang, 'Scheduled', 'مجدول')}
                            </span>
                          </div>
                          <p className="text-xs text-[#0E5A58] dark:text-[#4CD4C5] inline-flex items-start gap-1.5">
                            <Utensils className="w-3.5 h-3.5 text-[#B47B2B] dark:text-[#E8C078] shrink-0 mt-0.5" />
                            <span>{adviceText}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDose({
                              prescription: item.prescription,
                              doseIndex: item.doseIndex,
                              candidateTime: item.timeHHmm,
                              acknowledgeWarning: false,
                            })
                          }
                          aria-label={`Move time for ${item.prescription.drugName} at ${item.timeHHmm}`}
                          className="px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F4EFE4] bg-white dark:bg-[#161A22] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
                        >
                          {tr(lang, 'Move Time', 'تعديل الموعد')}
                        </button>
                        {logState !== 'taken' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onMarkDose(item.prescription.prescriptionId, item.doseIndex, 'taken')
                            }
                            aria-label={`Mark ${item.prescription.drugName} at ${item.timeHHmm} as taken`}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                          >
                            {tr(lang, 'Mark Taken', 'تم التناول')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onMarkDose(item.prescription.prescriptionId, item.doseIndex, 'pending')
                            }
                            className="px-3 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#A9A192] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
                          >
                            {tr(lang, 'Undo', 'تراجع')}
                          </button>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MEDICATION LOOKUP (BY NAME OR BOX APPEARANCE), SELF-MEDS, FOOD/DRINK TIPS & RECOVERY PROGRESSION */}
      {activeTab === 'medications' && (
        <div className="space-y-6">
          {/* Interaction Warning Banner across active & self-reported medications */}
          {regimenInteractions.length > 0 && (
            <section
              role="alert"
              className="bg-red-50 dark:bg-[#2D1517] border border-red-300 dark:border-[#7F1D1D] rounded-xl p-4 space-y-2 text-red-950 dark:text-[#FECACA]"
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldAlert className="w-4 h-4 text-red-700 dark:text-[#FCA5A5] shrink-0" />
                <span>
                  {tr(
                    lang,
                    'Drug-Drug Conflict Detected in Your Current Medications!',
                    'تحذير: يوجد تعارض دوائي بين أدويتك الحالية!'
                  )}
                </span>
              </div>
              {regimenInteractions.map((c) => (
                <div key={c.id} className="text-xs bg-white/80 dark:bg-[#161A22]/90 p-3 rounded-lg border border-red-200 dark:border-[#7F1D1D] space-y-0.5 text-[#1C1917] dark:text-[#F4EFE4]">
                  <div className="font-semibold">{c.title}</div>
                  <div className="text-[#44403C] dark:text-[#D5CEC0]">{c.detail}</div>
                  <div className="font-medium text-red-900 dark:text-[#FCA5A5]">
                    {tr(lang, 'Advice:', 'التصرف المطلوب:')} {c.recommendation}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Medication Effect, Side Effects & Package Appearance Lookup + Add Self-Reported Med */}
          <section className="egypt-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(
                    lang,
                    'Medication Lookup (Name or Box Appearance) & Add External Meds',
                    'البحث عن مفعول الدواء وآثاره الجانبية (بالاسم أو شكل العلبة) وإضافة أدويتك'
                  )}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Search by brand/ingredient, filter by package colors, or match your medicine box before adding it to check interactions and food/drink tips.',
                    'ابحث بالاسم أو لون وشكل العلبة أو قارن صورة العلبة لمعرفة المفعول والآثار الجانبية ونصائح الطعام والشراب وإضافته لقائمتك.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-5 items-start">
              {/* Left: Scope Toggle + Search + Color Filter + Photo Reference + Results List */}
              <div className="space-y-3">
                {/* Curated Visual Formulary vs Full 27,617 Egyptian Drug Registry */}
                <div
                  className="grid grid-cols-2 gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg"
                  role="group"
                  aria-label={tr(lang, 'Medication lookup database', 'نطاق البحث عن الأدوية')}
                >
                  <button
                    type="button"
                    onClick={() => setLookupScope('curated')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                      lookupScope === 'curated'
                        ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs'
                        : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                    }`}
                  >
                    {tr(lang, 'Visual Box Core (119)', 'الأدوية بشكل العلبة (١١٩)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLookupScope('egypt_all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                      lookupScope === 'egypt_all'
                        ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs'
                        : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                    }`}
                  >
                    {tr(lang, 'All Egypt Drugs (27,617)', 'كل أدوية مصر (٢٧,٦١٧)')}
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#78716C] dark:text-[#9C9486] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="patient-drug-lookup"
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder={
                      lookupScope === 'egypt_all'
                        ? tr(
                            lang,
                            'Search all 27,617 Egyptian medicines: Congestal, Catafast, Antinal, كونجستال...',
                            'ابحث في ٢٧,٦١٧ دواء في مصر: كونجستال، كتافاست، أنتينال، كومتركس...'
                          )
                        : tr(
                            lang,
                            'Search e.g. Brufen, بروفين, Vitamin D3, white purple box, Eltroxin...',
                            'ابحث بالاسم أو شكل العلبة: بروفين، أوسوفورتين، علبة موف، إلتروكسين...'
                          )
                    }
                    className="w-full ps-9 pe-9 py-2 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
                  />
                  {lookupQuery && (
                    <button
                      type="button"
                      onClick={() => setLookupQuery('')}
                      aria-label={tr(lang, 'Clear medication search', 'مسح البحث')}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#78716C] dark:text-[#9C9486] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:bg-[#EAE0CC]/70 dark:hover:bg-[#2E3543]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Package Box Appearance Color Filters (Shown in Visual Box Core mode) */}
                {lookupScope === 'curated' && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] block">
                      {tr(lang, 'Filter by Medicine Box Colors (شكل العلبة):', 'تصفية حسب ألوان العلبة:')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {BOX_COLOR_FILTERS.map((cf) => {
                        const active = boxColorFilter === cf.key;
                        return (
                          <button
                            key={cf.key}
                            type="button"
                            onClick={() => setBoxColorFilter(cf.key)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                              active
                                ? 'bg-[#0E5A58] text-white border-[#0E5A58] dark:border-[#2DD4BF]'
                                : 'bg-white dark:bg-[#161A22] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37]'
                            }`}
                          >
                            <span
                              className="inline-block w-3 h-3 rounded-xs border border-[#DFD2B8] dark:border-[#34373D] shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${cf.swatchPrimary} 50%, ${cf.swatchSecondary} 50%)`,
                              }}
                            />
                            <span>{lang === 'ar' ? cf.labelAr : cf.labelEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Optional Box Photo Comparison */}
                <div className="p-2.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                    <Camera className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                    <span>{tr(lang, 'Compare with photo of your box:', 'قارن بصورة علبة دوائك:')}</span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#222834] border border-[#C5933A]/60 rounded-md cursor-pointer transition-colors">
                      <span>{tr(lang, 'Choose Box Photo', 'اختيار صورة العلبة')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBoxPhotoChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {boxPhotoPreview && (
                    <img
                      src={boxPhotoPreview}
                      alt={tr(lang, 'Uploaded medicine box', 'صورة العلبة المرفوعة')}
                      className="h-12 w-12 rounded border border-[#DFD2B8] dark:border-[#34373D] object-cover"
                    />
                  )}
                </div>

                {/* Matching Medications List */}
                <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#A9A192] px-0.5">
                  <span>
                    {lookupScope === 'curated'
                      ? tr(lang, 'Formulary Matches', 'نتائج البحث الدوائي')
                      : tr(lang, 'Egyptian Drug Registry Matches', 'نتائج سجل الدواء المصري')}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/20 dark:border-[#2DD4BF]/30 px-2 py-0.5 rounded-md">
                    {lookupScope === 'curated'
                      ? `${lookupResults.length} / ${DRUG_FORMULARY.length}`
                      : `${egyptSearch.totalMatches.toLocaleString()} / ${egyptSearch.totalCatalogSize.toLocaleString()}`}
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto border border-[#DFD2B8] dark:border-[#34373D] rounded-lg divide-y divide-[#DFD2B8] dark:divide-[#34373D] bg-white dark:bg-[#161A22]">
                  {lookupScope === 'curated' ? (
                    <>
                      {lookupResults.map((d) => {
                        const loc = getDrugNameLocalized(d.id, d.brandName, d.genericName, lang);
                        const isSelected = d.id === inspectedDrug.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setSelectedEgyptDrugDef(null);
                              setSelectedLookupDrugId(d.id);
                              setPatientFdaInfo(null);
                              setSelfMedNotice(null);
                            }}
                            className={`w-full text-start p-3 flex items-center gap-3 transition-colors ${
                              isSelected ? 'bg-[#F6F0E4] dark:bg-[#1E232D]' : 'hover:bg-[#FBF8F1] dark:hover:bg-[#222834]'
                            }`}
                          >
                            <div
                              className="w-9 h-9 rounded-md border border-[#DFD2B8] dark:border-[#34373D] shrink-0 flex items-end justify-end p-1"
                              style={{
                                background: `linear-gradient(135deg, ${d.packageAppearance.boxHexPrimary} 55%, ${d.packageAppearance.boxHexSecondary} 55%)`,
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4] truncate">
                                {loc.brand}{' '}
                                <span className="text-xs font-normal text-[#57534E] dark:text-[#A9A192]">({loc.generic})</span>
                              </div>
                              <div className="text-xs text-[#57534E] dark:text-[#A9A192] truncate">
                                {lang === 'ar'
                                  ? d.packageAppearance.boxColorAr
                                  : d.packageAppearance.boxColorEn}{' '}
                                ·{' '}
                                {lang === 'ar'
                                  ? d.packageAppearance.pillShapeAr
                                  : d.packageAppearance.pillShapeEn}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                      {lookupResults.length === 0 && (
                        <div className="p-4 space-y-2 text-xs text-[#57534E] dark:text-[#A9A192]">
                          <p>
                            {tr(
                              lang,
                              'No medications match your visual box search.',
                              'لا يوجد هذا الدواء في القائمة المختصرة بشكل العلبة.'
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => setLookupScope('egypt_all')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-md hover:bg-[#D8ECE7] dark:hover:bg-[#183C3A]"
                          >
                            {tr(
                              lang,
                              'Search All 27,617 Egyptian Drugs Instead →',
                              'ابحث في كل أدوية مصر (٢٧,٦١٧ دواء) ←'
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {egyptSearch.loading && egyptSearch.results.length === 0 && (
                        <p className="p-4 text-xs text-[#57534E] dark:text-[#A9A192]">
                          {tr(lang, 'Searching 27,617 Egyptian medicines…', 'جاري البحث في سجل ٢٧,٦١٧ دواء مصري…')}
                        </p>
                      )}
                      {egyptSearch.error && (
                        <p className="p-4 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                          {egyptSearch.error}
                        </p>
                      )}
                      {egyptSearch.results.map((item) => {
                        const isSelected = inspectedDrug.id === `eg_${item.id}`;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectPatientEgyptDrug(item)}
                            className={`w-full text-start p-3 flex items-center justify-between gap-3 transition-colors ${
                              isSelected ? 'bg-[#F6F0E4] dark:bg-[#1E232D]' : 'hover:bg-[#FBF8F1] dark:hover:bg-[#222834]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4] truncate">
                                {lang === 'ar' && item.arabic ? item.arabic : item.name}
                              </div>
                              {item.arabic && lang === 'en' && (
                                <div className="text-xs text-[#0E5A58] dark:text-[#4CD4C5] truncate">
                                  {item.arabic}
                                </div>
                              )}
                              <div className="text-xs text-[#57534E] dark:text-[#A9A192] truncate">
                                {item.active || item.description}
                                {item.company ? ` · ${item.company}` : ''}
                              </div>
                            </div>
                            {item.price && (
                              <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6220] dark:text-[#E8C078] shrink-0" dir="ltr">
                                {item.price} EGP
                              </span>
                            )}
                          </button>
                        );
                      })}
                      {!egyptSearch.loading && egyptSearch.results.length === 0 && (
                        <p className="p-4 text-xs text-[#57534E] dark:text-[#A9A192]">
                          {tr(lang, 'No medicines matched that query in the 27,617 Egyptian registry.', 'لا توجد أدوية مطابقة في السجل الدوائي المصري.')}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Right: Inspected Drug Details (3D Carton Card + Effect, Side Effects, Food/Drink Tips & Self-Add) */}
              <div className="bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-xl p-4 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {inspectedDrug.arabicBrandName && lang === 'ar'
                        ? inspectedDrug.arabicBrandName
                        : getDrugNameLocalized(
                            inspectedDrug.id,
                            inspectedDrug.brandName,
                            inspectedDrug.genericName,
                            lang
                          ).brand}{' '}
                      (
                      {
                        getDrugNameLocalized(
                          inspectedDrug.id,
                          inspectedDrug.brandName,
                          inspectedDrug.genericName,
                          lang
                        ).generic
                      }
                      )
                    </h3>
                    {inspectedDrug.egyptRegistryId ? (
                      <p className="text-xs text-[#57534E] dark:text-[#A9A192] mt-0.5">
                        {inspectedDrug.manufacturer || tr(lang, 'Egyptian Drug Registry', 'سجل الدواء المصري')}
                        {inspectedDrug.egyptPriceEgp ? ` · ${inspectedDrug.egyptPriceEgp} EGP` : ''}
                        {inspectedDrug.barcode ? ` · ${inspectedDrug.barcode}` : ''}
                      </p>
                    ) : (
                      <p className="text-xs text-[#57534E] dark:text-[#A9A192] mt-0.5">
                        {lang === 'ar'
                          ? inspectedDrug.packageAppearance.boxColorAr
                          : inspectedDrug.packageAppearance.boxColorEn}{' '}
                        ·{' '}
                        {lang === 'ar'
                          ? inspectedDrug.packageAppearance.pillShapeAr
                          : inspectedDrug.packageAppearance.pillShapeEn}{' '}
                        ({inspectedDrug.packageAppearance.markings})
                      </p>
                    )}
                  </div>
                  {/* Tactile 3D Medicine Box Preview */}
                  <div
                    className="w-20 h-14 rounded-lg border border-[#C5933A]/70 shadow-sm shrink-0 p-1.5 flex flex-col justify-between overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${inspectedDrug.packageAppearance.boxHexPrimary} 62%, ${inspectedDrug.packageAppearance.boxHexSecondary} 62%)`,
                    }}
                    aria-hidden="true"
                  >
                    <span className="text-[9px] font-mono font-bold text-[#1C1917] bg-white/90 px-1 rounded-xs self-start truncate max-w-full">
                      {inspectedDrug.defaultDoseMg}
                      {inspectedDrug.unit}
                    </span>
                    <span className="text-[8px] font-mono text-[#1C1917] bg-white/90 px-1 rounded-xs self-end truncate max-w-full">
                      {inspectedDrug.packageAppearance.markings}
                    </span>
                  </div>
                </div>

                {/* Effect & Side Effects */}
                <div className="grid grid-cols-1 gap-2.5 text-xs">
                  <div className="p-3 bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-1">
                    <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {tr(lang, 'Therapeutic Effect (المفعول):', 'مفعول الدواء:')}
                    </div>
                    <p className="text-[#44403C] dark:text-[#D5CEC0]">
                      {lang === 'ar' && DRUG_AR_LABELS[inspectedDrug.id]
                        ? DRUG_AR_LABELS[inspectedDrug.id].summaryAr
                        : inspectedDrug.arabicUses && lang === 'ar'
                        ? inspectedDrug.arabicUses
                        : inspectedDrug.arabicUses
                        ? `${inspectedDrug.patientSummary} (${inspectedDrug.arabicUses})`
                        : inspectedDrug.patientSummary}
                    </p>
                  </div>

                  <div className="p-3 bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                        {tr(lang, 'Possible Side Effects & Clinical Leaflets:', 'الآثار الجانبية ونشرة الدواء:')}
                      </div>
                      <button
                        type="button"
                        onClick={handleLoadPatientFdaInfo}
                        disabled={patientFdaLoading}
                        className="px-2 py-0.5 text-[11px] font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/20 dark:border-[#2DD4BF]/30 rounded hover:bg-[#D8ECE7] dark:hover:bg-[#183C3A] disabled:opacity-50"
                      >
                        {patientFdaLoading
                          ? tr(lang, 'Loading…', 'جاري التحميل…')
                          : tr(lang, 'FDA Safety Sheet', 'نشرة FDA الدولية')}
                      </button>
                    </div>
                    <p className="text-[#44403C] dark:text-[#D5CEC0]">
                      {lang === 'ar' && DRUG_AR_LABELS[inspectedDrug.id]
                        ? DRUG_AR_LABELS[inspectedDrug.id].sideEffectsAr
                        : inspectedDrug.sideEffects}
                    </p>
                    {patientFdaInfo && (
                      <div className="pt-2 mt-1 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-1 text-[11px] text-[#44403C] dark:text-[#D5CEC0]">
                        {patientFdaInfo.available ? (
                          <>
                            <div className="font-semibold text-[#0E5A58] dark:text-[#4CD4C5]">
                              {patientFdaInfo.source} · {patientFdaInfo.ingredient}
                            </div>
                            {patientFdaInfo.adverseReactions && <p>{patientFdaInfo.adverseReactions}</p>}
                            {patientFdaInfo.warnings && (
                              <p className="text-[#92400E] dark:text-[#FCD34D]">{patientFdaInfo.warnings}</p>
                            )}
                          </>
                        ) : (
                          <p className="text-[#78716C] dark:text-[#9C9486]">
                            {tr(
                              lang,
                              'OpenFDA international monograph unavailable for this specific multi-ingredient product.',
                              'لا تتوفر نشرة دولية مطابقة لهذا التركيب حالياً.'
                            )}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Food, Drink & Absorption Guidance */}
                  <div className="p-3 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-lg space-y-1.5 text-[#094240] dark:text-[#7CE5D8]">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
                      <span>
                        {tr(
                          lang,
                          'Food, Drink & Absorption Tips:',
                          'تنبيهات الأكل والمشروبات لتحسين الامتصاص:'
                        )}
                      </span>
                    </div>
                    <p>
                      {lang === 'ar'
                        ? inspectedDrug.absorptionAdviceAr
                        : inspectedDrug.absorptionAdviceEn}
                    </p>
                    {(inspectedDrug.avoidWithEn || inspectedDrug.avoidWithAr) && (
                      <p className="text-[11px] font-semibold text-[#92400E] dark:text-[#FCD34D]">
                        {tr(lang, 'Avoid / Separate From:', 'تجنب أو افصل عن:')}{' '}
                        {lang === 'ar' ? inspectedDrug.avoidWithAr : inspectedDrug.avoidWithEn}
                      </p>
                    )}
                  </div>
                </div>

                {/* Live Interaction Check Against Patient's Regimen BEFORE Adding */}
                {inspectedSafety.alerts.length > 0 ? (
                  <div role="alert" className="p-3 bg-[#FEF2F2] dark:bg-[#2D1517] border border-[#F5B7B1] dark:border-[#7F1D1D] rounded-lg text-xs text-[#7F1D1D] dark:text-[#FCA5A5] space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0" />
                      <span>
                        {tr(
                          lang,
                          'Warning: Interacts With Your Current Regimen!',
                          'تنبيه هام: يتعارض مع أدويتك الحالية!'
                        )}
                      </span>
                    </div>
                    {inspectedSafety.alerts.map((al) => (
                      <p key={al.id}>
                        • {al.title} — {al.recommendation}
                      </p>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-[#F2FBF6] dark:bg-[#10291F] border border-[#A7DFC0] dark:border-[#1E6041] rounded-lg text-xs text-[#15803D] dark:text-[#6EE7B7] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#6EE7B7] shrink-0" />
                    <span>
                      {tr(
                        lang,
                        'No direct drug interactions detected against your current active medications.',
                        'لا توجد تعارضات دوائية مباشرة مع أدويتك المسجلة حالياً.'
                      )}
                    </span>
                  </div>
                )}

                {/* Add to Patient's Own List */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <label htmlFor="self-med-time" className="text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                      {tr(lang, 'Time:', 'الموعد:')}
                    </label>
                    <input
                      id="self-med-time"
                      type="time"
                      dir="ltr"
                      value={selfMedTime}
                      onChange={(e) => setSelfMedTime(e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSelfMed}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {tr(lang, 'I Take This — Add to My List', 'أتناول هذا الدواء — أضفه لقائمتي')}
                  </button>
                </div>

                {selfMedNotice && (
                  <p role="status" className="text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5]">
                    {selfMedNotice}
                  </p>
                )}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Active Medications List (Doctor + Patient-Reported) */}
            <section className="egypt-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Your Active Medications & Absorption Rules', 'أدويتك النشطة وتنبيهات الطعام والشراب')}
                </h2>
              </div>
              <div className="divide-y divide-[#DFD2B8]/80 dark:divide-[#34373D]">
                {activeRx.map((rx) => {
                  const info = getDrugById(rx.drugId);
                  const loc = getDrugNameLocalized(rx.drugId, rx.drugName, rx.genericName, lang);
                  const arInfo = DRUG_AR_LABELS[rx.drugId];
                  const vStatus = rx.verificationStatus || 'pending_pharmacist';
                  return (
                    <div key={rx.prescriptionId} className="py-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                            {loc.brand} ({loc.generic})
                          </span>
                          {rx.source === 'patient_reported' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] text-[#92400E] dark:text-[#FCD34D] rounded">
                              {tr(lang, 'Self-Reported', 'أضافه المريض')}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#44403C] dark:text-[#D5CEC0]" dir="ltr">
                          {rx.doseMg} {rx.unit} · {rx.scheduledTimes.join(', ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">
                        {lang === 'ar' && arInfo ? arInfo.summaryAr : info?.patientSummary}
                      </p>
                      <p className="text-xs text-[#0E5A58] dark:text-[#4CD4C5]">
                        {tr(lang, 'Food/Drink Tip:', 'نصيحة الامتصاص:')}{' '}
                        {info ? (lang === 'ar' ? info.absorptionAdviceAr : info.absorptionAdviceEn) : rx.instructions}
                      </p>
                      <p className="text-xs text-[#78716C] dark:text-[#9C9486]">
                        {tr(lang, 'Side effects:', 'الآثار الجانبية:')}{' '}
                        {lang === 'ar' && arInfo ? arInfo.sideEffectsAr : info?.sideEffects}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5">
                        <span className="text-[#6E5630] dark:text-[#E8C078]">
                          {tr(lang, 'Source:', 'المصدر:')} {rx.prescribedBy}
                        </span>
                        <div className="flex items-center gap-2">
                          {vStatus === 'approved' && (
                            <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#6EE7B7] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {tr(lang, 'Verified by Pharmacist', 'معتمد من الصيدلي')}
                            </span>
                          )}
                          {vStatus === 'pending_pharmacist' && (
                            <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D] font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {tr(lang, 'Pending Pharmacist Review', 'بانتظار مراجعة الصيدلي')}
                            </span>
                          )}
                          {vStatus === 'held_by_pharmacist' && (
                            <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5] font-medium">
                              <PauseCircle className="w-3.5 h-3.5" />
                              {tr(lang, 'Held — Contact Care Team', 'موقوف — راجع الطبيب')}
                            </span>
                          )}
                          {rx.source === 'patient_reported' && (
                            <button
                              type="button"
                              onClick={() =>
                                onDiscontinueSelfMedication(
                                  rx.prescriptionId,
                                  patient.fullName,
                                  'patient'
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3B191C] border border-[#DFD2B8] dark:border-[#34373D] rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                              {tr(lang, 'Remove', 'إزالة')}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recovery Milestones & Quick Status Update */}
            <section className="egypt-card p-5 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Recovery Milestones & Quick Status Update', 'مؤشرات التعافي والتحديث السريع للحالة')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Track your health enhancements and share daily check-ins directly with your physician',
                    'تابع تحسن حالتك الصحية وشارك تقييمك اليومي مباشرة مع طبيبك'
                  )}
                </p>
              </div>

              <div className="space-y-3">
                {milestones.map((ms) => (
                  <div key={ms.milestoneId} className="p-3.5 bg-[#FBF8F1]/60 dark:bg-[#1A1F28]/80 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{ms.title}</span>
                      <span className="text-xs font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] font-semibold">
                        {ms.progressPct}% · {ms.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EAE0CC] dark:bg-[#252B37] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0E5A58] transition-all"
                        style={{ width: `${ms.progressPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#57534E] dark:text-[#A9A192]">{ms.targetMetric}</p>
                    {ms.patientNote && (
                      <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">
                        {tr(lang, 'Latest note:', 'آخر ملاحظة:')} {ms.patientNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleMilestoneUpdate}
                className="p-4 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Log Quick Status Update', 'إرسال تحديث سريع للحالة')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ms-select" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Recovery Milestone', 'مؤشر التعافي')}
                    </label>
                    <select
                      id="ms-select"
                      value={selectedMilestoneId}
                      onChange={(e) => {
                        setSelectedMilestoneId(e.target.value);
                        const found = milestones.find((m) => m.milestoneId === e.target.value);
                        if (found) setProgressInput(found.progressPct);
                      }}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      {milestones.map((m) => (
                        <option key={m.milestoneId} value={m.milestoneId}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ms-status" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Current Feeling', 'الشعور الحالي')}
                    </label>
                    <select
                      id="ms-status"
                      value={statusLevel}
                      onChange={(e) =>
                        setStatusLevel(e.target.value as 'on_track' | 'needs_review' | 'achieved')
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      <option value="on_track">{tr(lang, 'Improving / On Track', 'في تحسن مستمر')}</option>
                      <option value="needs_review">{tr(lang, 'Symptoms Need Review', 'أعراض تحتاج مراجعة')}</option>
                      <option value="achieved">{tr(lang, 'Target Achieved', 'تم تحقيق الهدف')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ms-progress" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, `Self-Assessed Progress (${progressInput}%)`, `نسبة التحسن (${progressInput}%)`)}
                  </label>
                  <input
                    id="ms-progress"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={progressInput}
                    onChange={(e) => setProgressInput(Number(e.target.value))}
                    className="w-full accent-[#0E5A58]"
                  />
                </div>

                <div>
                  <label htmlFor="ms-note" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, 'Quick Wellness or Symptom Note', 'ملاحظة سريعة عن الأعراض أو القياسات')}
                  </label>
                  <input
                    id="ms-note"
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder={tr(
                      lang,
                      'e.g. Walked 22 minutes comfortably, blood pressure 124/76',
                      'مثال: مشيت ٢٠ دقيقة براحة، والضغط ١٢٤/٧٦'
                    )}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                  />
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                >
                  {tr(lang, 'Submit Status Update', 'إرسال التحديث')}
                </button>

                {statusFeedback && (
                  <p role="status" className="text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
                    {statusFeedback}
                  </p>
                )}
              </form>
            </section>
          </div>

          {/* Shared Patient Case Progression Panel */}
          <CaseProgressionPanel
            lang={lang}
            patient={patient}
            diagnoses={diagnoses}
            labResults={labResults}
            milestones={milestones}
            prescriptions={prescriptions}
            diagnosticFiles={diagnosticFiles}
            viewerRole="patient"
          />
        </div>
      )}

      {/* TAB 3: SPECIALTY-FIRST APPOINTMENT BOOKING WITH AVAILABLE DOCTORS */}
      {activeTab === 'appointments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="egypt-card p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, 'Book Appointment by Specialty', 'حجز موعد مع الطبيب المتاح حسب التخصص')}
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(
                  lang,
                  'Choose the medical specialty you need first, then pick an available physician and time slot.',
                  'اختر التخصص الطبي المطلوب أولاً لتظهر لك قائمة الأطباء المتاحين والمواعيد المفتوحة.'
                )}
              </p>
            </div>

            <form onSubmit={handleBookSlot} className="space-y-4">
              {/* Step 1: Specialty Selector */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                    {tr(lang, '1. Select Medical Specialty', '١. اختر التخصص الطبي')}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#57534E] dark:text-[#A9A192] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={availableTodayOnly}
                      onChange={(e) => setAvailableTodayOnly(e.target.checked)}
                      className="rounded border-[#DFD2B8] dark:border-[#34373D] text-[#0E5A58] dark:text-[#4CD4C5] focus:ring-[#0E5A58]"
                    />
                    <span>{tr(lang, 'Available Today Only', 'متاح اليوم فقط')}</span>
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr(lang, 'Medical specialty filter', 'تصفية التخصص الطبي')}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpecialty('all');
                      const firstDoc =
                        DOCTORS_DIRECTORY.find((d) => !availableTodayOnly || d.availableToday) ||
                        DOCTORS_DIRECTORY[0];
                      setSelectedDoctorId(firstDoc.doctorId);
                      setSelectedSlot(firstDoc.availableSlots[0]);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                      selectedSpecialty === 'all'
                        ? 'bg-[#0E5A58] text-white border-[#0E5A58] dark:border-[#2DD4BF]'
                        : 'bg-[#F6F0E4] dark:bg-[#1E232D] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543]'
                    }`}
                  >
                    {tr(lang, 'All', 'الكل')}
                  </button>
                  {specialties.map((sp) => (
                    <button
                      key={sp.key}
                      type="button"
                      onClick={() => {
                        setSelectedSpecialty(sp.key);
                        const firstDoc =
                          DOCTORS_DIRECTORY.find(
                            (d) =>
                              d.specialty === sp.key && (!availableTodayOnly || d.availableToday)
                          ) || DOCTORS_DIRECTORY[0];
                        setSelectedDoctorId(firstDoc.doctorId);
                        setSelectedSlot(firstDoc.availableSlots[0]);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                        selectedSpecialty === sp.key
                          ? 'bg-[#0E5A58] text-white border-[#0E5A58] dark:border-[#2DD4BF]'
                          : 'bg-[#F6F0E4] dark:bg-[#1E232D] text-[#44403C] dark:text-[#D5CEC0] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543]'
                      }`}
                    >
                      {lang === 'ar' ? sp.ar : sp.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Available Physicians in Selected Specialty */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                  {tr(lang, '2. Available Doctors in Specialty', '٢. الأطباء المتاحون في التخصص')}
                </span>
                {filteredDoctors.map((docItem) => {
                  const isChosen = docItem.doctorId === activeDoctorSelection.doctorId;
                  return (
                    <button
                      key={docItem.doctorId}
                      type="button"
                      onClick={() => {
                        setSelectedDoctorId(docItem.doctorId);
                        setSelectedSlot(docItem.availableSlots[0]);
                      }}
                      className={`w-full text-start p-3.5 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                        isChosen
                          ? 'bg-[#F6F0E4] dark:bg-[#1E232D] border-[#0E5A58] dark:border-[#2DD4BF] ring-1 ring-[#C5933A]/50'
                          : 'bg-white dark:bg-[#161A22] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#FBF8F1] dark:hover:bg-[#222834]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={docItem.avatarUrl}
                          alt={lang === 'ar' ? docItem.nameAr : docItem.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover bg-[#F6F0E4] dark:bg-[#1E232D] ring-1 ring-[#C5933A]/50 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4] truncate">
                            {lang === 'ar' ? docItem.nameAr : docItem.name}
                          </div>
                          <div className="text-xs text-[#57534E] dark:text-[#A9A192] truncate">
                            {lang === 'ar' ? docItem.specialtyAr : docItem.specialty}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded border shrink-0 ${
                          docItem.availableToday
                            ? 'bg-[#F2FBF6] dark:bg-[#10291F] border-[#A7DFC0] dark:border-[#1E6041] text-[#15803D] dark:text-[#6EE7B7]'
                            : 'bg-[#F6F0E4] dark:bg-[#1E232D] border-[#DFD2B8] dark:border-[#34373D] text-[#57534E] dark:text-[#A9A192]'
                        }`}
                      >
                        {docItem.availableToday
                          ? tr(lang, 'Available Today', 'متاح اليوم')
                          : tr(lang, 'Next Week Slots', 'مواعيد الأسبوع القادم')}
                      </span>
                    </button>
                  );
                })}
                {filteredDoctors.length === 0 && (
                  <p className="text-xs text-[#57534E] dark:text-[#A9A192] py-2">
                    {tr(
                      lang,
                      'No physicians match this filter. Uncheck "Available Today Only" to see upcoming slots.',
                      'لا يوجد طبيب متاح اليوم في هذا التخصص. أزل تحديد "متاح اليوم فقط" لعرض المواعيد القادمة.'
                    )}
                  </p>
                )}
              </div>

              {/* Step 3: Slots */}
              <div>
                <span className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1.5">
                  {tr(lang, '3. Open Time Slots', '٣. المواعيد المتاحة')}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {activeDoctorSelection.availableSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-2 text-xs font-mono tabular-nums rounded-lg border text-start transition-colors ${
                        selectedSlot === slot
                          ? 'bg-[#0E5A58] text-white border-[#0E5A58] dark:border-[#2DD4BF]'
                          : 'bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="visit-reason-input" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                  {tr(lang, 'Reason for Visit', 'سبب الزيارة')}
                </label>
                <input
                  id="visit-reason-input"
                  type="text"
                  value={visitReason}
                  onChange={(e) => setVisitReason(e.target.value)}
                  placeholder={tr(
                    lang,
                    'e.g. Thyroid dose follow-up & blood test review',
                    'مثال: متابعة جرعة الغدة الدرقية ومراجعة التحاليل'
                  )}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
              >
                {tr(lang, 'Confirm Appointment', 'تأكيد الحجز')}
              </button>

              {bookingFeedback && (
                <p role="status" className="text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
                  {bookingFeedback}
                </p>
              )}
            </form>
          </section>

          <section className="egypt-card p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
              {tr(lang, 'Your Scheduled Visits', 'مواعيدك المحجوزة')}
            </h2>
            <div className="divide-y divide-[#DFD2B8]/80 dark:divide-[#34373D]">
              {patientAppointments.map((apt) => (
                <div key={apt.appointmentId} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{apt.doctorName}</span>
                    <span className="text-xs font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] font-semibold">
                      {apt.slotLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">
                    {apt.specialty} · {apt.reason}
                  </p>
                  <p className="text-xs font-medium text-[#6E5630] dark:text-[#E8C078]">
                    {tr(lang, 'Status:', 'الحالة:')} {apt.status.replace('_', ' ')}
                    {apt.clinicalNotes
                      ? ` · ${tr(lang, 'Doctor Note:', 'ملاحظة الطبيب:')} ${apt.clinicalNotes}`
                      : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PDPL / HIPAA SECURE MESSAGING */}
      {activeTab === 'messages' && (
        <section className="egypt-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-[#DFD2B8] dark:border-[#34373D] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                {tr(lang, 'PDPL / HIPAA-Encrypted Care Team Messaging', 'الرسائل المشفرة مع الفريق الطبي')}
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Direct end-to-end protected clinical thread with', 'تواصل مباشر ومشفر مع')}{' '}
                {patient.attendingDoctorName}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-[#0E5A58] dark:text-[#4CD4C5] font-medium">
              <Lock className="w-3.5 h-3.5" /> {tr(lang, 'Encrypted Channel', 'قناة مشفرة')}
            </span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pe-1">
            {messages.map((m) => (
              <div
                key={m.messageId}
                className={`p-3.5 rounded-lg border text-sm space-y-1 ${
                  m.senderRole === 'patient'
                    ? 'bg-[#E8F4F1] dark:bg-[#122D2C] border-[#0E5A58]/25 dark:border-[#2DD4BF]/30'
                    : 'bg-[#F6F0E4] dark:bg-[#1E232D] border-[#DFD2B8] dark:border-[#34373D]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9C9486]">
                  <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{m.senderName}</span>
                  <span className="font-mono tabular-nums">{m.timestampLabel}</span>
                </div>
                <p className="text-[#1C1917] dark:text-[#F4EFE4] leading-relaxed">{m.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendPatientMessage} className="flex gap-2 pt-2 border-t border-[#DFD2B8] dark:border-[#34373D]">
            <input
              type="text"
              aria-label="Message your doctor"
              value={msgDraft}
              onChange={(e) => setMsgDraft(e.target.value)}
              placeholder={tr(
                lang,
                'Ask about a symptom, dose timing, or refill...',
                'اسأل عن الأعراض أو موعد الجرعة أو تجديد الروشتة...'
              )}
              className="flex-1 px-3 py-2 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
            >
              {tr(lang, 'Send Secure Message', 'إرسال رسالة آمنة')}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
