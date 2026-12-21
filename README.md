# 𓋹 Seneb — Egypt Hospital Medication Safety & EHR Portal

**𓋹 Seneb** is a bilingual (**English / العربية**, full LTR/RTL layout switching with light and dark themes) hospital medication safety, automated drug-interaction guard, Electronic Health Record (EHR) synchronization, multimodal diagnostic synthesis, and patient recovery portal designed around Egyptian healthcare workflows (**Egypt PDPL Law No. 151/2020**, **GAHAR**, **UHIA FHIR R4**, and **HIPAA §164.312** technical safeguards).

It combines a **server-indexed 27,617-product Egyptian Drug Registry** (`data/eg_drugs.json.gz`), a **119-drug curated clinical safety core** with bilingual visual box metadata and **43 drug–drug / chelation interaction rules**, on-demand **OpenFDA Drug Labeling API** lookups, a **Google Gemini (`gemini-4-hydrogen`)** server-side radiology/lab synthesis endpoint, and optional **Firebase Authentication + Cloud Firestore** persistence with an offline-resilient local sandbox.

> **Clinical & Academic Notice / Disclaimer**
> Seneb is a **clinical decision-support and software demonstration portal**, not a certified medical device, prescribing authority, or diagnostic substitute. All seeded patients, clinicians, lab values, EHR feeds, and Egyptian National IDs in `src/clinical/seedData.ts` are **synthetic demonstration data**. Automated interaction checks, OpenFDA label excerpts, and AI-generated diagnostic syntheses are informational only; final clinical judgment, dosing verification, and patient care decisions rest solely with qualified, licensed physicians and clinical pharmacists. Do **not** enter real patient Protected Health Information (PHI) into an unhardened deployment without institutional legal, regulatory, and security review.

---

## Table of Contents

1. [Project Overview & Disclaimer](#-seneb--egypt-hospital-medication-safety--ehr-portal)
2. [Platform Overview & Core Modules](#platform-overview--core-modules)
3. [Built-in Datasets, Sample Cases & Supported Inputs](#built-in-datasets-sample-cases--supported-inputs)
4. [Technology Stack](#technology-stack)
5. [Quick Start & Verification](#quick-start--verification)
6. [Repository Structure](#repository-structure)
7. [Methodology & Technical/Scientific Choices](#methodology--technicalscientific-choices)
8. [Verified Academic, Official & Technical References](#verified-academic-official--technical-references)
9. [Citation & License](#citation--license)

---

## Platform Overview & Core Modules

### Global Application Shell (`src/App.tsx`)
- **Fixed Header & Workspace Control Menu**: Sticky top navigation bar with Ancient Egyptian frieze (`EgyptianMotifs.tsx`), role-scoped tab navigation, desktop/mobile responsive drawer menu, and Google Sign-In/Sign-Out button.
- **Role Perspective Switcher**: Instant workspace switching between **Doctor**, **Pharmacist**, **Patient**, and **Admin** portals.
- **Theme & Bilingual Localization**: Persistent `light` / `dark` theme toggle (`localStorage` key `seneb_theme`, synced with system preference before first paint in `index.html`) and live `EN` (`dir="ltr"`) / `العربية` (`dir="rtl"`) switching.
- **PHI Masking Toggle**: Masks MRN (`••••219`) and Egyptian National ID (`••••2314`) across clinical views and exported case reports.
- **Session Privacy Lock (`HipaaLockOverlay.tsx`)**: Automatic inactivity countdown timer driven by the hospital policy's `sessionTimeoutMinutes` (default `15` minutes), plus manual **Lock Session** trigger.
- **Sandbox Reset & Sync Status**: Operates immediately in an offline-resilient local sandbox (using `INITIAL_*` seed data) or switches to live Cloud Firestore sync after verified Google Sign-In. Includes a one-click **Reset Demo** button while signed out.

### 1. Doctor Portal (`src/components/DoctorPortal.tsx`)
Five tabs: `overview`, `prescribe`, `schedule`, `messages`, `audit`.
- **Clinical Overview (`overview`)**:
  - Patient selector across seeded/active EHR records, demographics, allergies, chronic conditions, and **One-Click EHR Sync** button (`EXTERNAL_EHR_DISCOVERY` simulation adding external outpatient medications for reconciliation).
  - **Physician Diagnoses**: Add new diagnoses with ICD-10 presets (`I48.91`, `N18.32`, `E03.9`, `E11.9`) or custom entries, severity (`mild` / `moderate` / `severe`), status (`active` / `chronic` / `resolved`), and inline status updates.
  - **Categorized Lab & Radiology Ordering**: 5-section checklist covering **19** lab and imaging tests with `checkLabOrderStatus()` duplicate-pending blocking and recent result warnings.
  - **Manual Lab Result Entry**: 9 structured lab templates (`EGFR`, `K`, `INR`, `HGB`, `HBA1C`, `TSH`, `CREAT`, `ALT`, `VITD`) with automatic reference-flag computation (`normal`, `low`, `high`, `critical`).
  - **Radiology & Lab Report Upload**: Accepts `image/*` and `.pdf` files with modality metadata, structured clinical findings summary, `ai-ready` indexing tags, and optional inline image preview passed to the AI copilot.
  - **Server-Side Gemini 4 Diagnostic Copilot**: Calls `POST /api/clinical/ai-assist` with diagnoses, labs, active medications, and uploaded scan images/findings to return structured JSON (`clinicalSummary`, `differentialConsiderations`, `suggestedWorkup`, `medicationCorrelations`, `disclaimer`) and logs `AI_DIAGNOSTIC_SYNTHESIS` to the audit trail.
  - **Case Progression Panel (`CaseProgressionPanel.tsx`)**: Tracks recovery milestones, progress percentages, and patient check-in notes.
  - **One-Click Case Report Modal (`CaseReportModal.tsx`)**: Generates a bilingual, PHI-mask-aware clinical summary with three implemented export options:
    - **Print / Save PDF** (`window.print()` with `@media print` controls hidden),
    - **Download (`.txt`)** (`seneb-case-report-<mrn>.txt` via Blob URL),
    - **Copy Summary** (Clipboard API), each logged to the audit trail.
- **Smart E-Prescribing (`prescribe`)**:
  - Segmented scope toggle between **Hospital Safety Core (119 curated drugs)** and **All Egypt Registry (27,617 drugs)** via debounced server search (`useEgyptDrugSearch.ts`).
  - Displays EGP retail prices, manufacturers, Arabic names/indications, barcode-based package identifiers, and on-demand **OpenFDA Clinical Label** lookup (`GET /api/drugs/fda-info`).
  - Real-time `evaluatePrescriptionSafety()` screening covering exact duplicates, same-class overlaps, **43** drug–drug/chelation rules, allergy cross-checks, condition contraindications, and renal eGFR / serum K+ thresholds—with mandatory override justification when warnings exist (or hard block when admin enables `strictBlockContraindicated`).
  - Active regimen management (discontinue orders) and dose/frequency/time scheduling (`HH:mm`).
- **Schedule (`schedule`)**: Appointment queue with `checked_in`, `completed`, and `cancelled` status transitions and clinical notes.
- **Messages (`messages`)**: Patient–care team messaging thread (append-only in Firestore).
- **Audit (`audit`)**: Read-only compliance trail of clinical, EHR, AI, prescription, and export actions.

### 2. Clinical Pharmacist Portal (`src/components/PharmacistPortal.tsx`)
Three tabs: `queue`, `reconcile`, `audit`.
- **Verification Queue (`queue`)**: Lists active prescriptions requiring dual review (`pending_pharmacist`, `approved`, `held_by_pharmacist`), runs patient-specific interaction/renal/allergy context checks, and lets the pharmacist **Approve** or **Hold** orders with optional review notes.
- **Medication Reconciliation (`reconcile`)**: Reviews hospital orders alongside external `ehr_sync` and `patient_reported` medications, with discontinuation controls for unsafe overlaps.
- **Audit (`audit`)**: Read-only pharmacy verification and safety-override history.

### 3. Patient Portal (`src/components/PatientPortal.tsx`)
Four tabs: `schedule`, `medications`, `appointments`, `messages`.
- **Daily Schedule (`schedule`)**: Interactive daily dose tracker (`taken`, `missed`, `skipped`, `pending`) and **dose rescheduling** backed by `evaluateScheduleMove()`—warns on **4-hour/2-hour divalent-cation chelation overlaps**, **critical inter-dose spacing violations** (circular 24-hour distance), and **24-hour max daily dose ceilings**. Also embeds the `CaseProgressionPanel` for milestone updates.
- **Medications & Visual Box Lookup (`medications`)**:
  - Toggle between **Visual Box Core (119 curated medicines)** with color-swatch filters (`packageAppearance`) and **All Egypt Drugs (27,617 registry entries)**.
  - Optional local **box photo upload** (`accept="image/*"`) for side-by-side visual comparison with curated box previews (client-side preview only; no server upload).
  - Bilingual food/drink absorption guidance, side effects, "avoid with" warnings, and on-demand **FDA Safety Sheet** lookup (`GET /api/drugs/fda-info`).
  - **Self-Reported External Medication Check**: Patients can log OTC/external medicines (from either the curated core or full Egyptian registry) with immediate safety screening against their active hospital regimen.
- **Appointments (`appointments`)**: Browse the seeded specialist directory (5 doctors) by specialty, view available time slots, and book new appointments.
- **Messages (`messages`)**: Direct messaging thread with the patient's care team.

### 4. Hospital Admin Portal (`src/components/AdminPortal.tsx`)
Four tabs: `governance`, `staff`, `policies`, `audit`.
- **Governance Overview (`governance`)**: Facility compliance summary metrics across active patients, prescriptions, staff, and policy status.
- **Staff Credential Directory (`staff`)**: Add clinicians/pharmacists/admins with syndicate license numbers (`EMS-*`, `EPS-*`, `ADM-*`) and toggle status between `active` and `suspended`.
- **Hospital Safety Policies (`policies`)**: Configure facility name, `strictBlockContraindicated` (hard-block contraindicated prescriptions), `requirePharmacistReview` (dual verification gate), and `sessionTimeoutMinutes` (inactivity lock interval).
- **Immutable Audit Logs (`audit`)**: Full chronological governance and security trail.

### Backend API Endpoints (`server.ts`)

| Method & Path | Purpose | Key Parameters / Payload |
| --- | --- | --- |
| `GET /api/health` | Service & container health check | Returns `{ ok, service, model, aiConfigured }` |
| `GET /api/drugs/stats` | Loaded Egyptian registry coverage metrics | Returns total drugs, Arabic/active/uses counts, curated count |
| `GET /api/drugs/search` | Bilingual full-registry search | `?q=<query>&limit=1..60&offset=<n>` |
| `GET /api/drugs/fda-info` | Cached OpenFDA monograph proxy | `?ingredient=<active_ingredient>` (allowlisted to `api.fda.gov`) |
| `GET /api/drugs/:id` | Single registry record lookup | Positive integer `:id` |
| `POST /api/clinical/ai-assist` | Server-side Gemini 4 clinical synthesis | `{ lang, patientSummary, diagnoses, labs, activeMedications, diagnosticFiles }` (8 MB JSON limit) |

---

## Built-in Datasets, Sample Cases & Supported Inputs

### Pharmacological & Clinical Datasets

| Dataset / File | Size / Count | Contents & Verified Coverage | Source / Status |
| --- | --- | --- | --- |
| `data/eg_drugs.json.gz` | **27,617** products (`1.9 MB` gzipped) | `27,612` Arabic names · `24,689` active ingredients · `8,237` Arabic indications · prices (EGP), manufacturers, barcodes, dosage descriptions | Bundled from [`mahmoudfalous/eg-drugs`](https://github.com/mahmoudfalous/eg-drugs) (CC BY 4.0) |
| `src/clinical/drugFormularyData.ts` (`DRUG_FORMULARY`) | **119** curated drugs (**76** drug classes) | `119` with visual box appearance & Arabic absorption guidance · `119` with `minSpacingHours` · `107` with allergy classes · `99` with contraindicated conditions · `41` with `renalCautionEgfr` thresholds | Built-in TypeScript clinical formulary |
| `src/clinical/pharmacology.ts` (`INTERACTION_RULES`) | **43** interaction rules | Severity breakdown: **10** `contraindicated`, **23** `major`, **10** `moderate`; **9** rules enforce `minSeparationMinutes` chelation windows | Built-in deterministic rule engine |
| `src/clinical/pharmacology.ts` (`LAB_CATALOG_SECTIONS`) | **19** lab & imaging items (**5** sections) | Hematology & Coagulation (`4`), Renal & Electrolytes (`4`), Metabolic/Endocrine/Vitamins (`4`), Cardiac & Hepatic (`3`), Medical Imaging & Radiology (`4`) | Built-in ordering catalog |
| External OpenFDA API (`/api/drugs/fda-info`) | Live, cached (max **200** entries) | Generic/brand names, indications, boxed warnings/cautions, drug interactions, adverse reactions | Live fetch from `https://api.fda.gov/drug/label.json` |

### Built-in Synthetic Sample Cases (`src/clinical/seedData.ts`)

| Patient ID / Name | MRN & Governorate | Allergies | Key Conditions | Seeded Meds & Labs | Designed Safety Scenario |
| --- | --- | --- | --- | --- | --- |
| `pat_thorne` — **Tarek El-Masry** | `EGY-MRN-884219` · Cairo | Penicillin | Atrial Fibrillation, Hypertension, Hypothyroidism | **4** Rx (Warfarin, Lisinopril, Levothyroxine, Calcium Carbonate) · **3** labs (`INR 2.4`, `eGFR 74`, `K+ 4.3`) · **2** diagnostic files | Warfarin + NSAID hemorrhage block; Penicillin allergy (`Hibiotic`/`Amoxicillin`); Levothyroxine–Calcium **4h** separation; UHIA EHR sync discovers Amlodipine |
| `pat_rivera` — **Nadia Mansour** | `EGY-MRN-559104` · Alexandria | Sulfa Drugs | Stage 3b CKD, Type 2 Diabetes, Hypertension | **2** Rx (Losartan, Metformin) · **2** labs (`eGFR 34`, `K+ 4.9`) · **1** pending order (`HBA1C`) | Renal dosing caution (`eGFR 34` near Metformin `<30` threshold); HL7 EHR sync discovers Spironolactone (hyperkalemia overlap with Losartan) |
| `pat_brooks` — **Mahmoud El-Gendy** | `EGY-MRN-310772` · Giza | Aspirin | Coronary Stent Post-Op, GI Bleed History, Hyperlipidemia | **2** Rx (Clopidogrel, Simvastatin) · **1** lab (`HGB 13.4`) · **1** echo scan file | Post-PCI GI bleed risk; FHIR EHR sync discovers Omeprazole (**CYP2C19** conflict with Clopidogrel, recommending Pantoprazole) |

Additional seeded records in `src/clinical/seedData.ts`: **5** doctors (`DOCTORS_DIRECTORY`), **4** hospital staff (`INITIAL_STAFF_MEMBERS`), **4** diagnoses (`INITIAL_DIAGNOSES`), **3** appointments (`INITIAL_APPOINTMENTS`), **3** recovery milestones (`INITIAL_MILESTONES`), **2** care messages (`INITIAL_MESSAGES`), **3** audit log entries (`INITIAL_AUDIT_LOGS`), **1** hospital policy (`INITIAL_HOSPITAL_POLICY`).

### Cloud Firestore Schema (`firebase-blueprint.json`)
13 workspace-isolated collections protected by `firestore.rules`: `users`, `patients`, `prescriptions`, `labResults`, `diagnoses`, `labOrders`, `diagnosticFiles`, `appointments`, `messages`, `milestones`, `staffMembers`, `hospitalPolicies`, and `auditLogs`.

### Supported Inputs & Exports
- **Drug search inputs**: English brand/generic names, Arabic brand names (with Alef/Teh-Marbuta/Yeh/diacritic normalization), active ingredients, dosage strengths (`1 gm` / `1gm`), manufacturers, barcodes, and curated box colors/markings.
- **Clinical file uploads (Doctor Portal)**: `image/*` and `.pdf` (up to `8 MB` Express JSON payload limit when forwarding inline base64 images `png`, `jpeg`, `jpg`, `webp` to Gemini).
- **Medicine box photo input (Patient Portal)**: `image/*` local client-side visual comparison preview.
- **Exports (Doctor Portal — `CaseReportModal.tsx`)**: Print / Save PDF (`window.print()`), plain-text report download (`.txt`), and Clipboard summary copy.

---

## Technology Stack

| Layer | Technologies & Versions (verified from `package.json`, `Dockerfile`, `index.html`) |
| --- | --- |
| **Frontend** | React `19.0.1`, TypeScript `7.0.2`, Vite `8.3.0` (`@vitejs/plugin-react` `6.1.1`, Rolldown `manualChunks` + `React.lazy` portal splitting), Tailwind CSS `4.3.3` (`@tailwindcss/vite`), `lucide-react` `0.546.0`, `motion` `12.23.24` |
| **Typography & Theme** | Google Fonts: `Cinzel`, `DM Sans`, `Amiri`, `IBM Plex Sans Arabic`, `JetBrains Mono`, `Plus Jakarta Sans` |
| **Backend & API** | Node.js `22` ESM (`node:22-alpine` in Docker), Express `4.21.2`, `tsx` `4.21.0` (dev runner), `dotenv` `17.2.3`, `node:zlib` (in-memory gzip dataset prewarm) |
| **AI & External Data** | `@google/genai` `3.7.0` using model `gemini-4-hydrogen` (`ThinkingLevel.MEDIUM`, `Type` structured JSON schema, multimodal `inlineData`), OpenFDA Drug Labeling REST API (`api.fda.gov`), bundled `eg_drugs.json.gz` |
| **Persistence & Auth** | Firebase `13.4.0` (Firebase Auth with Google popup sign-in + Cloud Firestore with `experimentalAutoDetectLongPolling: true`), local offline-resilient clinical sandbox fallback |
| **Testing & Linting** | Node built-in test runner (`node:test` via `tsx --test`), TypeScript compiler check (`tsc --noEmit`), ESLint `10.16.0` with `@firebase/eslint-plugin-security-rules` `0.0.2` (`eslint.config.mjs`) |
| **Containerization & CI/CD** | Multi-stage `Dockerfile` (non-root `node` user, `/api/health` `HEALTHCHECK`) and `docker-compose.yml`. **No `.github/` CI/CD workflow files are currently present in the repository.** |

---

## Quick Start & Verification

### Prerequisites
- **Node.js 22+** (matching `Dockerfile` `node:22-alpine` and native `node server.ts` execution) and **npm** (or Docker + Docker Compose for containerized deployment).
- Optional: a **Gemini API key** (`GEMINI_API_KEY`) to enable live `POST /api/clinical/ai-assist` responses. Drug search, OpenFDA lookups, safety rules, and sandbox clinical workflows run without an API key.

### 1. Install Dependencies & Configure Environment
```bash
npm install
cp .env.example .env
```
Environment variables defined in `.env.example`:
- `GEMINI_API_KEY` — Server-side API key for `@google/genai` (`gemini-4-hydrogen`). Leave unset if running without live AI synthesis.
- `APP_URL` — Public host URL (defaults to `http://localhost:3000` in `docker-compose.yml`).
- `PORT` — Optional server port override (defaults to `3000` in `server.ts`).

### 2. Run Full-Stack Development Server (Port 3000)
```bash
npm run dev
```
Runs `tsx server.ts`, prewarms `data/eg_drugs.json.gz` into memory, mounts `/api/*` routes, and attaches Vite middleware in dev mode.

### 3. Type Check, Test, Lint Rules & Production Build
Verified scripts from `package.json` and `eslint.config.mjs`:
```bash
# TypeScript static type check
npm run lint

# Run all 21 unit & Firestore rules tests (node:test via tsx)
npm test

# Lint Firestore security rules using @firebase/eslint-plugin-security-rules
npx eslint firestore.rules

# Build production client bundle into dist/
npm run build

# Run production server (serves dist/ + /api/* on port 3000)
npm start

# Preview static Vite build only (without Express /api/* backend)
npm run preview

# Clean build artifacts (dist/ and server.js)
npm run clean
```

### 4. Verify Live API Endpoints
```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/drugs/stats
curl "http://localhost:3000/api/drugs/search?q=Hibiotic%201gm&limit=5"
curl "http://localhost:3000/api/drugs/fda-info?ingredient=diclofenac"
```

### 5. Run with Docker / Docker Compose
```bash
# Using Docker Compose
GEMINI_API_KEY="your_api_key_here" docker compose up --build -d

# Or using Docker CLI directly
docker build -t seneb-clinical-portal .
docker run -d \
  --name seneb-clinical-portal \
  -p 3000:3000 \
  -e GEMINI_API_KEY="your_api_key_here" \
  seneb-clinical-portal
```

---

## Repository Structure

```text
.
├── .dockerignore
├── .env.example                    # Environment variable template (no secrets)
├── .gitignore
├── Dockerfile                      # Multi-stage node:22-alpine production build
├── docker-compose.yml              # Container orchestration & /api/health check
├── eslint.config.mjs               # Flat ESLint config for Firestore security rules
├── firebase-applet-config.json     # Firebase client configuration
├── firebase-blueprint.json         # JSON schema blueprint for 13 Firestore collections
├── firestore.rules                 # Default-deny, role/owner-isolated security rules
├── firestore.rules.test.ts         # 4 unit tests enforcing security rules invariants
├── index.html                      # Entry HTML, SEO/OG tags, fonts, theme pre-script
├── metadata.json                   # App name, description, and capability manifest
├── package.json                    # Dependencies and npm scripts
├── security_spec.md                # Security invariants & 12 denied payload scenarios
├── server.ts                       # Express backend, /api/drugs/*, /api/clinical/ai-assist, Vite/dist
├── tsconfig.json                   # TypeScript configuration (noEmit bundler mode)
├── vite.config.ts                  # Vite 8 + Tailwind v4 + manual chunk splitting + asset copy plugin
├── data/
│   └── eg_drugs.json.gz            # 27,617 compressed Egyptian drug registry records
├── server/
│   ├── egyptDrugCatalog.ts         # Gzip loader, Arabic normalizer, search index, OpenFDA proxy
│   └── egyptDrugCatalog.test.ts    # 2 unit tests for catalog loading & bilingual search
└── src/
    ├── main.tsx                    # React 19 entry point
    ├── index.css                   # Tailwind CSS v4 import & global theme rules
    ├── App.tsx                     # Fixed shell, theme/lang/role controls, lazy portals, lock timer
    ├── assets/
    │   └── images/                 # Local physician and patient avatar portraits
    ├── clinical/
    │   ├── drugFormularyData.ts    # 119 curated hospital medications with box & Arabic metadata
    │   ├── i18n.ts                 # EN/AR UI strings and localized drug/class helpers
    │   ├── pharmacology.ts         # Safety guard, synonym mapper, 43 rules, lab catalog, schedule checker
    │   ├── pharmacology.test.ts    # 15 unit tests covering interactions, renal/allergy, timing & mapping
    │   ├── seedData.ts             # Synthetic demo patients, Rx, labs, diagnoses, staff, policies, EHR sync
    │   ├── types.ts                # Shared TypeScript clinical & registry interfaces
    │   ├── useClinicalStore.ts     # React state + Firestore/sandbox sync & audit logging store
    │   └── useEgyptDrugSearch.ts   # Debounced (180 ms) AbortController hook & OpenFDA fetcher
    ├── components/
    │   ├── AdminPortal.tsx         # Governance overview, staff CRUD, hospital policy & audit logs
    │   ├── CaseProgressionPanel.tsx # Recovery milestones and patient check-in progress panel
    │   ├── CaseReportModal.tsx     # Bilingual printable / .txt / clipboard case report modal
    │   ├── DoctorPortal.tsx        # EHR overview, labs/imaging, Gemini 4 copilot, Rx, schedule, chat, audit
    │   ├── EgyptianMotifs.tsx      # EgyptianFrieze, AnkhSanctuarySeal & LotusDivider SVG motifs
    │   ├── ErrorBoundary.tsx       # React error boundary fallback
    │   ├── HipaaLockOverlay.tsx    # Session inactivity & manual privacy lock screen
    │   ├── PatientPortal.tsx       # Dose schedule rescheduler, box lookup, self-meds, booking, messages
    │   └── PharmacistPortal.tsx    # Dual-verification queue, EHR reconciliation & audit logs
    └── firebase/
        ├── client.ts               # Firebase init, Google Sign-In & offline-resilient reachability probe
        └── firestoreErrors.ts      # Structured Firestore error formatting helper
```

---

## Methodology & Technical/Scientific Choices

### 1. Bilingual Egyptian Drug Registry & Normalization (`server/egyptDrugCatalog.ts`)
- **Dataset Packaging**: Because the Egyptian Drug Authority (EDA) provides a web lookup portal rather than an open bulk REST API, Seneb bundles the gzipped CC BY 4.0 `eg-drugs` dataset (`1.9 MB`, `27,617` records) inside `data/eg_drugs.json.gz` and decompresses/indexes it once in memory on server boot via `zlib.gunzipSync()`. This guarantees full offline/Docker portability and eliminates external rate limits.
- **Arabic & Dosage Normalization (`normalizeCatalogText`)**: Strips Arabic diacritics (`U+064B–U+065F`, `U+0670`), folds Alef variants (`أ|إ|آ → ا`), Teh Marbuta (`ة → ه`), and Alef Maksura (`ى → ي`), and collapses whitespace between numeric strengths and units (`1 gm → 1gm`, `500 mg → 500mg`).
- **Ranked Multi-Token Search (`searchEgyptDrugCatalog`)**: Queries are truncated to 100 chars and up to 6 whitespace-delimited tokens; all tokens must match across normalized English name, Arabic name, active ingredient, manufacturer, description, or barcode. Prefix hits on English/Arabic trade names score `100`, substring name hits `70`, active-ingredient hits `50`, description hits `25`, plus `+5` when an active ingredient is recorded; ties break by shorter brand name. Results are bounded to `1–60` items per call.

### 2. Active-Ingredient Mapping & Deterministic Safety Guard (`src/clinical/pharmacology.ts`)
- **Registry-to-Formulary Resolution (`resolveCatalogDrugToSafetyDefinition`)**: Splits multi-ingredient strings on `[+,/;]+`, maps commercial salt/synonym names (e.g., `paracetamol → acetaminophen`, `diclofenac` / `Catafast`, `amoxicillin + clavulanic acid` / `Hibiotic 1 gm`) via `INGREDIENT_SYNONYM_MAP` and direct generic matching, parses dosage strengths (`gm`/`g`, `mcg`/`ug`, `mg`, `IU`), attaches extra regex-based class tags (`NSAID`, `Penicillin`/`Beta-Lactam`, `Sulfa Drugs`), and keeps each registry product's own `EAN` / `EDA-<id>` box markings.
- **Rule Evaluation (`evaluatePrescriptionSafety`)**: Deterministically checks (1) exact duplicate therapy, (2) same-class overlap, (3) **43** interaction rules spanning `contraindicated` (10), `major` (23), and `moderate` (10) pairs (including multi-ingredient combination products), (4) documented patient allergies, (5) contraindicated conditions, and (6) renal `eGFR` / lab threshold flags.
- **Circular 24-Hour Dose-Spacing Algorithm (`evaluateScheduleMove`)**: Uses `circularMinuteDistance(a, b) = min(|a - b|, 1440 - |a - b|)` to catch midnight-wrapping interval violations for multi-daily prescriptions, 24-hour maximum daily dose ceilings, and **9** `minSeparationMinutes` absorption/chelation windows (e.g., Levothyroxine–Calcium, Levothyroxine–Iron, Ciprofloxacin/Levofloxacin–Calcium, Doxycycline–Calcium/Iron, Methyldopa–Iron).

### 3. On-Demand OpenFDA Proxy & Server-Side AI Synthesis (`server.ts`)
- **OpenFDA Proxy (`fetchOpenFdaMonograph`)**: Validates input length (`≤ 80` chars) and character allowlist (`^[A-Za-z0-9\s\-+/(),.%]+$`), strips common salt/strength tokens, maps `paracetamol → acetaminophen`, targets only the hardcoded `https://api.fda.gov/drug/label.json` origin with a `4.5 s` `AbortSignal.timeout`, truncates clinical snippets to `520` chars, and caches up to `200` entries in memory.
- **Gemini 4 Clinical Copilot (`/api/clinical/ai-assist`)**: Keeps `GEMINI_API_KEY` exclusively server-side, caps input array sizes (`20` diagnoses, `25` labs, `30` meds, `8` diagnostic files), validates base64 `data:image/(png|jpeg|jpg|webp)` payloads before attaching as `inlineData`, enforces structured JSON output via `responseSchema`, uses `ThinkingLevel.MEDIUM`, and responds in English or Arabic matching the active UI language.

### 4. Zero-Trust Firestore Rules & Offline-Resilient Fallback (`firestore.rules`, `src/firebase/client.ts`)
- Every clinical collection requires authenticated, email-verified writes scoped strictly to `workspaceOwnerUid == request.auth.uid`, bounded strings/arrays, regex-validated document IDs (`^[a-zA-Z0-9_\-]+$`), server `request.time` timestamps, and a global default-deny fallback.
- `auditLogs`, `messages`, `labResults`, and `diagnosticFiles` are strictly append-only (`update, delete` denied).
- On boot, `testFirestoreConnection()` performs a `5 s` reachability probe with `experimentalAutoDetectLongPolling: true`; when offline or unauthenticated in sandbox mode, idle background sockets are paused to avoid spurious offline-mode errors while preserving full local sandbox interactivity.

### 5. Evaluation & Automated Verification Scope
The repository includes **21 automated unit/invariant tests** executed via `npm test` (`tsx --test`):
- `src/clinical/pharmacology.test.ts` (**15 tests**): exact duplicate blocking, same-class overlap, Warfarin+NSAID & Penicillin allergy contraindications, renal eGFR `< 30` Metformin check, chelation separation (`Levothyroxine + Calcium`, `Iron + Levothyroxine`), BID spacing violation, bilingual/box-appearance search, multi-token search, duplicate lab-order prevention, patient-reported NSAID+Rivaroxaban alert, formulary integrity (`≥ 80` drugs, Arabic coverage), newly added interaction pairs, and full Egyptian registry mapping (`Catafast`, `Hibiotic 1gm`, `1 2 3` syrup).
- `server/egyptDrugCatalog.test.ts` (**2 tests**): verifies `≥ 27,000` loaded products with bilingual coverage and English/Arabic normalization searches.
- `firestore.rules.test.ts` (**4 tests**): verifies `rules_version = '2'` default-deny net, 1:1 blueprint-to-rules collection coverage, append-only immutability on audit/message/lab/file collections, and email-verification / no-blanket-list enforcement.

No clinical diagnostic accuracy benchmark (e.g., AUROC, F1, sensitivity/specificity against a labeled cohort) has been performed on the Gemini 4 copilot prompt pipeline.

---

## Verified Academic, Official & Technical References

1. Mohamed, M. (*mahmoudfalous*). **Egyptian Drug Database (`eg-drugs`)** — Open-source Egyptian pharmaceutical dataset (CC BY 4.0). GitHub: <https://github.com/mahmoudfalous/eg-drugs>
2. **Egyptian Drug Authority (EDA)** — Official regulatory portal for pharmaceutical registration and market nomenclature in Egypt. <https://www.edaegypt.gov.eg/>
3. **U.S. Food and Drug Administration (FDA)** — *openFDA Drug Labeling API (`api.fda.gov/drug/label.json`)*. <https://open.fda.gov/apis/drug/label/>
4. **World Health Organization (WHO)** — *Model List of Essential Medicines (23rd List, 2023)*. <https://www.who.int/publications/i/item/WHO-MHP-HPS-EML-2023.02>
5. **WHO Collaborating Centre for Drug Statistics Methodology** — *ATC/DDD Index*. <https://atcddd.fhi.no/atc_ddd_index/>
6. **World Health Organization (WHO)** — *International Statistical Classification of Diseases and Related Health Problems, 10th Revision (ICD-10)*. <https://icd.who.int/browse10/2019/en>
7. **Kidney Disease: Improving Global Outcomes (KDIGO) CKD Work Group** (2024). *KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease*. *Kidney International*, 105(4S). <https://kdigo.org/guidelines/ckd-evaluation-and-management/>
8. **Preston, C. L. (Ed.)** — *Stockley's Drug Interactions*. Pharmaceutical Press (evidence base for CYP450, P-gp, QTc, and cation-chelation drug interactions). <https://www.medicinescomplete.com/>
9. **Arab Republic of Egypt** (2020). *Personal Data Protection Law — Law No. 151 of 2020* (قانون حماية البيانات الشخصية رقم 151 لسنة 2020).
10. **General Authority for Healthcare Accreditation and Regulation (GAHAR)** — *Egypt National Hospital Accreditation Standards*. <https://www.gahar.gov.eg/>
11. **HL7 International** — *HL7 FHIR Release 4 (R4) Specification*. <https://hl7.org/fhir/R4/>
12. **U.S. Department of Health and Human Services (HHS)** — *HIPAA Security Rule — Technical Safeguards, 45 CFR §164.312*. <https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C/section-164.312>
13. **Google** — *Gemini API & `@google/genai` SDK Documentation*. <https://ai.google.dev/gemini-api/docs>
14. **Google Firebase** — *Cloud Firestore Security Rules Documentation*. <https://firebase.google.com/docs/firestore/security/get-started>

---

## Citation & License

- **Project License**: No `LICENSE` file is currently present in this repository. All rights remain reserved by the repository owner unless a license file is added.
- **Third-Party Dataset Attribution**: The bundled Egyptian drug registry file (`data/eg_drugs.json.gz`) is derived from [`mahmoudfalous/eg-drugs`](https://github.com/mahmoudfalous/eg-drugs) by Mahmoud Mohamed, licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Runtime clinical monographs are fetched on demand from the public **U.S. FDA openFDA Drug Labeling API**.
- **Citation**: No `CITATION.cff` file is currently present in this repository. If referencing this software prototype in academic or technical documentation, use the template below and replace `<repository-url>` with your published fork/repository URL:

```bibtex
@software{seneb_clinical_portal,
  title   = {Seneb: Bilingual Egypt Hospital Medication Safety & EHR Portal},
  version = {1.0.0},
  year    = {2026},
  url     = {<repository-url>},
  note    = {Clinical decision-support and medication safety software prototype integrating the CC BY 4.0 eg-drugs dataset and OpenFDA Drug Labeling API.}
}
```
