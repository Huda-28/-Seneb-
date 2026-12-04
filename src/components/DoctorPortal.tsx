import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Eye,
  FilePlus2,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  MessageSquare,
  PauseCircle,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  getDrugClassLocalized,
  getDrugNameLocalized,
  tr,
} from '../clinical/i18n';
import {
  checkLabOrderStatus,
  circularMinuteDistance,
  DRUG_FORMULARY,
  evaluatePrescriptionSafety,
  findInteractionBetween,
  getDrugById,
  hhmmToMinutes,
  LAB_CATALOG_SECTIONS,
  registerDynamicDrugDefinitions,
  resolveCatalogDrugToSafetyDefinition,
  searchDrugs,
} from '../clinical/pharmacology';
import { fetchFdaClinicalInfo, useEgyptDrugSearch } from '../clinical/useEgyptDrugSearch';
import { DOCTORS_DIRECTORY } from '../clinical/seedData';
import {
  Appointment,
  AuditLogEntry,
  CareMessage,
  ClinicalAlert,
  DiagnosisRecord,
  DiagnosticFileRecord,
  DrugDefinition,
  EgyptCatalogDrug,
  FdaMonographInfo,
  LabCatalogItem,
  LabOrder,
  LabResult,
  Language,
  PatientRecord,
  Prescription,
  RecoveryMilestone,
} from '../clinical/types';
import { CaseProgressionPanel } from './CaseProgressionPanel';
import { CaseReportModal } from './CaseReportModal';
import { AnkhSanctuarySeal, LotusDivider } from './EgyptianMotifs';

const DIAGNOSIS_PRESETS = [
  { conditionEn: 'Atrial Fibrillation (AFib)', conditionAr: 'ارتجاف أذيني', icd: 'I48.91' },
  { conditionEn: 'Chronic Kidney Disease Stage 3b', conditionAr: 'قصور كلوي مزمن', icd: 'N18.32' },
  { conditionEn: 'Primary Hypothyroidism', conditionAr: 'قصور الغدة الدرقية', icd: 'E03.9' },
  { conditionEn: 'Type 2 Diabetes Mellitus', conditionAr: 'السكري من النوع الثاني', icd: 'E11.9' },
];

export type DoctorTab = 'overview' | 'prescribe' | 'schedule' | 'messages' | 'audit';

interface DoctorPortalProps {
  lang: Language;
  activeTab: DoctorTab;
  onChangeTab: (tab: DoctorTab) => void;
  patients: PatientRecord[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  prescriptions: Prescription[];
  labResults: LabResult[];
  diagnoses: DiagnosisRecord[];
  labOrders: LabOrder[];
  diagnosticFiles: DiagnosticFileRecord[];
  appointments: Appointment[];
  messages: CareMessage[];
  milestones: RecoveryMilestone[];
  auditLogs: AuditLogEntry[];
  maskPhi: boolean;
  strictBlockContraindicated: boolean;
  onAddPrescription: (input: {
    patientId: string;
    drugId: string;
    doseMg: number;
    frequencyPerDay: number;
    scheduledTimes: string[];
    prescribedBy: string;
    instructions: string;
    overrideReason?: string;
    drugOverride?: DrugDefinition;
  }) => Promise<void>;
  onDiscontinuePrescription: (
    prescriptionId: string,
    actorName: string,
    actorRole?: 'doctor' | 'pharmacist'
  ) => Promise<void>;
  onSyncEhr: (patientId: string, actorName: string) => Promise<{ addedDrugName: string | null }>;
  onAddDiagnosis: (input: {
    patientId: string;
    conditionName: string;
    icdCode?: string;
    severity: 'mild' | 'moderate' | 'severe';
    status: 'active' | 'chronic' | 'resolved';
    clinicalNotes: string;
    diagnosedBy: string;
  }) => Promise<void>;
  onUpdateDiagnosisStatus: (
    diagnosisId: string,
    status: 'active' | 'chronic' | 'resolved',
    severity: 'mild' | 'moderate' | 'severe',
    clinicalNotes: string,
    actorName: string
  ) => Promise<void>;
  onOrderLabTests: (input: {
    patientId: string;
    items: LabCatalogItem[];
    section: string;
    priority: 'routine' | 'urgent';
    notes?: string;
    orderedBy: string;
  }) => Promise<{ createdCount: number; skippedCodes: string[] }>;
  onAddLabResult: (input: {
    patientId: string;
    testName: string;
    code: string;
    value: number;
    unit: string;
    referenceRange: string;
    flag: 'normal' | 'high' | 'low' | 'critical';
    recordedBy: string;
  }) => Promise<void>;
  onUploadDiagnosticFile: (input: {
    patientId: string;
    category: 'radiology' | 'lab_report';
    modality: string;
    title: string;
    fileName: string;
    mimeType: string;
    sizeKb: number;
    findingsSummary: string;
    recordedBy: string;
    previewDataUrl?: string;
  }) => Promise<void>;
  onUpdateAppointment: (
    appointmentId: string,
    status: 'checked_in' | 'completed' | 'cancelled',
    clinicalNotes: string,
    actorName: string
  ) => Promise<void>;
  onSendMessage: (input: {
    patientId: string;
    senderRole: 'doctor' | 'patient';
    senderName: string;
    body: string;
  }) => Promise<void>;
  onLogAudit: (entry: {
    actorName: string;
    actorRole: 'doctor' | 'pharmacist' | 'patient' | 'admin' | 'system';
    action: string;
    resourceType: string;
    summary: string;
  }) => Promise<void>;
}

const LAB_TEMPLATES = [
  { code: 'EGFR', testName: 'Estimated GFR', testNameAr: 'معدل الترشيح الكبيبي (eGFR)', unit: 'mL/min', referenceRange: '> 60' },
  { code: 'K', testName: 'Serum Potassium', testNameAr: 'بوتاسيوم الدم', unit: 'mEq/L', referenceRange: '3.5 - 5.0' },
  { code: 'INR', testName: 'Prothrombin INR', testNameAr: 'سيولة الدم (INR)', unit: 'ratio', referenceRange: '2.0 - 3.0' },
  { code: 'HGB', testName: 'Hemoglobin', testNameAr: 'الهيموجلوبين', unit: 'g/dL', referenceRange: '13.5 - 17.5' },
  { code: 'HBA1C', testName: 'Hemoglobin A1c', testNameAr: 'السكر التراكمي (HbA1c)', unit: '%', referenceRange: '< 5.7' },
  { code: 'TSH', testName: 'Thyroid Stimulating Hormone (TSH)', testNameAr: 'هرمون الغدة الدرقية (TSH)', unit: 'mIU/L', referenceRange: '0.4 - 4.0' },
  { code: 'CREAT', testName: 'Serum Creatinine', testNameAr: 'كرياتينين الدم', unit: 'mg/dL', referenceRange: '0.7 - 1.3' },
  { code: 'ALT', testName: 'Liver ALT (SGPT)', testNameAr: 'إنزيم الكبد (ALT)', unit: 'U/L', referenceRange: '7 - 56' },
  { code: 'VITD', testName: '25-OH Vitamin D', testNameAr: 'تحليل فيتامين د', unit: 'ng/mL', referenceRange: '30 - 80' },
];

function computeLabFlag(code: string, value: number): 'normal' | 'high' | 'low' | 'critical' {
  if (code === 'EGFR') {
    if (value < 30) return 'critical';
    if (value < 60) return 'low';
    return 'normal';
  }
  if (code === 'K') {
    if (value >= 5.5 || value < 3.0) return 'critical';
    if (value > 5.0) return 'high';
    if (value < 3.5) return 'low';
    return 'normal';
  }
  if (code === 'INR') {
    if (value > 4.0) return 'critical';
    if (value > 3.0) return 'high';
    if (value < 2.0) return 'low';
    return 'normal';
  }
  if (code === 'HGB') {
    if (value < 9.0) return 'critical';
    if (value < 13.5) return 'low';
    if (value > 17.5) return 'high';
    return 'normal';
  }
  if (code === 'TSH') {
    if (value > 10 || value < 0.1) return 'high';
    if (value > 4.0 || value < 0.4) return 'low';
    return 'normal';
  }
  if (code === 'CREAT') {
    if (value > 3.0) return 'critical';
    if (value > 1.3) return 'high';
    return 'normal';
  }
  if (code === 'ALT') {
    if (value > 150) return 'critical';
    if (value > 56) return 'high';
    return 'normal';
  }
  if (code === 'VITD') {
    if (value < 15) return 'low';
    if (value < 30) return 'low';
    return 'normal';
  }
  if (value >= 9.0) return 'critical';
  if (value >= 6.5) return 'high';
  return 'normal';
}

function maskValue(raw: string, maskPhi: boolean, keepLast = 3): string {
  if (!maskPhi) return raw;
  if (raw.length <= keepLast) return '••••';
  return `••••${raw.slice(-keepLast)}`;
}

export function DoctorPortal({
  lang,
  activeTab,
  onChangeTab,
  patients,
  selectedPatientId,
  onSelectPatient,
  prescriptions,
  labResults,
  diagnoses,
  labOrders,
  diagnosticFiles,
  appointments,
  messages,
  milestones,
  auditLogs,
  maskPhi,
  strictBlockContraindicated,
  onAddPrescription,
  onDiscontinuePrescription,
  onSyncEhr,
  onAddDiagnosis,
  onUpdateDiagnosisStatus,
  onOrderLabTests,
  onAddLabResult,
  onUploadDiagnosticFile,
  onUpdateAppointment,
  onSendMessage,
  onLogAudit,
}: DoctorPortalProps) {
  const activeDoctor = DOCTORS_DIRECTORY[0];
  const doctorDisplayName = lang === 'ar' ? activeDoctor.nameAr : activeDoctor.name;
  const doctorDisplaySpecialty =
    lang === 'ar' ? activeDoctor.specialtyAr : activeDoctor.specialty;

  const [patientQuery, setPatientQuery] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Smart medication search & prescribing form state
  const [drugQuery, setDrugQuery] = useState('');
  const [drugSearchScope, setDrugSearchScope] = useState<'curated' | 'egypt_all'>('curated');
  const [selectedDrugId, setSelectedDrugId] = useState<string>('enalapril');
  const [selectedRegistryDrugDef, setSelectedRegistryDrugDef] = useState<DrugDefinition | null>(null);
  const [fdaMonograph, setFdaMonograph] = useState<FdaMonographInfo | null>(null);
  const [fdaLoading, setFdaLoading] = useState(false);
  const [doseMg, setDoseMg] = useState<string>('10');
  const [frequencyPerDay, setFrequencyPerDay] = useState<number>(2);
  const [scheduledTimesText, setScheduledTimesText] = useState<string>('08:00, 20:00');
  const [instructions, setInstructions] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [rxFeedback, setRxFeedback] = useState<string | null>(null);

  // Diagnosis form state
  const [dxCondition, setDxCondition] = useState('');
  const [dxIcd, setDxIcd] = useState('');
  const [dxSeverity, setDxSeverity] = useState<'mild' | 'moderate' | 'severe'>('moderate');
  const [dxStatus, setDxStatus] = useState<'active' | 'chronic' | 'resolved'>('active');
  const [dxNotes, setDxNotes] = useState('');
  const [dxFeedback, setDxFeedback] = useState<string | null>(null);

  // Categorized Lab & Radiology dropdown checklist ordering state
  const [openLabSectionId, setOpenLabSectionId] = useState<string | null>(
    LAB_CATALOG_SECTIONS[0].sectionId
  );
  const [checkedTestCodes, setCheckedTestCodes] = useState<Record<string, boolean>>({});
  const [orderPriority, setOrderPriority] = useState<'routine' | 'urgent'>('routine');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const [previewRecentTest, setPreviewRecentTest] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  // Manual Lab form state
  const [labCode, setLabCode] = useState<string>('EGFR');
  const [labValue, setLabValue] = useState<string>('');
  const [labError, setLabError] = useState<string | null>(null);

  // Radiology / Diagnostic File Upload state
  const [uploadCategory, setUploadCategory] = useState<'radiology' | 'lab_report'>('radiology');
  const [uploadModality, setUploadModality] = useState<string>('CXR — Chest X-Ray');
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadFindings, setUploadFindings] = useState<string>('');
  const [selectedFileMeta, setSelectedFileMeta] = useState<{
    fileName: string;
    mimeType: string;
    sizeKb: number;
    previewDataUrl?: string;
  } | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<DiagnosticFileRecord | null>(null);

  // Schedule filter & notes editing
  const [aptFilter, setAptFilter] = useState<'all' | 'scheduled' | 'checked_in' | 'completed'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Message compose
  const [replyDraft, setReplyDraft] = useState('');

  // SOTA Gemini 4 Clinical & Radiology Diagnostic Assist state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{
    patientId: string;
    model: string;
    clinicalSummary: string;
    differentialConsiderations: string[];
    suggestedWorkup: string[];
    medicationCorrelations: string[];
    disclaimer: string;
  } | null>(null);

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        (p.nationalId || '').toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
    );
  }, [patients, patientQuery]);

  const currentPatient = useMemo(
    () => patients.find((p) => p.patientId === selectedPatientId) || patients[0],
    [patients, selectedPatientId]
  );

  const patientRx = useMemo(
    () => prescriptions.filter((rx) => rx.patientId === currentPatient?.patientId),
    [prescriptions, currentPatient]
  );

  const activePatientRx = useMemo(
    () => patientRx.filter((rx) => rx.status === 'active'),
    [patientRx]
  );

  const patientLabs = useMemo(
    () => labResults.filter((l) => l.patientId === currentPatient?.patientId),
    [labResults, currentPatient]
  );

  const patientDiagnoses = useMemo(
    () => diagnoses.filter((d) => d.patientId === currentPatient?.patientId),
    [diagnoses, currentPatient]
  );

  const patientLabOrders = useMemo(
    () => labOrders.filter((o) => o.patientId === currentPatient?.patientId),
    [labOrders, currentPatient]
  );

  const patientFiles = useMemo(
    () => diagnosticFiles.filter((f) => f.patientId === currentPatient?.patientId),
    [diagnosticFiles, currentPatient]
  );

  const patientMessages = useMemo(
    () => messages.filter((m) => m.patientId === currentPatient?.patientId),
    [messages, currentPatient]
  );

  const patientMilestones = useMemo(
    () => milestones.filter((m) => m.patientId === currentPatient?.patientId),
    [milestones, currentPatient]
  );

  // Smart Drug Search matching Brand (EN/AR), Generic Active Ingredient, or Class
  const matchingDrugs = useMemo(() => searchDrugs(drugQuery), [drugQuery]);
  const egyptRegistrySearch = useEgyptDrugSearch(drugQuery, drugSearchScope === 'egypt_all');

  // Active regimen cross-check
  const activeRegimenAlerts = useMemo(() => {
    if (!currentPatient) return [];
    const findings: ClinicalAlert[] = [];
    for (let i = 0; i < activePatientRx.length; i += 1) {
      const rx = activePatientRx[i];
      for (let j = i + 1; j < activePatientRx.length; j += 1) {
        const other = activePatientRx[j];
        const rule = findInteractionBetween(
          { drugId: rx.drugId, drugClass: rx.drugClass, genericName: rx.genericName },
          { drugId: other.drugId, drugClass: other.drugClass, genericName: other.genericName }
        );
        if (rule) {
          if (rule.minSeparationMinutes) {
            const hasTimingConflict = rx.scheduledTimes.some((tA) =>
              other.scheduledTimes.some(
                (tB) =>
                  circularMinuteDistance(hhmmToMinutes(tA), hhmmToMinutes(tB)) <
                  rule.minSeparationMinutes!
              )
            );
            if (!hasTimingConflict) continue;
          }
          findings.push({
            id: `reg_${rule.id}_${rx.prescriptionId}`,
            category: 'interaction',
            severity: rule.severity,
            title: `${rx.drugName} + ${other.drugName}: ${rule.title}`,
            detail: rule.mechanism,
            recommendation: rule.recommendation,
          });
        }
      }
      const others = activePatientRx.filter((o) => o.prescriptionId !== rx.prescriptionId);
      const singleCheck = evaluatePrescriptionSafety(
        { drugId: rx.drugId, doseMg: rx.doseMg, frequencyPerDay: rx.frequencyPerDay },
        others,
        currentPatient,
        patientLabs
      );
      singleCheck.alerts
        .filter((a) => a.category === 'renal_lab' || a.category === 'allergy')
        .forEach((a) => {
          if (!findings.some((f) => f.title === a.title)) {
            findings.push(a);
          }
        });
    }
    return findings;
  }, [activePatientRx, currentPatient, patientLabs]);

  // Live e-Prescribing safety check
  const selectedDrug =
    (selectedRegistryDrugDef?.id === selectedDrugId ? selectedRegistryDrugDef : undefined) ||
    getDrugById(selectedDrugId) ||
    DRUG_FORMULARY[0];
  const parsedDose = Number(doseMg) || 0;
  const rxSafety = useMemo(() => {
    if (!currentPatient) return { alerts: [], highestSeverity: 'none' as const };
    return evaluatePrescriptionSafety(
      {
        drugId: selectedDrug.id,
        doseMg: parsedDose > 0 ? parsedDose : selectedDrug.defaultDoseMg,
        frequencyPerDay,
        drugDefinition: selectedDrug,
      },
      activePatientRx,
      currentPatient,
      patientLabs
    );
  }, [selectedDrug, parsedDose, frequencyPerDay, activePatientRx, currentPatient, patientLabs]);

  const isHardBlocked =
    strictBlockContraindicated && rxSafety.highestSeverity === 'contraindicated';
  const requiresOverride =
    !isHardBlocked &&
    (rxSafety.highestSeverity === 'contraindicated' || rxSafety.highestSeverity === 'major');

  const handleSelectDrug = (drugId: string) => {
    setSelectedDrugId(drugId);
    setSelectedRegistryDrugDef(null);
    setFdaMonograph(null);
    const drug = getDrugById(drugId);
    if (drug) {
      setDoseMg(String(drug.defaultDoseMg));
      setFrequencyPerDay(drug.defaultTimes.length);
      setScheduledTimesText(drug.defaultTimes.join(', '));
      setInstructions(lang === 'ar' ? drug.absorptionAdviceAr : drug.absorptionAdviceEn);
      setOverrideReason('');
      setRxFeedback(null);
    }
  };

  const handleSelectEgyptDrug = (item: EgyptCatalogDrug) => {
    const mapped = resolveCatalogDrugToSafetyDefinition(item);
    registerDynamicDrugDefinitions([mapped]);
    setSelectedRegistryDrugDef(mapped);
    setSelectedDrugId(mapped.id);
    setFdaMonograph(null);
    setDoseMg(String(mapped.defaultDoseMg));
    setFrequencyPerDay(mapped.defaultTimes.length);
    setScheduledTimesText(mapped.defaultTimes.join(', '));
    setInstructions(lang === 'ar' ? mapped.absorptionAdviceAr : mapped.absorptionAdviceEn);
    setOverrideReason('');
    setRxFeedback(null);
  };

  const handleLoadDoctorFdaInfo = async () => {
    setFdaLoading(true);
    const info = await fetchFdaClinicalInfo(selectedDrug.genericName);
    setFdaMonograph(info);
    setFdaLoading(false);
  };

  const handleSubmitPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || parsedDose <= 0 || isHardBlocked) return;
    if (requiresOverride && overrideReason.trim().length < 8) {
      setRxFeedback(
        tr(
          lang,
          'Please enter a clinical justification (min 8 characters) to override a major/contraindicated safety alert, or choose a safe alternative.',
          'يرجى إدخال المبرر الطبي (٨ أحرف على الأقل) لتجاوز التنبيه الدوائي، أو اختيار بديل آمن من القائمة.'
        )
      );
      return;
    }
    const times = scheduledTimesText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{2}:\d{2}$/.test(s));
    const finalTimes =
      times.length > 0 ? times.slice(0, 8) : selectedDrug.defaultTimes.slice(0, frequencyPerDay);

    await onAddPrescription({
      patientId: currentPatient.patientId,
      drugId: selectedDrug.id,
      doseMg: parsedDose,
      frequencyPerDay,
      scheduledTimes: finalTimes,
      prescribedBy: activeDoctor.name,
      instructions: instructions.trim() || selectedDrug.administrationNote,
      overrideReason: requiresOverride ? overrideReason.trim() : undefined,
      drugOverride: selectedDrug.egyptRegistryId ? selectedDrug : undefined,
    });
    setOverrideReason('');
    const loc = getDrugNameLocalized(
      selectedDrug.id,
      selectedDrug.brandName,
      selectedDrug.genericName,
      lang
    );
    setRxFeedback(
      tr(
        lang,
        `Order submitted for ${loc.brand} (${loc.generic}) ${parsedDose}${selectedDrug.unit}. Routed to Clinical Pharmacist queue.`,
        `تم تسجيل الوصفة لـ ${loc.brand} (${loc.generic}) بجرعة ${parsedDose}${selectedDrug.unit} وإرسالها لمراجعة الصيدلي الإكلينيكي.`
      )
    );
    onChangeTab('overview');
  };

  const handleEhrSyncClick = async () => {
    if (!currentPatient || isSyncing) return;
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const res = await onSyncEhr(currentPatient.patientId, activeDoctor.name);
      setSyncMessage(
        res.addedDrugName
          ? tr(
              lang,
              `UHIA / EHR Sync Complete: Pulled external prescription ${res.addedDrugName} and updated interaction checks.`,
              `اكتملت مزامنة السجل الطبي الموحد: تم استيراد ${res.addedDrugName} وتحديث فحص التفاعلات الدوائية.`
            )
          : tr(
              lang,
              'UHIA / EHR Sync Complete: External FHIR medication list verified with no unrecorded orders.',
              'اكتملت مزامنة السجل الطبي: قائمة الأدوية الخارجية مطابقة ولا توجد وصفات غير مسجلة.'
            )
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddDiagnosisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || dxCondition.trim().length < 2 || dxNotes.trim().length < 2) return;
    await onAddDiagnosis({
      patientId: currentPatient.patientId,
      conditionName: dxCondition.trim(),
      icdCode: dxIcd.trim() || undefined,
      severity: dxSeverity,
      status: dxStatus,
      clinicalNotes: dxNotes.trim(),
      diagnosedBy: activeDoctor.name,
    });
    setDxCondition('');
    setDxIcd('');
    setDxNotes('');
    setDxFeedback(
      tr(lang, 'Physician diagnosis recorded to patient chart.', 'تم حفظ التشخيص الطبي في ملف المريض بنجاح.')
    );
  };

  const selectedCatalogItems = useMemo(() => {
    const items: { item: LabCatalogItem; sectionTitle: string }[] = [];
    for (const sec of LAB_CATALOG_SECTIONS) {
      for (const it of sec.items) {
        if (checkedTestCodes[it.code]) {
          items.push({ item: it, sectionTitle: sec.titleEn });
        }
      }
    }
    return items;
  }, [checkedTestCodes]);

  const handleSubmitLabOrders = async () => {
    if (!currentPatient || selectedCatalogItems.length === 0) return;
    // Group by section and send
    const bySection = new Map<string, LabCatalogItem[]>();
    for (const entry of selectedCatalogItems) {
      const arr = bySection.get(entry.sectionTitle) || [];
      arr.push(entry.item);
      bySection.set(entry.sectionTitle, arr);
    }

    let totalCreated = 0;
    const allSkipped: string[] = [];
    for (const [secTitle, items] of bySection.entries()) {
      const res = await onOrderLabTests({
        patientId: currentPatient.patientId,
        items,
        section: secTitle,
        priority: orderPriority,
        notes: orderNotes.trim() || undefined,
        orderedBy: activeDoctor.name,
      });
      totalCreated += res.createdCount;
      allSkipped.push(...res.skippedCodes);
    }

    setCheckedTestCodes({});
    setOrderNotes('');
    if (totalCreated > 0) {
      setOrderFeedback(
        tr(
          lang,
          `Sent ${totalCreated} lab/imaging request(s) to patient.${allSkipped.length ? ` Skipped duplicate pending: ${allSkipped.join(', ')}.` : ''}`,
          `تم إرسال ${totalCreated} طلب تحليل/أشعة للمريض بنجاح.${allSkipped.length ? ` تم منع تكرار: ${allSkipped.join('، ')}.` : ''}`
        )
      );
    } else if (allSkipped.length > 0) {
      setOrderFeedback(
        tr(
          lang,
          `Duplicate order prevented: ${allSkipped.join(', ')} already pending for this patient.`,
          `تم منع التكرار: التحاليل (${allSkipped.join('، ')}) مطلوبة بالفعل للمريض.`
        )
      );
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient) return;
    const num = Number(labValue);
    if (!labValue.trim() || Number.isNaN(num) || num < 0) {
      setLabError(
        tr(lang, 'Enter a valid non-negative numeric lab value.', 'أدخل قيمة رقمية صحيحة للتحليل.')
      );
      return;
    }
    setLabError(null);
    const tpl = LAB_TEMPLATES.find((t) => t.code === labCode) || LAB_TEMPLATES[0];
    const flag = computeLabFlag(tpl.code, num);
    await onAddLabResult({
      patientId: currentPatient.patientId,
      testName: tpl.testName,
      code: tpl.code,
      value: num,
      unit: tpl.unit,
      referenceRange: tpl.referenceRange,
      flag,
      recordedBy: activeDoctor.name,
    });
    setLabValue('');
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : undefined;
        setSelectedFileMeta({
          fileName: file.name,
          mimeType: file.type || 'image/png',
          sizeKb,
          previewDataUrl: result,
        });
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedFileMeta({
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        sizeKb,
      });
    }
  };

  const handleUploadDiagnosticSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || !uploadTitle.trim() || !uploadFindings.trim()) return;
    const meta = selectedFileMeta || {
      fileName: `${uploadModality.split(' ')[0].toLowerCase()}_${currentPatient.mrn.toLowerCase()}.pdf`,
      mimeType: uploadCategory === 'radiology' ? 'image/png' : 'application/pdf',
      sizeKb: 310,
    };
    await onUploadDiagnosticFile({
      patientId: currentPatient.patientId,
      category: uploadCategory,
      modality: uploadModality,
      title: uploadTitle.trim(),
      fileName: meta.fileName,
      mimeType: meta.mimeType,
      sizeKb: meta.sizeKb,
      findingsSummary: uploadFindings.trim(),
      recordedBy: activeDoctor.name,
      previewDataUrl: meta.previewDataUrl,
    });
    setUploadTitle('');
    setUploadFindings('');
    setSelectedFileMeta(null);
    setUploadFeedback(
      tr(
        lang,
        'Diagnostic file & structured clinical findings indexed (AI-ready schema v1).',
        'تم حفظ ملف الأشعة/التحليل والبيانات المهيكلة وجاهز لميزات الذكاء الاصطناعي المستقبلية.'
      )
    );
  };

  const handleSendDoctorReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || !replyDraft.trim()) return;
    await onSendMessage({
      patientId: currentPatient.patientId,
      senderRole: 'doctor',
      senderName: activeDoctor.name,
      body: replyDraft.trim(),
    });
    setReplyDraft('');
  };

  const filteredAppointments = useMemo(() => {
    if (aptFilter === 'all') return appointments;
    return appointments.filter((a) => a.status === aptFilter);
  }, [appointments, aptFilter]);

  if (!currentPatient) {
    return (
      <div className="p-8 text-sm text-[#57534E] dark:text-[#A9A192]">
        {tr(lang, 'No patient records found in workspace.', 'لا توجد سجلات مرضى حالياً.')}
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Sidebar: Attending Roster & Patient Selector */}
      <aside className="egypt-card p-4 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#DFD2B8] dark:border-[#34373D]">
          <img
            src={activeDoctor.avatarUrl}
            alt={doctorDisplayName}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-lg object-cover bg-[#F6F0E4] dark:bg-[#1E232D] ring-2 ring-[#C5933A]/55 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4] truncate">{doctorDisplayName}</p>
            <p className="text-xs text-[#57534E] dark:text-[#A9A192] truncate">{doctorDisplaySpecialty}</p>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="patient-roster-search" className="text-xs font-semibold text-[#44403C] dark:text-[#D5CEC0] block">
            {tr(lang, 'Patient Roster', 'قائمة المرضى')}
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] dark:text-[#9C9486] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="patient-roster-search"
              type="text"
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              placeholder={tr(lang, 'Search name, MRN, NID...', 'الاسم أو الرقم الطبي/القومي...')}
              className="w-full ps-9 pe-9 py-2 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
            />
            {patientQuery && (
              <button
                type="button"
                onClick={() => setPatientQuery('')}
                aria-label={tr(lang, 'Clear patient search', 'مسح البحث')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#78716C] dark:text-[#9C9486] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:bg-[#EAE0CC]/70 dark:hover:bg-[#2E3543]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2" role="list" aria-label={tr(lang, 'Assigned patients', 'المرضى المسجلون')}>
          {filteredPatients.map((patient) => {
            const isSelected = patient.patientId === currentPatient.patientId;
            const count = prescriptions.filter(
              (r) => r.patientId === patient.patientId && r.status === 'active'
            ).length;
            return (
              <button
                key={patient.patientId}
                type="button"
                onClick={() => {
                  onSelectPatient(patient.patientId);
                  setSyncMessage(null);
                  setRxFeedback(null);
                  setOrderFeedback(null);
                  setPreviewRecentTest(null);
                }}
                className={`w-full text-start p-3 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-[#F6F0E4] dark:bg-[#1E232D] border-[#0E5A58] dark:border-[#2DD4BF] ring-1 ring-[#C5933A]/50 text-[#1C1917] dark:text-[#F4EFE4]'
                    : 'bg-white dark:bg-[#161A22] border-[#DFD2B8] dark:border-[#34373D] hover:bg-[#FBF8F1] dark:hover:bg-[#222834] text-[#44403C] dark:text-[#D5CEC0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{patient.fullName}</span>
                  <span className="text-xs text-[#57534E] dark:text-[#A9A192] shrink-0">
                    <span dir="ltr" className="font-mono tabular-nums font-semibold text-[#0E5A58] dark:text-[#4CD4C5]">
                      {count}
                    </span>{' '}
                    {tr(lang, 'Rx', 'دواء')}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#57534E] dark:text-[#A9A192] font-mono tabular-nums">
                  <span className="whitespace-nowrap shrink-0" dir="ltr">
                    {maskValue(patient.mrn, maskPhi, 3)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans truncate">{patient.department}</span>
                </div>
                {patient.allergies.length > 0 && (
                  <div className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-medium">
                    {tr(lang, 'Allergy:', 'حساسية:')} {patient.allergies.join(', ')}
                  </div>
                )}
              </button>
            );
          })}
          {filteredPatients.length === 0 && (
            <p className="text-xs text-[#57534E] dark:text-[#A9A192] py-3">
              {tr(lang, 'No matching patients found.', 'لا توجد نتائج مطابقة.')}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-2">
          <button
            type="button"
            onClick={() => onChangeTab('prescribe')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] border border-[#C5933A]/50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {tr(lang, 'New Prescription', 'إصدار وصفة طبية')}
          </button>
        </div>
      </aside>

      {/* Main Clinical Content */}
      <div className="space-y-6 min-w-0">
        {/* Patient Header, Acuity Snapshot & Actions */}
        <section className="egypt-card p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{currentPatient.fullName}</h1>
                <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A9A192]" dir="ltr">
                  {maskValue(currentPatient.mrn, maskPhi, 3)}
                </span>
                {currentPatient.nationalId && (
                  <>
                    <span aria-hidden="true" className="text-[#C5933A]">
                      ·
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A9A192]" dir="ltr">
                      {tr(lang, 'NID', 'قومي')}: {maskValue(currentPatient.nationalId, maskPhi, 4)}
                    </span>
                  </>
                )}
                {currentPatient.governorate && (
                  <>
                    <span aria-hidden="true" className="text-[#C5933A]">
                      ·
                    </span>
                    <span className="text-xs text-[#44403C] dark:text-[#D5CEC0]">{currentPatient.governorate}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#C5933A]">
                  ·
                </span>
                <span className="text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                  {tr(lang, 'Blood', 'الفصيلة')} {currentPatient.bloodType}
                </span>
              </div>
              <p className="text-sm text-[#44403C] dark:text-[#D5CEC0]">{currentPatient.conditions.join(' · ')}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {tr(lang, 'Allergies:', 'الحساسية:')}{' '}
                  {currentPatient.allergies.length > 0
                    ? currentPatient.allergies.join(', ')
                    : tr(lang, 'NKDA', 'لا توجد حساسية مسجلة')}
                </span>
                <span aria-hidden="true" className="text-[#C5933A]">
                  ·
                </span>
                <span className="text-[#57534E] dark:text-[#A9A192]">
                  {tr(lang, 'EHR:', 'السجل الطبي:')} {currentPatient.ehrSource} ({currentPatient.ehrSyncedAt})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsReportOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] border border-[#C5933A]/55 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                {tr(lang, 'Case Report', 'تقرير الحالة')}
              </button>
              <button
                type="button"
                onClick={handleEhrSyncClick}
                disabled={isSyncing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] dark:text-[#F4EFE4] bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing
                  ? tr(lang, 'Syncing EHR...', 'جاري المزامنة...')
                  : tr(lang, 'Sync UHIA / External EHR', 'مزامنة التأمين الصحي الشامل')}
              </button>
            </div>
          </div>

          {/* 4-Metric Patient Acuity Snapshot Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#DFD2B8] dark:border-[#34373D]">
            <div className="p-2.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
              <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Active Regimen', 'الأدوية النشطة')}
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#1C1917] dark:text-[#F4EFE4] mt-0.5" dir="ltr">
                {activePatientRx.length}
              </div>
            </div>
            <div className="p-2.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
              <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Diagnoses', 'التشخيصات')}
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#1C1917] dark:text-[#F4EFE4] mt-0.5" dir="ltr">
                {patientDiagnoses.length}
              </div>
            </div>
            <div className="p-2.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
              <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Pending Labs/Imaging', 'تحاليل وأشعة قيد التنفيذ')}
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#B45309] dark:text-[#FCD34D] mt-0.5" dir="ltr">
                {patientLabOrders.filter((o) => o.status === 'pending').length}
              </div>
            </div>
            <div className="p-2.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
              <div className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                {tr(lang, 'Safety Screening', 'فحص التعارضات')}
              </div>
              <div
                className={`text-sm font-semibold mt-1 ${
                  activeRegimenAlerts.length > 0 ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#15803D] dark:text-[#6EE7B7]'
                }`}
              >
                {activeRegimenAlerts.length > 0
                  ? `${activeRegimenAlerts.length} ${tr(lang, 'Flagged', 'تنبيه نشط')}`
                  : tr(lang, 'Cleared', 'آمن بدون تعارض')}
              </div>
            </div>
          </div>

          {syncMessage && (
            <div
              role="status"
              className="p-3 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 rounded-lg flex items-center gap-2 text-sm text-[#094240] dark:text-[#7CE5D8]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
              <span>{syncMessage}</span>
            </div>
          )}

          {rxFeedback && (
            <div
              role="status"
              className="p-3 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#C5933A]/50 rounded-lg flex items-center gap-2 text-sm text-[#1C1917] dark:text-[#F4EFE4]"
            >
              <ClipboardCheck className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
              <span>{rxFeedback}</span>
            </div>
          )}

          {/* Contextual Workspace Tab Switcher (mobile only; desktop uses Top Bar nav) */}
          <div className="flex md:hidden items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg overflow-x-auto" role="tablist">
            {(
              [
                { id: 'overview', label: tr(lang, 'Clinical Overview', 'الملف الطبي'), icon: Activity },
                { id: 'prescribe', label: tr(lang, 'e-Prescribe Guard', 'وصفة دوائية'), icon: Pill },
                { id: 'schedule', label: tr(lang, 'Doctor Schedule', 'الجدول والمواعيد'), icon: Calendar },
                { id: 'messages', label: tr(lang, 'Care Messages', 'الرسائل'), icon: MessageSquare },
                { id: 'audit', label: tr(lang, 'Audit Log', 'سجل التدقيق'), icon: FileText },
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs'
                      : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* TAB 1: CLINICAL OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Active Regimen Cross-Check Panel */}
            <section className="egypt-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Automated Regimen & Lab Safety Check', 'الفحص التلقائي لتعارضات الأدوية والتحاليل')}
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A9A192]">
                  {activeRegimenAlerts.length}{' '}
                  {tr(lang, activeRegimenAlerts.length === 1 ? 'alert' : 'alerts', 'تنبيه')}
                </span>
              </div>

              {activeRegimenAlerts.length === 0 ? (
                <div className="p-3.5 bg-[#F2FBF6] dark:bg-[#10291F] border border-[#A7DFC0] dark:border-[#1E6041] rounded-lg flex items-center gap-2.5 text-sm text-[#166534] dark:text-[#6EE7B7]">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#6EE7B7] shrink-0" />
                  <span>
                    {tr(
                      lang,
                      `All ${activePatientRx.length} active medications are cleared against drug-drug interactions, patient allergies, and latest lab thresholds.`,
                      `جميع الأدوية النشطة (${activePatientRx.length}) خالية من التعارضات الدوائية والحساسية ومتوافقة مع أحدث التحاليل.`
                    )}
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeRegimenAlerts.map((alert) => {
                    const isCritical =
                      alert.severity === 'contraindicated' || alert.severity === 'major';
                    return (
                      <div
                        key={alert.id}
                        className={`p-3.5 rounded-lg border space-y-1 ${
                          isCritical
                            ? 'bg-[#FEF2F2] dark:bg-[#2D1517] border-[#FCA5A5] dark:border-[#7F1D1D] text-[#7F1D1D] dark:text-[#FCA5A5]'
                            : 'bg-[#FFFBEB] dark:bg-[#2A2110] border-[#E6C588] dark:border-[#78541E] text-[#78350F] dark:text-[#FCD34D]'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <ShieldAlert
                            className={`w-4 h-4 shrink-0 ${
                              isCritical ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#B45309] dark:text-[#FCD34D]'
                            }`}
                          />
                          <span>
                            [{alert.severity.toUpperCase()}] {alert.title}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed opacity-90">{alert.detail}</p>
                        <p className="text-xs font-medium">
                          {tr(lang, 'Action:', 'الإجراء:')} {alert.recommendation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Physician Diagnosis Entry & Diagnoses List */}
            <section className="egypt-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                  <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    {tr(lang, 'Physician Clinical Diagnoses', 'التشخيص الطبي للحالة')}
                  </h2>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A9A192]" dir="ltr">
                  {patientDiagnoses.length} {tr(lang, 'recorded', 'مسجل')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-[#6E5630] dark:text-[#E8C078] font-medium me-1">
                  {tr(lang, 'Quick presets:', 'تشخيصات سريعة:')}
                </span>
                {DIAGNOSIS_PRESETS.map((preset) => (
                  <button
                    key={preset.icd}
                    type="button"
                    onClick={() => {
                      setDxCondition(lang === 'ar' ? preset.conditionAr : preset.conditionEn);
                      setDxIcd(preset.icd);
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors whitespace-nowrap"
                  >
                    {lang === 'ar' ? preset.conditionAr : preset.conditionEn} ·{' '}
                    <span className="font-mono" dir="ltr">{preset.icd}</span>
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleAddDiagnosisSubmit}
                className="p-4 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-[1.5fr_120px_130px_130px] gap-3">
                  <div>
                    <label htmlFor="dx-condition" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Primary / Secondary Diagnosis', 'التشخيص الطبي')}
                    </label>
                    <input
                      id="dx-condition"
                      type="text"
                      value={dxCondition}
                      onChange={(e) => setDxCondition(e.target.value)}
                      placeholder={tr(lang, 'e.g. Paroxysmal Atrial Fibrillation', 'مثال: ارتجاف أذيني / قصور كلوي')}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <div>
                    <label htmlFor="dx-icd" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'ICD-10 Code', 'كود ICD-10')}
                    </label>
                    <input
                      id="dx-icd"
                      type="text"
                      dir="ltr"
                      value={dxIcd}
                      onChange={(e) => setDxIcd(e.target.value)}
                      placeholder="I48.0"
                      className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <div>
                    <label htmlFor="dx-severity" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Severity', 'الشدة')}
                    </label>
                    <select
                      id="dx-severity"
                      value={dxSeverity}
                      onChange={(e) =>
                        setDxSeverity(e.target.value as 'mild' | 'moderate' | 'severe')
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      <option value="mild">{tr(lang, 'Mild', 'بسيط')}</option>
                      <option value="moderate">{tr(lang, 'Moderate', 'متوسط')}</option>
                      <option value="severe">{tr(lang, 'Severe', 'شديد')}</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="dx-status" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Status', 'الحالة')}
                    </label>
                    <select
                      id="dx-status"
                      value={dxStatus}
                      onChange={(e) =>
                        setDxStatus(e.target.value as 'active' | 'chronic' | 'resolved')
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      <option value="active">{tr(lang, 'Active', 'نشط')}</option>
                      <option value="chronic">{tr(lang, 'Chronic', 'مزمن')}</option>
                      <option value="resolved">{tr(lang, 'Resolved', 'متعافى')}</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label htmlFor="dx-notes" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Clinical Assessment & Treatment Plan', 'التقييم السريري وخطة العلاج')}
                    </label>
                    <input
                      id="dx-notes"
                      type="text"
                      value={dxNotes}
                      onChange={(e) => setDxNotes(e.target.value)}
                      placeholder={tr(
                        lang,
                        'Clinical findings, differential notes, and target monitoring plan...',
                        'تفاصيل التشخيص الإكلينيكي وخطة المتابعة...'
                      )}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {tr(lang, 'Save Diagnosis', 'تسجيل التشخيص')}
                  </button>
                </div>
                {dxFeedback && (
                  <p role="status" className="text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
                    {dxFeedback}
                  </p>
                )}
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {patientDiagnoses.map((dx) => (
                  <div key={dx.diagnosisId} className="p-3.5 bg-[#FBF8F1]/60 dark:bg-[#1A1F28]/80 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                          {dx.conditionName}
                          {dx.icdCode && (
                            <span className="ms-2 text-xs font-mono text-[#0E5A58] dark:text-[#4CD4C5]" dir="ltr">
                              {dx.icdCode}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#57534E] dark:text-[#A9A192]">
                          {dx.diagnosedBy} · {dx.recordedAtLabel}
                        </div>
                      </div>
                      <select
                        aria-label={`Diagnosis status for ${dx.conditionName}`}
                        value={dx.status}
                        onChange={(e) =>
                          onUpdateDiagnosisStatus(
                            dx.diagnosisId,
                            e.target.value as 'active' | 'chronic' | 'resolved',
                            dx.severity,
                            dx.clinicalNotes,
                            activeDoctor.name
                          )
                        }
                        className="px-2 py-1 text-xs font-medium bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-md"
                      >
                        <option value="active">{tr(lang, 'Active', 'نشط')}</option>
                        <option value="chronic">{tr(lang, 'Chronic', 'مزمن')}</option>
                        <option value="resolved">{tr(lang, 'Resolved', 'متعافى')}</option>
                      </select>
                    </div>
                    <p className="text-xs text-[#44403C] dark:text-[#D5CEC0] leading-relaxed">{dx.clinicalNotes}</p>
                    <div className="text-[11px] font-medium text-[#57534E] dark:text-[#A9A192]">
                      {tr(lang, 'Severity:', 'الشدة:')}{' '}
                      <span className={dx.severity === 'severe' ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#44403C] dark:text-[#D5CEC0]'}>
                        {dx.severity.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Categorized Lab & Radiology Ordering with Dropdown Checklists + Duplicate / Recent Guard */}
            <section className="egypt-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FilePlus2 className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                  <div>
                    <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {tr(
                        lang,
                        'Categorized Lab & Radiology Orders (Duplicate Guard)',
                        'طلب التحاليل والأشعة حسب القسم (منع التكرار)'
                      )}
                    </h2>
                    <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                      {tr(
                        lang,
                        'Open any specialty section checklist. Pending orders are blocked from duplication and recent results open instantly.',
                        'اختر القسم لفتح قائمة التحاليل؛ يُمنع تكرار التحاليل المطلوبة مسبقاً وتظهر النتائج الحديثة فوراً.'
                      )}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] font-semibold">
                  {selectedCatalogItems.length} {tr(lang, 'selected', 'مختار')}
                </span>
              </div>

              {previewRecentTest && (
                <div
                  role="status"
                  className="p-3.5 bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 rounded-lg flex items-start justify-between gap-3 text-xs text-[#094240] dark:text-[#7CE5D8]"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold">{previewRecentTest.title}</div>
                    <div>{previewRecentTest.detail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewRecentTest(null)}
                    className="text-[#0E5A58] dark:text-[#4CD4C5] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] font-semibold shrink-0"
                  >
                    {tr(lang, 'Dismiss', 'إغلاق')}
                  </button>
                </div>
              )}

              {/* Categorized Sections with Dropdown Checklists */}
              <div className="space-y-2.5">
                {LAB_CATALOG_SECTIONS.map((section) => {
                  const isOpen = openLabSectionId === section.sectionId;
                  const sectionCheckedCount = section.items.filter(
                    (it) => checkedTestCodes[it.code]
                  ).length;
                  return (
                    <div
                      key={section.sectionId}
                      className="border border-[#DFD2B8] dark:border-[#34373D] rounded-lg overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenLabSectionId(isOpen ? null : section.sectionId)
                        }
                        className="w-full px-4 py-3 bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC]/75 flex items-center justify-between gap-3 text-start transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                            {lang === 'ar' ? section.titleAr : section.titleEn}
                          </span>
                          {sectionCheckedCount > 0 && (
                            <span className="px-2 py-0.5 text-[11px] font-mono bg-[#0E5A58] text-white rounded">
                              {sectionCheckedCount}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A9A192]">
                          <span className="font-mono tabular-nums" dir="ltr">
                            {section.items.length}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="divide-y divide-[#DFD2B8]/70 bg-white dark:bg-[#161A22]">
                          {section.items.map((item) => {
                            const guard = checkLabOrderStatus(
                              item.code,
                              currentPatient.patientId,
                              patientLabOrders,
                              patientLabs,
                              patientFiles
                            );
                            const isBlockedPending = guard.state === 'already_ordered';
                            const isChecked = !!checkedTestCodes[item.code];
                            return (
                              <div
                                key={item.code}
                                className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[#FBF8F1]/60 dark:hover:bg-[#222834]/80 transition-colors"
                              >
                                <label
                                  className={`flex items-center gap-2.5 text-sm ${
                                    isBlockedPending
                                      ? 'opacity-65 cursor-not-allowed'
                                      : 'cursor-pointer'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={isBlockedPending}
                                    checked={isChecked}
                                    onChange={(e) =>
                                      setCheckedTestCodes((prev) => ({
                                        ...prev,
                                        [item.code]: e.target.checked,
                                      }))
                                    }
                                    className="rounded border-[#DFD2B8] dark:border-[#34373D] text-[#0E5A58] dark:text-[#4CD4C5] focus:ring-[#0E5A58]"
                                  />
                                  <span className="font-medium text-[#1C1917] dark:text-[#F4EFE4]">
                                    {lang === 'ar' ? item.testNameAr : item.testName}
                                  </span>
                                  <span className="text-xs font-mono text-[#78716C] dark:text-[#9C9486]" dir="ltr">
                                    ({item.code})
                                  </span>
                                </label>

                                <div className="flex items-center gap-2 text-xs">
                                  {guard.state === 'already_ordered' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E6C588] dark:border-[#78541E] bg-[#FFFBEB] dark:bg-[#2A2110] text-[#92400E] dark:text-[#FCD34D] font-medium">
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                      {tr(lang, 'Already Requested (Pending)', 'مطلوب بالفعل (قيد التنفيذ)')}
                                    </span>
                                  )}
                                  {guard.state === 'recent_result' && guard.latestResult && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewRecentTest({
                                          title: `${guard.latestResult!.testName} (${guard.latestResult!.code}) — ${guard.latestResult!.recordedAtLabel}`,
                                          detail: `${tr(lang, 'Latest Result:', 'أحدث نتيجة:')} ${guard.latestResult!.value} ${guard.latestResult!.unit} (${tr(lang, 'Ref:', 'المرجع:')} ${guard.latestResult!.referenceRange}) · ${guard.latestResult!.flag.toUpperCase()}`,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 bg-[#E8F4F1] dark:bg-[#122D2C] text-[#0E5A58] dark:text-[#4CD4C5] hover:bg-[#D9EFEA] dark:hover:bg-[#183C3A] font-medium whitespace-nowrap transition-colors"
                                    >
                                      <Eye className="w-3 h-3" />
                                      {tr(lang, 'Recent Result:', 'نتيجة حديثة:')}{' '}
                                      <span dir="ltr" className="font-mono">
                                        {guard.latestResult.value} {guard.latestResult.unit}
                                      </span>
                                    </button>
                                  )}
                                  {guard.state === 'recent_result' && !guard.latestResult && guard.latestFile && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewFile(guard.latestFile!)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 bg-[#E8F4F1] dark:bg-[#122D2C] text-[#0E5A58] dark:text-[#4CD4C5] hover:bg-[#D9EFEA] dark:hover:bg-[#183C3A] font-medium whitespace-nowrap transition-colors"
                                    >
                                      <Eye className="w-3 h-3" />
                                      {tr(lang, 'View Recent Scan', 'عرض الأشعة الحديثة')}
                                    </button>
                                  )}
                                  {guard.state === 'clear' && (
                                    <span className="text-[#78716C] dark:text-[#9C9486] font-mono" dir="ltr">
                                      {item.referenceRange}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Order Submission Bar */}
              <div className="p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="w-full sm:w-36">
                  <label htmlFor="order-priority" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, 'Priority', 'الأولوية')}
                  </label>
                  <select
                    id="order-priority"
                    value={orderPriority}
                    onChange={(e) => setOrderPriority(e.target.value as 'routine' | 'urgent')}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                  >
                    <option value="routine">{tr(lang, 'Routine', 'روتيني')}</option>
                    <option value="urgent">{tr(lang, 'Urgent', 'عاجل')}</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label htmlFor="order-notes" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, 'Preparation Instructions for Patient', 'تعليمات التحضير للمريض')}
                  </label>
                  <input
                    id="order-notes"
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={tr(lang, 'e.g. 10-hour fasting sample', 'مثال: صيام ١٠ ساعات قبل السحب')}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                  />
                </div>
                <button
                  type="button"
                  disabled={selectedCatalogItems.length === 0}
                  onClick={handleSubmitLabOrders}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {tr(lang, 'Send Orders to Patient', 'إرسال الطلبات للمريض')} (
                  <span className="font-mono tabular-nums">{selectedCatalogItems.length}</span>)
                </button>
              </div>

              {orderFeedback && (
                <p role="status" className="text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5]">
                  {orderFeedback}
                </p>
              )}

              {/* Active Pending Orders List */}
              {patientLabOrders.length > 0 && (
                <div className="pt-2 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-2">
                  <div className="text-xs font-semibold text-[#57534E] dark:text-[#A9A192]">
                    {tr(lang, 'Requested Tests Tracker', 'متابعة طلبات التحاليل والأشعة')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {patientLabOrders.map((ord) => (
                      <div
                        key={ord.orderId}
                        className="p-2.5 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg text-xs flex items-center justify-between gap-2 bg-[#FBF8F1]/60 dark:bg-[#1A1F28]/80"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4] truncate">
                            {ord.testName} ({ord.testCode})
                          </div>
                          <div className="text-[#57534E] dark:text-[#A9A192] truncate">{ord.orderedAtLabel}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded border font-mono text-[11px] shrink-0 ${
                            ord.status === 'completed'
                              ? 'bg-[#F2FBF6] dark:bg-[#10291F] border-[#A7DFC0] dark:border-[#1E6041] text-[#15803D] dark:text-[#6EE7B7]'
                              : ord.priority === 'urgent'
                              ? 'bg-[#FEF2F2] dark:bg-[#2D1517] border-[#FCA5A5] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5]'
                              : 'bg-[#FFFBEB] dark:bg-[#2A2110] border-[#E6C588] dark:border-[#78541E] text-[#B45309] dark:text-[#FCD34D]'
                          }`}
                        >
                          {ord.status.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Active Medication History Table */}
            <section className="egypt-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/50 dark:bg-[#1E232D]/80 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    {tr(lang, 'Unified Medication History', 'السجل الدوائي الموحد')}
                  </h2>
                  <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                    {tr(
                      lang,
                      'Hospital orders reconciled with UHIA, external EHR feeds, and patient self-reported OTC drugs',
                      'أدوية المستشفى متزامنة مع التأمين الصحي الشامل والأدوية المضافة من المريض'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab('prescribe')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {tr(lang, 'Order Medication', 'إضافة دواء')}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4] dark:bg-[#1E232D] text-xs font-medium text-[#57534E] dark:text-[#A9A192]">
                      <th className="py-2.5 px-4 text-start">{tr(lang, 'Medication', 'الدواء')}</th>
                      <th className="py-2.5 px-4 text-start">{tr(lang, 'Therapeutic Class', 'التصنيف العلاجي')}</th>
                      <th className="py-2.5 px-4 text-start">{tr(lang, 'Dose & Schedule', 'الجرعة والمواعيد')}</th>
                      <th className="py-2.5 px-4 text-start">{tr(lang, 'Prescriber & Verification', 'المصدر واعتماد الصيدلي')}</th>
                      <th className="py-2.5 px-4 text-start">{tr(lang, 'Status', 'الحالة')}</th>
                      <th className="py-2.5 px-4 text-end">{tr(lang, 'Action', 'إجراء')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD2B8] dark:divide-[#34373D] text-sm">
                    {patientRx.map((rx) => {
                      const loc = getDrugNameLocalized(rx.drugId, rx.drugName, rx.genericName, lang);
                      const cls = getDrugClassLocalized(rx.drugId, rx.drugClass, lang);
                      const vStatus = rx.verificationStatus || 'pending_pharmacist';
                      return (
                        <tr key={rx.prescriptionId} className="hover:bg-[#FBF8F1] dark:hover:bg-[#222834]">
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#1C1917] dark:text-[#F4EFE4]">{loc.brand}</div>
                            <div className="text-xs text-[#57534E] dark:text-[#A9A192]">{loc.generic}</div>
                          </td>
                          <td className="py-3 px-4 text-[#44403C] dark:text-[#D5CEC0]">{cls}</td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#1C1917] dark:text-[#F4EFE4]" dir="ltr">
                            <div>
                              {rx.doseMg} {rx.unit} · {rx.frequencyPerDay}x/day
                            </div>
                            <div className="text-[#57534E] dark:text-[#A9A192]">{rx.scheduledTimes.join(', ')}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#44403C] dark:text-[#D5CEC0]">
                            <div className="flex flex-wrap items-center gap-1.5 text-[#1C1917] dark:text-[#F4EFE4]">
                              <span>{rx.prescribedBy}</span>
                              {rx.source === 'patient_reported' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#FFFBEB] dark:bg-[#2A2110] border border-[#E6C588] dark:border-[#78541E] text-[#92400E] dark:text-[#FCD34D] rounded">
                                  {tr(lang, 'Patient-Reported', 'أضافه المريض')}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5">
                              {vStatus === 'approved' && (
                                <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#6EE7B7] font-medium">
                                  <CheckCircle2 className="w-3 h-3" />
                                  {tr(lang, 'Pharmacist Approved', 'معتمد من الصيدلي')}
                                </span>
                              )}
                              {vStatus === 'pending_pharmacist' && (
                                <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D] font-medium">
                                  <AlertTriangle className="w-3 h-3" />
                                  {tr(lang, 'Pending Pharmacist', 'بانتظار الصيدلي')}
                                </span>
                              )}
                              {vStatus === 'held_by_pharmacist' && (
                                <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5] font-medium">
                                  <PauseCircle className="w-3 h-3" />
                                  {tr(lang, 'Held by Pharmacist', 'موقوف من الصيدلي')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium">
                            {rx.status === 'active' ? (
                              <span className="text-[#15803D] dark:text-[#6EE7B7]">{tr(lang, 'Active', 'نشط')}</span>
                            ) : (
                              <span className="text-[#78716C] dark:text-[#9C9486]">{tr(lang, 'Discontinued', 'متوقف')}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-end">
                            {rx.status === 'active' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDiscontinuePrescription(rx.prescriptionId, activeDoctor.name, 'doctor')
                                }
                                aria-label={`Discontinue ${rx.drugName}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3B191C] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {tr(lang, 'Discontinue', 'إيقاف')}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Lab Results (Manual Numeric Entry) + AI-Ready Radiology/Lab File Uploads */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              {/* Manual Lab Results Entry & Table */}
              <section className="egypt-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                    <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {tr(lang, 'Manual Lab Values & Organ Thresholds', 'إدخال قيم التحاليل ومؤشرات الأعضاء')}
                    </h2>
                  </div>
                </div>

                <form
                  onSubmit={handleAddLab}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_110px_auto] gap-2.5 items-end p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg"
                >
                  <div>
                    <label htmlFor="lab-test-select" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Lab Panel', 'نوع التحليل')}
                    </label>
                    <select
                      id="lab-test-select"
                      value={labCode}
                      onChange={(e) => setLabCode(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      {LAB_TEMPLATES.map((t) => (
                        <option key={t.code} value={t.code}>
                          {lang === 'ar' ? t.testNameAr : t.testName} ({t.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="lab-value-input" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Value', 'القيمة')}
                    </label>
                    <input
                      id="lab-value-input"
                      type="number"
                      step="0.1"
                      value={labValue}
                      onChange={(e) => setLabValue(e.target.value)}
                      placeholder="24"
                      className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {tr(lang, 'Record Lab', 'تسجيل')}
                  </button>
                </form>
                {labError && <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{labError}</p>}

                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/65 dark:bg-[#1E232D]/80 text-xs font-semibold text-[#6E5630] dark:text-[#E8C078]">
                        <th className="py-2 px-2.5 text-start">{tr(lang, 'Test', 'التحليل')}</th>
                        <th className="py-2 px-2.5 text-end">{tr(lang, 'Result', 'النتيجة')}</th>
                        <th className="py-2 px-2.5 text-start">{tr(lang, 'Flag', 'التقييم')}</th>
                        <th className="py-2 px-2.5 text-start">{tr(lang, 'Recorded', 'التاريخ')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD2B8]/70 dark:divide-[#34373D]/70 text-xs">
                      {patientLabs.map((lab) => {
                        const tpl = LAB_TEMPLATES.find((t) => t.code === lab.code);
                        return (
                          <tr key={lab.labId} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#222834]/80 transition-colors">
                            <td className="py-2.5 px-2.5 font-medium text-[#1C1917] dark:text-[#F4EFE4]">
                              {lang === 'ar' && tpl ? tpl.testNameAr : lab.testName}{' '}
                              <span className="font-mono text-[#78716C] dark:text-[#9C9486]">({lab.code})</span>
                            </td>
                            <td className="py-2.5 px-2.5 text-end font-mono tabular-nums text-[#1C1917] dark:text-[#F4EFE4]" dir="ltr">
                              {lab.value} {lab.unit}
                            </td>
                            <td className="py-2.5 px-2.5 font-medium">
                              {lab.flag === 'critical' && (
                                <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5]">
                                  <ShieldAlert className="w-3.5 h-3.5" /> {tr(lang, 'Critical', 'حرج')}
                                </span>
                              )}
                              {lab.flag === 'high' && (
                                <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D]">
                                  <AlertTriangle className="w-3.5 h-3.5" /> {tr(lang, 'High', 'مرتفع')}
                                </span>
                              )}
                              {lab.flag === 'low' && (
                                <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D]">
                                  <AlertTriangle className="w-3.5 h-3.5" /> {tr(lang, 'Low', 'منخفض')}
                                </span>
                              )}
                              {lab.flag === 'normal' && (
                                <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#6EE7B7]">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> {tr(lang, 'Normal', 'طبيعي')}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-[#78716C] dark:text-[#9C9486] font-mono tabular-nums">
                              {lab.recordedAtLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Radiology & Lab Files Uploader (AI-Ready Structured Storage) */}
              <section className="egypt-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5]" />
                    <div>
                      <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                        {tr(
                          lang,
                          'Radiology Scans & Diagnostic Files',
                          'رفع ملفات الأشعة والتحاليل (مهيأة للتحليل المستقبلي)'
                        )}
                      </h2>
                      <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                        {tr(
                          lang,
                          'Stored with structured clinical metadata ready for future AI diagnostic modules',
                          'تُحفظ الملفات مع بيانات سريرية مهيكلة لتكاملها مستقبلاً مع التشخيص الذكي'
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleUploadDiagnosticSubmit}
                  className="p-3.5 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="upload-category" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                        {tr(lang, 'Document Type', 'تصنيف الملف')}
                      </label>
                      <select
                        id="upload-category"
                        value={uploadCategory}
                        onChange={(e) => {
                          const cat = e.target.value as 'radiology' | 'lab_report';
                          setUploadCategory(cat);
                          setUploadModality(
                            cat === 'radiology' ? 'CXR — Chest X-Ray' : 'Structured Lab PDF'
                          );
                        }}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                      >
                        <option value="radiology">{tr(lang, 'Radiology / Imaging', 'أشعة وتصوير طبي')}</option>
                        <option value="lab_report">{tr(lang, 'Lab Report File', 'ملف نتائج تحاليل')}</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="upload-modality" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                        {tr(lang, 'Modality / Panel', 'نوع الأشعة أو التحليل')}
                      </label>
                      <select
                        id="upload-modality"
                        value={uploadModality}
                        onChange={(e) => setUploadModality(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                      >
                        <option value="CXR — Chest X-Ray">CXR — Chest X-Ray</option>
                        <option value="ECHO — Transthoracic Echo">ECHO — Echocardiogram</option>
                        <option value="CT_CHEST — Chest CT Scan">CT_CHEST — Chest CT</option>
                        <option value="US_ABD — Ultrasound">US_ABD — Ultrasound</option>
                        <option value="MRI — Brain / Spine MRI">MRI Scan</option>
                        <option value="Structured Lab PDF">Lab Panel PDF / Scan</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="upload-title" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                        {tr(lang, 'Study Title', 'عنوان الفحص')}
                      </label>
                      <input
                        id="upload-title"
                        type="text"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder={tr(lang, 'e.g. Echo Follow-up LVEF', 'مثال: إيكو متابعة كفاءة القلب')}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                        {tr(lang, 'Attach Image or PDF', 'إرفاق صورة الأشعة أو ملف PDF')}
                      </span>
                      <label
                        htmlFor="upload-file-input"
                        className="w-full px-3 py-2 text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-white dark:bg-[#161A22] hover:bg-[#FBF8F1] dark:hover:bg-[#222834] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <span className="truncate">
                          {selectedFileMeta
                            ? selectedFileMeta.fileName
                            : tr(lang, 'Choose Image / PDF File', 'اختيار ملف أشعة أو تحليل')}
                        </span>
                        <Upload className="w-3.5 h-3.5 shrink-0 text-[#8A6220] dark:text-[#E8C078]" />
                      </label>
                      <input
                        id="upload-file-input"
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleFileInputChange}
                        className="sr-only"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="upload-findings" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Structured Clinical Findings (AI-Indexed)', 'ملخص النتائج السريرية (مهيأ للتحليل المستقبلي)')}
                    </label>
                    <input
                      id="upload-findings"
                      type="text"
                      value={uploadFindings}
                      onChange={(e) => setUploadFindings(e.target.value)}
                      placeholder={tr(
                        lang,
                        'Key measurements, EF%, nodules, or lab observations...',
                        'أبرز القياسات أو الملاحظات التشخيصية في الأشعة أو التحليل...'
                      )}
                      className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#0E5A58] dark:text-[#4CD4C5]">
                      {selectedFileMeta
                        ? `${selectedFileMeta.fileName} (${selectedFileMeta.sizeKb} KB)`
                        : tr(lang, 'Schema: ai-ready v1', 'فهرسة مهيكلة ai-ready v1')}
                    </span>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {tr(lang, 'Store Scan / File', 'حفظ الملف والبيانات')}
                    </button>
                  </div>
                </form>

                {uploadFeedback && (
                  <p role="status" className="text-xs font-medium text-[#15803D] dark:text-[#6EE7B7]">
                    {uploadFeedback}
                  </p>
                )}

                <div className="space-y-2">
                  {patientFiles.map((f) => (
                    <div
                      key={f.fileId}
                      className="p-3 bg-[#FBF8F1]/70 dark:bg-[#1A1F28]/85 border border-[#DFD2B8] dark:border-[#34373D] rounded-lg flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{f.title}</span>
                          <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#C5933A]/50 rounded text-[#0E5A58] dark:text-[#4CD4C5]">
                            {f.aiReadyTag}
                          </span>
                        </div>
                        <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">{f.findingsSummary}</p>
                        <div className="text-[11px] text-[#78716C] dark:text-[#9C9486] font-mono" dir="ltr">
                          {f.fileName} · {f.sizeKb} KB · {f.uploadedAtLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewFile(f)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] hover:bg-[#D9EFEA] dark:hover:bg-[#183C3A] border border-[#0E5A58]/30 dark:border-[#2DD4BF]/35 rounded-md shrink-0 whitespace-nowrap transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {tr(lang, 'View', 'معاينة')}
                      </button>
                    </div>
                  ))}
                </div>

                {/* SOTA Gemini 4 Clinical & Radiology Synthesis Trigger */}
                <div className="pt-3 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#B47B2B] dark:text-[#E8C078] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                          {tr(
                            lang,
                            'AI Radiology & Lab Diagnostic Copilot (Gemini 4)',
                            'مساعد التشخيص الذكي للأشعة والتحاليل (Gemini 4)'
                          )}
                        </div>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                          {tr(
                            lang,
                            'Synthesizes labs, uploaded radiology images/findings, and active drugs via server-side Gemini 4.',
                            'يحلل التحاليل ونتائج وصور الأشعة والأدوية النشطة عبر خادم Gemini 4 لتقديم ملخص تشخيصي للطبيب.'
                          )}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={async () => {
                        if (!currentPatient) return;
                        setAiLoading(true);
                        setAiError(null);
                        try {
                          const resp = await fetch('/api/clinical/ai-assist', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              lang,
                              patientSummary: `${currentPatient.department} (${currentPatient.conditions.join(', ')}) · Allergies: ${currentPatient.allergies.join(', ') || 'None'}`,
                              diagnoses: patientDiagnoses.map(
                                (dx) => `${dx.conditionName} (${dx.icdCode || 'No ICD'}) [${dx.severity}/${dx.status}]: ${dx.clinicalNotes}`
                              ),
                              labs: patientLabs.map(
                                (l) => `${l.testName} (${l.code}): ${l.value} ${l.unit} [Ref ${l.referenceRange}] (${l.flag})`
                              ),
                              activeMedications: activePatientRx.map(
                                (rx) => `${rx.drugName} (${rx.genericName}) ${rx.doseMg}${rx.unit} ${rx.frequencyPerDay}x/day`
                              ),
                              diagnosticFiles: patientFiles.map((f) => ({
                                title: f.title,
                                modality: f.modality,
                                findingsSummary: f.findingsSummary,
                                previewDataUrl: f.previewDataUrl,
                              })),
                            }),
                          });
                          const data = await resp.json();
                          if (!resp.ok) {
                            throw new Error(data?.error || `HTTP ${resp.status}`);
                          }
                          setAiAnalysis({
                            patientId: currentPatient.patientId,
                            model: data.model || 'gemini-4-hydrogen',
                            ...data.analysis,
                          });
                          onLogAudit({
                            actorName: activeDoctor.name,
                            actorRole: 'doctor',
                            action: 'AI_DIAGNOSTIC_SYNTHESIS',
                            resourceType: 'diagnosticFiles',
                            summary: `Generated Gemini 4 diagnostic synthesis for ${currentPatient.fullName}`,
                          });
                        } catch (err) {
                          setAiError(
                            err instanceof Error
                              ? err.message
                              : tr(
                                  lang,
                                  'Unable to complete AI synthesis.',
                                  'تعذر إتمام التحليل الذكي للأشعة والتحاليل.'
                                )
                          );
                        } finally {
                          setAiLoading(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] disabled:opacity-60 border border-[#C5933A]/60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#F6D38D]" />
                      {aiLoading
                        ? tr(lang, 'Analyzing Scans & Labs…', 'جاري تحليل الأشعة والتحاليل…')
                        : tr(lang, 'Analyze Scans & Labs', 'تحليل الأشعة والتحاليل بالذكاء الاصطناعي')}
                    </button>
                  </div>

                  {aiError && (
                    <div
                      role="alert"
                      className="p-3 bg-amber-50 dark:bg-[#2A2110] border border-amber-300 dark:border-[#854D0E] rounded-lg text-xs text-amber-950 dark:text-[#FDE68A]"
                    >
                      {aiError}
                    </div>
                  )}

                  {aiAnalysis && aiAnalysis.patientId === currentPatient?.patientId && (
                    <div className="p-4 bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#C5933A]/70 rounded-xl space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0E5A58] dark:text-[#4CD4C5]">
                          {tr(lang, 'Clinical AI Synthesis', 'الخلاصة التشخيصية الذكية')}
                        </span>
                        <span className="font-mono text-[10px] px-2 py-0.5 bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded text-[#44403C] dark:text-[#D5CEC0]" dir="ltr">
                          {aiAnalysis.model}
                        </span>
                      </div>
                      <p className="text-[#1C1917] dark:text-[#F4EFE4] leading-relaxed">{aiAnalysis.clinicalSummary}</p>

                      {aiAnalysis.differentialConsiderations.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#44403C] dark:text-[#D5CEC0] mb-1">
                            {tr(lang, 'Diagnostic Considerations', 'الاعتبارات التشخيصية')}
                          </div>
                          <ul className="list-disc ps-5 space-y-0.5 text-[#44403C] dark:text-[#D5CEC0]">
                            {aiAnalysis.differentialConsiderations.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {aiAnalysis.suggestedWorkup.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#44403C] dark:text-[#D5CEC0] mb-1">
                            {tr(lang, 'Suggested Follow-Up & Monitoring', 'الفحوصات والمتابعة المقترحة')}
                          </div>
                          <ul className="list-disc ps-5 space-y-0.5 text-[#44403C] dark:text-[#D5CEC0]">
                            {aiAnalysis.suggestedWorkup.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {aiAnalysis.medicationCorrelations.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#44403C] dark:text-[#D5CEC0] mb-1">
                            {tr(lang, 'Medication–Lab Safety Correlations', 'ارتباطات الدواء بنتائج التحاليل')}
                          </div>
                          <ul className="list-disc ps-5 space-y-0.5 text-[#44403C] dark:text-[#D5CEC0]">
                            {aiAnalysis.medicationCorrelations.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <p className="text-[11px] text-[#78716C] dark:text-[#9C9486] border-t border-[#DFD2B8] dark:border-[#34373D] pt-2">
                        {aiAnalysis.disclaimer}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* File Preview Card if selected */}
            {previewFile && (
              <section className="egypt-card border-[#C5933A] dark:border-[#D4A24C] p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {previewFile.modality} — {previewFile.title}
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#9C9486] font-mono" dir="ltr">
                      {previewFile.fileName} · {previewFile.aiReadyTag} · {previewFile.uploadedAtLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewFile(null)}
                    className="px-3 py-1 text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] border border-[#DFD2B8] dark:border-[#34373D] rounded-md transition-colors"
                  >
                    {tr(lang, 'Close Preview', 'إغلاق المعاينة')}
                  </button>
                </div>
                {previewFile.previewDataUrl && (
                  <img
                    src={previewFile.previewDataUrl}
                    alt={previewFile.title}
                    className="max-h-64 rounded-lg border border-[#C5933A]/50 object-contain bg-[#14171D]"
                  />
                )}
                <p className="text-xs text-[#1C1917] dark:text-[#F4EFE4] bg-[#F6F0E4] dark:bg-[#1E232D] p-3 rounded-lg border border-[#DFD2B8] dark:border-[#34373D]">
                  {previewFile.findingsSummary}
                </p>
              </section>
            )}

            {/* Shared Patient Case Progression Panel */}
            <LotusDivider label="𓋹" />
            <CaseProgressionPanel
              lang={lang}
              patient={currentPatient}
              diagnoses={patientDiagnoses}
              labResults={patientLabs}
              milestones={patientMilestones}
              prescriptions={patientRx}
              diagnosticFiles={patientFiles}
              viewerRole="doctor"
            />
          </div>
        )}

        {/* TAB 2: SMART e-PRESCRIBING GUARD WITH SMART DRUG SEARCH */}
        {activeTab === 'prescribe' && (
          <section className="egypt-card p-6 space-y-6">
            <div className="flex items-start gap-3">
              <AnkhSanctuarySeal size={34} className="shrink-0 mt-0.5 hidden sm:block" />
              <div>
                <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(
                    lang,
                    'Smart e-Prescribing & Duplicate / Interaction Guard',
                    'الوصفة الإلكترونية الذكية والبحث بالمادة الفعالة أو الاسم التجاري'
                  )}
                </h2>
                <p className="text-sm text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Search medications by brand name, generic active ingredient, or therapeutic class, with instant safety screening.',
                    'ابحث عن الدواء بالاسم التجاري أو المادة الفعالة أو التصنيف مع فحص تلقائي للتفاعلات والحساسية ووظائف الكلى.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <form onSubmit={handleSubmitPrescription} className="space-y-4">
                {/* Smart Medication Search */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="rx-smart-search" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0]">
                      {tr(
                        lang,
                        'Smart Medication Search (Brand Name or Active Ingredient)',
                        'البحث الذكي في الأدوية (بالاسم أو المادة الفعالة)'
                      )}
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/20 dark:border-[#2DD4BF]/30 px-2 py-0.5 rounded-md">
                      {drugSearchScope === 'curated'
                        ? `${matchingDrugs.length} / ${DRUG_FORMULARY.length}`
                        : `${egyptRegistrySearch.totalMatches.toLocaleString()} / ${egyptRegistrySearch.totalCatalogSize.toLocaleString()}`}
                    </span>
                  </div>

                  {/* Scope Segmented Toggle: Curated Core (119) vs All Egypt Market (27,617) */}
                  <div
                    className="grid grid-cols-2 gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg"
                    role="group"
                    aria-label={tr(lang, 'Medication catalog scope', 'نطاق البحث الدوائي')}
                  >
                    <button
                      type="button"
                      onClick={() => setDrugSearchScope('curated')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                        drugSearchScope === 'curated'
                          ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs'
                          : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                      }`}
                    >
                      {tr(lang, 'Hospital Safety Core (119)', 'القائمة السريرية المعتمدة (١١٩)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrugSearchScope('egypt_all')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                        drugSearchScope === 'egypt_all'
                          ? 'bg-white dark:bg-[#161A22] text-[#0E5A58] dark:text-[#4CD4C5] font-semibold shadow-xs'
                          : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                      }`}
                    >
                      {tr(lang, 'All Egypt Registry (27,617)', 'كل أدوية مصر (٢٧,٦١٧)')}
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8A6220] dark:text-[#E8C078] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="rx-smart-search"
                      type="text"
                      value={drugQuery}
                      onChange={(e) => setDrugQuery(e.target.value)}
                      placeholder={
                        drugSearchScope === 'egypt_all'
                          ? tr(
                              lang,
                              'Search 27,617 Egypt drugs e.g. Congestal, Hibiotic, Antinal, Catafast, كونجستال...',
                              'ابحث في ٢٧,٦١٧ دواء بمصر: كونجستال، هاي بيوتك، أنتينال، كتافاست...'
                            )
                          : tr(
                              lang,
                              'Type e.g. Concor, Flagyl, Warfarin, ماريفان, Panadol...',
                              'اكتب الاسم أو المادة الفعالة مثل: كونكور، فلاجيل، ماريفان، باراسيتامول...'
                            )
                      }
                      className="w-full ps-9 pe-9 py-2 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
                    />
                    {drugQuery && (
                      <button
                        type="button"
                        onClick={() => setDrugQuery('')}
                        aria-label={tr(lang, 'Clear drug search', 'مسح البحث')}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#78716C] dark:text-[#9C9486] hover:text-[#1C1917] dark:hover:text-[#F4EFE4] hover:bg-[#EAE0CC]/70 dark:hover:bg-[#2E3543]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div
                    role="listbox"
                    aria-label={tr(lang, 'Matching formulary medications', 'الأدوية المطابقة للبحث')}
                    className="max-h-60 overflow-y-auto border border-[#DFD2B8] dark:border-[#34373D] rounded-lg divide-y divide-[#DFD2B8]/70 dark:divide-[#34373D] bg-white dark:bg-[#161A22]"
                  >
                    {drugSearchScope === 'curated' ? (
                      <>
                        {matchingDrugs.map((d) => {
                          const loc = getDrugNameLocalized(d.id, d.brandName, d.genericName, lang);
                          const cls = getDrugClassLocalized(d.id, d.drugClass, lang);
                          const isChosen = d.id === selectedDrugId;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              role="option"
                              aria-selected={isChosen}
                              onClick={() => handleSelectDrug(d.id)}
                              className={`w-full text-start px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
                                isChosen
                                  ? 'bg-[#E8F4F1] dark:bg-[#122D2C] text-[#094240] dark:text-[#7CE5D8] font-semibold'
                                  : 'hover:bg-[#FBF8F1] dark:hover:bg-[#222834] text-[#1C1917] dark:text-[#F4EFE4]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate">
                                  {loc.brand}{' '}
                                  <span className="text-[#57534E] dark:text-[#A9A192] font-normal">({loc.generic})</span>
                                </div>
                                <div className="text-[11px] text-[#78716C] dark:text-[#9C9486] truncate">{cls}</div>
                              </div>
                              <span className="font-mono tabular-nums text-[11px] text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" dir="ltr">
                                {d.defaultDoseMg} {d.unit}
                              </span>
                            </button>
                          );
                        })}
                        {matchingDrugs.length === 0 && (
                          <div className="p-3 space-y-2 text-xs text-[#78716C] dark:text-[#9C9486]">
                            <p>
                              {tr(
                                lang,
                                'Not in the 119 curated hospital core list.',
                                'هذا الدواء غير مدرج ضمن القائمة السريرية المختصرة (١١٩).'
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDrugSearchScope('egypt_all')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-md hover:bg-[#D8ECE7] dark:hover:bg-[#183C3A]"
                            >
                              {tr(
                                lang,
                                'Search All 27,617 Egyptian Drugs →',
                                'ابحث في سجل أدوية مصر الكامل (٢٧,٦١٧) ←'
                              )}
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {egyptRegistrySearch.loading && egyptRegistrySearch.results.length === 0 && (
                          <div className="p-3 text-xs text-[#57534E] dark:text-[#A9A192]">
                            {tr(lang, 'Searching Egyptian Drug Registry…', 'جاري البحث في سجل أدوية مصر…')}
                          </div>
                        )}
                        {egyptRegistrySearch.error && (
                          <div className="p-3 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                            {egyptRegistrySearch.error}
                          </div>
                        )}
                        {egyptRegistrySearch.results.map((item) => {
                          const isChosen = selectedDrugId === `eg_${item.id}`;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isChosen}
                              onClick={() => handleSelectEgyptDrug(item)}
                              className={`w-full text-start px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
                                isChosen
                                  ? 'bg-[#E8F4F1] dark:bg-[#122D2C] text-[#094240] dark:text-[#7CE5D8] font-semibold'
                                  : 'hover:bg-[#FBF8F1] dark:hover:bg-[#222834] text-[#1C1917] dark:text-[#F4EFE4]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate font-medium">
                                  {lang === 'ar' && item.arabic ? item.arabic : item.name}
                                  {item.arabic && lang === 'en' ? ` · ${item.arabic}` : ''}
                                </div>
                                <div className="text-[11px] text-[#78716C] dark:text-[#9C9486] truncate">
                                  {item.active || item.description || tr(lang, 'Egyptian Drug Registry', 'مسجل بسوق الدواء المصري')}
                                  {item.company ? ` · ${item.company}` : ''}
                                </div>
                              </div>
                              {item.price && (
                                <span className="font-mono tabular-nums text-[11px] text-[#8A6220] dark:text-[#E8C078] shrink-0" dir="ltr">
                                  {item.price} EGP
                                </span>
                              )}
                            </button>
                          );
                        })}
                        {!egyptRegistrySearch.loading && egyptRegistrySearch.results.length === 0 && (
                          <div className="p-3 text-xs text-[#78716C] dark:text-[#9C9486]">
                            {tr(lang, 'No matching medicines found in the 27,617 Egyptian registry.', 'لا توجد أدوية مطابقة في سجل الدواء المصري.')}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Selected Drug Summary / Select */}
                {selectedDrug.egyptRegistryId ? (
                  <div className="p-3 bg-[#E8F4F1]/60 dark:bg-[#122D2C]/70 border border-[#0E5A58]/25 dark:border-[#2DD4BF]/30 rounded-lg text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#094240] dark:text-[#7CE5D8]">
                        {selectedDrug.brandName}
                        {selectedDrug.arabicBrandName ? ` · ${selectedDrug.arabicBrandName}` : ''}
                      </span>
                      {selectedDrug.egyptPriceEgp && (
                        <span className="font-mono tabular-nums text-[#8A6220] dark:text-[#E8C078]" dir="ltr">
                          {selectedDrug.egyptPriceEgp} EGP
                        </span>
                      )}
                    </div>
                    <p className="text-[#44403C] dark:text-[#D5CEC0]">
                      {tr(lang, 'Active:', 'المادة الفعالة:')} {selectedDrug.genericName}
                      {selectedDrug.manufacturer ? ` · ${selectedDrug.manufacturer}` : ''}
                    </p>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="rx-drug-select" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Selected Formulary Agent', 'الدواء المختار')}
                    </label>
                    <select
                      id="rx-drug-select"
                      value={selectedDrugId}
                      onChange={(e) => handleSelectDrug(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      {DRUG_FORMULARY.map((d) => {
                        const loc = getDrugNameLocalized(d.id, d.brandName, d.genericName, lang);
                        const cls = getDrugClassLocalized(d.id, d.drugClass, lang);
                        return (
                          <option key={d.id} value={d.id}>
                            {loc.brand} ({loc.generic}) — {cls}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rx-dose-input" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, `Single Dose (${selectedDrug.unit})`, `الجرعة الواحدة (${selectedDrug.unit})`)}
                    </label>
                    <input
                      id="rx-dose-input"
                      type="number"
                      step="0.005"
                      min="0.01"
                      value={doseMg}
                      onChange={(e) => setDoseMg(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    />
                  </div>
                  <div>
                    <label htmlFor="rx-freq-select" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                      {tr(lang, 'Daily Frequency', 'عدد الجرعات يومياً')}
                    </label>
                    <select
                      id="rx-freq-select"
                      value={frequencyPerDay}
                      onChange={(e) => {
                        const nextFreq = Number(e.target.value);
                        setFrequencyPerDay(nextFreq);
                        if (nextFreq === 1) setScheduledTimesText('08:00');
                        if (nextFreq === 2) setScheduledTimesText('08:00, 20:00');
                        if (nextFreq === 3) setScheduledTimesText('08:00, 14:00, 20:00');
                      }}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                    >
                      <option value={1}>{tr(lang, '1x daily (QD)', 'مرة واحدة يومياً')}</option>
                      <option value={2}>{tr(lang, '2x daily (BID)', 'مرتان يومياً')}</option>
                      <option value={3}>{tr(lang, '3x daily (TID)', '٣ مرات يومياً')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="rx-times-input" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(
                      lang,
                      'Scheduled Administration Times (24h HH:mm, comma separated)',
                      'مواعيد التناول المقترحة (نظام ٢٤ ساعة)'
                    )}
                  </label>
                  <input
                    id="rx-times-input"
                    type="text"
                    dir="ltr"
                    value={scheduledTimesText}
                    onChange={(e) => setScheduledTimesText(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                  />
                </div>

                <div>
                  <label htmlFor="rx-instructions-input" className="block text-xs font-medium text-[#44403C] dark:text-[#D5CEC0] mb-1">
                    {tr(lang, 'Patient Absorption & Administration Guidance', 'تعليمات التناول والامتصاص للمريض')}
                  </label>
                  <input
                    id="rx-instructions-input"
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? selectedDrug.absorptionAdviceAr
                        : selectedDrug.absorptionAdviceEn
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58]"
                  />
                </div>

                {isHardBlocked && (
                  <div className="p-3.5 bg-[#FEF2F2] dark:bg-[#2D1517] border border-[#F5B7B1] dark:border-[#7F1D1D] rounded-lg text-xs text-[#7F1D1D] dark:text-[#FCA5A5] font-medium">
                    {tr(
                      lang,
                      'Blocked by Hospital Admin Policy: Contraindicated prescriptions cannot be overridden. Choose a safe alternative.',
                      'محظور وفق سياسة إدارة المستشفى: لا يمكن تجاوز التنبيهات الحرجة المتعارضة قطعياً. اختر بديلاً آمناً.'
                    )}
                  </div>
                )}

                {requiresOverride && (
                  <div className="p-3.5 bg-[#FEF2F2]/70 dark:bg-[#2D1517]/80 border border-[#F5B7B1] dark:border-[#7F1D1D] rounded-lg space-y-2">
                    <label
                      htmlFor="rx-override-input"
                      className="block text-xs font-semibold text-[#7F1D1D] dark:text-[#FCA5A5]"
                    >
                      {tr(
                        lang,
                        'Clinical Override Justification Required (Logged for Pharmacist & Audit Trail)',
                        'مطلوب مبرر طبي لتجاوز التنبيه (يُرسل للصيدلي الإكلينيكي وسجل التدقيق)'
                      )}
                    </label>
                    <textarea
                      id="rx-override-input"
                      rows={2}
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder={tr(
                        lang,
                        'Document clinical rationale or switch to a safe alternative on the right...',
                        'اكتب المبرر الطبي أو اختر البديل الآمن...'
                      )}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161A22] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#F5B7B1] dark:border-[#7F1D1D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                    />
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isHardBlocked}
                    className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                      requiresOverride || isHardBlocked
                        ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
                        : 'bg-[#0E5A58] hover:bg-[#094240] text-white'
                    }`}
                  >
                    {isHardBlocked
                      ? tr(lang, 'Blocked by Safety Policy', 'محظور بسياسة الأمان')
                      : requiresOverride
                      ? tr(lang, 'Override & Submit Order', 'تجاوز وإرسال الوصفة')
                      : tr(lang, 'Sign & Transmit Prescription', 'اعتماد وإرسال الوصفة')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('overview')}
                    className="px-4 py-2.5 text-sm font-medium text-[#44403C] dark:text-[#D5CEC0] hover:bg-[#F6F0E4] dark:hover:bg-[#252B37] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {tr(lang, 'Cancel', 'إلغاء')}
                  </button>
                </div>
              </form>

              {/* Real-Time Decision Support Output */}
              <div className="egypt-card-sand p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    {tr(lang, 'Real-Time Clinical Safety Analysis', 'تحليل الأمان الدوائي الفوري')}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-[#6E5630] dark:text-[#E8C078]" dir="ltr">
                    Max 24h: {selectedDrug.maxDailyMg} {selectedDrug.unit}
                  </span>
                </div>

                {/* Absorption & Diet Notice + Live OpenFDA Monograph */}
                <div className="p-3 bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                      {tr(lang, 'Food & Absorption Guidance:', 'توجيهات الطعام والامتصاص:')}
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadDoctorFdaInfo}
                      disabled={fdaLoading}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-[#E8F4F1] dark:bg-[#122D2C] border border-[#0E5A58]/20 dark:border-[#2DD4BF]/30 rounded hover:bg-[#D8ECE7] dark:hover:bg-[#183C3A] disabled:opacity-50"
                    >
                      {fdaLoading
                        ? tr(lang, 'Loading OpenFDA…', 'جاري التحميل…')
                        : tr(lang, 'OpenFDA Clinical Label', 'مرجع FDA الدوائي')}
                    </button>
                  </div>
                  <p className="text-[#44403C] dark:text-[#D5CEC0]">
                    {lang === 'ar' ? selectedDrug.absorptionAdviceAr : selectedDrug.absorptionAdviceEn}
                  </p>
                  {selectedDrug.arabicUses && (
                    <p className="text-[11px] text-[#57534E] dark:text-[#A9A192]">
                      {tr(lang, 'Egypt Registry Indications:', 'دواعي الاستعمال المسجلة:')} {selectedDrug.arabicUses}
                    </p>
                  )}
                  {fdaMonograph && (
                    <div className="pt-2 border-t border-[#DFD2B8] dark:border-[#34373D] space-y-1 text-[11px] text-[#44403C] dark:text-[#D5CEC0]">
                      {fdaMonograph.available ? (
                        <>
                          <div className="font-semibold text-[#0E5A58] dark:text-[#4CD4C5]">
                            {fdaMonograph.source} · {fdaMonograph.ingredient}
                          </div>
                          {fdaMonograph.indications && <p>{fdaMonograph.indications}</p>}
                          {fdaMonograph.warnings && (
                            <p className="text-[#92400E] dark:text-[#FCD34D]">
                              {tr(lang, 'Warnings:', 'تحذيرات:')} {fdaMonograph.warnings}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-[#78716C] dark:text-[#9C9486]">
                          {tr(
                            lang,
                            'No matching OpenFDA monograph found for this combination.',
                            'لا توجد نشرة مطابقة في قاعدة OpenFDA لهذا التركيب.'
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {rxSafety.alerts.length === 0 ? (
                  <div className="p-4 bg-[#F2FBF6] dark:bg-[#10291F] border border-[#A7DFC0] dark:border-[#1E6041] rounded-lg space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#15803D] dark:text-[#6EE7B7]">
                      <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#6EE7B7] shrink-0" />
                      <span>{tr(lang, 'Cleared for Prescribing', 'آمن للاعتماد والوصف')}</span>
                    </div>
                    <p className="text-xs text-[#44403C] dark:text-[#D5CEC0]">
                      {tr(
                        lang,
                        `No duplicate medications, same-class overlaps, drug-drug interactions, allergy conflicts, or dosage limit violations found for ${currentPatient.fullName}.`,
                        `لا يوجد تكرار دوائي أو تعارض في الفئة العلاجية أو تفاعلات أو حساسية أو تجاوز للجرعة القصوى للمريض ${currentPatient.fullName}.`
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3" role="alert">
                    {rxSafety.alerts.map((alert) => {
                      const isSevere =
                        alert.severity === 'contraindicated' || alert.severity === 'major';
                      const altDrug = alert.alternativeDrugId
                        ? getDrugById(alert.alternativeDrugId)
                        : undefined;
                      const altLoc = altDrug
                        ? getDrugNameLocalized(
                            altDrug.id,
                            altDrug.brandName,
                            altDrug.genericName,
                            lang
                          )
                        : null;
                      return (
                        <div
                          key={alert.id}
                          className={`p-4 rounded-lg border space-y-2 ${
                            isSevere
                              ? 'bg-[#FEF2F2] dark:bg-[#2D1517] border-[#F5B7B1] dark:border-[#7F1D1D] text-[#7F1D1D] dark:text-[#FCA5A5]'
                              : 'bg-[#FFFBEB] dark:bg-[#2A2110] border-[#E6C588] dark:border-[#78541E] text-[#92400E] dark:text-[#FCD34D]'
                          }`}
                        >
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <ShieldAlert
                              className={`w-4 h-4 shrink-0 ${
                                isSevere ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#B45309] dark:text-[#FCD34D]'
                              }`}
                            />
                            <span>
                              {alert.severity.toUpperCase()} · {alert.title}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed">{alert.detail}</p>
                          <p className="text-xs font-medium">
                            {tr(lang, 'Guidance:', 'التوصية:')} {alert.recommendation}
                          </p>
                          {altDrug && altLoc && (
                            <button
                              type="button"
                              onClick={() => handleSelectDrug(altDrug.id)}
                              className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0E5A58] dark:text-[#4CD4C5] bg-white dark:bg-[#161A22] border border-[#0E5A58]/40 dark:border-[#2DD4BF]/35 hover:bg-[#E8F4F1] dark:hover:bg-[#122D2C] rounded-md transition-colors whitespace-nowrap"
                            >
                              {tr(lang, 'Switch to Safe Alternative:', 'التبديل لبديل آمن:')}{' '}
                              {altLoc.brand} ({altLoc.generic})
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: DOCTOR SCHEDULE & INSTANT MEDICAL RECORD UPDATES */}
        {activeTab === 'schedule' && (
          <section className="egypt-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Physician Schedule & Visit Documentation', 'جدول الطبيب وتوثيق الزيارات الفوري')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Update visit statuses and clinical progress notes instantly across patient charts',
                    'تحديث حالة الحجز والملاحظات السريرية لحظياً في ملف المريض'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#EAE0CC] dark:bg-[#252B37] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg">
                {(
                  [
                    { id: 'all', label: tr(lang, 'All', 'الكل') },
                    { id: 'scheduled', label: tr(lang, 'Scheduled', 'مجدول') },
                    { id: 'checked_in', label: tr(lang, 'Checked in', 'تم الحضور') },
                    { id: 'completed', label: tr(lang, 'Completed', 'مكتمل') },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAptFilter(f.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      aptFilter === f.id
                        ? 'bg-[#FBF8F1] dark:bg-[#0E1116] text-[#0E5A58] dark:text-[#4CD4C5] shadow-xs border border-[#C5933A]/50'
                        : 'text-[#57534E] dark:text-[#A9A192] hover:text-[#1C1917] dark:hover:text-[#F4EFE4]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#DFD2B8]/80 dark:divide-[#34373D]">
              {filteredAppointments.map((apt) => {
                const draft = noteDrafts[apt.appointmentId] ?? apt.clinicalNotes ?? '';
                const isTerminal = apt.status === 'completed' || apt.status === 'cancelled';
                return (
                  <div key={apt.appointmentId} className="py-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                          <span>{apt.patientName}</span>
                          <span aria-hidden="true" className="text-[#C5933A]">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-xs text-[#0E5A58] dark:text-[#4CD4C5]">
                            {apt.slotLabel}
                          </span>
                        </div>
                        <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                          {apt.doctorName} · {apt.reason}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          apt.status === 'completed'
                            ? 'text-[#15803D] dark:text-[#6EE7B7]'
                            : apt.status === 'checked_in'
                            ? 'text-[#0E5A58] dark:text-[#4CD4C5]'
                            : 'text-[#57534E] dark:text-[#A9A192]'
                        }`}
                      >
                        {tr(lang, 'Status:', 'الحالة:')} {apt.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        aria-label={`Clinical notes for ${apt.patientName}`}
                        disabled={isTerminal}
                        value={draft}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({
                            ...prev,
                            [apt.appointmentId]: e.target.value,
                          }))
                        }
                        placeholder={tr(lang, 'Add instant clinical progress note...', 'أضف ملاحظة طبية فورية...')}
                        className="flex-1 px-3 py-1.5 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22] disabled:opacity-60"
                      />
                      {!isTerminal && (
                        <div className="flex items-center gap-2 shrink-0">
                          {apt.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAppointment(
                                  apt.appointmentId,
                                  'checked_in',
                                  draft,
                                  activeDoctor.name
                                )
                              }
                              className="px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F4EFE4] bg-[#F6F0E4] dark:bg-[#1E232D] hover:bg-[#EAE0CC] dark:hover:bg-[#2E3543] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg transition-colors whitespace-nowrap"
                            >
                              {tr(lang, 'Check In', 'تسجيل حضور')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAppointment(
                                apt.appointmentId,
                                'completed',
                                draft,
                                activeDoctor.name
                              )
                            }
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                          >
                            {tr(lang, 'Complete & Save Record', 'إنهاء وحفظ السجل')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredAppointments.length === 0 && (
                <p className="py-6 text-sm text-[#78716C] dark:text-[#9C9486]">
                  {tr(lang, 'No appointments match this filter.', 'لا توجد مواعيد مطابقة لهذا التصنيف.')}
                </p>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: CARE MESSAGES & RECOVERY MONITOR */}
        {activeTab === 'messages' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            <section className="egypt-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'PDPL / HIPAA-Encrypted Patient Messaging', 'المراسلة الطبية المشفرة مع المريض')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(lang, 'Direct clinical channel with', 'قناة تواصل سريرية مباشرة مع')} {currentPatient.fullName}
                </p>
              </div>
              <div className="space-y-3 max-h-[360px] overflow-y-auto pe-1">
                {patientMessages.map((msg) => (
                  <div
                    key={msg.messageId}
                    className={`p-3.5 rounded-lg border text-sm space-y-1 ${
                      msg.senderRole === 'doctor'
                        ? 'bg-[#E8F4F1] dark:bg-[#122D2C] border-[#0E5A58]/25 dark:border-[#2DD4BF]/30'
                        : 'bg-[#F6F0E4] dark:bg-[#1E232D] border-[#DFD2B8] dark:border-[#34373D]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9C9486]">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4]">{msg.senderName}</span>
                      <span className="font-mono tabular-nums">{msg.timestampLabel}</span>
                    </div>
                    <p className="text-[#1C1917] dark:text-[#F4EFE4] leading-relaxed">{msg.body}</p>
                  </div>
                ))}
                {patientMessages.length === 0 && (
                  <p className="text-sm text-[#78716C] dark:text-[#9C9486] py-4">
                    {tr(lang, 'No messages recorded yet.', 'لا توجد رسائل مسجلة بعد.')}
                  </p>
                )}
              </div>
              <form onSubmit={handleSendDoctorReply} className="flex gap-2 pt-2 border-t border-[#DFD2B8] dark:border-[#34373D]">
                <input
                  type="text"
                  aria-label="Reply to patient"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={tr(lang, 'Write encrypted clinical reply...', 'اكتب رداً طبياً مشفراً...')}
                  className="flex-1 px-3 py-2 text-sm bg-[#F6F0E4] dark:bg-[#1E232D] text-[#1C1917] dark:text-[#F4EFE4] placeholder:text-[#78716C] dark:placeholder:text-[#9C9486] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E5A58] focus:bg-white dark:focus:bg-[#161A22]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0E5A58] hover:bg-[#094240] rounded-lg transition-colors whitespace-nowrap"
                >
                  {tr(lang, 'Send Reply', 'إرسال الرد')}
                </button>
              </form>
            </section>

            <section className="egypt-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Real-Time Patient Recovery Milestones', 'مؤشرات التعافي الفورية للمريض')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(lang, 'Live updates submitted by', 'تحديثات مباشرة مسجلة بواسطة')} {currentPatient.fullName}
                </p>
              </div>
              <div className="space-y-3">
                {patientMilestones.map((ms) => (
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
                      <p className="text-xs text-[#44403C] dark:text-[#D5CEC0] bg-[#F6F0E4] dark:bg-[#1E232D] p-2 rounded border border-[#DFD2B8] dark:border-[#34373D]">
                        {tr(lang, 'Patient Check-in:', 'ملاحظة المريض:')} {ms.patientNote}
                      </p>
                    )}
                  </div>
                ))}
                {patientMilestones.length === 0 && (
                  <p className="text-sm text-[#78716C] dark:text-[#9C9486] py-4">
                    {tr(lang, 'No active recovery milestones configured for this patient.', 'لا توجد أهداف تعافٍ مسجلة لهذا المريض.')}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: IMMUTABLE AUDIT LOG */}
        {activeTab === 'audit' && (
          <section className="egypt-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4]/60 dark:bg-[#1E232D]/80 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                  {tr(lang, 'Immutable PDPL / HIPAA Audit Trail', 'سجل التدقيق الطبي غير القابل للتعديل')}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A9A192]">
                  {tr(
                    lang,
                    'Append-only record of clinical prescribing, EHR synchronization, lab updates, and patient access',
                    'سجل تراكمي لجميع الوصفات ومزامنة السجل الطبي والتحاليل وحركات الوصول'
                  )}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#6E5630] dark:text-[#E8C078] font-semibold">
                {auditLogs.length} {tr(lang, 'events', 'حدث')}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DFD2B8] dark:border-[#34373D] bg-[#F6F0E4] dark:bg-[#1E232D] text-xs font-semibold text-[#6E5630] dark:text-[#E8C078]">
                    <th className="py-2.5 px-4 text-start">{tr(lang, 'Time', 'الوقت')}</th>
                    <th className="py-2.5 px-4 text-start">{tr(lang, 'Actor', 'المستخدم')}</th>
                    <th className="py-2.5 px-4 text-start">{tr(lang, 'Action', 'الإجراء')}</th>
                    <th className="py-2.5 px-4 text-start">{tr(lang, 'Event Summary', 'ملخص الحدث')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD2B8]/70 text-sm">
                  {auditLogs.map((log) => (
                    <tr key={log.logId} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#222834]/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-[#78716C] dark:text-[#9C9486] whitespace-nowrap">
                        {log.timestampLabel}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#1C1917] dark:text-[#F4EFE4] whitespace-nowrap">
                        {log.actorName} ({log.actorRole})
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#0E5A58] dark:text-[#4CD4C5] whitespace-nowrap font-medium">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#44403C] dark:text-[#D5CEC0]">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* One-Click Comprehensive Case Report Modal */}
      <CaseReportModal
        lang={lang}
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        patient={currentPatient}
        diagnoses={patientDiagnoses}
        prescriptions={patientRx}
        labResults={patientLabs}
        labOrders={patientLabOrders}
        diagnosticFiles={patientFiles}
        milestones={patientMilestones}
        alerts={activeRegimenAlerts}
        maskPhi={maskPhi}
        onLogExport={(format) =>
          onLogAudit({
            actorName: activeDoctor.name,
            actorRole: 'doctor',
            action: `CASE_REPORT_${format.toUpperCase()}`,
            resourceType: 'CaseReport',
            summary: `Generated one-click comprehensive case report (${format}) for ${currentPatient.fullName}.`,
          })
        }
      />
    </div>
  );
}
