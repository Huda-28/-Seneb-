import { ADDITIONAL_DRUGS, ADDITIONAL_INTERACTION_RULES } from './drugFormularyData';
import { DRUG_AR_LABELS } from './i18n';
import {
  ClinicalAlert,
  DiagnosticFileRecord,
  DrugDefinition,
  DrugInteractionRule,
  EgyptCatalogDrug,
  LabCatalogSection,
  LabOrder,
  LabResult,
  PackageAppearance,
  PatientRecord,
  Prescription,
  ScheduleMoveEvaluation,
  ScheduleMoveWarning,
} from './types';

const BASE_DRUG_FORMULARY: DrugDefinition[] = [
  {
    id: 'lisinopril',
    brandName: 'Zestril (Prinivil)',
    genericName: 'Lisinopril',
    drugClass: 'ACE Inhibitor',
    defaultDoseMg: 20,
    unit: 'mg',
    maxDailyMg: 40,
    minSpacingHours: 18,
    defaultTimes: ['08:00'],
    allergyClasses: ['ACE Inhibitor'],
    contraindicatedConditions: ['Angioedema History', 'Pregnancy'],
    renalCautionEgfr: 30,
    patientSummary: 'Relaxes blood vessels to lower blood pressure and protect heart function.',
    sideEffects: 'Mild dry cough, dizziness when standing quickly.',
    administrationNote: 'Take at the same time each morning; avoid potassium salt substitutes.',
    absorptionAdviceEn: 'Take with a full glass of water at a consistent morning hour; avoid potassium-rich salt substitutes.',
    absorptionAdviceAr: 'يُؤخذ مع كوب ماء في موعد ثابت صباحاً؛ تجنب بدائل الملح الغنية بالبوتاسيوم.',
    avoidWithEn: 'Potassium salt substitutes, Licorice root',
    avoidWithAr: 'بدائل الملح الغنية بالبوتاسيوم، العرقسوس',
    packageAppearance: {
      boxColorKey: 'white_green',
      boxColorEn: 'White & Emerald Green Pack',
      boxColorAr: 'علبة بيضاء بشريط أخضر',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#0F766E',
      pillShapeEn: 'Pink/White capsule-shaped scored tablet',
      pillShapeAr: 'قرص مستطيل مقسم وردي/أبيض',
      markings: 'ZESTRIL 20',
    },
  },
  {
    id: 'enalapril',
    brandName: 'Ezapril (Vasotec)',
    genericName: 'Enalapril',
    drugClass: 'ACE Inhibitor',
    defaultDoseMg: 10,
    unit: 'mg',
    maxDailyMg: 40,
    minSpacingHours: 10,
    defaultTimes: ['08:00', '20:00'],
    allergyClasses: ['ACE Inhibitor'],
    contraindicatedConditions: ['Angioedema History', 'Pregnancy'],
    renalCautionEgfr: 30,
    patientSummary: 'ACE inhibitor used to manage blood pressure and heart workload.',
    sideEffects: 'Dizziness, mild dry cough.',
    administrationNote: 'Can be taken with or without food.',
    absorptionAdviceEn: 'Food does not reduce absorption; rise slowly from sitting to avoid lightheadedness.',
    absorptionAdviceAr: 'يمكن تناوله مع الطعام أو بدونه؛ انهض ببطء لتجنب الدوخة.',
    avoidWithEn: 'Potassium supplements',
    avoidWithAr: 'مكملات البوتاسيوم',
    packageAppearance: {
      boxColorKey: 'white_green',
      boxColorEn: 'White & Mint Green Box',
      boxColorAr: 'علبة بيضاء بخط أخضر فاتح',
      boxHexPrimary: '#F8FAFC',
      boxHexSecondary: '#10B981',
      pillShapeEn: 'Round off-white flat tablet',
      pillShapeAr: 'قرص دائري أبيض مسطح',
      markings: 'EZ 10',
    },
  },
  {
    id: 'losartan',
    brandName: 'Cozaar',
    genericName: 'Losartan',
    drugClass: 'ARB (RAAS Blocker)',
    defaultDoseMg: 50,
    unit: 'mg',
    maxDailyMg: 100,
    minSpacingHours: 18,
    defaultTimes: ['08:00'],
    allergyClasses: ['ARB'],
    contraindicatedConditions: ['Pregnancy'],
    renalCautionEgfr: 30,
    patientSummary: 'Controls high blood pressure and protects kidney filtration.',
    sideEffects: 'Lightheadedness, fatigue.',
    administrationNote: 'Take once daily; stay hydrated.',
    absorptionAdviceEn: 'Maintain steady daily hydration; avoid excessive potassium supplements.',
    absorptionAdviceAr: 'حافظ على شرب الماء بانتظام يومياً وتجنب مكملات البوتاسيوم دون استشارة الطبيب.',
    avoidWithEn: 'Potassium-rich salt substitutes',
    avoidWithAr: 'بدائل الملح الغنية بالبوتاسيوم',
    packageAppearance: {
      boxColorKey: 'teal_white',
      boxColorEn: 'Teal & White Pack',
      boxColorAr: 'علبة تركواز وأبيض',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#0D9488',
      pillShapeEn: 'Green/white oval film-coated tablet',
      pillShapeAr: 'قرص بيضاوي أخضر/أبيض مغلف',
      markings: 'MRK 952',
    },
  },
  {
    id: 'warfarin',
    brandName: 'Marevan (Coumadin)',
    genericName: 'Warfarin',
    drugClass: 'Anticoagulant',
    defaultDoseMg: 5,
    unit: 'mg',
    maxDailyMg: 15,
    minSpacingHours: 20,
    defaultTimes: ['18:00'],
    allergyClasses: ['Warfarin'],
    contraindicatedConditions: ['Active Bleeding', 'Hemorrhagic Stroke'],
    patientSummary: 'Prevents harmful blood clots from forming or growing larger.',
    sideEffects: 'Easy bruising, minor gum bleeding.',
    administrationNote: 'Take at the same evening hour; maintain consistent Vitamin K intake.',
    absorptionAdviceEn: 'Keep Vitamin K greens (spinach, molokhia, lettuce) steady daily; avoid sudden herbal teas or cranberry.',
    absorptionAdviceAr: 'حافظ على كمية ثابتة من الخضروات الورقية (الملوخية والسبانخ والجرجير) يومياً وتجنب الأعشاب المسيلة للدم.',
    avoidWithEn: 'Cranberry juice, Green tea binge, Alcohol',
    avoidWithAr: 'عصير التوت البري، الإفراط في الشاي الأخضر، الكحول',
    packageAppearance: {
      boxColorKey: 'blue_silver',
      boxColorEn: 'White & Blue Pack (Marevan 5mg)',
      boxColorAr: 'علبة بيضاء بشريط أزرق (ماريفان ٥ مجم)',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#2563EB',
      pillShapeEn: 'Round blue or pink scored tablet',
      pillShapeAr: 'قرص دائري أزرق أو وردي مقسم',
      markings: 'MAREVAN 5',
    },
  },
  {
    id: 'apixaban',
    brandName: 'Eliquis',
    genericName: 'Apixaban',
    drugClass: 'Anticoagulant',
    defaultDoseMg: 5,
    unit: 'mg',
    maxDailyMg: 20,
    minSpacingHours: 10,
    defaultTimes: ['08:00', '20:00'],
    allergyClasses: ['Direct Factor Xa Inhibitor'],
    contraindicatedConditions: ['Active Bleeding'],
    renalCautionEgfr: 25,
    patientSummary: 'Direct blood thinner reducing stroke and clot risk.',
    sideEffects: 'Easy bruising, nosebleeds.',
    administrationNote: 'Take twice daily roughly 12 hours apart; do not double doses.',
    absorptionAdviceEn: 'May be taken with or without food; never double a missed dose.',
    absorptionAdviceAr: 'يمكن تناوله مع الطعام أو بدونه؛ لا تضاعف الجرعة أبداً عند النسيان.',
    avoidWithEn: 'Grapefruit excess, OTC Aspirin/NSAIDs',
    avoidWithAr: 'المسكنات غير الستيرويدية بدون وصفة، الجريب فروت بكثرة',
    packageAppearance: {
      boxColorKey: 'pink_white',
      boxColorEn: 'Pink & White Box',
      boxColorAr: 'علبة وردي في أبيض',
      boxHexPrimary: '#FFF1F2',
      boxHexSecondary: '#DB2777',
      pillShapeEn: 'Pink oval biconvex tablet',
      pillShapeAr: 'قرص بيضاوي وردي محدب',
      markings: '894 · 5',
    },
  },
  {
    id: 'rivaroxaban',
    brandName: 'Xarelto',
    genericName: 'Rivaroxaban',
    drugClass: 'Anticoagulant',
    defaultDoseMg: 20,
    unit: 'mg',
    maxDailyMg: 30,
    minSpacingHours: 20,
    defaultTimes: ['19:00'],
    allergyClasses: ['Direct Factor Xa Inhibitor'],
    contraindicatedConditions: ['Active Bleeding'],
    renalContraindicationEgfr: 15,
    renalCautionEgfr: 30,
    patientSummary: 'Once-daily blood thinner protecting against DVT and stroke.',
    sideEffects: 'Minor bruising, gum bleeding.',
    administrationNote: 'Must be taken with your main evening meal for full absorption.',
    absorptionAdviceEn: 'Take immediately AFTER a main/fatty meal (15mg/20mg doses lose ~34% absorption on an empty stomach).',
    absorptionAdviceAr: 'يُؤخذ مباشرة بعد وجبة رئيسية أو وجبة تحتوي على دهون (لأن تناوله على معدة فارغة يقلل امتصاصه بنسبة ٣٤٪).',
    avoidWithEn: 'Taking on empty stomach (for 15/20mg), NSAIDs',
    avoidWithAr: 'تناوله على معدة فارغة، المسكنات مثل البروفين',
    packageAppearance: {
      boxColorKey: 'pink_white',
      boxColorEn: 'White & Red/Burgundy Box (Xarelto)',
      boxColorAr: 'علبة بيضاء بخط أحمر/نبيتي (زارلتو)',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#B91C1C',
      pillShapeEn: 'Round brown-red film-coated tablet',
      pillShapeAr: 'قرص دائري أحمر داكن مغلف',
      markings: '20 · triangle',
    },
  },
  {
    id: 'ibuprofen',
    brandName: 'Brufen (Advil)',
    genericName: 'Ibuprofen',
    drugClass: 'NSAID',
    defaultDoseMg: 400,
    unit: 'mg',
    maxDailyMg: 2400,
    minSpacingHours: 4,
    defaultTimes: ['09:00', '17:00'],
    allergyClasses: ['NSAID', 'Aspirin'],
    contraindicatedConditions: ['GI Bleed', 'Peptic Ulcer', 'Severe Renal Disease'],
    renalCautionEgfr: 45,
    patientSummary: 'Reduces inflammation, fever, and mild-to-moderate pain.',
    sideEffects: 'Stomach upset, fluid retention.',
    administrationNote: 'Take with food or milk to protect stomach lining.',
    absorptionAdviceEn: 'Always take AFTER a meal or milk to prevent stomach irritation.',
    absorptionAdviceAr: 'يُؤخذ دائماً بعد الأكل أو مع كوب لبن لحماية جدار المعدة من الالتهاب.',
    avoidWithEn: 'Empty stomach, Coffee/acidic drinks right after',
    avoidWithAr: 'المعدة الفارغة، القهوة أو المشروبات الحمضية مباشرة بعده',
    packageAppearance: {
      boxColorKey: 'pink_white',
      boxColorEn: 'Pink & White Box (Brufen)',
      boxColorAr: 'علبة وردي وأبيض (بروفين)',
      boxHexPrimary: '#FDF2F8',
      boxHexSecondary: '#EC4899',
      pillShapeEn: 'Bright pink sugar-coated oval tablet',
      pillShapeAr: 'قرص بيضاوي وردي لامع مغلف بالسكر',
      markings: 'BRUFEN 400',
    },
  },
  {
    id: 'naproxen',
    brandName: 'Naprofen (Aleve)',
    genericName: 'Naproxen',
    drugClass: 'NSAID',
    defaultDoseMg: 250,
    unit: 'mg',
    maxDailyMg: 1250,
    minSpacingHours: 8,
    defaultTimes: ['09:00', '21:00'],
    allergyClasses: ['NSAID', 'Aspirin'],
    contraindicatedConditions: ['GI Bleed', 'Peptic Ulcer', 'Severe Renal Disease'],
    renalCautionEgfr: 45,
    patientSummary: 'Long-acting anti-inflammatory medication for joint or recovery pain.',
    sideEffects: 'Stomach irritation, heartburn.',
    administrationNote: 'Take with food and a full glass of water.',
    absorptionAdviceEn: 'Take after meals and remain upright for 15 minutes to prevent esophageal irritation.',
    absorptionAdviceAr: 'يُؤخذ بعد الأكل مع كوب ماء كامل مع عدم الاستلقاء فوراً بعد البلع.',
    avoidWithEn: 'Empty stomach, Alcohol',
    avoidWithAr: 'المعدة الفارغة',
    packageAppearance: {
      boxColorKey: 'blue_silver',
      boxColorEn: 'Blue & White Box',
      boxColorAr: 'علبة زرقاء وبيضاء',
      boxHexPrimary: '#EFF6FF',
      boxHexSecondary: '#1D4ED8',
      pillShapeEn: 'Light blue oval tablet',
      pillShapeAr: 'قرص بيضاوي أزرق فاتح',
      markings: 'NP 250',
    },
  },
  {
    id: 'acetaminophen',
    brandName: 'Panadol (Abimol)',
    genericName: 'Acetaminophen',
    drugClass: 'Analgesic',
    defaultDoseMg: 500,
    unit: 'mg',
    maxDailyMg: 3000,
    minSpacingHours: 4,
    defaultTimes: ['08:00', '14:00', '20:00'],
    allergyClasses: ['Acetaminophen'],
    contraindicatedConditions: ['Severe Hepatic Failure'],
    patientSummary: 'Relieves pain and fever safely without irritating the stomach.',
    sideEffects: 'Rare at recommended doses; avoid excess cumulative paracetamol.',
    administrationNote: 'Do not exceed 3,000 mg in 24 hours; space doses at least 4 hours apart.',
    absorptionAdviceEn: 'Gentle on the stomach; avoid combining with other Paracetamol cold/flu packets.',
    absorptionAdviceAr: 'آمن على المعدة؛ تجنب تناوله بالتزامن مع أدوية البرد التي تحتوي على باراسيتامول لتفادي زيادة الجرعة.',
    avoidWithEn: 'Other paracetamol cold medicines',
    avoidWithAr: 'أدوية البرد المحتوية على باراسيتامول',
    packageAppearance: {
      boxColorKey: 'blue_silver',
      boxColorEn: 'Blue & Silver Box (Panadol Advance)',
      boxColorAr: 'علبة زرقاء وفضية (بانادول أدفانس)',
      boxHexPrimary: '#E0F2FE',
      boxHexSecondary: '#0369A1',
      pillShapeEn: 'White capsule-shaped film-coated tablet',
      pillShapeAr: 'قرص أبيض مستطيل أملس',
      markings: 'PANADOL',
    },
  },
  {
    id: 'metformin',
    brandName: 'Cidophage (Glucophage)',
    genericName: 'Metformin',
    drugClass: 'Biguanide',
    defaultDoseMg: 500,
    unit: 'mg',
    maxDailyMg: 2550,
    minSpacingHours: 8,
    defaultTimes: ['08:00', '19:00'],
    allergyClasses: ['Biguanide'],
    contraindicatedConditions: ['Metabolic Acidosis'],
    renalContraindicationEgfr: 30,
    renalCautionEgfr: 45,
    patientSummary: 'Lowers blood sugar by improving insulin sensitivity.',
    sideEffects: 'Mild nausea or GI upset during first weeks.',
    administrationNote: 'Take with morning and evening meals.',
    absorptionAdviceEn: 'Take WITH or immediately AFTER meals to dramatically reduce stomach cramping or nausea.',
    absorptionAdviceAr: 'يُؤخذ مع الأكل أو بعده مباشرة لتقليل اضطرابات المعدة والغثيان.',
    avoidWithEn: 'Skipping meals, Contrast dye without physician hold',
    avoidWithAr: 'تفويت الوجبات، الصبغات الطبية دون استشارة الطبيب',
    packageAppearance: {
      boxColorKey: 'white_green',
      boxColorEn: 'White & Green/Red Stripe Box (Cidophage)',
      boxColorAr: 'علبة بيضاء بشريط أخضر/أحمر (سيدوفاج)',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#15803D',
      pillShapeEn: 'White round or oval tablet',
      pillShapeAr: 'قرص أبيض دائري أو بيضاوي',
      markings: 'CID 500',
    },
  },
  {
    id: 'levothyroxine',
    brandName: 'Eltroxin (Synthroid)',
    genericName: 'Levothyroxine',
    drugClass: 'Thyroid Hormone',
    defaultDoseMg: 0.075,
    unit: 'mg',
    maxDailyMg: 0.3,
    minSpacingHours: 20,
    defaultTimes: ['06:30'],
    allergyClasses: ['Thyroid Hormone'],
    contraindicatedConditions: ['Untreated Thyrotoxicosis'],
    patientSummary: 'Replaces thyroid hormone to maintain steady energy and metabolism.',
    sideEffects: 'Palpitations if dose is excessive.',
    administrationNote: 'Take on an empty stomach; keep at least 4 hours apart from Calcium or Iron.',
    absorptionAdviceEn: 'Take on an EMPTY stomach with plain water 45 min before breakfast. Do NOT drink coffee, tea, or milk for 60 min after, and keep 4h apart from Calcium/Iron.',
    absorptionAdviceAr: 'يُؤخذ على معدة فارغة بالماء فقط قبل الإفطار بـ ٤٥ دقيقة. ممنوع شرب القهوة أو الشاي أو اللبن بعده بساعة كاملة لأنه يعيق الامتصاص، ويفصل ٤ ساعات عن الكالسيوم والحديد.',
    avoidWithEn: 'Coffee, Espresso, Tea, Milk, Calcium, Iron within 1–4 hours',
    avoidWithAr: 'القهوة والشاي واللبن (خلال ساعة)، الكالسيوم والحديد (خلال ٤ ساعات)',
    packageAppearance: {
      boxColorKey: 'white_purple',
      boxColorEn: 'White & Violet/Purple Box (Eltroxin)',
      boxColorAr: 'علبة بيضاء بشريط موف/بنفسجي (إلتروكسين)',
      boxHexPrimary: '#FAF5FF',
      boxHexSecondary: '#7E22CE',
      pillShapeEn: 'Small flat round white tablet',
      pillShapeAr: 'قرص أبيض صغير دائري',
      markings: 'GS 75',
    },
  },
  {
    id: 'calcium_carbonate',
    brandName: 'Os-Cal (Cal-D3)',
    genericName: 'Calcium Carbonate',
    drugClass: 'Mineral Supplement',
    defaultDoseMg: 500,
    unit: 'mg',
    maxDailyMg: 2500,
    minSpacingHours: 4,
    defaultTimes: ['12:30'],
    allergyClasses: [],
    contraindicatedConditions: ['Hypercalcemia'],
    patientSummary: 'Supports bone density during recovery.',
    sideEffects: 'Mild constipation or bloating.',
    administrationNote: 'Take with a meal, spaced 4 hours away from thyroid or fluoroquinolone meds.',
    absorptionAdviceEn: 'Needs stomach acid to dissolve: take WITH lunch. Avoid heavy caffeine/soda at the same meal so calcium is absorbed.',
    absorptionAdviceAr: 'يحتاج لحمض المعدة للامتصاص لذا يُؤخذ مع الغداء؛ تجنب القهوة والمشروبات الغازية معه وافصله ٤ ساعات عن دواء الغدة.',
    avoidWithEn: 'Coffee/tea at the exact meal, Thyroid pills, Ciprofloxacin',
    avoidWithAr: 'القهوة والشاي مع الوجبة، إلتروكسين، سيبروفلوكساسين',
    packageAppearance: {
      boxColorKey: 'amber_white',
      boxColorEn: 'White & Warm Gold/Amber Box',
      boxColorAr: 'علبة بيضاء وذهبي/برتقالي',
      boxHexPrimary: '#FFFBEB',
      boxHexSecondary: '#D97706',
      pillShapeEn: 'Large oblong white/cream caplet',
      pillShapeAr: 'قرص أبيض/كريمي كبير مستطيل',
      markings: 'CAL 500',
    },
  },
  {
    id: 'vitamin_d3',
    brandName: 'Ossofortin (Devarol D3)',
    genericName: 'Cholecalciferol (Vitamin D3)',
    drugClass: 'Fat-Soluble Vitamin',
    defaultDoseMg: 50,
    unit: 'mcg',
    maxDailyMg: 250,
    minSpacingHours: 20,
    defaultTimes: ['14:00'],
    allergyClasses: [],
    contraindicatedConditions: ['Hypercalcemia'],
    patientSummary: 'Enhances calcium absorption, bone repair, and muscle recovery.',
    sideEffects: 'Rare at normal dosage; excess may elevate blood calcium.',
    administrationNote: 'Take right after a main meal containing healthy fats.',
    absorptionAdviceEn: 'Fat-soluble vitamin: take AFTER a meal containing healthy fats (olive oil, eggs, cheese, nuts) to boost absorption by up to 50%.',
    absorptionAdviceAr: 'فيتامين يذوب في الدهون: يُؤخذ بعد وجبة دسمة أو تحتوي على دهون صحية (زيت زيتون، بيض، جبن، مكسرات) لمضاعفة امتصاصه.',
    avoidWithEn: 'Taking on an empty stomach with water only',
    avoidWithAr: 'تناوله على معدة فارغة بدون طعام دهني',
    packageAppearance: {
      boxColorKey: 'amber_white',
      boxColorEn: 'Amber/Orange & White Box (Ossofortin)',
      boxColorAr: 'علبة برتقالي وأبيض (أوسوفورتين)',
      boxHexPrimary: '#FFF7ED',
      boxHexSecondary: '#EA580C',
      pillShapeEn: 'Translucent golden-yellow softgel capsule',
      pillShapeAr: 'كبسولة جيلاتينية صفراء/ذهبية شفافة',
      markings: 'D3 2000',
    },
  },
  {
    id: 'ciprofloxacin',
    brandName: 'Ciprofar (Cipro)',
    genericName: 'Ciprofloxacin',
    drugClass: 'Fluoroquinolone',
    defaultDoseMg: 500,
    unit: 'mg',
    maxDailyMg: 1500,
    minSpacingHours: 10,
    defaultTimes: ['08:00', '20:00'],
    allergyClasses: ['Fluoroquinolone'],
    contraindicatedConditions: ['Myasthenia Gravis'],
    renalCautionEgfr: 30,
    patientSummary: 'Broad-spectrum antibiotic treating bacterial infection.',
    sideEffects: 'Sun sensitivity, mild nausea.',
    administrationNote: 'Keep 3+ hours apart from dairy, calcium, or antacids.',
    absorptionAdviceEn: 'Avoid milk, yogurt, cheese, or calcium tablets within 3 hours; also limit strong coffee as Cipro slows caffeine clearance.',
    absorptionAdviceAr: 'تجنب اللبن والزبادي والجبن وأقراص الكالسيوم قبل وبعد الجرعة بـ ٣ ساعات؛ وقلل القهوة لأن المضاد يطيل بقاء الكافيين بالجسم.',
    avoidWithEn: 'Dairy/milk, Calcium, Antacids, Excessive coffee',
    avoidWithAr: 'الألبان والجبن، الكالسيوم، فوار الحموضة، القهوة الكثيرة',
    packageAppearance: {
      boxColorKey: 'teal_white',
      boxColorEn: 'Teal & White Antibiotic Box',
      boxColorAr: 'علبة أبيض وتركواز',
      boxHexPrimary: '#F0FDFA',
      boxHexSecondary: '#0F766E',
      pillShapeEn: 'White/pale yellow oblong coated tablet',
      pillShapeAr: 'قرص أبيض/أصفر فاتح مستطيل',
      markings: 'CIP 500',
    },
  },
  {
    id: 'amoxicillin',
    brandName: 'Emox (Augmentin)',
    genericName: 'Amoxicillin',
    drugClass: 'Penicillin Antibiotic',
    defaultDoseMg: 500,
    unit: 'mg',
    maxDailyMg: 3000,
    minSpacingHours: 6,
    defaultTimes: ['08:00', '16:00', '23:00'],
    allergyClasses: ['Penicillin', 'Beta-Lactam'],
    contraindicatedConditions: [],
    patientSummary: 'Penicillin-class antibiotic used to clear bacterial infections.',
    sideEffects: 'Mild rash or stomach upset.',
    administrationNote: 'Complete the full prescribed course evenly spaced across the day.',
    absorptionAdviceEn: 'Take at the start of a meal if stomach upset occurs; finish all prescribed days.',
    absorptionAdviceAr: 'يمكن تناوله في بداية الوجبة لتخفيف اضطراب المعدة؛ أكمل الكورس العلاجي بالكامل.',
    avoidWithEn: 'Stopping early before course ends',
    avoidWithAr: 'إيقاف المضاد الحيوي مبكراً قبل انتهاء المدة',
    packageAppearance: {
      boxColorKey: 'white_purple',
      boxColorEn: 'White & Magenta/Purple Pack',
      boxColorAr: 'علبة بيضاء بخط بنفسجي/وردي',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#9333EA',
      pillShapeEn: 'White large oval tablet or red/yellow capsule',
      pillShapeAr: 'قرص أبيض كبير أو كبسولة حمراء/صفراء',
      markings: 'AMX 500',
    },
  },
  {
    id: 'spironolactone',
    brandName: 'Aldactone',
    genericName: 'Spironolactone',
    drugClass: 'Potassium-Sparing Diuretic',
    defaultDoseMg: 25,
    unit: 'mg',
    maxDailyMg: 200,
    minSpacingHours: 18,
    defaultTimes: ['09:00'],
    allergyClasses: ['Sulfonamide-unrelated Diuretic'],
    contraindicatedConditions: ['Hyperkalemia', 'Addison Disease'],
    renalContraindicationEgfr: 30,
    patientSummary: 'Removes excess fluid while preserving potassium levels.',
    sideEffects: 'Increased urination, dizziness.',
    administrationNote: 'Take in the morning with food to avoid nighttime waking.',
    absorptionAdviceEn: 'Take WITH breakfast (food improves absorption and prevents nighttime urination).',
    absorptionAdviceAr: 'يُؤخذ صباحاً مع وجبة الإفطار لتحسين الامتصاص وتجنب الاستيقاظ ليلاً.',
    avoidWithEn: 'Potassium supplements, High-potassium salt substitutes',
    avoidWithAr: 'مكملات البوتاسيوم، بدائل الملح',
    packageAppearance: {
      boxColorKey: 'amber_white',
      boxColorEn: 'Peach/Amber & White Box (Aldactone)',
      boxColorAr: 'علبة مشمشي/بيضاء (ألداكتون)',
      boxHexPrimary: '#FFFBEB',
      boxHexSecondary: '#F59E0B',
      pillShapeEn: 'Round pale yellow/cream tablet',
      pillShapeAr: 'قرص دائري أصفر فاتح',
      markings: 'SEARLE 1001',
    },
  },
  {
    id: 'simvastatin',
    brandName: 'Zocor',
    genericName: 'Simvastatin',
    drugClass: 'Statin',
    defaultDoseMg: 20,
    unit: 'mg',
    maxDailyMg: 40,
    minSpacingHours: 20,
    defaultTimes: ['21:30'],
    allergyClasses: ['Statin'],
    contraindicatedConditions: ['Active Liver Disease', 'Pregnancy'],
    patientSummary: 'Lowers LDL cholesterol to protect arteries.',
    sideEffects: 'Mild muscle soreness.',
    administrationNote: 'Best taken in the evening; avoid grapefruit juice.',
    absorptionAdviceEn: 'Take in the EVENING (liver makes most cholesterol at night); strictly avoid grapefruit.',
    absorptionAdviceAr: 'يُؤخذ مساءً لأن الكبد ينتج الكوليسترول ليلاً؛ امتنع تماماً عن الجريب فروت.',
    avoidWithEn: 'Grapefruit / Grapefruit juice',
    avoidWithAr: 'الجريب فروت وعصيره',
    packageAppearance: {
      boxColorKey: 'pink_white',
      boxColorEn: 'White & Peach/Red Box (Zocor)',
      boxColorAr: 'علبة بيضاء وخط أحمر/وردي (زوكور)',
      boxHexPrimary: '#FFFFFF',
      boxHexSecondary: '#E11D48',
      pillShapeEn: 'Peach/tan oval shield-shaped tablet',
      pillShapeAr: 'قرص بيضاوي بلون لحمي/وردي باهت',
      markings: 'MSD 740',
    },
  },
  {
    id: 'amlodipine',
    brandName: 'Norvasc (Alkapress)',
    genericName: 'Amlodipine',
    drugClass: 'Calcium Channel Blocker',
    defaultDoseMg: 5,
    unit: 'mg',
    maxDailyMg: 10,
    minSpacingHours: 20,
    defaultTimes: ['08:00'],
    allergyClasses: ['Dihydropyridine'],
    contraindicatedConditions: ['Severe Aortic Stenosis'],
    patientSummary: 'Relaxes arterial walls to stabilize blood pressure.',
    sideEffects: 'Mild ankle swelling, flushing.',
    administrationNote: 'Take once daily at a consistent time.',
    absorptionAdviceEn: 'Can be taken with or without food; avoid heavy grapefruit intake.',
    absorptionAdviceAr: 'يُؤخذ مرة يومياً مع الطعام أو بدونه في نفس الموعد.',
    avoidWithEn: 'Excess grapefruit juice',
    avoidWithAr: 'الإفراط في الجريب فروت',
    packageAppearance: {
      boxColorKey: 'blue_silver',
      boxColorEn: 'White & Navy Blue Box (Norvasc)',
      boxColorAr: 'علبة بيضاء وأزرق داكن (نورفاسك / ألكابريس)',
      boxHexPrimary: '#F8FAFC',
      boxHexSecondary: '#1E40AF',
      pillShapeEn: 'White octagonal/diamond tablet',
      pillShapeAr: 'قرص أبيض ثماني الأضلاع',
      markings: 'AML 5',
    },
  },
  {
    id: 'clopidogrel',
    brandName: 'Plavix',
    genericName: 'Clopidogrel',
    drugClass: 'Antiplatelet',
    defaultDoseMg: 75,
    unit: 'mg',
    maxDailyMg: 75,
    minSpacingHours: 20,
    defaultTimes: ['08:00'],
    allergyClasses: ['Thienopyridine'],
    contraindicatedConditions: ['Active Bleeding'],
    patientSummary: 'Keeps platelets from clumping after stent or cardiac procedures.',
    sideEffects: 'Easy bruising.',
    administrationNote: 'Never stop abruptly without cardiologist approval.',
    absorptionAdviceEn: 'Take daily at the same hour; never skip or combine with Omeprazole.',
    absorptionAdviceAr: 'التزم به يومياً في نفس الموعد؛ لا تتوقف عنه أبداً ولا تجمعه مع أوميبرازول.',
    avoidWithEn: 'Omeprazole, OTC Ibuprofen/Naproxen',
    avoidWithAr: 'أوميبرازول (لوسيك)، المسكنات مثل بروفين',
    packageAppearance: {
      boxColorKey: 'pink_white',
      boxColorEn: 'Pink & White Box (Plavix)',
      boxColorAr: 'علبة وردي وأبيض (بلافيكس)',
      boxHexPrimary: '#FDF2F8',
      boxHexSecondary: '#BE185D',
      pillShapeEn: 'Round pink film-coated tablet',
      pillShapeAr: 'قرص دائري وردي مغلف',
      markings: '75 · 1171',
    },
  },
  {
    id: 'omeprazole',
    brandName: 'Losec (Gastrazole)',
    genericName: 'Omeprazole',
    drugClass: 'Proton Pump Inhibitor',
    defaultDoseMg: 20,
    unit: 'mg',
    maxDailyMg: 40,
    minSpacingHours: 20,
    defaultTimes: ['07:30'],
    allergyClasses: ['PPI'],
    contraindicatedConditions: [],
    patientSummary: 'Reduces stomach acid to protect the GI tract.',
    sideEffects: 'Mild headache.',
    administrationNote: 'Take 30 minutes before breakfast.',
    absorptionAdviceEn: 'Take 30–45 minutes BEFORE breakfast so acid pumps are blocked when you eat.',
    absorptionAdviceAr: 'يُؤخذ قبل وجبة الإفطار بـ ٣٠–٤٥ دقيقة لتحقيق أفضل حماية من الحموضة.',
    avoidWithEn: 'Taking after food (reduces efficacy), Clopidogrel',
    avoidWithAr: 'تناوله بعد الأكل (يقلل مفعوله)، بلافيكس',
    packageAppearance: {
      boxColorKey: 'white_purple',
      boxColorEn: 'Purple & White Box (Losec/Gastrazole)',
      boxColorAr: 'علبة بنفسجي وأبيض (لوسيك / جاسترازول)',
      boxHexPrimary: '#F5F3FF',
      boxHexSecondary: '#6D28D9',
      pillShapeEn: 'Two-tone pink/purple delayed-release capsule',
      pillShapeAr: 'كبسولة ثنائية اللون وردي/بنفسجي',
      markings: 'OMEP 20',
    },
  },
];

export const DRUG_FORMULARY: DrugDefinition[] = [
  ...BASE_DRUG_FORMULARY,
  ...ADDITIONAL_DRUGS,
];

export const LAB_CATALOG_SECTIONS: LabCatalogSection[] = [
  {
    sectionId: 'sec_hematology',
    titleEn: 'Hematology & Coagulation',
    titleAr: 'أمراض الدم والسيولة',
    items: [
      { code: 'INR', testName: 'Prothrombin INR', testNameAr: 'سيولة الدم (INR)', unit: 'ratio', referenceRange: '2.0 - 3.0', kind: 'lab' },
      { code: 'HGB', testName: 'Hemoglobin', testNameAr: 'الهيموجلوبين', unit: 'g/dL', referenceRange: '13.5 - 17.5', kind: 'lab' },
      { code: 'CBC', testName: 'Complete Blood Count (CBC)', testNameAr: 'صورة دم كاملة (CBC)', unit: 'panel', referenceRange: 'Normal', kind: 'lab' },
      { code: 'DDIMER', testName: 'D-Dimer', testNameAr: 'اختبار التجلط (D-Dimer)', unit: 'ng/mL', referenceRange: '< 500', kind: 'lab' },
    ],
  },
  {
    sectionId: 'sec_renal',
    titleEn: 'Renal & Electrolytes',
    titleAr: 'وظائف الكلى والشوارد',
    items: [
      { code: 'EGFR', testName: 'Estimated GFR', testNameAr: 'معدل الترشيح الكبيبي (eGFR)', unit: 'mL/min', referenceRange: '> 60', kind: 'lab' },
      { code: 'K', testName: 'Serum Potassium', testNameAr: 'بوتاسيوم الدم', unit: 'mEq/L', referenceRange: '3.5 - 5.0', kind: 'lab' },
      { code: 'CREAT', testName: 'Serum Creatinine', testNameAr: 'كرياتينين الدم', unit: 'mg/dL', referenceRange: '0.7 - 1.3', kind: 'lab' },
      { code: 'NA', testName: 'Serum Sodium', testNameAr: 'صوديوم الدم', unit: 'mEq/L', referenceRange: '135 - 145', kind: 'lab' },
    ],
  },
  {
    sectionId: 'sec_metabolic',
    titleEn: 'Metabolic, Endocrine & Vitamins',
    titleAr: 'السكر والغدد الصماء والفيتامينات',
    items: [
      { code: 'HBA1C', testName: 'Hemoglobin A1c', testNameAr: 'السكر التراكمي (HbA1c)', unit: '%', referenceRange: '< 5.7', kind: 'lab' },
      { code: 'TSH', testName: 'Thyroid Stimulating Hormone (TSH)', testNameAr: 'هرمون الغدة الدرقية (TSH)', unit: 'mIU/L', referenceRange: '0.4 - 4.0', kind: 'lab' },
      { code: 'VITD', testName: '25-OH Vitamin D', testNameAr: 'تحليل فيتامين د', unit: 'ng/mL', referenceRange: '30 - 80', kind: 'lab' },
      { code: 'LIPID', testName: 'Lipid Profile', testNameAr: 'دهون الدم والكوليسترول', unit: 'mg/dL', referenceRange: 'LDL < 100', kind: 'lab' },
    ],
  },
  {
    sectionId: 'sec_cardiac_hepatic',
    titleEn: 'Cardiac & Hepatic Panels',
    titleAr: 'إنزيمات القلب والكبد',
    items: [
      { code: 'TROP', testName: 'High-Sensitivity Troponin I', testNameAr: 'تروبونين القلب', unit: 'ng/L', referenceRange: '< 14', kind: 'lab' },
      { code: 'ALT', testName: 'Liver ALT (SGPT)', testNameAr: 'إنزيم الكبد (ALT)', unit: 'U/L', referenceRange: '7 - 56', kind: 'lab' },
      { code: 'BNP', testName: 'NT-proBNP', testNameAr: 'مؤشر كفاءة القلب (BNP)', unit: 'pg/mL', referenceRange: '< 125', kind: 'lab' },
    ],
  },
  {
    sectionId: 'sec_imaging',
    titleEn: 'Medical Imaging & Radiology',
    titleAr: 'الأشعة والتصوير الطبي',
    items: [
      { code: 'CXR', testName: 'Chest X-Ray (PA/Lat)', testNameAr: 'أشعة سينية على الصدر', unit: 'study', referenceRange: 'Clear lungs', kind: 'imaging' },
      { code: 'ECHO', testName: 'Transthoracic Echocardiogram', testNameAr: 'إيكو على القلب (موجات صوتية)', unit: 'EF %', referenceRange: 'EF 55-70%', kind: 'imaging' },
      { code: 'US_ABD', testName: 'Abdominal & Renal Ultrasound', testNameAr: 'سونار البطن والكلى', unit: 'study', referenceRange: 'Normal parenchymal echo', kind: 'imaging' },
      { code: 'CT_CHEST', testName: 'Chest CT Scan', testNameAr: 'أشعة مقطعية على الصدر', unit: 'study', referenceRange: 'No PE/infiltrate', kind: 'imaging' },
    ],
  },
];

const BASE_INTERACTION_RULES: DrugInteractionRule[] = [
  {
    id: 'warfarin_nsaid',
    drugA: 'warfarin',
    drugB: 'class:NSAID',
    severity: 'contraindicated',
    title: 'Severe GI & Systemic Hemorrhage Risk',
    mechanism: 'NSAIDs inhibit platelet aggregation and erode gastric mucosa while Warfarin blocks coagulation factors.',
    recommendation: 'Avoid NSAIDs entirely with Warfarin. Switch to Acetaminophen (dose-capped) for analgesia.',
  },
  {
    id: 'apixaban_nsaid',
    drugA: 'apixaban',
    drugB: 'class:NSAID',
    severity: 'major',
    title: 'Elevated Major Bleeding Risk (DOAC + NSAID)',
    mechanism: 'Additive anticoagulant and antiplatelet/mucosal injury effects significantly raise bleeding probability.',
    recommendation: 'Use Acetaminophen instead of NSAIDs, or add gastroprotection only if clinically unavoidable.',
  },
  {
    id: 'rivaroxaban_nsaid',
    drugA: 'rivaroxaban',
    drugB: 'class:NSAID',
    severity: 'major',
    title: 'Elevated Bleeding Risk (Rivaroxaban + NSAID)',
    mechanism: 'Combining Xarelto with NSAIDs significantly increases gastrointestinal bleeding.',
    recommendation: 'Use Panadol (Acetaminophen) instead of Brufen/Naproxen.',
  },
  {
    id: 'warfarin_clopidogrel',
    drugA: 'warfarin',
    drugB: 'clopidogrel',
    severity: 'major',
    title: 'Dual Antithrombotic Bleeding Hazard',
    mechanism: 'Combined anticoagulant + P2Y12 inhibition markedly increases major hemorrhage risk.',
    recommendation: 'Require documented cardiology indication, lowest effective INR target, and PPI gastroprotection.',
  },
  {
    id: 'raas_dual_blockade',
    drugA: 'class:ACE Inhibitor',
    drugB: 'class:ARB (RAAS Blocker)',
    severity: 'major',
    title: 'Dual RAAS Blockade (ACEi + ARB)',
    mechanism: 'Concurrent ACE inhibitor and ARB therapy doubles risk of hyperkalemia, hypotension, and acute kidney injury.',
    recommendation: 'Discontinue one RAAS agent; use a single agent unless directed by specialist protocol.',
  },
  {
    id: 'raas_spironolactone',
    drugA: 'class:ACE Inhibitor',
    drugB: 'spironolactone',
    severity: 'major',
    title: 'Life-Threatening Hyperkalemia Risk',
    mechanism: 'Both ACE inhibitors and Spironolactone reduce renal potassium excretion.',
    recommendation: 'Monitor serum K+ and creatinine within 72 hours; hold if K+ > 5.0 mEq/L.',
  },
  {
    id: 'arb_spironolactone',
    drugA: 'class:ARB (RAAS Blocker)',
    drugB: 'spironolactone',
    severity: 'major',
    title: 'Hyperkalemia Risk (ARB + Spironolactone)',
    mechanism: 'Combined aldosterone suppression impairs potassium clearance.',
    recommendation: 'Verify baseline serum potassium <= 5.0 mEq/L and schedule repeat BMP.',
  },
  {
    id: 'ace_nsaid',
    drugA: 'class:ACE Inhibitor',
    drugB: 'class:NSAID',
    severity: 'moderate',
    title: 'Renal Perfusion & BP Antagonism',
    mechanism: 'NSAIDs constrict afferent renal arterioles while ACEi dilates efferent arterioles, lowering GFR.',
    recommendation: 'Prefer Acetaminophen; if NSAID used short-term, monitor BP and serum creatinine.',
  },
  {
    id: 'clopidogrel_omeprazole',
    drugA: 'clopidogrel',
    drugB: 'omeprazole',
    severity: 'major',
    title: 'CYP2C19 Clopidogrel Activation Blocked',
    mechanism: 'Omeprazole strongly inhibits CYP2C19 conversion of Clopidogrel into its active antiplatelet metabolite.',
    recommendation: 'Avoid Omeprazole with Clopidogrel; substitute Pantoprazole or Famotidine.',
  },
  {
    id: 'levothyroxine_calcium',
    drugA: 'levothyroxine',
    drugB: 'calcium_carbonate',
    severity: 'moderate',
    title: 'Gastrointestinal Absorption Chelation',
    mechanism: 'Calcium binds Levothyroxine in the gut, decreasing thyroid hormone absorption by 20-40%.',
    recommendation: 'Separate doses by at least 4 hours (240 minutes).',
    minSeparationMinutes: 240,
  },
  {
    id: 'cipro_calcium',
    drugA: 'ciprofloxacin',
    drugB: 'calcium_carbonate',
    severity: 'major',
    title: 'Antibiotic Chelation & Treatment Failure',
    mechanism: 'Divalent calcium cations chelate Ciprofloxacin, cutting systemic antibiotic levels in half.',
    recommendation: 'Separate doses by at least 3 hours (180 minutes).',
    minSeparationMinutes: 180,
  },
  {
    id: 'warfarin_cipro',
    drugA: 'warfarin',
    drugB: 'ciprofloxacin',
    severity: 'major',
    title: 'INR Elevation & Bleeding Risk',
    mechanism: 'Ciprofloxacin inhibits CYP1A2 metabolism of Warfarin and alters gut flora Vitamin K synthesis.',
    recommendation: 'Check INR within 48-72 hours and anticipate Warfarin dose reduction.',
  },
  {
    id: 'simvastatin_amlodipine',
    drugA: 'simvastatin',
    drugB: 'amlodipine',
    severity: 'moderate',
    title: 'Statins + Amlodipine Myopathy Caution',
    mechanism: 'Amlodipine increases Simvastatin plasma levels via CYP3A4 competition.',
    recommendation: 'Cap Simvastatin at 20 mg daily when paired with Amlodipine.',
  },
];

export const INTERACTION_RULES: DrugInteractionRule[] = [
  ...BASE_INTERACTION_RULES,
  ...ADDITIONAL_INTERACTION_RULES,
];

const DYNAMIC_DRUG_REGISTRY = new Map<string, DrugDefinition>();

const INGREDIENT_SYNONYM_MAP: Array<[RegExp, string]> = [
  [/\bparacetamol\b|\bacetaminophen\b/i, 'acetaminophen'],
  [/\bacetylsalicylic\b|\baspirin\b/i, 'aspirin'],
  [/\bclavulan/i, 'amoxicillin'],
  [/\bamoxicillin\b/i, 'amoxicillin'],
  [/\bdiclofenac\b/i, 'diclofenac'],
  [/\bibuprofen\b/i, 'ibuprofen'],
  [/\bnaproxen\b/i, 'naproxen'],
  [/\bmeloxicam\b/i, 'meloxicam'],
  [/\bcelecoxib\b/i, 'celecoxib'],
  [/\bketoprofen\b/i, 'ketoprofen'],
  [/\bpiroxicam\b/i, 'piroxicam'],
  [/\betoricoxib\b/i, 'etoricoxib'],
  [/\bwarfarin\b/i, 'warfarin'],
  [/\brivaroxaban\b/i, 'rivaroxaban'],
  [/\bapixaban\b/i, 'apixaban'],
  [/\bdabigatran\b/i, 'dabigatran'],
  [/\benoxaparin\b/i, 'enoxaparin'],
  [/\bclopidogrel\b/i, 'clopidogrel'],
  [/\bticagrelor\b/i, 'ticagrelor'],
  [/\blisinopril\b/i, 'lisinopril'],
  [/\benalapril\b/i, 'enalapril'],
  [/\bramipril\b/i, 'ramipril'],
  [/\bcaptopril\b/i, 'captopril'],
  [/\blosartan\b/i, 'losartan'],
  [/\bvalsartan\b/i, 'valsartan'],
  [/\bcandesartan\b/i, 'candesartan'],
  [/\btelmisartan\b/i, 'telmisartan'],
  [/\bamlodipine\b/i, 'amlodipine'],
  [/\bnifedipine\b/i, 'nifedipine'],
  [/\bbisoprolol\b/i, 'bisoprolol'],
  [/\bcarvedilol\b/i, 'carvedilol'],
  [/\bmetoprolol\b/i, 'metoprolol'],
  [/\batenolol\b/i, 'atenolol'],
  [/\bpropranolol\b/i, 'propranolol'],
  [/\bfurosemide\b|\bfrusemide\b/i, 'furosemide'],
  [/\btorsemide\b|\btorasemide\b/i, 'torsemide'],
  [/\bspironolactone\b/i, 'spironolactone'],
  [/\bhydrochlorothiazide\b|\bhctz\b/i, 'hydrochlorothiazide'],
  [/\bdigoxin\b/i, 'digoxin'],
  [/\bamiodarone\b/i, 'amiodarone'],
  [/\batorvastatin\b/i, 'atorvastatin'],
  [/\brosuvastatin\b/i, 'rosuvastatin'],
  [/\bsimvastatin\b/i, 'simvastatin'],
  [/\bmetformin\b/i, 'metformin'],
  [/\bempagliflozin\b/i, 'empagliflozin'],
  [/\bdapagliflozin\b/i, 'dapagliflozin'],
  [/\bsitagliptin\b/i, 'sitagliptin'],
  [/\bvildagliptin\b/i, 'vildagliptin'],
  [/\bglimepiride\b/i, 'glimepiride'],
  [/\bgliclazide\b/i, 'gliclazide'],
  [/\blevothyroxine\b|\bthyroxine\b/i, 'levothyroxine'],
  [/\bomeprazole\b/i, 'omeprazole'],
  [/\besomeprazole\b/i, 'esomeprazole'],
  [/\bpantoprazole\b/i, 'pantoprazole'],
  [/\blansoprazole\b/i, 'lansoprazole'],
  [/\brabeprazole\b/i, 'rabeprazole'],
  [/\bciprofloxacin\b/i, 'ciprofloxacin'],
  [/\blevofloxacin\b/i, 'levofloxacin'],
  [/\bmoxifloxacin\b/i, 'moxifloxacin'],
  [/\bazithromycin\b/i, 'azithromycin'],
  [/\bclarithromycin\b/i, 'clarithromycin'],
  [/\bmetronidazole\b/i, 'metronidazole'],
  [/\bfluconazole\b/i, 'fluconazole'],
  [/\bdoxycycline\b/i, 'doxycycline'],
  [/\bsildenafil\b/i, 'sildenafil'],
  [/\btadalafil\b/i, 'tadalafil'],
  [/\bnitroglycerin\b|\bisosorbide\b/i, 'isosorbide_mononitrate'],
  [/\bpregabalin\b/i, 'pregabalin'],
  [/\bgabapentin\b/i, 'gabapentin'],
  [/\btramadol\b/i, 'tramadol'],
  [/\bsertraline\b/i, 'sertraline'],
  [/\bescitalopram\b/i, 'escitalopram'],
  [/\bfluoxetine\b/i, 'fluoxetine'],
  [/\bprednisolone\b/i, 'prednisolone'],
  [/\bdexamethasone\b/i, 'dexamethasone'],
  [/\bcholecalciferol\b|\bvitamin d3?\b|\bergocalciferol\b/i, 'cholecalciferol'],
  [/\bferrous\b|\biron\b/i, 'ferrous_sulfate'],
  [/\bcalcium\b/i, 'calcium_carbonate'],
  [/\ballopurinol\b/i, 'allopurinol'],
  [/\bcolchicine\b/i, 'colchicine'],
  [/\bmontelukast\b/i, 'montelukast'],
  [/\bsalbutamol\b|\balbuterol\b/i, 'salbutamol'],
  [/\bdomperidone\b/i, 'domperidone'],
  [/\bondansetron\b/i, 'ondansetron'],
  [/\btamsulosin\b/i, 'tamsulosin'],
  [/\bpseudoephedrine\b/i, 'pseudoephedrine'],
];

const EXTRA_NSAID_REGEX =
  /\b(ketorolac|indomethacin|tenoxicam|lornoxicam|aceclofenac|dexketoprofen|nimesulide|mefenamic|flurbiprofen)\b/i;
const EXTRA_PENICILLIN_REGEX =
  /\b(ampicillin|flucloxacillin|piperacillin|sultamicillin|benzylpenicillin|penicillin|dicloxacillin)\b/i;
const EXTRA_SULFA_REGEX = /\b(sulfamethoxazole|sulfasalazine|sulfadiazine|cotrimoxazole)\b/i;

export function matchActiveIngredientsToFormulary(activeText: string): DrugDefinition[] {
  if (!activeText.trim()) return [];
  const parts = activeText
    .split(/[+,/;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const matchedIds = new Set<string>();

  for (const part of parts) {
    const cleanPart = part.toLowerCase();
    // 1. Synonym table
    for (const [pattern, drugId] of INGREDIENT_SYNONYM_MAP) {
      if (pattern.test(cleanPart)) {
        matchedIds.add(drugId);
      }
    }
    // 2. Direct generic match against curated formulary
    for (const def of DRUG_FORMULARY) {
      const gen = def.genericName.toLowerCase();
      if (cleanPart.includes(gen) || (cleanPart.length >= 5 && gen.includes(cleanPart))) {
        matchedIds.add(def.id);
      }
    }
  }

  return Array.from(matchedIds)
    .map((id) => DRUG_FORMULARY.find((d) => d.id === id))
    .filter((d): d is DrugDefinition => Boolean(d));
}

function extractStrengthFromName(name: string): { doseMg: number; unit: string } {
  const gmMatch = name.match(/\b(\d+(?:\.\d+)?)\s*(?:gm|g)\b/i);
  if (gmMatch) {
    return { doseMg: Number(gmMatch[1]) * 1000, unit: 'mg' };
  }
  const mcgMatch = name.match(/\b(\d+(?:\.\d+)?)\s*(?:mcg|ug)\b/i);
  if (mcgMatch) {
    return { doseMg: Number((Number(mcgMatch[1]) / 1000).toFixed(4)), unit: 'mg' };
  }
  const mgMatch = name.match(/\b(\d+(?:\.\d+)?)\s*mg\b/i);
  if (mgMatch) {
    return { doseMg: Number(mgMatch[1]), unit: 'mg' };
  }
  const iuMatch = name.match(/\b(\d+(?:\.\d+)?)\s*(?:iu|u)\b/i);
  if (iuMatch) {
    return { doseMg: Number(iuMatch[1]), unit: 'IU' };
  }
  return { doseMg: 1, unit: 'dose' };
}

function capitalizeWords(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
}

/**
 * Converts any of the 27,617 Egyptian Drug Registry entries into a full Seneb DrugDefinition
 * mapped to clinical allergy, renal, contraindication, and drug-interaction safety rules.
 */
export function resolveCatalogDrugToSafetyDefinition(item: EgyptCatalogDrug): DrugDefinition {
  const registryId = `eg_${item.id}`;
  const existing = DYNAMIC_DRUG_REGISTRY.get(registryId);
  if (existing) return existing;

  const linkedDrugs = matchActiveIngredientsToFormulary(item.active || item.name);
  const primaryLinked = linkedDrugs[0];
  const parsedStrength = extractStrengthFromName(item.name);

  const isExtraNsaid = EXTRA_NSAID_REGEX.test(item.active);
  const isExtraPenicillin = EXTRA_PENICILLIN_REGEX.test(item.active);
  const isExtraSulfa = EXTRA_SULFA_REGEX.test(item.active);

  const allergyClasses = Array.from(
    new Set([
      ...linkedDrugs.flatMap((d) => d.allergyClasses),
      ...(isExtraNsaid ? ['NSAID'] : []),
      ...(isExtraPenicillin ? ['Penicillin', 'Beta-Lactam'] : []),
      ...(isExtraSulfa ? ['Sulfa Drugs'] : []),
    ])
  );

  const contraindicatedConditions = Array.from(
    new Set([
      ...linkedDrugs.flatMap((d) => d.contraindicatedConditions),
      ...(isExtraNsaid ? ['Active GI Bleed', 'Stage 4 CKD'] : []),
    ])
  );

  const renalContraValues = linkedDrugs
    .map((d) => d.renalContraindicationEgfr)
    .filter((v): v is number => typeof v === 'number');
  const renalCautionValues = linkedDrugs
    .map((d) => d.renalCautionEgfr)
    .filter((v): v is number => typeof v === 'number');
  if (isExtraNsaid) renalCautionValues.push(45);

  const defaultDoseMg =
    parsedStrength.unit !== 'dose'
      ? parsedStrength.doseMg
      : primaryLinked?.defaultDoseMg ?? 1;
  const unit =
    parsedStrength.unit !== 'dose'
      ? parsedStrength.unit
      : primaryLinked?.unit ?? 'tab';

  const maxDailyMg =
    primaryLinked && unit === primaryLinked.unit
      ? primaryLinked.maxDailyMg
      : Math.max(defaultDoseMg * 4, 4);

  const drugClass =
    primaryLinked?.drugClass ||
    (isExtraNsaid
      ? 'NSAID'
      : isExtraPenicillin
      ? 'Penicillin Antibiotic'
      : isExtraSulfa
      ? 'Sulfonamide'
      : item.description
      ? capitalizeWords(item.description)
      : 'Egyptian Registered Medicine');

  const displayBrand = capitalizeWords(item.name);
  const displayGeneric = item.active
    ? capitalizeWords(item.active.replace(/\+/g, ' + '))
    : item.description
    ? capitalizeWords(item.description)
    : displayBrand;

  const boxColorKey: PackageAppearance['boxColorKey'] =
    primaryLinked?.packageAppearance.boxColorKey ?? 'teal_white';

  const def: DrugDefinition = {
    id: registryId,
    brandName: displayBrand,
    genericName: displayGeneric,
    drugClass,
    defaultDoseMg,
    unit,
    maxDailyMg,
    minSpacingHours: primaryLinked?.minSpacingHours ?? 6,
    defaultTimes: primaryLinked?.defaultTimes ?? ['08:00'],
    allergyClasses,
    contraindicatedConditions,
    renalContraindicationEgfr: renalContraValues.length ? Math.max(...renalContraValues) : undefined,
    renalCautionEgfr: renalCautionValues.length ? Math.max(...renalCautionValues) : undefined,
    patientSummary:
      primaryLinked?.patientSummary ||
      (item.description
        ? `Registered Egyptian product (${capitalizeWords(item.description)}) containing ${displayGeneric}.`
        : `Registered Egyptian medicine containing ${displayGeneric}.`),
    sideEffects:
      primaryLinked?.sideEffects ||
      'Review active ingredients and manufacturer leaflet; report any rash, stomach upset, or dizziness.',
    administrationNote:
      primaryLinked?.administrationNote ||
      'Follow your prescribing physician schedule and keep consistent daily timing.',
    absorptionAdviceEn:
      linkedDrugs.length > 0
        ? linkedDrugs.map((d) => d.absorptionAdviceEn).join(' ')
        : 'Take with a full glass of water unless your physician advises otherwise.',
    absorptionAdviceAr:
      linkedDrugs.length > 0
        ? linkedDrugs.map((d) => d.absorptionAdviceAr).join(' ')
        : item.uses || 'يُؤخذ مع كوب كامل من الماء وفق إرشادات الطبيب أو الصيدلي.',
    avoidWithEn:
      linkedDrugs
        .map((d) => d.avoidWithEn)
        .filter(Boolean)
        .join(' · ') || undefined,
    avoidWithAr:
      linkedDrugs
        .map((d) => d.avoidWithAr)
        .filter(Boolean)
        .join(' · ') || undefined,
    packageAppearance: {
      boxColorKey,
      boxColorEn: primaryLinked?.packageAppearance.boxColorEn ?? 'Egyptian Pharmacy Pack',
      boxColorAr: primaryLinked?.packageAppearance.boxColorAr ?? 'عبوة سوق الدواء المصري',
      boxHexPrimary: primaryLinked?.packageAppearance.boxHexPrimary ?? '#FFFFFF',
      boxHexSecondary: primaryLinked?.packageAppearance.boxHexSecondary ?? '#0E5A58',
      pillShapeEn: item.description ? capitalizeWords(item.description) : 'Registered Egypt Pack',
      pillShapeAr: item.arabic || 'عبوة دوائية مسجلة',
      markings: item.barcode ? `EAN ${item.barcode.slice(-6)}` : `EDA-${item.id}`,
    },
    linkedFormularyIds: linkedDrugs.map((d) => d.id),
    egyptRegistryId: item.id,
    egyptPriceEgp: item.price || undefined,
    manufacturer: item.company ? capitalizeWords(item.company) : undefined,
    barcode: item.barcode || undefined,
    arabicBrandName: item.arabic || undefined,
    arabicUses: item.uses
      ? item.uses.replace(/\s*--\s*/g, ' · ').trim().slice(0, 360) +
        (item.uses.length > 360 ? '…' : '')
      : undefined,
    isRegistryMapped: linkedDrugs.length > 0 || isExtraNsaid || isExtraPenicillin || isExtraSulfa,
  };

  DYNAMIC_DRUG_REGISTRY.set(registryId, def);
  return def;
}

export function registerDynamicDrugDefinitions(defs: DrugDefinition[]): void {
  for (const def of defs) {
    if (def?.id) {
      DYNAMIC_DRUG_REGISTRY.set(def.id, def);
    }
  }
}

export function getDrugById(drugId: string): DrugDefinition | undefined {
  return DRUG_FORMULARY.find((d) => d.id === drugId) || DYNAMIC_DRUG_REGISTRY.get(drugId);
}

/**
 * Smart search across Brand Names (EN/AR), Active Ingredients (EN/AR),
 * Therapeutic Class, and Visual Package Appearance (box color / tablet shape / markings).
 */
export function searchDrugs(
  query: string,
  boxColorFilter: PackageAppearance['boxColorKey'] | 'all' = 'all'
): DrugDefinition[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  return DRUG_FORMULARY.filter((d) => {
    if (boxColorFilter !== 'all' && d.packageAppearance.boxColorKey !== boxColorFilter) {
      return false;
    }
    if (tokens.length === 0) return true;
    const ar = DRUG_AR_LABELS[d.id];
    const searchable = [
      d.brandName,
      d.genericName,
      d.drugClass,
      d.patientSummary,
      d.packageAppearance.boxColorEn,
      d.packageAppearance.boxColorAr,
      d.packageAppearance.pillShapeEn,
      d.packageAppearance.pillShapeAr,
      d.packageAppearance.markings,
      ar?.brandAr || '',
      ar?.genericAr || '',
      ar?.classAr || '',
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => searchable.includes(token));
  });
}

/**
 * Checks whether a candidate Lab / Imaging test is already pending or already has a recent result
 * so physicians avoid duplicate test ordering and can view recent results immediately.
 */
export function checkLabOrderStatus(
  testCode: string,
  patientId: string,
  labOrders: LabOrder[],
  labResults: LabResult[],
  diagnosticFiles: DiagnosticFileRecord[]
): {
  state: 'already_ordered' | 'recent_result' | 'clear';
  pendingOrder?: LabOrder;
  latestResult?: LabResult;
  latestFile?: DiagnosticFileRecord;
} {
  const normalized = testCode.toUpperCase();
  const pendingOrder = labOrders.find(
    (o) =>
      o.patientId === patientId &&
      o.testCode.toUpperCase() === normalized &&
      o.status === 'pending'
  );
  if (pendingOrder) {
    return { state: 'already_ordered', pendingOrder };
  }

  const latestResult = labResults.find(
    (r) => r.patientId === patientId && r.code.toUpperCase() === normalized
  );
  if (latestResult) {
    return { state: 'recent_result', latestResult };
  }

  const latestFile = diagnosticFiles.find(
    (f) =>
      f.patientId === patientId &&
      (f.modality.toUpperCase().includes(normalized) ||
        f.title.toUpperCase().includes(normalized))
  );
  if (latestFile) {
    return { state: 'recent_result', latestFile };
  }

  return { state: 'clear' };
}

function expandDrugTokens(drug: {
  drugId: string;
  drugClass: string;
  genericName?: string;
}): Array<{ drugId: string; drugClass: string }> {
  const tokens: Array<{ drugId: string; drugClass: string }> = [
    { drugId: drug.drugId, drugClass: drug.drugClass },
  ];

  const resolved = getDrugById(drug.drugId);
  const linkedIds = resolved?.linkedFormularyIds || [];
  for (const lid of linkedIds) {
    const linkedDef = DRUG_FORMULARY.find((d) => d.id === lid);
    if (linkedDef) {
      tokens.push({ drugId: linkedDef.id, drugClass: linkedDef.drugClass });
    }
  }

  // Fallback for persisted dynamic prescriptions after reload where genericName has ingredients
  if (linkedIds.length === 0 && drug.drugId.startsWith('eg_') && drug.genericName) {
    for (const linkedDef of matchActiveIngredientsToFormulary(drug.genericName)) {
      tokens.push({ drugId: linkedDef.id, drugClass: linkedDef.drugClass });
    }
  }

  return tokens;
}

function matchesRuleToken(drug: { drugId: string; drugClass: string }, token: string): boolean {
  if (token.startsWith('class:')) {
    return drug.drugClass.toLowerCase() === token.slice(6).toLowerCase();
  }
  return drug.drugId === token;
}

export function findInteractionBetween(
  a: { drugId: string; drugClass: string; genericName?: string },
  b: { drugId: string; drugClass: string; genericName?: string }
): DrugInteractionRule | null {
  const tokensA = expandDrugTokens(a);
  const tokensB = expandDrugTokens(b);

  for (const ta of tokensA) {
    for (const tb of tokensB) {
      for (const rule of INTERACTION_RULES) {
        const matchForward = matchesRuleToken(ta, rule.drugA) && matchesRuleToken(tb, rule.drugB);
        const matchReverse = matchesRuleToken(tb, rule.drugA) && matchesRuleToken(ta, rule.drugB);
        if (matchForward || matchReverse) {
          return rule;
        }
      }
    }
  }
  return null;
}

export function evaluatePrescriptionSafety(
  candidate: {
    drugId: string;
    doseMg: number;
    frequencyPerDay: number;
    drugDefinition?: DrugDefinition;
  },
  activePrescriptions: Prescription[],
  patient: PatientRecord,
  labs: LabResult[]
): { alerts: ClinicalAlert[]; highestSeverity: 'none' | 'minor' | 'moderate' | 'major' | 'contraindicated' } {
  const drug = candidate.drugDefinition || getDrugById(candidate.drugId);
  if (!drug) {
    return { alerts: [], highestSeverity: 'none' };
  }

  const alerts: ClinicalAlert[] = [];
  const activeOnly = activePrescriptions.filter((p) => p.status === 'active');

  const candidateGenericParts = drug.genericName
    .split(/[+,/]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 4);

  // 1. Exact duplicate medication check (supports combination ingredients like Paracetamol in 1 2 3)
  const exactDuplicate = activeOnly.find((p) => {
    if (p.drugId === drug.id || p.genericName.toLowerCase() === drug.genericName.toLowerCase()) {
      return true;
    }
    const existingParts = p.genericName
      .split(/[+,/]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 4);
    const hasSharedIngredient = candidateGenericParts.some((cg) =>
      existingParts.some((eg) => cg === eg || cg.includes(eg) || eg.includes(cg))
    );
    const hasSharedLinked =
      drug.linkedFormularyIds?.some((lid) => lid === p.drugId) ?? false;
    return hasSharedIngredient || hasSharedLinked;
  });
  if (exactDuplicate) {
    alerts.push({
      id: `dup_${drug.id}`,
      category: 'duplicate',
      severity: 'contraindicated',
      title: `Duplicate Therapy: ${drug.genericName} Already Active`,
      detail: `Patient already has an active medication for ${exactDuplicate.drugName} (${exactDuplicate.doseMg}${exactDuplicate.unit}, ${exactDuplicate.frequencyPerDay}x/day) listed under ${exactDuplicate.prescribedBy}.`,
      recommendation: 'Modify the existing active order instead of adding a duplicate medication.',
    });
  }

  // 2. Same therapeutic class check (avoid writing similar medications)
  const candidateTokens = expandDrugTokens({
    drugId: drug.id,
    drugClass: drug.drugClass,
    genericName: drug.genericName,
  });
  const sameClass = activeOnly.find((p) => {
    if (p.drugId === drug.id) return false;
    const pTokens = expandDrugTokens({
      drugId: p.drugId,
      drugClass: p.drugClass,
      genericName: p.genericName,
    });
    return candidateTokens.some((ct) =>
      pTokens.some(
        (pt) =>
          pt.drugClass.toLowerCase() === ct.drugClass.toLowerCase() &&
          pt.drugId !== ct.drugId
      )
    );
  });
  if (sameClass) {
    alerts.push({
      id: `class_${drug.id}_${sameClass.drugId}`,
      category: 'same_class',
      severity: 'contraindicated',
      title: `Same-Class Overlap (${drug.drugClass})`,
      detail: `${drug.genericName} (${drug.brandName}) shares the ${drug.drugClass} class with active ${sameClass.drugName} (${sameClass.genericName}). Combining two drugs in the same class risks additive toxicity without clinical gain.`,
      recommendation: `Discontinue ${sameClass.drugName} before starting ${drug.genericName}, or select an alternative class.`,
    });
  }

  // 3. Drug-drug interactions against every active prescription
  for (const existingRx of activeOnly) {
    if (existingRx.drugId === drug.id) continue;
    const rule = findInteractionBetween(
      { drugId: drug.id, drugClass: drug.drugClass, genericName: drug.genericName },
      {
        drugId: existingRx.drugId,
        drugClass: existingRx.drugClass,
        genericName: existingRx.genericName,
      }
    );
    if (rule) {
      let alternativeDrugId: string | undefined;
      const isNsaidCandidate = candidateTokens.some((t) => t.drugClass === 'NSAID');
      const isAnticoagulantExisting =
        existingRx.drugId === 'warfarin' ||
        existingRx.drugId === 'apixaban' ||
        existingRx.drugId === 'rivaroxaban' ||
        /warfarin|apixaban|rivaroxaban/i.test(existingRx.genericName);
      if (isNsaidCandidate && isAnticoagulantExisting) {
        alternativeDrugId = 'acetaminophen';
      } else if (
        (drug.id === 'omeprazole' ||
          drug.id === 'esomeprazole' ||
          drug.linkedFormularyIds?.includes('omeprazole') ||
          drug.linkedFormularyIds?.includes('esomeprazole')) &&
        (existingRx.drugId === 'clopidogrel' || /clopidogrel/i.test(existingRx.genericName))
      ) {
        alternativeDrugId = 'pantoprazole';
      }
      alerts.push({
        id: `${rule.id}_${existingRx.prescriptionId}`,
        category: 'interaction',
        severity: rule.severity,
        title: `${rule.title} (with ${existingRx.drugName})`,
        detail: rule.mechanism,
        recommendation: rule.recommendation,
        alternativeDrugId,
      });
    }
  }

  // 4. Allergy check
  for (const allergy of patient.allergies) {
    const normalized = allergy.toLowerCase();
    const hitsAllergy =
      drug.allergyClasses.some(
        (cls) =>
          normalized.includes(cls.toLowerCase()) || cls.toLowerCase().includes(normalized)
      ) ||
      drug.genericName.toLowerCase().includes(normalized) ||
      drug.brandName.toLowerCase().includes(normalized);
    if (hitsAllergy) {
      alerts.push({
        id: `allergy_${drug.id}_${allergy}`,
        category: 'allergy',
        severity: 'contraindicated',
        title: `Documented Allergy Contraindication: ${allergy}`,
        detail: `${drug.genericName} belongs to class ${drug.allergyClasses.join(', ')}, matching documented patient allergy "${allergy}".`,
        recommendation: 'Do not dispense. Select a non-cross-reactive therapeutic alternative.',
      });
    }
  }

  // 5. Condition contraindications
  for (const cond of patient.conditions) {
    const hit = drug.contraindicatedConditions.find(
      (c) =>
        cond.toLowerCase().includes(c.toLowerCase()) ||
        c.toLowerCase().includes(cond.toLowerCase())
    );
    if (hit) {
      alerts.push({
        id: `cond_${drug.id}_${hit}`,
        category: 'renal_lab',
        severity: 'contraindicated',
        title: `Condition Contraindication: ${cond}`,
        detail: `${drug.genericName} is contraindicated for patients with ${cond}.`,
        recommendation:
          drug.drugClass === 'NSAID'
            ? 'Substitute Acetaminophen or non-pharmacologic pain management.'
            : 'Choose an alternative agent safe for this diagnosis.',
        alternativeDrugId: drug.drugClass === 'NSAID' ? 'acetaminophen' : undefined,
      });
    }
  }

  // 6. Real-time Lab & Renal Function checks
  const latestEgfr = labs.find((l) => l.code.toUpperCase() === 'EGFR');
  if (latestEgfr) {
    if (drug.renalContraindicationEgfr && latestEgfr.value < drug.renalContraindicationEgfr) {
      alerts.push({
        id: `renal_contra_${drug.id}`,
        category: 'renal_lab',
        severity: 'contraindicated',
        title: `Renal Contraindication (eGFR ${latestEgfr.value} ${latestEgfr.unit})`,
        detail: `${drug.genericName} is contraindicated when eGFR < ${drug.renalContraindicationEgfr} mL/min/1.73m² due to accumulation/toxicity risk.`,
        recommendation: 'Hold medication and select a renally cleared or hepatic-safe alternative.',
      });
    } else if (drug.renalCautionEgfr && latestEgfr.value < drug.renalCautionEgfr) {
      alerts.push({
        id: `renal_caution_${drug.id}`,
        category: 'renal_lab',
        severity: 'major',
        title: `Renal Function Warning (eGFR ${latestEgfr.value} ${latestEgfr.unit})`,
        detail: `Patient eGFR (${latestEgfr.value}) is below the ${drug.renalCautionEgfr} threshold for ${drug.genericName}.`,
        recommendation:
          drug.drugClass === 'NSAID'
            ? 'Avoid NSAIDs in Stage 3b+ CKD; consider Acetaminophen.'
            : 'Reduce dose and monitor serum creatinine closely.',
        alternativeDrugId: drug.drugClass === 'NSAID' ? 'acetaminophen' : undefined,
      });
    }
  }

  const latestPotassium = labs.find((l) => l.code.toUpperCase() === 'K');
  if (
    latestPotassium &&
    latestPotassium.value > 5.0 &&
    (drug.id === 'spironolactone' ||
      drug.drugClass === 'ACE Inhibitor' ||
      drug.drugClass === 'ARB (RAAS Blocker)')
  ) {
    alerts.push({
      id: `k_high_${drug.id}`,
      category: 'renal_lab',
      severity: 'major',
      title: `Hyperkalemia Alert (K+ ${latestPotassium.value} ${latestPotassium.unit})`,
      detail: `Serum potassium is elevated (${latestPotassium.value} mEq/L). ${drug.genericName} further impairs renal potassium excretion.`,
      recommendation: 'Repeat BMP and correct potassium before initiating or escalating RAAS/diuretic therapy.',
    });
  }

  const latestInr = labs.find((l) => l.code.toUpperCase() === 'INR');
  if (latestInr && latestInr.value > 3.5 && drug.id === 'warfarin') {
    alerts.push({
      id: `inr_high_${drug.id}`,
      category: 'renal_lab',
      severity: 'major',
      title: `Supratherapeutic INR (${latestInr.value})`,
      detail: `Latest INR of ${latestInr.value} exceeds standard 2.0–3.0 therapeutic window.`,
      recommendation: 'Hold Warfarin dose and recheck INR prior to continuation.',
    });
  }

  // 7. Critical 24h Dosage Ceiling
  const totalDailyMg = Number((candidate.doseMg * candidate.frequencyPerDay).toFixed(4));
  if (totalDailyMg > drug.maxDailyMg) {
    alerts.push({
      id: `max_dose_${drug.id}`,
      category: 'dosage_limit',
      severity: 'contraindicated',
      title: `Critical Daily Dosage Limit Exceeded`,
      detail: `Ordered total (${totalDailyMg} ${drug.unit}/day) exceeds maximum safe 24h ceiling of ${drug.maxDailyMg} ${drug.unit}/day.`,
      recommendation: `Reduce single dose or frequency so total daily intake stays <= ${drug.maxDailyMg} ${drug.unit}.`,
    });
  }

  // Simvastatin + Amlodipine 20mg cap check
  if (
    drug.id === 'simvastatin' &&
    candidate.doseMg * candidate.frequencyPerDay > 20 &&
    activeOnly.some((p) => p.drugId === 'amlodipine')
  ) {
    alerts.push({
      id: 'simva_amlo_cap',
      category: 'dosage_limit',
      severity: 'major',
      title: 'Simvastatin Dose Cap Exceeded with Amlodipine',
      detail: 'Simvastatin must not exceed 20 mg/day when co-prescribed with Amlodipine due to rhabdomyolysis risk.',
      recommendation: 'Cap Simvastatin at 20 mg once daily.',
    });
  }

  const rank: Record<ClinicalAlert['severity'], number> = {
    contraindicated: 4,
    major: 3,
    moderate: 2,
    minor: 1,
  };
  let highest: 'none' | 'minor' | 'moderate' | 'major' | 'contraindicated' = 'none';
  for (const a of alerts) {
    if (highest === 'none' || rank[a.severity] > rank[highest]) {
      highest = a.severity;
    }
  }

  return { alerts, highestSeverity: highest };
}

export function hhmmToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  const h = Number(parts[0] || 0);
  const m = Number(parts[1] || 0);
  return h * 60 + m;
}

export function minutesToHHmm(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function circularMinuteDistance(minA: number, minB: number): number {
  const diff = Math.abs(minA - minB);
  return Math.min(diff, 1440 - diff);
}

/**
 * Evaluates whether moving a scheduled medication dose to a new time of day
 * creates drug-interaction separation overlaps or critical inter-dose spacing violations.
 */
export function evaluateScheduleMove(
  targetRx: Prescription,
  doseIndex: number,
  newTimeHHmm: string,
  allPrescriptions: Prescription[]
): ScheduleMoveEvaluation {
  const warnings: ScheduleMoveWarning[] = [];
  const candidateMinutes = hhmmToMinutes(newTimeHHmm);
  const targetDrug = getDrugById(targetRx.drugId);

  if (targetDrug) {
    const totalDaily = targetRx.doseMg * targetRx.scheduledTimes.length;
    if (totalDaily > targetDrug.maxDailyMg) {
      warnings.push({
        severity: 'critical',
        type: 'daily_limit',
        title: 'Critical 24-Hour Dose Ceiling Exceeded',
        detail: `Total daily intake (${totalDaily}${targetRx.unit}) exceeds max daily limit of ${targetDrug.maxDailyMg}${targetDrug.unit}.`,
        conflictingDrugName: targetRx.drugName,
        conflictingTime: newTimeHHmm,
        requiredGapMinutes: 1440,
        actualGapMinutes: 0,
      });
    }
  }

  const minSameDrugGap = (targetDrug?.minSpacingHours ?? 4) * 60;
  if (targetRx.scheduledTimes.length > 1) {
    targetRx.scheduledTimes.forEach((otherTime, idx) => {
      if (idx === doseIndex) return;
      const otherMin = hhmmToMinutes(otherTime);
      const gap = circularMinuteDistance(candidateMinutes, otherMin);
      if (gap < minSameDrugGap) {
        warnings.push({
          severity: 'critical',
          type: 'dosage_spacing',
          title: 'Critical Dose Spacing Violation',
          detail: `Moving ${targetRx.drugName} to ${newTimeHHmm} leaves only ${(gap / 60).toFixed(1)}h from your ${otherTime} dose. Minimum safe interval is ${minSameDrugGap / 60} hours.`,
          conflictingDrugName: `${targetRx.drugName} (other dose)`,
          conflictingTime: otherTime,
          requiredGapMinutes: minSameDrugGap,
          actualGapMinutes: gap,
        });
      }
    });
  }

  const activeOthers = allPrescriptions.filter(
    (p) => p.status === 'active' && p.prescriptionId !== targetRx.prescriptionId
  );

  for (const otherRx of activeOthers) {
    const rule = findInteractionBetween(
      { drugId: targetRx.drugId, drugClass: targetRx.drugClass, genericName: targetRx.genericName },
      { drugId: otherRx.drugId, drugClass: otherRx.drugClass, genericName: otherRx.genericName }
    );
    if (rule?.minSeparationMinutes) {
      for (const otherTime of otherRx.scheduledTimes) {
        const otherMin = hhmmToMinutes(otherTime);
        const gap = circularMinuteDistance(candidateMinutes, otherMin);
        if (gap < rule.minSeparationMinutes) {
          warnings.push({
            severity:
              rule.severity === 'major' || rule.severity === 'contraindicated'
                ? 'critical'
                : 'warning',
            type: 'interaction_overlap',
            title: `${rule.title} — Timing Overlap`,
            detail: `${newTimeHHmm} is only ${gap} min from ${otherRx.drugName} (${otherTime}). Maintain at least ${rule.minSeparationMinutes} min (${rule.minSeparationMinutes / 60}h) separation.`,
            conflictingDrugName: otherRx.drugName,
            conflictingTime: otherTime,
            requiredGapMinutes: rule.minSeparationMinutes,
            actualGapMinutes: gap,
          });
        }
      }
    }
  }

  let suggestedSafeTime: string | null = null;
  if (warnings.length > 0) {
    for (let offset = 30; offset <= 720; offset += 30) {
      for (const dir of [1, -1]) {
        const testTime = minutesToHHmm(candidateMinutes + dir * offset);
        const testEval = evaluateScheduleMoveRaw(targetRx, doseIndex, testTime, allPrescriptions);
        if (testEval === 0) {
          suggestedSafeTime = testTime;
          break;
        }
      }
      if (suggestedSafeTime) break;
    }
  }

  return {
    isSafe: warnings.length === 0,
    blocked: warnings.some((w) => w.severity === 'critical'),
    warnings,
    suggestedSafeTime,
  };
}

function evaluateScheduleMoveRaw(
  targetRx: Prescription,
  doseIndex: number,
  newTimeHHmm: string,
  allPrescriptions: Prescription[]
): number {
  const candidateMinutes = hhmmToMinutes(newTimeHHmm);
  const targetDrug = getDrugById(targetRx.drugId);
  const minSameDrugGap = (targetDrug?.minSpacingHours ?? 4) * 60;
  let violations = 0;

  if (targetRx.scheduledTimes.length > 1) {
    targetRx.scheduledTimes.forEach((otherTime, idx) => {
      if (idx === doseIndex) return;
      if (circularMinuteDistance(candidateMinutes, hhmmToMinutes(otherTime)) < minSameDrugGap) {
        violations += 1;
      }
    });
  }

  const activeOthers = allPrescriptions.filter(
    (p) => p.status === 'active' && p.prescriptionId !== targetRx.prescriptionId
  );
  for (const otherRx of activeOthers) {
    const rule = findInteractionBetween(
      { drugId: targetRx.drugId, drugClass: targetRx.drugClass },
      { drugId: otherRx.drugId, drugClass: otherRx.drugClass }
    );
    if (rule?.minSeparationMinutes) {
      for (const otherTime of otherRx.scheduledTimes) {
        if (
          circularMinuteDistance(candidateMinutes, hhmmToMinutes(otherTime)) <
          rule.minSeparationMinutes
        ) {
          violations += 1;
        }
      }
    }
  }
  return violations;
}
