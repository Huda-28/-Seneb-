# 𓋹 Seneb — Egypt Hospital Medication Safety & EHR Portal

**𓋹 Seneb** is a bilingual (**English / العربية** with full LTR/RTL layout switching) hospital medication safety, automated drug-interaction guard, Electronic Health Record (EHR) synchronization, AI radiology/lab synthesis, and patient recovery portal built for Egyptian healthcare workflows under **Egypt PDPL Law 151/2020**, **GAHAR** accreditation standards, **UHIA FHIR R4**, and **HIPAA** safeguards.

---

## Core Clinical Capabilities

### 1. Real-Time Clinical Decision Support & Full Egypt Drug Registry (**27,617 Registered Medicines · 119 Visual Safety Core · 43 Interaction Rules**)
- **Full Egyptian Pharmacy Registry (27,617 Products)**: Instant bilingual (`EN / AR`) server-indexed search across over 27,600 registered Egyptian medications with commercial Arabic/English trade names, active ingredients, manufacturers, barcodes, retail EGP prices, and Arabic indications — automatically mapped by active ingredient into Seneb's drug-interaction, allergy, renal, and duplicate therapy guard.
- **OpenFDA Clinical Labeling Integration**: On-demand lookup of FDA clinical monographs, indications, boxed warnings, and adverse reactions via `/api/drugs/fda-info`.
- **Duplicate & Same-Class Guard**: Automatically blocks or flags exact duplicate therapies and therapeutic class overlaps (e.g., dual ACEi/ARB blockade, dual loop diuretics, concurrent NSAIDs, or dual P2Y12 inhibitors — including multi-ingredient combination products).
- **Automated Drug–Drug & Timing Chelation Checks**: Evaluates 43 clinical interaction pairs (e.g., Warfarin + NSAIDs/Amiodarone/Metronidazole/Fluconazole, Clopidogrel + Omeprazole/Esomeprazole recommending Pantoprazole, Nitrates + PDE-5 inhibitors, Digoxin + Amiodarone/Clarithromycin, plus timed absorption separation for Levothyroxine, Iron, Calcium, and Fluoroquinolones).
- **Patient-Specific Lab, Renal & Allergy Safety**: Evaluates patient allergies, condition contraindications (e.g., G6PD deficiency, pregnancy, active GI bleed), and lab thresholds (`eGFR`, `Serum K+`, `INR`).
- **Smart Bilingual Formulary & Visual Box Search**: Instant lookup across curated hospital agents and visual medicine-box colors/markings (*Concor / كونكور*, *Flagyl / فلاجيل*, *Clexane / كلكسان*, *Jardiance / جارديانس*, *Panadol / بانادول*).

### 2. SOTA Server-Side AI Radiology & Lab Diagnostic Copilot
- Powered by **Google Gemini 4 (`gemini-4-hydrogen`)** via the official `@google/genai` SDK behind a zero-key-exposure Express API route (`/api/clinical/ai-assist`).
- Uses configurable reasoning (`ThinkingLevel.MEDIUM`), structured JSON output (`responseSchema`), and multimodal support (clinical text + uploaded radiology scan images) to synthesize diagnoses, labs, imaging findings, and active medications for attending physicians.

### 3. Four Role-Isolated Portals
- **Doctor Portal**: Patient EHR summary & longitudinal progression tracker, smart bilingual e-prescribing across both the 119 curated hospital core and all 27,617 Egyptian drugs, duplicate-aware departmental lab/imaging checklists, manual lab entry & AI-indexed radiology uploads, Gemini 4 clinical synthesis, appointment schedules, and one-click printable bilingual case reports.
- **Clinical Pharmacist Portal**: Verification queue to approve or hold flagged prescriptions, EHR medication reconciliation review, and audit logging.
- **Patient Portal**: Daily medication schedule with interactive dose rescheduling that warns on chelation overlaps and critical dosage spacing limits, visual medicine-box + full 27,617 Egyptian market search with food/drink absorption advice, external medication safety check, doctor booking by specialty, recovery milestones, and secure care messaging.
- **Hospital Admin Portal**: Staff credential governance, hospital safety policy controls (strict contraindicated blocking, pharmacist verification gate, PDPL/HIPAA session timeout), and immutable audit logs.

---

## Resources, Clinical References & Standards

### Pharmacological & Clinical References
- **Egyptian Drug Database (`eg-drugs` · CC BY 4.0)**: 27,617 Egyptian registered pharmaceutical products (Arabic & English trade names, active ingredients, EGP pricing, manufacturers, barcodes, and uses) by [Mahmoud Mohamed (`mahmoudfalous/eg-drugs`)](https://github.com/mahmoudfalous/eg-drugs), aligned with **Egyptian Drug Authority (EDA)** market nomenclature.
- **OpenFDA Drug Labeling API (`api.fda.gov`)**: Real-time international FDA drug labeling monographs, warnings, and adverse reaction profiles.
- **WHO Essential Medicines List (EML) & ATC Classification**: Therapeutic class normalization powering same-class duplicate detection across hospital and commercial registry agents.
- **Clinical Pharmacology & Interaction Evidence (FDA DailyMed / Lexicomp / Stockley's Drug Interactions)**: Evidence-based CYP2C9, CYP2C19, CYP3A4, P-gp, QTc-prolongation, and divalent-cation chelation separation windows (`minSeparationMinutes`).
- **KDIGO Clinical Practice Guidelines**: Renal function staging (`eGFR < 45`, `< 30`, `< 15 mL/min/1.73m²`) and electrolyte thresholds (`Serum K+ > 5.0 mEq/L`).
- **WHO ICD-10**: Standardized diagnostic coding (`I48.91`, `N18.32`, `E03.9`, `E11.9`, etc.).

### Egyptian & International Healthcare Regulatory Standards
- **Egypt PDPL (Law No. 151 of 2020)**: Personal Data Protection Law safeguards, Egyptian National ID masking, and zero-trust role boundaries.
- **GAHAR (General Authority for Healthcare Accreditation and Regulation)**: Medication management safety gates and dual physician–pharmacist verification workflows.
- **UHIA (Universal Health Insurance Authority / الهيئة العامة للتأمين الصحي الشامل) & HL7 FHIR R4**: Interoperable EHR synchronization contract for medication reconciliation.
- **HIPAA Security & Privacy Safeguards (`45 CFR §164.312`)**: Configurable idle session privacy lock overlay, PHI masking toggle, and append-only audit logs.

### State-of-the-Art (SOTA) Engineering, AI & Design Resources
- **AI & Backend Runtime**: Node.js 22 ESM, Express 4, **Google GenAI SDK (`@google/genai` v3.7+)** running **`gemini-4-hydrogen`** (`ThinkingLevel`, `Type` JSON schemas, multimodal inline image analysis).
- **Frontend Stack**: **React 19**, **TypeScript 7**, **Vite 8** (Rolldown manual chunk splitting + `React.lazy` portal splitting), **Tailwind CSS v4**, **Lucide React**, and **Motion**.
- **Cloud Database & Auth**: **Firebase 13** (Firebase Auth & Cloud Firestore with hardened role-isolated rules in `firestore.rules` and schema definition in `firebase-blueprint.json`), paired with an offline-resilient clinical sandbox.
- **Verification & Security Tooling**: Node built-in test runner (`node:test` via `tsx`), `@firebase/eslint-plugin-security-rules`, and headless Chromium browser verification (`playwright-cli`).
- **Typography & Cultural Design System**: Google Fonts (**Cinzel**, **DM Sans**, **Amiri**, **IBM Plex Sans Arabic**, **JetBrains Mono**) and an **Ancient Egyptian Medical Sanctuary** palette inspired by *Seneb* and the *Ankh (`𓋹`)* healing motif.

---

## Local Development & Verification

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure `GEMINI_API_KEY` for server-side Gemini 4 clinical synthesis (never commit `.env` secrets):
```bash
cp .env.example .env
```

### 3. Run Full-Stack Development Server (Port 3000)
```bash
npm run dev
```

### 4. Type Check, Unit Tests & Production Build
```bash
npm run lint
npm test
npm run build
npm start
```

---

## Docker Deployment (Containerized Production)

### Run with Docker Compose (Recommended)
```bash
GEMINI_API_KEY="your_api_key_here" docker compose up --build -d
```

### Build & Run with Docker CLI
```bash
docker build -t seneb-clinical-portal .
docker run -d \
  --name seneb-clinical-portal \
  -p 3000:3000 \
  -e GEMINI_API_KEY="your_api_key_here" \
  seneb-clinical-portal
```
The multi-stage `Dockerfile` builds the Vite 8 production bundle, prunes dev dependencies, serves static assets and `/api/clinical/ai-assist` via `server.ts` on port `3000` as non-root user `node`, and wires a live `/api/health` container healthcheck.

---

## Publishing & GitHub Deployment

1. Build the production bundle (`dist/`):
   ```bash
   npm run build
   ```
2. Push to your GitHub repository:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
3. Deploy the container image (`Dockerfile`) or full-stack Node/Express server (`npm run build && npm start`) to **Cloud Run**, **Render**, **Railway**, or **Fly.io**, and deploy Firestore rules (`firebase deploy --only firestore:rules`) when using Cloud Firestore.
