import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, testFirestoreConnection } from '../firebase/client';
import { handleFirestoreError, OperationType } from '../firebase/firestoreErrors';
import { getDrugById, registerDynamicDrugDefinitions } from './pharmacology';
import {
  EXTERNAL_EHR_DISCOVERY,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_DIAGNOSES,
  INITIAL_DIAGNOSTIC_FILES,
  INITIAL_HOSPITAL_POLICY,
  INITIAL_LAB_ORDERS,
  INITIAL_LAB_RESULTS,
  INITIAL_MESSAGES,
  INITIAL_MILESTONES,
  INITIAL_PATIENTS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_STAFF_MEMBERS,
} from './seedData';
import {
  Appointment,
  AuditLogEntry,
  CareMessage,
  DiagnosisRecord,
  DiagnosticFileRecord,
  DoseLogState,
  DrugDefinition,
  HospitalPolicy,
  LabCatalogItem,
  LabOrder,
  LabResult,
  PatientRecord,
  Prescription,
  RecoveryMilestone,
  StaffMember,
  UserRole,
  VerificationStatus,
} from './types';

const SANDBOX_STORAGE_KEY = 'seneb_egypt_sandbox_v3';

interface SandboxSnapshot {
  patients: PatientRecord[];
  prescriptions: Prescription[];
  labResults: LabResult[];
  diagnoses: DiagnosisRecord[];
  labOrders: LabOrder[];
  diagnosticFiles: DiagnosticFileRecord[];
  appointments: Appointment[];
  messages: CareMessage[];
  milestones: RecoveryMilestone[];
  staffMembers: StaffMember[];
  hospitalPolicy: HospitalPolicy;
  auditLogs: AuditLogEntry[];
  doseLogs: Record<string, DoseLogState>;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function formatNowLabel(): string {
  const d = new Date();
  return `Today · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function formatTimestamp(ts: unknown, fallback = 'Just now'): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return fallback;
}

function loadSandboxState(): SandboxSnapshot {
  try {
    const raw = sessionStorage.getItem(SANDBOX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SandboxSnapshot;
      if (parsed && Array.isArray(parsed.patients) && parsed.patients.length > 0) {
        return {
          ...parsed,
          diagnoses: parsed.diagnoses || INITIAL_DIAGNOSES,
          labOrders: parsed.labOrders || INITIAL_LAB_ORDERS,
          diagnosticFiles: parsed.diagnosticFiles || INITIAL_DIAGNOSTIC_FILES,
          staffMembers: parsed.staffMembers || INITIAL_STAFF_MEMBERS,
          hospitalPolicy: parsed.hospitalPolicy || INITIAL_HOSPITAL_POLICY,
        };
      }
    }
  } catch {
    // Restore deterministic seeds on parse failure
  }
  return {
    patients: INITIAL_PATIENTS,
    prescriptions: INITIAL_PRESCRIPTIONS,
    labResults: INITIAL_LAB_RESULTS,
    diagnoses: INITIAL_DIAGNOSES,
    labOrders: INITIAL_LAB_ORDERS,
    diagnosticFiles: INITIAL_DIAGNOSTIC_FILES,
    appointments: INITIAL_APPOINTMENTS,
    messages: INITIAL_MESSAGES,
    milestones: INITIAL_MILESTONES,
    staffMembers: INITIAL_STAFF_MEMBERS,
    hospitalPolicy: INITIAL_HOSPITAL_POLICY,
    auditLogs: INITIAL_AUDIT_LOGS,
    doseLogs: {},
  };
}

export function useClinicalStore() {
  const initial = loadSandboxState();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'sandbox' | 'syncing' | 'live'>('sandbox');

  const [patients, setPatients] = useState<PatientRecord[]>(initial.patients);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(initial.prescriptions);
  const [labResults, setLabResults] = useState<LabResult[]>(initial.labResults);
  const [diagnoses, setDiagnoses] = useState<DiagnosisRecord[]>(initial.diagnoses);
  const [labOrders, setLabOrders] = useState<LabOrder[]>(initial.labOrders);
  const [diagnosticFiles, setDiagnosticFiles] = useState<DiagnosticFileRecord[]>(
    initial.diagnosticFiles
  );
  const [filePreviews, setFilePreviews] = useState<Record<string, string>>({});
  const filePreviewsRef = useRef<Record<string, string>>({});
  filePreviewsRef.current = filePreviews;
  const [appointments, setAppointments] = useState<Appointment[]>(initial.appointments);
  const [messages, setMessages] = useState<CareMessage[]>(initial.messages);
  const [milestones, setMilestones] = useState<RecoveryMilestone[]>(initial.milestones);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(initial.staffMembers);
  const [hospitalPolicy, setHospitalPolicy] = useState<HospitalPolicy>(initial.hospitalPolicy);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initial.auditLogs);
  const [doseLogs, setDoseLogs] = useState<Record<string, DoseLogState>>(initial.doseLogs);

  useEffect(() => {
    if (user) return;
    try {
      const payload: SandboxSnapshot = {
        patients,
        prescriptions,
        labResults,
        diagnoses,
        labOrders,
        // Keep sessionStorage lightweight by stripping oversized inline previews if many files added
        diagnosticFiles: diagnosticFiles.map((f) => ({
          ...f,
          previewDataUrl:
            f.previewDataUrl && f.previewDataUrl.length < 180_000 ? f.previewDataUrl : undefined,
        })),
        appointments,
        messages,
        milestones,
        staffMembers,
        hospitalPolicy,
        auditLogs,
        doseLogs,
      };
      sessionStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    user,
    patients,
    prescriptions,
    labResults,
    diagnoses,
    labOrders,
    diagnosticFiles,
    appointments,
    messages,
    milestones,
    staffMembers,
    hospitalPolicy,
    auditLogs,
    doseLogs,
  ]);

  const seedFirestoreWorkspace = useCallback(
    async (uid: string, displayName: string, email: string | null) => {
      const patientsQuery = query(collection(db, 'patients'), where('workspaceOwnerUid', '==', uid));
      let existingSnap;
      try {
        existingSnap = await getDocs(patientsQuery);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'patients');
      }
      if (!existingSnap.empty) return;

      const batch = writeBatch(db);
      const userPayload: Record<string, unknown> = {
        uid,
        displayName: displayName || 'Clinician User',
        activeRole: 'doctor',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (email) userPayload.email = email;
      batch.set(doc(db, 'users', uid), userPayload);

      const idMap = new Map<string, string>();
      for (const p of INITIAL_PATIENTS) {
        const newPatId = `${p.patientId}_${uid.slice(0, 8)}`;
        idMap.set(p.patientId, newPatId);
        const patPayload: Record<string, unknown> = {
          patientId: newPatId,
          workspaceOwnerUid: uid,
          mrn: p.mrn,
          fullName: p.fullName,
          dob: p.dob,
          bloodType: p.bloodType,
          department: p.department,
          attendingDoctorName: p.attendingDoctorName,
          allergies: p.allergies,
          conditions: p.conditions,
          ehrSource: p.ehrSource,
          ehrSyncedAt: p.ehrSyncedAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (p.nationalId) patPayload.nationalId = p.nationalId;
        if (p.governorate) patPayload.governorate = p.governorate;
        batch.set(doc(db, 'patients', newPatId), patPayload);
      }

      for (const rx of INITIAL_PRESCRIPTIONS) {
        const newRxId = `${rx.prescriptionId}_${uid.slice(0, 8)}`;
        const rxPayload: Record<string, unknown> = {
          prescriptionId: newRxId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(rx.patientId) || rx.patientId,
          drugId: rx.drugId,
          drugName: rx.drugName,
          genericName: rx.genericName,
          drugClass: rx.drugClass,
          doseMg: rx.doseMg,
          unit: rx.unit,
          frequencyPerDay: rx.frequencyPerDay,
          scheduledTimes: rx.scheduledTimes,
          prescribedBy: rx.prescribedBy,
          status: rx.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (rx.verificationStatus) rxPayload.verificationStatus = rx.verificationStatus;
        if (rx.verifiedBy) rxPayload.verifiedBy = rx.verifiedBy;
        if (rx.instructions) rxPayload.instructions = rx.instructions;
        if (rx.source) rxPayload.source = rx.source;
        batch.set(doc(db, 'prescriptions', newRxId), rxPayload);
      }

      for (const lab of INITIAL_LAB_RESULTS) {
        const newLabId = `${lab.labId}_${uid.slice(0, 8)}`;
        batch.set(doc(db, 'labResults', newLabId), {
          labId: newLabId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(lab.patientId) || lab.patientId,
          testName: lab.testName,
          code: lab.code,
          value: lab.value,
          unit: lab.unit,
          referenceRange: lab.referenceRange,
          flag: lab.flag,
          recordedBy: lab.recordedBy,
          createdAt: serverTimestamp(),
        });
      }

      for (const dx of INITIAL_DIAGNOSES) {
        const newDxId = `${dx.diagnosisId}_${uid.slice(0, 8)}`;
        const dxPayload: Record<string, unknown> = {
          diagnosisId: newDxId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(dx.patientId) || dx.patientId,
          conditionName: dx.conditionName,
          severity: dx.severity,
          status: dx.status,
          clinicalNotes: dx.clinicalNotes,
          diagnosedBy: dx.diagnosedBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (dx.icdCode) dxPayload.icdCode = dx.icdCode;
        batch.set(doc(db, 'diagnoses', newDxId), dxPayload);
      }

      for (const ord of INITIAL_LAB_ORDERS) {
        const newOrdId = `${ord.orderId}_${uid.slice(0, 8)}`;
        const ordPayload: Record<string, unknown> = {
          orderId: newOrdId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(ord.patientId) || ord.patientId,
          testCode: ord.testCode,
          testName: ord.testName,
          section: ord.section,
          priority: ord.priority,
          status: ord.status,
          orderedBy: ord.orderedBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (ord.notes) ordPayload.notes = ord.notes;
        batch.set(doc(db, 'labOrders', newOrdId), ordPayload);
      }

      for (const f of INITIAL_DIAGNOSTIC_FILES) {
        const newFileId = `${f.fileId}_${uid.slice(0, 8)}`;
        batch.set(doc(db, 'diagnosticFiles', newFileId), {
          fileId: newFileId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(f.patientId) || f.patientId,
          category: f.category,
          modality: f.modality,
          title: f.title,
          fileName: f.fileName,
          mimeType: f.mimeType,
          sizeKb: f.sizeKb,
          findingsSummary: f.findingsSummary,
          aiReadyTag: f.aiReadyTag,
          recordedBy: f.recordedBy,
          createdAt: serverTimestamp(),
        });
      }

      for (const apt of INITIAL_APPOINTMENTS) {
        const newAptId = `${apt.appointmentId}_${uid.slice(0, 8)}`;
        const aptPayload: Record<string, unknown> = {
          appointmentId: newAptId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(apt.patientId) || apt.patientId,
          patientName: apt.patientName,
          doctorId: apt.doctorId,
          doctorName: apt.doctorName,
          specialty: apt.specialty,
          slotLabel: apt.slotLabel,
          reason: apt.reason,
          status: apt.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (apt.clinicalNotes) aptPayload.clinicalNotes = apt.clinicalNotes;
        batch.set(doc(db, 'appointments', newAptId), aptPayload);
      }

      for (const msg of INITIAL_MESSAGES) {
        const newMsgId = `${msg.messageId}_${uid.slice(0, 8)}`;
        batch.set(doc(db, 'messages', newMsgId), {
          messageId: newMsgId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(msg.patientId) || msg.patientId,
          senderRole: msg.senderRole,
          senderName: msg.senderName,
          body: msg.body,
          createdAt: serverTimestamp(),
        });
      }

      for (const ms of INITIAL_MILESTONES) {
        const newMsId = `${ms.milestoneId}_${uid.slice(0, 8)}`;
        const msPayload: Record<string, unknown> = {
          milestoneId: newMsId,
          workspaceOwnerUid: uid,
          patientId: idMap.get(ms.patientId) || ms.patientId,
          title: ms.title,
          targetMetric: ms.targetMetric,
          progressPct: ms.progressPct,
          status: ms.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (ms.patientNote) msPayload.patientNote = ms.patientNote;
        batch.set(doc(db, 'milestones', newMsId), msPayload);
      }

      for (const st of INITIAL_STAFF_MEMBERS) {
        const newStId = `${st.staffId}_${uid.slice(0, 8)}`;
        batch.set(doc(db, 'staffMembers', newStId), {
          staffId: newStId,
          workspaceOwnerUid: uid,
          fullName: st.fullName,
          role: st.role,
          department: st.department,
          licenseNumber: st.licenseNumber,
          status: st.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const polId = `policy_${uid.slice(0, 8)}`;
      batch.set(doc(db, 'hospitalPolicies', polId), {
        policyId: polId,
        workspaceOwnerUid: uid,
        facilityName: INITIAL_HOSPITAL_POLICY.facilityName,
        strictBlockContraindicated: INITIAL_HOSPITAL_POLICY.strictBlockContraindicated,
        requirePharmacistReview: INITIAL_HOSPITAL_POLICY.requirePharmacistReview,
        sessionTimeoutMinutes: INITIAL_HOSPITAL_POLICY.sessionTimeoutMinutes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const log of INITIAL_AUDIT_LOGS) {
        const newLogId = `${log.logId}_${uid.slice(0, 8)}`;
        batch.set(doc(db, 'auditLogs', newLogId), {
          logId: newLogId,
          workspaceOwnerUid: uid,
          actorName: log.actorName,
          actorRole: log.actorRole,
          action: log.action,
          resourceType: log.resourceType,
          summary: log.summary,
          createdAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'workspace_seed');
      }
    },
    []
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSyncStatus('sandbox');
        const restored = loadSandboxState();
        setPatients(restored.patients);
        setPrescriptions(restored.prescriptions);
        setLabResults(restored.labResults);
        setDiagnoses(restored.diagnoses);
        setLabOrders(restored.labOrders);
        setDiagnosticFiles(restored.diagnosticFiles);
        setAppointments(restored.appointments);
        setMessages(restored.messages);
        setMilestones(restored.milestones);
        setStaffMembers(restored.staffMembers);
        setHospitalPolicy(restored.hospitalPolicy);
        setAuditLogs(restored.auditLogs);
        return;
      }
      setSyncStatus('syncing');
      try {
        const reachable = await testFirestoreConnection();
        if (!reachable) {
          setSyncStatus('sandbox');
          return;
        }
        await seedFirestoreWorkspace(
          nextUser.uid,
          nextUser.displayName || 'Clinician',
          nextUser.email
        );
        setSyncStatus('live');
      } catch (err) {
        console.warn('Firestore workspace sync deferred while offline:', err);
        setSyncStatus('sandbox');
      }
    });
    return unsub;
  }, [seedFirestoreWorkspace]);

  useEffect(() => {
    if (!authReady || !user || syncStatus !== 'live') return;
    const uid = user.uid;

    const unsubPatients = onSnapshot(
      query(collection(db, 'patients'), where('workspaceOwnerUid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as PatientRecord;
          const avatarMatch = INITIAL_PATIENTS.find((p) => p.mrn === data.mrn)?.avatarUrl;
          return { ...data, avatarUrl: avatarMatch };
        });
        setPatients(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'patients')
    );

    const unsubRx = onSnapshot(
      query(collection(db, 'prescriptions'), where('workspaceOwnerUid', '==', uid)),
      (snap) => setPrescriptions(snap.docs.map((d) => d.data() as Prescription)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'prescriptions')
    );

    const unsubLabs = onSnapshot(
      query(collection(db, 'labResults'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setLabResults(
          snap.docs.map((d) => {
            const raw = d.data() as LabResult;
            return { ...raw, recordedAtLabel: formatTimestamp(raw.createdAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'labResults')
    );

    const unsubDiagnoses = onSnapshot(
      query(collection(db, 'diagnoses'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setDiagnoses(
          snap.docs.map((d) => {
            const raw = d.data() as DiagnosisRecord;
            return { ...raw, recordedAtLabel: formatTimestamp(raw.createdAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'diagnoses')
    );

    const unsubLabOrders = onSnapshot(
      query(collection(db, 'labOrders'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setLabOrders(
          snap.docs.map((d) => {
            const raw = d.data() as LabOrder;
            return { ...raw, orderedAtLabel: formatTimestamp(raw.createdAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'labOrders')
    );

    const unsubDiagnosticFiles = onSnapshot(
      query(collection(db, 'diagnosticFiles'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setDiagnosticFiles(
          snap.docs.map((d) => {
            const raw = d.data() as DiagnosticFileRecord;
            return {
              ...raw,
              uploadedAtLabel: formatTimestamp(raw.createdAt, 'Today'),
              previewDataUrl: filePreviewsRef.current[raw.fileId],
            };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'diagnosticFiles')
    );

    const unsubApts = onSnapshot(
      query(collection(db, 'appointments'), where('workspaceOwnerUid', '==', uid)),
      (snap) => setAppointments(snap.docs.map((d) => d.data() as Appointment)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    const unsubMsgs = onSnapshot(
      query(collection(db, 'messages'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setMessages(
          snap.docs.map((d) => {
            const raw = d.data() as CareMessage;
            return { ...raw, timestampLabel: formatTimestamp(raw.createdAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
    );

    const unsubMilestones = onSnapshot(
      query(collection(db, 'milestones'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setMilestones(
          snap.docs.map((d) => {
            const raw = d.data() as RecoveryMilestone;
            return { ...raw, updatedAtLabel: formatTimestamp(raw.updatedAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'milestones')
    );

    const unsubStaff = onSnapshot(
      query(collection(db, 'staffMembers'), where('workspaceOwnerUid', '==', uid)),
      (snap) => setStaffMembers(snap.docs.map((d) => d.data() as StaffMember)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'staffMembers')
    );

    const unsubPolicies = onSnapshot(
      query(collection(db, 'hospitalPolicies'), where('workspaceOwnerUid', '==', uid)),
      (snap) => {
        if (!snap.empty) {
          setHospitalPolicy(snap.docs[0].data() as HospitalPolicy);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'hospitalPolicies')
    );

    const unsubAudit = onSnapshot(
      query(collection(db, 'auditLogs'), where('workspaceOwnerUid', '==', uid)),
      (snap) =>
        setAuditLogs(
          snap.docs.map((d) => {
            const raw = d.data() as AuditLogEntry;
            return { ...raw, timestampLabel: formatTimestamp(raw.createdAt, 'Today') };
          })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
    );

    return () => {
      unsubPatients();
      unsubRx();
      unsubLabs();
      unsubDiagnoses();
      unsubLabOrders();
      unsubDiagnosticFiles();
      unsubApts();
      unsubMsgs();
      unsubMilestones();
      unsubStaff();
      unsubPolicies();
      unsubAudit();
    };
  }, [authReady, user, syncStatus]);

  const appendAuditLog = useCallback(
    async (entry: {
      actorName: string;
      actorRole: 'doctor' | 'pharmacist' | 'patient' | 'admin' | 'system';
      action: string;
      resourceType: string;
      summary: string;
    }) => {
      const logId = makeId('log');
      const timestampLabel = formatNowLabel();
      if (user) {
        try {
          await setDoc(doc(db, 'auditLogs', logId), {
            logId,
            workspaceOwnerUid: user.uid,
            actorName: entry.actorName,
            actorRole: entry.actorRole,
            action: entry.action,
            resourceType: entry.resourceType,
            summary: entry.summary.slice(0, 290),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
        }
      } else {
        setAuditLogs((prev) => [
          {
            logId,
            workspaceOwnerUid: 'local_preview',
            ...entry,
            timestampLabel,
          },
          ...prev,
        ]);
      }
    },
    [user]
  );

  const addPrescription = useCallback(
    async (input: {
      patientId: string;
      drugId: string;
      doseMg: number;
      frequencyPerDay: number;
      scheduledTimes: string[];
      prescribedBy: string;
      instructions: string;
      overrideReason?: string;
      drugOverride?: import('./types').DrugDefinition;
    }) => {
      if (input.drugOverride) {
        registerDynamicDrugDefinitions([input.drugOverride]);
      }
      const drug = input.drugOverride || getDrugById(input.drugId);
      if (!drug) return;
      const prescriptionId = makeId('rx');
      const uid = user ? user.uid : 'local_preview';
      const initialVerification: VerificationStatus =
        hospitalPolicy.requirePharmacistReview || input.overrideReason
          ? 'pending_pharmacist'
          : 'approved';

      if (user) {
        const payload: Record<string, unknown> = {
          prescriptionId,
          workspaceOwnerUid: uid,
          patientId: input.patientId,
          drugId: drug.id,
          drugName: drug.brandName,
          genericName: drug.genericName,
          drugClass: drug.drugClass,
          doseMg: input.doseMg,
          unit: drug.unit,
          frequencyPerDay: input.frequencyPerDay,
          scheduledTimes: input.scheduledTimes,
          prescribedBy: input.prescribedBy,
          status: 'active',
          verificationStatus: initialVerification,
          source: 'hospital',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.instructions.trim()) payload.instructions = input.instructions.trim().slice(0, 280);
        if (input.overrideReason?.trim()) payload.overrideReason = input.overrideReason.trim().slice(0, 380);
        try {
          await setDoc(doc(db, 'prescriptions', prescriptionId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `prescriptions/${prescriptionId}`);
        }
      } else {
        setPrescriptions((prev) => [
          {
            prescriptionId,
            workspaceOwnerUid: uid,
            patientId: input.patientId,
            drugId: drug.id,
            drugName: drug.brandName,
            genericName: drug.genericName,
            drugClass: drug.drugClass,
            doseMg: input.doseMg,
            unit: drug.unit,
            frequencyPerDay: input.frequencyPerDay,
            scheduledTimes: input.scheduledTimes,
            prescribedBy: input.prescribedBy,
            status: 'active',
            verificationStatus: initialVerification,
            instructions: input.instructions.trim() || drug.administrationNote,
            overrideReason: input.overrideReason?.trim() || undefined,
            source: 'hospital',
          },
          ...prev,
        ]);
      }

      await appendAuditLog({
        actorName: input.prescribedBy,
        actorRole: 'doctor',
        action: input.overrideReason ? 'RX_PRESCRIBE_OVERRIDE' : 'RX_PRESCRIBE',
        resourceType: 'Prescription',
        summary: `Ordered ${drug.brandName} (${drug.genericName}) ${input.doseMg}${drug.unit} ${input.frequencyPerDay}x/day.${input.overrideReason ? ` Override: ${input.overrideReason}` : ''}`,
      });
    },
    [user, hospitalPolicy.requirePharmacistReview, appendAuditLog]
  );

  const addPatientReportedMedication = useCallback(
    async (input: {
      patientId: string;
      drugId: string;
      doseMg: number;
      frequencyPerDay: number;
      scheduledTimes: string[];
      patientName: string;
      instructions: string;
      drugOverride?: import('./types').DrugDefinition;
    }) => {
      if (input.drugOverride) {
        registerDynamicDrugDefinitions([input.drugOverride]);
      }
      const drug = input.drugOverride || getDrugById(input.drugId);
      if (!drug) return;
      const prescriptionId = makeId('rx_self');
      const uid = user ? user.uid : 'local_preview';

      if (user) {
        const payload: Record<string, unknown> = {
          prescriptionId,
          workspaceOwnerUid: uid,
          patientId: input.patientId,
          drugId: drug.id,
          drugName: drug.brandName,
          genericName: drug.genericName,
          drugClass: drug.drugClass,
          doseMg: input.doseMg,
          unit: drug.unit,
          frequencyPerDay: input.frequencyPerDay,
          scheduledTimes: input.scheduledTimes,
          prescribedBy: `${input.patientName} (Patient-Reported)`,
          status: 'active',
          verificationStatus: 'pending_pharmacist',
          instructions: (input.instructions.trim() || drug.absorptionAdviceEn).slice(0, 280),
          source: 'patient_reported',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'prescriptions', prescriptionId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `prescriptions/${prescriptionId}`);
        }
      } else {
        setPrescriptions((prev) => [
          {
            prescriptionId,
            workspaceOwnerUid: uid,
            patientId: input.patientId,
            drugId: drug.id,
            drugName: drug.brandName,
            genericName: drug.genericName,
            drugClass: drug.drugClass,
            doseMg: input.doseMg,
            unit: drug.unit,
            frequencyPerDay: input.frequencyPerDay,
            scheduledTimes: input.scheduledTimes,
            prescribedBy: `${input.patientName} (Patient-Reported)`,
            status: 'active',
            verificationStatus: 'pending_pharmacist',
            instructions: input.instructions.trim() || drug.absorptionAdviceEn,
            source: 'patient_reported',
          },
          ...prev,
        ]);
      }

      await appendAuditLog({
        actorName: input.patientName,
        actorRole: 'patient',
        action: 'PATIENT_SELF_MED_ADDED',
        resourceType: 'Prescription',
        summary: `Patient logged self-administered medication ${drug.brandName} (${drug.genericName}) ${input.doseMg}${drug.unit} for interaction screening.`,
      });
    },
    [user, appendAuditLog]
  );

  const verifyPrescription = useCallback(
    async (
      prescriptionId: string,
      verificationStatus: VerificationStatus,
      pharmacistName: string,
      pharmacistNote: string
    ) => {
      const target = prescriptions.find((p) => p.prescriptionId === prescriptionId);
      if (!target) return;
      if (user) {
        try {
          await updateDoc(doc(db, 'prescriptions', prescriptionId), {
            verificationStatus,
            verifiedBy: pharmacistName,
            pharmacistNote: pharmacistNote.slice(0, 380),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `prescriptions/${prescriptionId}`);
        }
      } else {
        setPrescriptions((prev) =>
          prev.map((p) =>
            p.prescriptionId === prescriptionId
              ? { ...p, verificationStatus, verifiedBy: pharmacistName, pharmacistNote }
              : p
          )
        );
      }

      await appendAuditLog({
        actorName: pharmacistName,
        actorRole: 'pharmacist',
        action: verificationStatus === 'approved' ? 'RX_PHARMACIST_APPROVED' : 'RX_PHARMACIST_HELD',
        resourceType: 'Prescription',
        summary: `${verificationStatus === 'approved' ? 'Approved' : 'Held'} ${target.drugName} (${target.genericName}) for dispensing. ${pharmacistNote}`,
      });
    },
    [prescriptions, user, appendAuditLog]
  );

  const discontinuePrescription = useCallback(
    async (
      prescriptionId: string,
      actorName: string,
      actorRole: 'doctor' | 'pharmacist' | 'patient' = 'doctor'
    ) => {
      const target = prescriptions.find((p) => p.prescriptionId === prescriptionId);
      if (!target) return;
      if (user) {
        try {
          await updateDoc(doc(db, 'prescriptions', prescriptionId), {
            status: 'discontinued',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `prescriptions/${prescriptionId}`);
        }
      } else {
        setPrescriptions((prev) =>
          prev.map((p) =>
            p.prescriptionId === prescriptionId ? { ...p, status: 'discontinued' } : p
          )
        );
      }
      await appendAuditLog({
        actorName,
        actorRole,
        action: 'RX_DISCONTINUE',
        resourceType: 'Prescription',
        summary: `Discontinued ${target.drugName} (${target.genericName}) ${target.doseMg}${target.unit}.`,
      });
    },
    [prescriptions, user, appendAuditLog]
  );

  const updateDoseScheduleTime = useCallback(
    async (
      prescriptionId: string,
      doseIndex: number,
      newTimeHHmm: string,
      actorName: string,
      warningNote?: string
    ) => {
      const target = prescriptions.find((p) => p.prescriptionId === prescriptionId);
      if (!target) return;
      const updatedTimes = [...target.scheduledTimes];
      const oldTime = updatedTimes[doseIndex];
      updatedTimes[doseIndex] = newTimeHHmm;

      if (user) {
        try {
          await updateDoc(doc(db, 'prescriptions', prescriptionId), {
            scheduledTimes: updatedTimes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `prescriptions/${prescriptionId}`);
        }
      } else {
        setPrescriptions((prev) =>
          prev.map((p) =>
            p.prescriptionId === prescriptionId ? { ...p, scheduledTimes: updatedTimes } : p
          )
        );
      }

      await appendAuditLog({
        actorName,
        actorRole: 'patient',
        action: 'DOSE_RESCHEDULE',
        resourceType: 'Prescription',
        summary: `Moved ${target.drugName} dose from ${oldTime} to ${newTimeHHmm}.${warningNote ? ` Warning acknowledged: ${warningNote}` : ''}`,
      });
    },
    [prescriptions, user, appendAuditLog]
  );

  const syncPatientEhr = useCallback(
    async (patientId: string, actorName: string): Promise<{ addedDrugName: string | null }> => {
      const patient = patients.find((p) => p.patientId === patientId);
      if (!patient) return { addedDrugName: null };

      const baseKey =
        Object.keys(EXTERNAL_EHR_DISCOVERY).find((k) => patientId.startsWith(k)) || 'pat_thorne';
      const external = EXTERNAL_EHR_DISCOVERY[baseKey];
      const drug = getDrugById(external.drugId);
      const alreadyExists = prescriptions.some(
        (rx) => rx.patientId === patientId && rx.drugId === external.drugId && rx.status === 'active'
      );
      const syncedLabel = formatNowLabel();

      if (user) {
        try {
          await updateDoc(doc(db, 'patients', patientId), {
            ehrSyncedAt: syncedLabel,
            ehrSource: external.sourceLabel,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
        }
      } else {
        setPatients((prev) =>
          prev.map((p) =>
            p.patientId === patientId
              ? { ...p, ehrSyncedAt: syncedLabel, ehrSource: external.sourceLabel }
              : p
          )
        );
      }

      let addedDrugName: string | null = null;
      if (drug && !alreadyExists) {
        const prescriptionId = makeId('rx_ehr');
        addedDrugName = `${drug.brandName} (${drug.genericName})`;
        if (user) {
          try {
            await setDoc(doc(db, 'prescriptions', prescriptionId), {
              prescriptionId,
              workspaceOwnerUid: user.uid,
              patientId,
              drugId: drug.id,
              drugName: drug.brandName,
              genericName: drug.genericName,
              drugClass: drug.drugClass,
              doseMg: external.doseMg,
              unit: drug.unit,
              frequencyPerDay: external.scheduledTimes.length,
              scheduledTimes: external.scheduledTimes,
              prescribedBy: external.prescribedBy,
              status: 'active',
              verificationStatus: 'pending_pharmacist',
              instructions: external.instructions,
              source: 'ehr_sync',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `prescriptions/${prescriptionId}`);
          }
        } else {
          setPrescriptions((prev) => [
            {
              prescriptionId,
              workspaceOwnerUid: 'local_preview',
              patientId,
              drugId: drug.id,
              drugName: drug.brandName,
              genericName: drug.genericName,
              drugClass: drug.drugClass,
              doseMg: external.doseMg,
              unit: drug.unit,
              frequencyPerDay: external.scheduledTimes.length,
              scheduledTimes: external.scheduledTimes,
              prescribedBy: external.prescribedBy,
              status: 'active',
              verificationStatus: 'pending_pharmacist',
              instructions: external.instructions,
              source: 'ehr_sync',
            },
            ...prev,
          ]);
        }
      }

      await appendAuditLog({
        actorName,
        actorRole: 'doctor',
        action: 'EHR_FHIR_SYNC',
        resourceType: 'PatientRecord',
        summary: addedDrugName
          ? `Synced ${external.sourceLabel} for ${patient.fullName}; reconciled external prescription ${addedDrugName}.`
          : `Synced ${external.sourceLabel} for ${patient.fullName}; medication list verified up to date.`,
      });

      return { addedDrugName };
    },
    [patients, prescriptions, user, appendAuditLog]
  );

  const addDiagnosis = useCallback(
    async (input: {
      patientId: string;
      conditionName: string;
      icdCode?: string;
      severity: 'mild' | 'moderate' | 'severe';
      status: 'active' | 'chronic' | 'resolved';
      clinicalNotes: string;
      diagnosedBy: string;
    }) => {
      const diagnosisId = makeId('dx');
      const uid = user ? user.uid : 'local_preview';
      const recordedAtLabel = formatNowLabel();
      const patient = patients.find((p) => p.patientId === input.patientId);

      if (user) {
        const payload: Record<string, unknown> = {
          diagnosisId,
          workspaceOwnerUid: uid,
          patientId: input.patientId,
          conditionName: input.conditionName.trim().slice(0, 130),
          severity: input.severity,
          status: input.status,
          clinicalNotes: input.clinicalNotes.trim().slice(0, 580),
          diagnosedBy: input.diagnosedBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.icdCode?.trim()) payload.icdCode = input.icdCode.trim().slice(0, 20);
        try {
          await setDoc(doc(db, 'diagnoses', diagnosisId), payload);
          if (
            patient &&
            input.status !== 'resolved' &&
            !patient.conditions.some((c) => c.toLowerCase() === input.conditionName.trim().toLowerCase()) &&
            patient.conditions.length < 24
          ) {
            await updateDoc(doc(db, 'patients', input.patientId), {
              conditions: [...patient.conditions, input.conditionName.trim().slice(0, 90)],
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `diagnoses/${diagnosisId}`);
        }
      } else {
        setDiagnoses((prev) => [
          {
            diagnosisId,
            workspaceOwnerUid: uid,
            patientId: input.patientId,
            conditionName: input.conditionName.trim(),
            icdCode: input.icdCode?.trim() || undefined,
            severity: input.severity,
            status: input.status,
            clinicalNotes: input.clinicalNotes.trim(),
            diagnosedBy: input.diagnosedBy,
            recordedAtLabel,
          },
          ...prev,
        ]);
        if (
          patient &&
          input.status !== 'resolved' &&
          !patient.conditions.some((c) => c.toLowerCase() === input.conditionName.trim().toLowerCase())
        ) {
          setPatients((prev) =>
            prev.map((p) =>
              p.patientId === input.patientId
                ? { ...p, conditions: [...p.conditions, input.conditionName.trim()] }
                : p
            )
          );
        }
      }

      await appendAuditLog({
        actorName: input.diagnosedBy,
        actorRole: 'doctor',
        action: 'DIAGNOSIS_RECORDED',
        resourceType: 'Diagnosis',
        summary: `Recorded ${input.status} diagnosis "${input.conditionName}" (${input.severity}${input.icdCode ? `, ICD ${input.icdCode}` : ''}).`,
      });
    },
    [patients, user, appendAuditLog]
  );

  const updateDiagnosisStatus = useCallback(
    async (
      diagnosisId: string,
      status: 'active' | 'chronic' | 'resolved',
      severity: 'mild' | 'moderate' | 'severe',
      clinicalNotes: string,
      actorName: string
    ) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'diagnoses', diagnosisId), {
            status,
            severity,
            clinicalNotes: clinicalNotes.slice(0, 580),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `diagnoses/${diagnosisId}`);
        }
      } else {
        setDiagnoses((prev) =>
          prev.map((d) =>
            d.diagnosisId === diagnosisId
              ? { ...d, status, severity, clinicalNotes }
              : d
          )
        );
      }

      await appendAuditLog({
        actorName,
        actorRole: 'doctor',
        action: 'DIAGNOSIS_UPDATED',
        resourceType: 'Diagnosis',
        summary: `Updated diagnosis ${diagnosisId} to ${status} (${severity}).`,
      });
    },
    [user, appendAuditLog]
  );

  const orderLabTests = useCallback(
    async (input: {
      patientId: string;
      items: LabCatalogItem[];
      section: string;
      priority: 'routine' | 'urgent';
      notes?: string;
      orderedBy: string;
    }): Promise<{ createdCount: number; skippedCodes: string[] }> => {
      const uid = user ? user.uid : 'local_preview';
      const orderedAtLabel = formatNowLabel();
      const pendingCodes = new Set(
        labOrders
          .filter((o) => o.patientId === input.patientId && o.status === 'pending')
          .map((o) => o.testCode.toUpperCase())
      );

      const skippedCodes: string[] = [];
      const toCreate: LabOrder[] = [];

      for (const item of input.items) {
        if (pendingCodes.has(item.code.toUpperCase())) {
          skippedCodes.push(item.code);
          continue;
        }
        pendingCodes.add(item.code.toUpperCase());
        toCreate.push({
          orderId: makeId('ord'),
          workspaceOwnerUid: uid,
          patientId: input.patientId,
          testCode: item.code,
          testName: item.testName,
          section: input.section,
          priority: input.priority,
          status: 'pending',
          orderedBy: input.orderedBy,
          orderedAtLabel,
          notes: input.notes?.trim() || undefined,
        });
      }

      if (toCreate.length === 0) {
        return { createdCount: 0, skippedCodes };
      }

      if (user) {
        const batch = writeBatch(db);
        for (const ord of toCreate) {
          const payload: Record<string, unknown> = {
            orderId: ord.orderId,
            workspaceOwnerUid: uid,
            patientId: ord.patientId,
            testCode: ord.testCode,
            testName: ord.testName,
            section: ord.section,
            priority: ord.priority,
            status: 'pending',
            orderedBy: ord.orderedBy,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (ord.notes) payload.notes = ord.notes.slice(0, 290);
          batch.set(doc(db, 'labOrders', ord.orderId), payload);
        }
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'labOrders');
        }
      } else {
        setLabOrders((prev) => [...toCreate, ...prev]);
      }

      await appendAuditLog({
        actorName: input.orderedBy,
        actorRole: 'doctor',
        action: 'LAB_ORDER_SENT',
        resourceType: 'LabOrder',
        summary: `Ordered ${toCreate.map((o) => o.testCode).join(', ')} (${input.priority}) from ${input.section}.`,
      });

      return { createdCount: toCreate.length, skippedCodes };
    },
    [labOrders, user, appendAuditLog]
  );

  const completeMatchingOrders = useCallback(
    async (patientId: string, codesOrKeywords: string[]) => {
      const normalizedTargets = codesOrKeywords.map((c) => c.toUpperCase()).filter(Boolean);
      const matchingPending = labOrders.filter(
        (o) =>
          o.patientId === patientId &&
          o.status === 'pending' &&
          normalizedTargets.some(
            (kw) =>
              o.testCode.toUpperCase() === kw ||
              kw.includes(o.testCode.toUpperCase())
          )
      );
      if (matchingPending.length === 0) return;

      if (user) {
        for (const ord of matchingPending) {
          try {
            await updateDoc(doc(db, 'labOrders', ord.orderId), {
              status: 'completed',
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `labOrders/${ord.orderId}`);
          }
        }
      } else {
        const matchIds = new Set(matchingPending.map((o) => o.orderId));
        setLabOrders((prev) =>
          prev.map((o) => (matchIds.has(o.orderId) ? { ...o, status: 'completed' } : o))
        );
      }
    },
    [labOrders, user]
  );

  const addLabResult = useCallback(
    async (input: {
      patientId: string;
      testName: string;
      code: string;
      value: number;
      unit: string;
      referenceRange: string;
      flag: 'normal' | 'high' | 'low' | 'critical';
      recordedBy: string;
    }) => {
      const labId = makeId('lab');
      const recordedAtLabel = formatNowLabel();
      if (user) {
        try {
          await setDoc(doc(db, 'labResults', labId), {
            labId,
            workspaceOwnerUid: user.uid,
            patientId: input.patientId,
            testName: input.testName,
            code: input.code,
            value: input.value,
            unit: input.unit,
            referenceRange: input.referenceRange,
            flag: input.flag,
            recordedBy: input.recordedBy,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `labResults/${labId}`);
        }
      } else {
        setLabResults((prev) => [
          {
            labId,
            workspaceOwnerUid: 'local_preview',
            ...input,
            recordedAtLabel,
          },
          ...prev,
        ]);
      }

      await completeMatchingOrders(input.patientId, [input.code]);

      await appendAuditLog({
        actorName: input.recordedBy,
        actorRole: 'doctor',
        action: 'LAB_RESULT_ADDED',
        resourceType: 'LabResult',
        summary: `Recorded ${input.testName} (${input.code}): ${input.value} ${input.unit} [${input.flag.toUpperCase()}].`,
      });
    },
    [user, completeMatchingOrders, appendAuditLog]
  );

  const uploadDiagnosticFile = useCallback(
    async (input: {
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
    }) => {
      const fileId = makeId('file');
      const uploadedAtLabel = formatNowLabel();
      const aiReadyTag =
        input.category === 'radiology' ? 'ai-ready:radiology-v1' : 'ai-ready:lab-ocr-v1';

      if (input.previewDataUrl) {
        filePreviewsRef.current = {
          ...filePreviewsRef.current,
          [fileId]: input.previewDataUrl,
        };
        setFilePreviews((prev) => ({ ...prev, [fileId]: input.previewDataUrl! }));
      }

      if (user) {
        try {
          await setDoc(doc(db, 'diagnosticFiles', fileId), {
            fileId,
            workspaceOwnerUid: user.uid,
            patientId: input.patientId,
            category: input.category,
            modality: input.modality.slice(0, 60),
            title: input.title.slice(0, 130),
            fileName: input.fileName.slice(0, 130),
            mimeType: input.mimeType.slice(0, 75),
            sizeKb: Math.max(0, Math.round(input.sizeKb)),
            findingsSummary: input.findingsSummary.slice(0, 580),
            aiReadyTag,
            recordedBy: input.recordedBy,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `diagnosticFiles/${fileId}`);
        }
      } else {
        setDiagnosticFiles((prev) => [
          {
            fileId,
            workspaceOwnerUid: 'local_preview',
            patientId: input.patientId,
            category: input.category,
            modality: input.modality,
            title: input.title,
            fileName: input.fileName,
            mimeType: input.mimeType,
            sizeKb: Math.max(0, Math.round(input.sizeKb)),
            findingsSummary: input.findingsSummary,
            aiReadyTag,
            recordedBy: input.recordedBy,
            uploadedAtLabel,
            previewDataUrl: input.previewDataUrl,
          },
          ...prev,
        ]);
      }

      await completeMatchingOrders(input.patientId, [input.modality, input.title]);

      await appendAuditLog({
        actorName: input.recordedBy,
        actorRole: 'doctor',
        action: 'DIAGNOSTIC_FILE_UPLOADED',
        resourceType: 'DiagnosticFile',
        summary: `Stored ${input.category} (${input.modality}): ${input.title} [${aiReadyTag}].`,
      });
    },
    [user, completeMatchingOrders, appendAuditLog]
  );

  const bookAppointment = useCallback(
    async (input: {
      patientId: string;
      patientName: string;
      doctorId: string;
      doctorName: string;
      specialty: string;
      slotLabel: string;
      reason: string;
      actorRole: UserRole;
    }) => {
      const appointmentId = makeId('apt');
      if (user) {
        try {
          await setDoc(doc(db, 'appointments', appointmentId), {
            appointmentId,
            workspaceOwnerUid: user.uid,
            patientId: input.patientId,
            patientName: input.patientName,
            doctorId: input.doctorId,
            doctorName: input.doctorName,
            specialty: input.specialty,
            slotLabel: input.slotLabel,
            reason: input.reason.slice(0, 230),
            status: 'scheduled',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `appointments/${appointmentId}`);
        }
      } else {
        setAppointments((prev) => [
          {
            appointmentId,
            workspaceOwnerUid: 'local_preview',
            patientId: input.patientId,
            patientName: input.patientName,
            doctorId: input.doctorId,
            doctorName: input.doctorName,
            specialty: input.specialty,
            slotLabel: input.slotLabel,
            reason: input.reason,
            status: 'scheduled',
          },
          ...prev,
        ]);
      }

      await appendAuditLog({
        actorName: input.actorRole === 'patient' ? input.patientName : input.doctorName,
        actorRole: input.actorRole,
        action: 'APPOINTMENT_BOOKED',
        resourceType: 'Appointment',
        summary: `Scheduled ${input.slotLabel} with ${input.doctorName} for ${input.patientName}.`,
      });
    },
    [user, appendAuditLog]
  );

  const updateAppointmentStatus = useCallback(
    async (
      appointmentId: string,
      status: 'checked_in' | 'completed' | 'cancelled',
      clinicalNotes: string,
      actorName: string
    ) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'appointments', appointmentId), {
            status,
            clinicalNotes: clinicalNotes.slice(0, 580),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointmentId}`);
        }
      } else {
        setAppointments((prev) =>
          prev.map((a) =>
            a.appointmentId === appointmentId ? { ...a, status, clinicalNotes } : a
          )
        );
      }

      await appendAuditLog({
        actorName,
        actorRole: 'doctor',
        action: 'APPOINTMENT_UPDATED',
        resourceType: 'Appointment',
        summary: `Updated visit ${appointmentId} status to ${status} with clinical notes.`,
      });
    },
    [user, appendAuditLog]
  );

  const sendMessage = useCallback(
    async (input: {
      patientId: string;
      senderRole: UserRole;
      senderName: string;
      body: string;
    }) => {
      const messageId = makeId('msg');
      const timestampLabel = formatNowLabel();
      if (user) {
        try {
          await setDoc(doc(db, 'messages', messageId), {
            messageId,
            workspaceOwnerUid: user.uid,
            patientId: input.patientId,
            senderRole: input.senderRole,
            senderName: input.senderName,
            body: input.body.slice(0, 980),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `messages/${messageId}`);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            messageId,
            workspaceOwnerUid: 'local_preview',
            ...input,
            timestampLabel,
          },
        ]);
      }

      await appendAuditLog({
        actorName: input.senderName,
        actorRole: input.senderRole,
        action: 'PDPL_MESSAGE_SENT',
        resourceType: 'CareMessage',
        summary: `Encrypted clinical message sent by ${input.senderName}.`,
      });
    },
    [user, appendAuditLog]
  );

  const updateMilestoneStatus = useCallback(
    async (input: {
      milestoneId: string;
      progressPct: number;
      status: 'on_track' | 'needs_review' | 'achieved';
      patientNote: string;
      actorName: string;
      actorRole: UserRole;
    }) => {
      const updatedAtLabel = formatNowLabel();
      if (user) {
        try {
          await updateDoc(doc(db, 'milestones', input.milestoneId), {
            progressPct: input.progressPct,
            status: input.status,
            patientNote: input.patientNote.slice(0, 380),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `milestones/${input.milestoneId}`);
        }
      } else {
        setMilestones((prev) =>
          prev.map((m) =>
            m.milestoneId === input.milestoneId
              ? {
                  ...m,
                  progressPct: input.progressPct,
                  status: input.status,
                  patientNote: input.patientNote,
                  updatedAtLabel,
                }
              : m
          )
        );
      }

      await appendAuditLog({
        actorName: input.actorName,
        actorRole: input.actorRole,
        action: 'MILESTONE_UPDATED',
        resourceType: 'RecoveryMilestone',
        summary: `Updated milestone (${input.progressPct}%, ${input.status}): ${input.patientNote.slice(0, 120)}`,
      });
    },
    [user, appendAuditLog]
  );

  const addStaffMember = useCallback(
    async (input: {
      fullName: string;
      role: 'doctor' | 'pharmacist' | 'admin';
      department: string;
      licenseNumber: string;
      actorName: string;
    }) => {
      const staffId = makeId('staff');
      const uid = user ? user.uid : 'local_preview';
      if (user) {
        try {
          await setDoc(doc(db, 'staffMembers', staffId), {
            staffId,
            workspaceOwnerUid: uid,
            fullName: input.fullName.slice(0, 110),
            role: input.role,
            department: input.department.slice(0, 90),
            licenseNumber: input.licenseNumber.slice(0, 38),
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `staffMembers/${staffId}`);
        }
      } else {
        setStaffMembers((prev) => [
          ...prev,
          {
            staffId,
            workspaceOwnerUid: uid,
            fullName: input.fullName,
            role: input.role,
            department: input.department,
            licenseNumber: input.licenseNumber,
            status: 'active',
          },
        ]);
      }

      await appendAuditLog({
        actorName: input.actorName,
        actorRole: 'admin',
        action: 'STAFF_PROVISIONED',
        resourceType: 'StaffMember',
        summary: `Added ${input.fullName} (${input.role}, ${input.licenseNumber}) to hospital directory.`,
      });
    },
    [user, appendAuditLog]
  );

  const toggleStaffStatus = useCallback(
    async (staffId: string, nextStatus: 'active' | 'suspended', actorName: string) => {
      const target = staffMembers.find((s) => s.staffId === staffId);
      if (!target) return;
      if (user) {
        try {
          await updateDoc(doc(db, 'staffMembers', staffId), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `staffMembers/${staffId}`);
        }
      } else {
        setStaffMembers((prev) =>
          prev.map((s) => (s.staffId === staffId ? { ...s, status: nextStatus } : s))
        );
      }

      await appendAuditLog({
        actorName,
        actorRole: 'admin',
        action: nextStatus === 'active' ? 'STAFF_ACTIVATED' : 'STAFF_SUSPENDED',
        resourceType: 'StaffMember',
        summary: `${nextStatus === 'active' ? 'Activated' : 'Suspended'} clinical access for ${target.fullName}.`,
      });
    },
    [staffMembers, user, appendAuditLog]
  );

  const updateHospitalPolicy = useCallback(
    async (
      updates: {
        strictBlockContraindicated: boolean;
        requirePharmacistReview: boolean;
        sessionTimeoutMinutes: number;
        facilityName: string;
      },
      actorName: string
    ) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'hospitalPolicies', hospitalPolicy.policyId), {
            ...updates,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `hospitalPolicies/${hospitalPolicy.policyId}`
          );
        }
      } else {
        setHospitalPolicy((prev) => ({ ...prev, ...updates }));
      }

      await appendAuditLog({
        actorName,
        actorRole: 'admin',
        action: 'POLICY_UPDATED',
        resourceType: 'HospitalPolicy',
        summary: `Updated clinical safety policy (Strict Block: ${updates.strictBlockContraindicated}, Pharmacist Review: ${updates.requirePharmacistReview}, Lock: ${updates.sessionTimeoutMinutes}m).`,
      });
    },
    [user, hospitalPolicy.policyId, appendAuditLog]
  );

  const markDoseStatus = useCallback(
    (prescriptionId: string, doseIndex: number, status: 'taken' | 'snoozed' | 'pending') => {
      const key = `${prescriptionId}_${doseIndex}`;
      setDoseLogs((prev) => ({
        ...prev,
        [key]: { key, status, updatedAtLabel: formatNowLabel() },
      }));
    },
    []
  );

  const resetSandbox = useCallback(() => {
    if (user) return;
    sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
    setPatients(INITIAL_PATIENTS);
    setPrescriptions(INITIAL_PRESCRIPTIONS);
    setLabResults(INITIAL_LAB_RESULTS);
    setDiagnoses(INITIAL_DIAGNOSES);
    setLabOrders(INITIAL_LAB_ORDERS);
    setDiagnosticFiles(INITIAL_DIAGNOSTIC_FILES);
    setFilePreviews({});
    setAppointments(INITIAL_APPOINTMENTS);
    setMessages(INITIAL_MESSAGES);
    setMilestones(INITIAL_MILESTONES);
    setStaffMembers(INITIAL_STAFF_MEMBERS);
    setHospitalPolicy(INITIAL_HOSPITAL_POLICY);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setDoseLogs({});
  }, [user]);

  return {
    user,
    authReady,
    syncStatus,
    patients,
    prescriptions,
    labResults,
    diagnoses,
    labOrders,
    diagnosticFiles,
    appointments,
    messages,
    milestones,
    staffMembers,
    hospitalPolicy,
    auditLogs,
    doseLogs,
    addPrescription,
    addPatientReportedMedication,
    verifyPrescription,
    discontinuePrescription,
    updateDoseScheduleTime,
    syncPatientEhr,
    addDiagnosis,
    updateDiagnosisStatus,
    orderLabTests,
    addLabResult,
    uploadDiagnosticFile,
    bookAppointment,
    updateAppointmentStatus,
    sendMessage,
    updateMilestoneStatus,
    addStaffMember,
    toggleStaffStatus,
    updateHospitalPolicy,
    markDoseStatus,
    appendAuditLog,
    resetSandbox,
  };
}
