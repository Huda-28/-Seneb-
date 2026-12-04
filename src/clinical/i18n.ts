import { ADDITIONAL_DRUG_AR_LABELS, DrugArLabel } from './drugFormularyData';
import { Language } from './types';

export const DRUG_AR_LABELS: Record<string, DrugArLabel> = {
  ...ADDITIONAL_DRUG_AR_LABELS,
  lisinopril: {
    brandAr: 'زيستريل / برينيفيل',
    genericAr: 'ليسينوبريل',
    classAr: 'مثبط الإنزيم المحول للأنجيوتنسين (ACEi)',
    summaryAr: 'يرخي الأوعية الدموية لخفض ضغط الدم وحماية عضلة القلب.',
    sideEffectsAr: 'سعال جاف خفيف، دوخة بسيطة عند الوقوف السريع.',
    noteAr: 'يُؤخذ في نفس الموعد صباحاً مع تجنب بدائل الملح الغنية بالبوتاسيوم.',
  },
  enalapril: {
    brandAr: 'إيزابريل / فاسوتك',
    genericAr: 'إنالابريل',
    classAr: 'مثبط الإنزيم المحول للأنجيوتنسين (ACEi)',
    summaryAr: 'يُستخدم لضبط ضغط الدم وتقليل العبء على القلب.',
    sideEffectsAr: 'دوخة خفيفة، سعال جاف.',
    noteAr: 'يمكن تناوله مع الطعام أو بدونه.',
  },
  losartan: {
    brandAr: 'كوزار / أموسار',
    genericAr: 'لوسارتان',
    classAr: 'حاصر مستقبلات الأنجيوتنسين (ARB)',
    summaryAr: 'يضبط ضغط الدم ويحمي وظائف الكلى.',
    sideEffectsAr: 'دوار خفيف، إرهاق بسيط.',
    noteAr: 'يُؤخذ مرة يومياً مع الحفاظ على شرب الماء بانتظام.',
  },
  warfarin: {
    brandAr: 'ماريفان',
    genericAr: 'وارفارين',
    classAr: 'مضاد تجلط (فيتامين ك)',
    summaryAr: 'يمنع تكوّن الجلطات الدموية الخطيرة أو زيادة حجمها.',
    sideEffectsAr: 'سهولة ظهور كدمات، نزيف بسيط باللثة.',
    noteAr: 'يُؤخذ مساءً في نفس الساعة يومياً مع تثبيت كمية الخضروات الورقية.',
  },
  apixaban: {
    brandAr: 'إليكويس',
    genericAr: 'أبيكسابان',
    classAr: 'مضاد تجلط مباشر (Factor Xa)',
    summaryAr: 'مسيل دم مباشر يقلل خطر الجلطات والسكتة الدماغية.',
    sideEffectsAr: 'كدمات بسيطة، نزيف أنف طفيف.',
    noteAr: 'يُؤخذ مرتين يومياً بفاصل ١٢ ساعة تقريباً دون مضاعفة الجرعة.',
  },
  ibuprofen: {
    brandAr: 'بروفين',
    genericAr: 'إيبوبروفين',
    classAr: 'مضاد التهاب غير ستيرويدي (NSAID)',
    summaryAr: 'يخفف الالتهاب والحرارة والألم الخفيف إلى المتوسط.',
    sideEffectsAr: 'اضطراب بالمعدة، احتباس سوائل.',
    noteAr: 'يُؤخذ بعد الأكل لحماية جدار المعدة.',
  },
  naproxen: {
    brandAr: 'نابروفين / أليف',
    genericAr: 'نابروكسين',
    classAr: 'مضاد التهاب غير ستيرويدي (NSAID)',
    summaryAr: 'مسكن ومضاد التهاب ممتد المفعول لآلام المفاصل والتعافي.',
    sideEffectsAr: 'تهيج المعدة، حموضة.',
    noteAr: 'يُؤخذ مع الطعام وكوب ماء كامل.',
  },
  acetaminophen: {
    brandAr: 'بانادول / أبيمول',
    genericAr: 'باراسيتامول (أسيتامينوفين)',
    classAr: 'مسكن وخافض للحرارة',
    summaryAr: 'مسكن آمن للألم وخافض للحرارة لا يسبب تهيج المعدة.',
    sideEffectsAr: 'نادر في الجرعات المحددة؛ تجنب الجرعات الزائدة.',
    noteAr: 'لا تتجاوز ٣٠٠٠ مجم خلال ٢٤ ساعة وافصل بين الجرعات ٤ ساعات على الأقل.',
  },
  metformin: {
    brandAr: 'سيدوفاج / جلوكوفاج',
    genericAr: 'ميتفورمين',
    classAr: 'منظم السكر (بيغوانيد)',
    summaryAr: 'يخفض سكر الدم ويحسن حساسية الجسم للأنسولين.',
    sideEffectsAr: 'غثيان بسيط في الأسابيع الأولى.',
    noteAr: 'يُؤخذ مع وجبتي الإفطار والعشاء.',
  },
  levothyroxine: {
    brandAr: 'إلتروكسين',
    genericAr: 'ليفوثيروكسين',
    classAr: 'هرمون الغدة الدرقية',
    summaryAr: 'يعوض هرمون الغدة الدرقية للحفاظ على النشاط والتمثيل الغذائي.',
    sideEffectsAr: 'خفقان إذا كانت الجرعة زائدة.',
    noteAr: 'يُؤخذ على معدة فارغة مع الفصل ٤ ساعات على الأقل عن الكالسيوم أو الحديد.',
  },
  calcium_carbonate: {
    brandAr: 'كالسيوم د٣ / أوس-كال',
    genericAr: 'كربونات الكالسيوم',
    classAr: 'مكمل معادن',
    summaryAr: 'يدعم صحة وكثافة العظام أثناء التعافي.',
    sideEffectsAr: 'إمساك بسيط أو انتفاخ.',
    noteAr: 'يُؤخذ مع الغداء ويفصل ٤ ساعات عن دواء الغدة الدرقية أو المضادات الحيوية.',
  },
  ciprofloxacin: {
    brandAr: 'سيبروفار / سيبروباي',
    genericAr: 'سيبروفلوكساسين',
    classAr: 'مضاد حيوي (فلوروكينولون)',
    summaryAr: 'مضاد حيوي واسع المجال لعلاج العدوى البكتيرية.',
    sideEffectsAr: 'حساسية للشمس، غثيان خفيف.',
    noteAr: 'افصل ٣ ساعات على الأقل عن منتجات الألبان أو أقراص الكالسيوم.',
  },
  amoxicillin: {
    brandAr: 'أيموكس / أوجمنتين',
    genericAr: 'أموكسيسيلين',
    classAr: 'مضاد حيوي (بنسلين)',
    summaryAr: 'مضاد حيوي من عائلة البنسلين لعلاج العدوى البكتيرية.',
    sideEffectsAr: 'طفح جلدي خفيف أو اضطراب معدي.',
    noteAr: 'أكمل الكورس العلاجي كاملاً في مواعيد متباعدة بانتظام.',
  },
  spironolactone: {
    brandAr: 'ألداكتون',
    genericAr: 'سبيرونولاكتون',
    classAr: 'مدر للبول حافظ للبوتاسيوم',
    summaryAr: 'يتخلص من السوائل الزائدة مع الحفاظ على مستوى البوتاسيوم.',
    sideEffectsAr: 'زيادة التبول، دوار خفيف.',
    noteAr: 'يُؤخذ صباحاً مع الطعام.',
  },
  simvastatin: {
    brandAr: 'زوكور',
    genericAr: 'سيمفاستاتين',
    classAr: 'خافض كوليسترول (ستاتين)',
    summaryAr: 'يخفض الكوليسترول الضار لحماية الشرايين.',
    sideEffectsAr: 'ألم عضلي خفيف.',
    noteAr: 'يفضل تناوله مساءً مع تجنب الجريب فروت.',
  },
  amlodipine: {
    brandAr: 'نورفاسك / ألكابريس',
    genericAr: 'أملوديبين',
    classAr: 'حاصر قنوات الكالسيوم',
    summaryAr: 'يرخي جدران الشرايين لضبط ضغط الدم.',
    sideEffectsAr: 'تورم خفيف بالكاحل.',
    noteAr: 'يُؤخذ مرة واحدة يومياً في موعد ثابت.',
  },
  clopidogrel: {
    brandAr: 'بلافيكس',
    genericAr: 'كلوبيدوجريل',
    classAr: 'مضاد للصفائح الدموية',
    summaryAr: 'يمنع تجمع الصفائح الدموية بعد الدعامات القلبية.',
    sideEffectsAr: 'سهولة الكدمات.',
    noteAr: 'لا توقف الدواء أبداً دون استشارة طبيب القلب.',
  },
  omeprazole: {
    brandAr: 'لوسيك / جاسترازول',
    genericAr: 'أوميبرازول',
    classAr: 'مثبط مضخة البروتون (PPI)',
    summaryAr: 'يقلل أحماض المعدة لحماية الجهاز الهضمي.',
    sideEffectsAr: 'صداع خفيف.',
    noteAr: 'يُؤخذ قبل الإفطار بنصف ساعة.',
  },
  vitamin_d3: {
    brandAr: 'أوسوفورتين / ديفارول',
    genericAr: 'كوليكالسيفيرول (فيتامين د٣)',
    classAr: 'فيتامين د (يذوب في الدهون)',
    summaryAr: 'يدعم امتصاص الكالسيوم وصحة العظام والمناعة أثناء التعافي.',
    sideEffectsAr: 'نادر؛ الجرعات المفرطة قد ترفع الكالسيوم.',
    noteAr: 'يُؤخذ بعد وجبة رئيسية تحتوي على دهون صحية لأن الدهون تضاعف امتصاصه.',
  },
  rivaroxaban: {
    brandAr: 'زارلتو',
    genericAr: 'ريفاروكسابان',
    classAr: 'مضاد تجلط مباشر (Factor Xa)',
    summaryAr: 'يمنع الجلطات الدموية والسكتة الدماغية بجرعة يومية منتظمة.',
    sideEffectsAr: 'سهولة ظهور كدمات أو نزيف خفيف باللثة.',
    noteAr: 'يُؤخذ مع وجبة الغداء أو العشاء الرئيسية (وجبة مشبعة/دسمة) لضمان الامتصاص الكامل.',
  },
};

export const UI_TEXT = {
  en: {
    roleDoctor: 'Doctor',
    rolePharmacist: 'Pharmacist',
    rolePatient: 'Patient',
    roleAdmin: 'Admin',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    resetDemo: 'Reset Demo',
    maskPhi: 'Mask PHI',
    phiMasked: 'PHI Masked',
    lockSession: 'Lock Session',
    sandboxStatus: 'Egypt Clinical Sandbox · Law 151/2020 (PDPL) & GAHAR Active',
    liveStatus: 'Encrypted Cloud Sync',
    footerLeft: '𓋹 Seneb · Egypt Hospital Medication Safety, PDPL & GAHAR Portal',
    footerRight: 'UHIA FHIR R4 / HL7 Interoperability · Zero-Trust Role Isolation',
    navOverview: 'Overview',
    navPrescribe: 'Prescribe',
    navSchedule: 'Schedule',
    navMessages: 'Messages',
    navAudit: 'Audit Log',
    navMedications: 'Medications',
    navAppointments: 'Appointments',
    navVerification: 'Rx Queue',
    navReconcile: 'EHR Review',
    navGovernance: 'Governance',
    navStaff: 'Staff & Roles',
    navPolicies: 'Safety Rules',
    lockTitle: 'PDPL / HIPAA Session Privacy Lock',
    lockBody:
      'Protected Health Information (PHI) and National IDs are masked while your clinical terminal is locked under Egypt PDPL Law 151/2020 & HIPAA session safeguards.',
    resumeSession: 'Resume Clinical Session',
    activeProfile: 'Active Role',
    encryptionStd: 'Encryption Standard',
    auditNote: 'All clinical accesses are recorded in the immutable audit log',
  },
  ar: {
    roleDoctor: 'الطبيب',
    rolePharmacist: 'الصيدلي الإكلينيكي',
    rolePatient: 'المريض',
    roleAdmin: 'مدير النظام',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    resetDemo: 'إعادة ضبط العرض',
    maskPhi: 'إخفاء البيانات',
    phiMasked: 'البيانات مخفية',
    lockSession: 'قفل الجلسة',
    sandboxStatus: 'البيئة التجريبية المصرية · قانون ١٥١/٢٠٢٠ ومعايير GAHAR مفعّلة',
    liveStatus: 'مزامنة سحابية مشفرة',
    footerLeft: '𓋹 Seneb · منصة المستشفيات المصرية لسلامة الدواء والتأمين الصحي الشامل',
    footerRight: 'ربط السجلات الطبية FHIR R4 · حماية الخصوصية وصلاحيات الأدوار',
    navOverview: 'الملف الطبي',
    navPrescribe: 'وصفة دوائية',
    navSchedule: 'الجدول والمواعيد',
    navMessages: 'الرسائل الآمنة',
    navAudit: 'سجل التدقيق',
    navMedications: 'الأدوية والتعافي',
    navAppointments: 'حجز موعد',
    navVerification: 'مراجعة الوصفات',
    navReconcile: 'مطابقة السجلات',
    navGovernance: 'حوكمة المنظومة',
    navStaff: 'الطاقم والصلاحيات',
    navPolicies: 'قواعد الأمان',
    lockTitle: 'قفل حماية الخصوصية والبيانات الطبية',
    lockBody:
      'تم حجب البيانات الصحية والرقم القومي مؤقتاً لحماية سرية المرضى وفقاً لقانون حماية البيانات الشخصية المصري ١٥١ لسنة ٢٠٢٠ ومعايير الأمان الطبي.',
    resumeSession: 'استئناف الجلسة الطبية',
    activeProfile: 'الدور النشط',
    encryptionStd: 'معيار التشفير',
    auditNote: 'جميع عمليات الاطلاع والتعديل مسجلة في سجل تدقيق غير قابل للتعديل',
  },
} as const;

export function tr(lang: Language, en: string, ar: string): string {
  return lang === 'ar' ? ar : en;
}

export function getDrugNameLocalized(
  drugId: string,
  fallbackBrand: string,
  fallbackGeneric: string,
  lang: Language
): { brand: string; generic: string } {
  if (lang === 'ar' && DRUG_AR_LABELS[drugId]) {
    return {
      brand: DRUG_AR_LABELS[drugId].brandAr,
      generic: DRUG_AR_LABELS[drugId].genericAr,
    };
  }
  return { brand: fallbackBrand, generic: fallbackGeneric };
}

export function getDrugClassLocalized(drugId: string, fallbackClass: string, lang: Language): string {
  if (lang === 'ar' && DRUG_AR_LABELS[drugId]) {
    return DRUG_AR_LABELS[drugId].classAr;
  }
  return fallbackClass;
}
