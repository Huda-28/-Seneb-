import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRUG_FORMULARY,
  INTERACTION_RULES,
  checkLabOrderStatus,
  evaluatePrescriptionSafety,
  evaluateScheduleMove,
  searchDrugs,
} from './pharmacology';
import { DRUG_AR_LABELS } from './i18n';
import {
  INITIAL_DIAGNOSTIC_FILES,
  INITIAL_LAB_ORDERS,
  INITIAL_LAB_RESULTS,
  INITIAL_PATIENTS,
  INITIAL_PRESCRIPTIONS,
} from './seedData';

const thorne = INITIAL_PATIENTS[0];
const thorneRx = INITIAL_PRESCRIPTIONS.filter((p) => p.patientId === thorne.patientId);
const thorneLabs = INITIAL_LAB_RESULTS.filter((l) => l.patientId === thorne.patientId);

test('blocks exact duplicate medication prescription', () => {
  const res = evaluatePrescriptionSafety(
    { drugId: 'lisinopril', doseMg: 20, frequencyPerDay: 1 },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(res.highestSeverity, 'contraindicated');
  assert.ok(res.alerts.some((a) => a.category === 'duplicate'));
});

test('prevents same-class medication overlap (Enalapril when Lisinopril active)', () => {
  const res = evaluatePrescriptionSafety(
    { drugId: 'enalapril', doseMg: 10, frequencyPerDay: 2 },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(res.highestSeverity, 'contraindicated');
  assert.ok(res.alerts.some((a) => a.category === 'same_class'));
});

test('detects Warfarin + Ibuprofen major hemorrhage contraindication and suggests Acetaminophen', () => {
  const res = evaluatePrescriptionSafety(
    { drugId: 'ibuprofen', doseMg: 400, frequencyPerDay: 2 },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(res.highestSeverity, 'contraindicated');
  const interaction = res.alerts.find((a) => a.category === 'interaction');
  assert.ok(interaction);
  assert.equal(interaction.alternativeDrugId, 'acetaminophen');
});

test('detects Penicillin allergy contraindication for Amoxicillin', () => {
  const res = evaluatePrescriptionSafety(
    { drugId: 'amoxicillin', doseMg: 500, frequencyPerDay: 3 },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(res.highestSeverity, 'contraindicated');
  assert.ok(res.alerts.some((a) => a.category === 'allergy'));
});

test('triggers renal contraindication when eGFR drops below 30 on Metformin', () => {
  const rivera = INITIAL_PATIENTS[1];
  const criticalLabs = [
    ...INITIAL_LAB_RESULTS.filter((l) => l.patientId === rivera.patientId && l.code !== 'EGFR'),
    {
      labId: 'lab_critical',
      workspaceOwnerUid: 'local',
      patientId: rivera.patientId,
      testName: 'Estimated GFR',
      code: 'EGFR',
      value: 24,
      unit: 'mL/min',
      referenceRange: '> 60',
      flag: 'critical' as const,
      recordedBy: 'Lab',
      recordedAtLabel: 'Now',
    },
  ];
  const res = evaluatePrescriptionSafety(
    { drugId: 'metformin', doseMg: 500, frequencyPerDay: 2 },
    [],
    rivera,
    criticalLabs
  );
  assert.equal(res.highestSeverity, 'contraindicated');
  assert.ok(res.alerts.some((a) => a.category === 'renal_lab'));
});

test('patient schedule move warns when Levothyroxine is moved within 4 hours of Calcium Carbonate', () => {
  const levo = thorneRx.find((r) => r.drugId === 'levothyroxine')!;
  const evalOverlap = evaluateScheduleMove(levo, 0, '10:30', thorneRx);
  assert.equal(evalOverlap.isSafe, false);
  assert.ok(evalOverlap.warnings.some((w) => w.type === 'interaction_overlap'));
  assert.ok(evalOverlap.suggestedSafeTime !== null);

  const evalSafe = evaluateScheduleMove(levo, 0, '06:00', thorneRx);
  assert.equal(evalSafe.isSafe, true);
  assert.equal(evalSafe.warnings.length, 0);
});

test('patient schedule move blocks critical inter-dose spacing violation for BID medication', () => {
  const metforminRx = INITIAL_PRESCRIPTIONS.find((r) => r.drugId === 'metformin')!;
  const evalTooClose = evaluateScheduleMove(metforminRx, 1, '10:00', [metforminRx]);
  assert.equal(evalTooClose.isSafe, false);
  assert.equal(evalTooClose.blocked, true);
  assert.ok(evalTooClose.warnings.some((w) => w.type === 'dosage_spacing'));
});

test('smart drug search matches Arabic brand, active ingredient, and package box appearance', () => {
  const arMatches = searchDrugs('بانادول');
  assert.ok(arMatches.some((d) => d.id === 'acetaminophen'));

  const ingredientMatches = searchDrugs('Cholecalciferol');
  assert.ok(ingredientMatches.some((d) => d.id === 'vitamin_d3'));

  const boxColorMatches = searchDrugs('', 'white_purple');
  assert.ok(boxColorMatches.some((d) => d.id === 'levothyroxine'));
  assert.ok(boxColorMatches.every((d) => d.packageAppearance.boxColorKey === 'white_purple'));
});

test('checkLabOrderStatus blocks duplicate pending orders and surfaces recent results/imaging', () => {
  const pendingStatus = checkLabOrderStatus(
    'TSH',
    thorne.patientId,
    INITIAL_LAB_ORDERS,
    INITIAL_LAB_RESULTS,
    INITIAL_DIAGNOSTIC_FILES
  );
  assert.equal(pendingStatus.state, 'already_ordered');
  assert.equal(pendingStatus.pendingOrder?.orderId, 'ord_thorne_1');

  const recentLabStatus = checkLabOrderStatus(
    'INR',
    thorne.patientId,
    INITIAL_LAB_ORDERS,
    INITIAL_LAB_RESULTS,
    INITIAL_DIAGNOSTIC_FILES
  );
  assert.equal(recentLabStatus.state, 'recent_result');
  assert.equal(recentLabStatus.latestResult?.value, 2.4);

  const recentImagingStatus = checkLabOrderStatus(
    'CXR',
    thorne.patientId,
    INITIAL_LAB_ORDERS,
    INITIAL_LAB_RESULTS,
    INITIAL_DIAGNOSTIC_FILES
  );
  assert.equal(recentImagingStatus.state, 'recent_result');
  assert.equal(recentImagingStatus.latestFile?.fileId, 'file_thorne_cxr');

  const clearStatus = checkLabOrderStatus(
    'HBA1C',
    thorne.patientId,
    INITIAL_LAB_ORDERS,
    INITIAL_LAB_RESULTS,
    INITIAL_DIAGNOSTIC_FILES
  );
  assert.equal(clearStatus.state, 'clear');
});

test('patient-reported Ibuprofen on top of Rivaroxaban (Xarelto) raises major interaction alert', () => {
  const xareltoRx = {
    prescriptionId: 'rx_test_xarelto',
    workspaceOwnerUid: 'local',
    patientId: 'pat_test',
    drugId: 'rivaroxaban',
    drugName: 'Xarelto',
    genericName: 'Rivaroxaban',
    drugClass: 'Anticoagulant',
    doseMg: 20,
    unit: 'mg',
    frequencyPerDay: 1,
    scheduledTimes: ['19:00'],
    prescribedBy: 'Self',
    status: 'active' as const,
    source: 'patient_reported' as const,
  };
  const check = evaluatePrescriptionSafety(
    { drugId: 'ibuprofen', doseMg: 400, frequencyPerDay: 2 },
    [xareltoRx],
    { ...thorne, conditions: [] },
    []
  );
  assert.equal(check.highestSeverity, 'major');
  assert.ok(check.alerts.some((a) => a.category === 'interaction'));
});

test('expanded formulary integrity: >= 80 unique drugs, full Arabic translations, and Egyptian brand search', () => {
  assert.ok(DRUG_FORMULARY.length >= 80, `Expected >= 80 drugs, got ${DRUG_FORMULARY.length}`);
  assert.ok(INTERACTION_RULES.length >= 30, `Expected >= 30 interaction rules, got ${INTERACTION_RULES.length}`);

  const ids = new Set<string>();
  for (const drug of DRUG_FORMULARY) {
    assert.ok(!ids.has(drug.id), `Duplicate drug id found: ${drug.id}`);
    ids.add(drug.id);
    const ar = DRUG_AR_LABELS[drug.id];
    assert.ok(ar && ar.brandAr.length > 0 && ar.genericAr.length > 0, `Missing Arabic label for ${drug.id}`);
    assert.ok(drug.absorptionAdviceEn.length > 0 && drug.absorptionAdviceAr.length > 0, `Missing absorption tips for ${drug.id}`);
  }

  assert.ok(searchDrugs('Concor').some((d) => d.id === 'bisoprolol'));
  assert.ok(searchDrugs('كونكور').some((d) => d.id === 'bisoprolol'));
  assert.ok(searchDrugs('فلاجيل').some((d) => d.id === 'metronidazole'));
  assert.ok(searchDrugs('Clexane').some((d) => d.id === 'enoxaparin'));
  assert.ok(searchDrugs('Jardiance').some((d) => d.id === 'empagliflozin'));
});

test('detects newly added clinical interactions (Warfarin+Amiodarone, Clopidogrel+Esomeprazole->Pantoprazole, Nitrate+Sildenafil)', () => {
  const amioCheck = evaluatePrescriptionSafety(
    { drugId: 'amiodarone', doseMg: 200, frequencyPerDay: 1 },
    thorneRx,
    { ...thorne, conditions: [] },
    []
  );
  assert.equal(amioCheck.highestSeverity, 'major');
  assert.ok(amioCheck.alerts.some((a) => a.category === 'interaction'));

  const clopidogrelRx = {
    prescriptionId: 'rx_clop',
    workspaceOwnerUid: 'local',
    patientId: 'pat_test',
    drugId: 'clopidogrel',
    drugName: 'Plavix',
    genericName: 'Clopidogrel',
    drugClass: 'Antiplatelet',
    doseMg: 75,
    unit: 'mg',
    frequencyPerDay: 1,
    scheduledTimes: ['08:00'],
    prescribedBy: 'Dr. Hassan',
    status: 'active' as const,
  };
  const nexiumCheck = evaluatePrescriptionSafety(
    { drugId: 'esomeprazole', doseMg: 40, frequencyPerDay: 1 },
    [clopidogrelRx],
    { ...thorne, allergies: [], conditions: [] },
    []
  );
  assert.equal(nexiumCheck.highestSeverity, 'major');
  assert.equal(nexiumCheck.alerts.find((a) => a.category === 'interaction')?.alternativeDrugId, 'pantoprazole');

  const pantoprazoleCheck = evaluatePrescriptionSafety(
    { drugId: 'pantoprazole', doseMg: 40, frequencyPerDay: 1 },
    [clopidogrelRx],
    { ...thorne, allergies: [], conditions: [] },
    []
  );
  assert.equal(pantoprazoleCheck.highestSeverity, 'none');

  const nitrateRx = {
    prescriptionId: 'rx_nitrate',
    workspaceOwnerUid: 'local',
    patientId: 'pat_test',
    drugId: 'isosorbide_dinitrate',
    drugName: 'Dinitra',
    genericName: 'Isosorbide Dinitrate',
    drugClass: 'Nitrate Vasodilator',
    doseMg: 10,
    unit: 'mg',
    frequencyPerDay: 2,
    scheduledTimes: ['08:00', '14:00'],
    prescribedBy: 'Dr. Hassan',
    status: 'active' as const,
  };
  const pde5Check = evaluatePrescriptionSafety(
    { drugId: 'sildenafil', doseMg: 50, frequencyPerDay: 1 },
    [nitrateRx],
    { ...thorne, allergies: [], conditions: [] },
    []
  );
  assert.equal(pde5Check.highestSeverity, 'contraindicated');
});

test('schedule move detects Iron + Levothyroxine 4-hour absorption chelation conflict', () => {
  const ironRx = {
    prescriptionId: 'rx_iron',
    workspaceOwnerUid: 'local',
    patientId: 'pat_test',
    drugId: 'ferrous_sulfate',
    drugName: 'Feroglobin',
    genericName: 'Ferrous Sulfate',
    drugClass: 'Iron Supplement',
    doseMg: 65,
    unit: 'mg',
    frequencyPerDay: 1,
    scheduledTimes: ['07:30'],
    prescribedBy: 'Self',
    status: 'active' as const,
  };
  const levo = thorneRx.find((r) => r.drugId === 'levothyroxine')!;
  const overlapEval = evaluateScheduleMove(ironRx, 0, '07:00', [levo, ironRx]);
  assert.equal(overlapEval.isSafe, false);
  assert.ok(overlapEval.warnings.some((w) => w.type === 'interaction_overlap'));
  assert.ok(overlapEval.suggestedSafeTime !== null);
});

test('multi-token bilingual and box-appearance search matches combined terms', () => {
  assert.ok(searchDrugs('Brufen بروفين').some((d) => d.id === 'ibuprofen'));
  assert.ok(searchDrugs('Warfarin ماريفان').some((d) => d.id === 'warfarin'));
  assert.ok(searchDrugs('white violet Eltroxin').some((d) => d.id === 'levothyroxine'));
});

test('maps full Egyptian registry drugs (Catafast, Hibiotic 1gm, 1 2 3 syrup) to Seneb safety checks', async () => {
  const { resolveCatalogDrugToSafetyDefinition } = await import('./pharmacology');

  const catafast = resolveCatalogDrugToSafetyDefinition({
    id: 90001,
    name: 'catafast 50 mg sachets',
    arabic: 'كتافاست ٥٠ مجم فوار',
    active: 'diclofenac potassium',
    company: 'novartis',
    price: '69',
    barcode: '6220000000001',
    description: 'analgesic anti-inflammatory',
    uses: 'مسكن ومضاد للالتهاب',
  });
  const catafastOnWarfarin = evaluatePrescriptionSafety(
    { drugId: catafast.id, doseMg: 50, frequencyPerDay: 2, drugDefinition: catafast },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(catafastOnWarfarin.highestSeverity, 'contraindicated');
  assert.ok(catafastOnWarfarin.alerts.some((a) => a.category === 'interaction'));
  assert.equal(
    catafastOnWarfarin.alerts.find((a) => a.category === 'interaction')?.alternativeDrugId,
    'acetaminophen'
  );

  const hibiotic = resolveCatalogDrugToSafetyDefinition({
    id: 90002,
    name: 'hibiotic 1 gm 16 tab',
    arabic: 'هاي بيوتك 1 جم',
    active: 'amoxicillin+clavulanic acid',
    company: 'amoun',
    price: '126',
    barcode: '6220000000002',
    description: 'penicillin antibiotic',
    uses: 'مضاد حيوي واسع المجال',
  });
  assert.equal(hibiotic.defaultDoseMg, 1000);
  const hibioticOnPenicillinAllergy = evaluatePrescriptionSafety(
    { drugId: hibiotic.id, doseMg: 1000, frequencyPerDay: 2, drugDefinition: hibiotic },
    thorneRx,
    thorne,
    thorneLabs
  );
  assert.equal(hibioticOnPenicillinAllergy.highestSeverity, 'contraindicated');
  assert.ok(hibioticOnPenicillinAllergy.alerts.some((a) => a.category === 'allergy'));

  const oneTwoThree = resolveCatalogDrugToSafetyDefinition({
    id: 90003,
    name: '1 2 3 (one two three) 20 tab',
    arabic: 'ون تو ثري اقراص',
    active: 'chlorpheniramine+paracetamol+pseudoephedrine',
    company: 'hikma pharma',
    price: '48',
    barcode: '6220000000003',
    description: 'cold products',
    uses: 'تخفيف أعراض البرد',
  });
  const activeParacetamolRx = [
    {
      prescriptionId: 'rx_para',
      workspaceOwnerUid: 'local',
      patientId: 'pat_thorne',
      drugId: 'acetaminophen',
      drugName: 'Panadol (Abimol)',
      genericName: 'Acetaminophen',
      drugClass: 'Analgesic / Antipyretic',
      doseMg: 500,
      unit: 'mg',
      frequencyPerDay: 3,
      scheduledTimes: ['08:00', '14:00', '20:00'],
      prescribedBy: 'Dr. Hassan',
      status: 'active' as const,
    },
  ];
  const comboDupCheck = evaluatePrescriptionSafety(
    { drugId: oneTwoThree.id, doseMg: 500, frequencyPerDay: 2, drugDefinition: oneTwoThree },
    activeParacetamolRx,
    { ...thorne, allergies: [], conditions: [] },
    []
  );
  assert.ok(comboDupCheck.alerts.some((a) => a.category === 'duplicate'));
});
