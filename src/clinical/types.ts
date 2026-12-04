export type UserRole = 'doctor' | 'pharmacist' | 'patient' | 'admin';

export type Language = 'en' | 'ar';

export type SeverityLevel = 'contraindicated' | 'major' | 'moderate' | 'minor';

export type VerificationStatus = 'pending_pharmacist' | 'approved' | 'held_by_pharmacist';

export interface PackageAppearance {
  boxColorKey: 'blue_silver' | 'white_green' | 'pink_white' | 'white_purple' | 'amber_white' | 'teal_white';
  boxColorEn: string;
  boxColorAr: string;
  boxHexPrimary: string;
  boxHexSecondary: string;
  pillShapeEn: string;
  pillShapeAr: string;
  markings: string;
}

export interface EgyptCatalogDrug {
  id: number;
  name: string;
  arabic: string;
  active: string;
  company: string;
  price: string;
  barcode: string;
  description: string;
  uses: string;
}

export interface FdaMonographInfo {
  available: boolean;
  ingredient: string;
  genericNames: string[];
  brandNames: string[];
  indications?: string;
  warnings?: string;
  drugInteractions?: string;
  adverseReactions?: string;
  source: string;
}

export interface DrugDefinition {
  id: string;
  brandName: string;
  genericName: string;
  drugClass: string;
  defaultDoseMg: number;
  unit: string;
  maxDailyMg: number;
  minSpacingHours: number;
  defaultTimes: string[];
  allergyClasses: string[];
  contraindicatedConditions: string[];
  renalContraindicationEgfr?: number;
  renalCautionEgfr?: number;
  patientSummary: string;
  sideEffects: string;
  administrationNote: string;
  absorptionAdviceEn: string;
  absorptionAdviceAr: string;
  avoidWithEn?: string;
  avoidWithAr?: string;
  packageAppearance: PackageAppearance;
  linkedFormularyIds?: string[];
  egyptRegistryId?: number;
  egyptPriceEgp?: string;
  manufacturer?: string;
  barcode?: string;
  arabicBrandName?: string;
  arabicUses?: string;
  isRegistryMapped?: boolean;
}

export interface DrugInteractionRule {
  id: string;
  drugA: string; // drugId or class:ClassName
  drugB: string; // drugId or class:ClassName
  severity: SeverityLevel;
  title: string;
  mechanism: string;
  recommendation: string;
  minSeparationMinutes?: number;
}

export interface ClinicalAlert {
  id: string;
  category: 'duplicate' | 'same_class' | 'interaction' | 'allergy' | 'renal_lab' | 'dosage_limit';
  severity: SeverityLevel;
  title: string;
  detail: string;
  recommendation: string;
  alternativeDrugId?: string;
}

export interface PatientRecord {
  patientId: string;
  workspaceOwnerUid: string;
  mrn: string;
  nationalId?: string;
  governorate?: string;
  fullName: string;
  dob: string;
  bloodType: string;
  department: string;
  attendingDoctorName: string;
  allergies: string[];
  conditions: string[];
  ehrSource: string;
  ehrSyncedAt: string;
  avatarUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Prescription {
  prescriptionId: string;
  workspaceOwnerUid: string;
  patientId: string;
  drugId: string;
  drugName: string;
  genericName: string;
  drugClass: string;
  doseMg: number;
  unit: string;
  frequencyPerDay: number;
  scheduledTimes: string[];
  prescribedBy: string;
  status: 'active' | 'paused' | 'discontinued';
  verificationStatus?: VerificationStatus;
  verifiedBy?: string;
  pharmacistNote?: string;
  overrideReason?: string;
  instructions?: string;
  source?: 'hospital' | 'ehr_sync' | 'patient_reported';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LabResult {
  labId: string;
  workspaceOwnerUid: string;
  patientId: string;
  testName: string;
  code: string;
  value: number;
  unit: string;
  referenceRange: string;
  flag: 'normal' | 'high' | 'low' | 'critical';
  recordedBy: string;
  recordedAtLabel: string;
  createdAt?: unknown;
}

export interface DiagnosisRecord {
  diagnosisId: string;
  workspaceOwnerUid: string;
  patientId: string;
  conditionName: string;
  icdCode?: string;
  severity: 'mild' | 'moderate' | 'severe';
  status: 'active' | 'chronic' | 'resolved';
  clinicalNotes: string;
  diagnosedBy: string;
  recordedAtLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LabCatalogItem {
  code: string;
  testName: string;
  testNameAr: string;
  unit: string;
  referenceRange: string;
  kind: 'lab' | 'imaging';
}

export interface LabCatalogSection {
  sectionId: string;
  titleEn: string;
  titleAr: string;
  items: LabCatalogItem[];
}

export interface LabOrder {
  orderId: string;
  workspaceOwnerUid: string;
  patientId: string;
  testCode: string;
  testName: string;
  section: string;
  priority: 'routine' | 'urgent';
  status: 'pending' | 'completed' | 'cancelled';
  orderedBy: string;
  orderedAtLabel: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiagnosticFileRecord {
  fileId: string;
  workspaceOwnerUid: string;
  patientId: string;
  category: 'radiology' | 'lab_report';
  modality: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeKb: number;
  findingsSummary: string;
  aiReadyTag: string;
  recordedBy: string;
  uploadedAtLabel: string;
  previewDataUrl?: string;
  createdAt?: unknown;
}

export interface DoctorProfile {
  doctorId: string;
  name: string;
  nameAr: string;
  specialty: string;
  specialtyAr: string;
  department: string;
  avatarUrl: string;
  availableToday: boolean;
  availableSlots: string[];
}

export interface Appointment {
  appointmentId: string;
  workspaceOwnerUid: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  slotLabel: string;
  reason: string;
  status: 'scheduled' | 'checked_in' | 'completed' | 'cancelled';
  clinicalNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CareMessage {
  messageId: string;
  workspaceOwnerUid: string;
  patientId: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
  timestampLabel: string;
  createdAt?: unknown;
}

export interface RecoveryMilestone {
  milestoneId: string;
  workspaceOwnerUid: string;
  patientId: string;
  title: string;
  targetMetric: string;
  progressPct: number;
  status: 'on_track' | 'needs_review' | 'achieved';
  patientNote?: string;
  updatedAtLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffMember {
  staffId: string;
  workspaceOwnerUid: string;
  fullName: string;
  role: 'doctor' | 'pharmacist' | 'admin';
  department: string;
  licenseNumber: string;
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HospitalPolicy {
  policyId: string;
  workspaceOwnerUid: string;
  facilityName: string;
  strictBlockContraindicated: boolean;
  requirePharmacistReview: boolean;
  sessionTimeoutMinutes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  logId: string;
  workspaceOwnerUid: string;
  actorName: string;
  actorRole: 'doctor' | 'pharmacist' | 'patient' | 'admin' | 'system';
  action: string;
  resourceType: string;
  summary: string;
  timestampLabel: string;
  createdAt?: unknown;
}

export interface ScheduleMoveWarning {
  severity: 'critical' | 'warning';
  type: 'dosage_spacing' | 'interaction_overlap' | 'daily_limit';
  title: string;
  detail: string;
  conflictingDrugName: string;
  conflictingTime: string;
  requiredGapMinutes: number;
  actualGapMinutes: number;
}

export interface ScheduleMoveEvaluation {
  isSafe: boolean;
  blocked: boolean;
  warnings: ScheduleMoveWarning[];
  suggestedSafeTime: string | null;
}

export interface DoseLogState {
  key: string; // `${prescriptionId}_${doseIndex}`
  status: 'pending' | 'taken' | 'snoozed';
  updatedAtLabel?: string;
}
