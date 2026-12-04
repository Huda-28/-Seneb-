import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export interface CompactEgyptDrugRecord {
  i: number;
  n: string;
  ar: string;
  a: string;
  c: string;
  p: string;
  b: string;
  d: string;
  u: string;
}

export interface EgyptCatalogDrugDto {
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

interface IndexedEgyptDrug {
  dto: EgyptCatalogDrugDto;
  nLower: string;
  arNorm: string;
  aLower: string;
  cLower: string;
  dLower: string;
  combined: string;
}

export interface EgyptCatalogSearchResponse {
  total: number;
  totalCatalogSize: number;
  items: EgyptCatalogDrugDto[];
}

export interface EgyptCatalogStats {
  totalDrugs: number;
  withArabicCount: number;
  withActiveCount: number;
  withUsesCount: number;
  curatedSafetyCount: number;
  source: string;
}

export interface FdaMonographResult {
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

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670]/g;

export function normalizeCatalogText(input: string): string {
  return input
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/(\d+(?:\.\d+)?)\s+(mg|gm|g|mcg|ug|ml|iu)\b/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

let cachedIndex: IndexedEgyptDrug[] | null = null;
let cachedStats: EgyptCatalogStats | null = null;

function resolveDatasetPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'data', 'eg_drugs.json.gz'),
    path.resolve(import.meta.dirname, '..', 'data', 'eg_drugs.json.gz'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Egyptian drug registry file data/eg_drugs.json.gz not found.');
}

export function loadEgyptDrugCatalog(): IndexedEgyptDrug[] {
  if (cachedIndex) return cachedIndex;

  const filePath = resolveDatasetPath();
  const gzBuffer = fs.readFileSync(filePath);
  const rawJson = zlib.gunzipSync(gzBuffer).toString('utf8');
  const records = JSON.parse(rawJson) as CompactEgyptDrugRecord[];

  let withArabicCount = 0;
  let withActiveCount = 0;
  let withUsesCount = 0;

  const indexed: IndexedEgyptDrug[] = records.map((rec) => {
    const dto: EgyptCatalogDrugDto = {
      id: rec.i,
      name: rec.n,
      arabic: rec.ar,
      active: rec.a,
      company: rec.c,
      price: rec.p,
      barcode: rec.b,
      description: rec.d,
      uses: rec.u,
    };

    if (dto.arabic) withArabicCount += 1;
    if (dto.active) withActiveCount += 1;
    if (dto.uses) withUsesCount += 1;

    const nLower = normalizeCatalogText(dto.name);
    const arNorm = normalizeCatalogText(dto.arabic);
    const aLower = normalizeCatalogText(dto.active);
    const cLower = normalizeCatalogText(dto.company);
    const dLower = normalizeCatalogText(dto.description);

    return {
      dto,
      nLower,
      arNorm,
      aLower,
      cLower,
      dLower,
      combined: `${nLower} ${arNorm} ${aLower} ${cLower} ${dLower} ${dto.barcode}`,
    };
  });

  cachedIndex = indexed;
  cachedStats = {
    totalDrugs: indexed.length,
    withArabicCount,
    withActiveCount,
    withUsesCount,
    curatedSafetyCount: 119,
    source: 'Egyptian Drug Registry (eg-drugs · CC BY 4.0)',
  };

  return indexed;
}

export function getEgyptCatalogStats(): EgyptCatalogStats {
  loadEgyptDrugCatalog();
  return cachedStats!;
}

export function getEgyptCatalogDrugById(id: number): EgyptCatalogDrugDto | null {
  const catalog = loadEgyptDrugCatalog();
  const hit = catalog.find((item) => item.dto.id === id);
  return hit ? hit.dto : null;
}

export function searchEgyptDrugCatalog(
  rawQuery: string,
  limit = 30,
  offset = 0
): EgyptCatalogSearchResponse {
  const catalog = loadEgyptDrugCatalog();
  const safeLimit = Math.max(1, Math.min(60, Math.floor(limit) || 30));
  const safeOffset = Math.max(0, Math.floor(offset) || 0);
  const normalized = normalizeCatalogText((rawQuery || '').slice(0, 100));

  if (!normalized) {
    return {
      total: catalog.length,
      totalCatalogSize: catalog.length,
      items: catalog.slice(safeOffset, safeOffset + safeLimit).map((item) => item.dto),
    };
  }

  const tokens = normalized.split(' ').filter(Boolean).slice(0, 6);
  const primary = tokens[0];
  const scored: Array<{ score: number; dto: EgyptCatalogDrugDto }> = [];

  for (let idx = 0; idx < catalog.length; idx += 1) {
    const entry = catalog[idx];
    let matchesAll = true;
    for (let t = 0; t < tokens.length; t += 1) {
      if (!entry.combined.includes(tokens[t])) {
        matchesAll = false;
        break;
      }
    }
    if (!matchesAll) continue;

    let score = 10;
    if (entry.nLower.startsWith(primary) || entry.arNorm.startsWith(primary)) {
      score = 100;
    } else if (entry.nLower.includes(primary) || entry.arNorm.includes(primary)) {
      score = 70;
    } else if (entry.aLower.includes(primary)) {
      score = 50;
    } else if (entry.dLower.includes(primary)) {
      score = 25;
    }

    if (entry.dto.active) score += 5;
    scored.push({ score, dto: entry.dto });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.dto.name.length - b.dto.name.length;
  });

  return {
    total: scored.length,
    totalCatalogSize: catalog.length,
    items: scored.slice(safeOffset, safeOffset + safeLimit).map((s) => s.dto),
  };
}

const fdaMonographCache = new Map<string, FdaMonographResult>();

function truncateSnippet(values: unknown, maxLen = 520): string | undefined {
  if (!Array.isArray(values) || values.length === 0) return undefined;
  const raw = String(values[0] || '').replace(/\s+/g, ' ').trim();
  if (!raw) return undefined;
  return raw.length > maxLen ? `${raw.slice(0, maxLen).trim()}…` : raw;
}

function cleanIngredientForFda(rawIngredient: string): string {
  const firstPart = rawIngredient.split(/[+,/]/)[0] || rawIngredient;
  return firstPart
    .replace(/\b(sodium|potassium|hydrochloride|hcl|trihydrate|maleate|tartrate|besylate|fumarate|mesylate|succinate|calcium|monohydrate|anhydrous|\d+\s*(mg|mcg|g|gm|ml|%))\b/gi, ' ')
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchOpenFdaMonograph(rawIngredient: string): Promise<FdaMonographResult> {
  const sanitizedInput = String(rawIngredient || '').trim().slice(0, 80);
  if (!sanitizedInput || !/^[A-Za-z0-9\s\-+/(),.%]+$/.test(sanitizedInput)) {
    return {
      available: false,
      ingredient: sanitizedInput,
      genericNames: [],
      brandNames: [],
      source: 'OpenFDA Drug Labeling API',
    };
  }

  const cleaned = cleanIngredientForFda(sanitizedInput);
  if (cleaned.length < 2) {
    return {
      available: false,
      ingredient: sanitizedInput,
      genericNames: [],
      brandNames: [],
      source: 'OpenFDA Drug Labeling API',
    };
  }

  const cacheKey = cleaned.toLowerCase();
  const cached = fdaMonographCache.get(cacheKey);
  if (cached) return cached;

  // Normalize paracetamol -> acetaminophen for FDA query
  const fdaTerm = cacheKey === 'paracetamol' ? 'acetaminophen' : cleaned;

  try {
    const url = new URL('https://api.fda.gov/drug/label.json');
    url.searchParams.set('search', `openfda.generic_name:"${fdaTerm}"`);
    url.searchParams.set('limit', '1');

    const response = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return {
        available: false,
        ingredient: cleaned,
        genericNames: [],
        brandNames: [],
        source: 'OpenFDA Drug Labeling API',
      };
    }

    const payload = (await response.json()) as {
      results?: Array<{
        openfda?: { generic_name?: string[]; brand_name?: string[] };
        indications_and_usage?: string[];
        boxed_warning?: string[];
        warnings_and_cautions?: string[];
        warnings?: string[];
        drug_interactions?: string[];
        adverse_reactions?: string[];
      }>;
    };

    const top = payload.results?.[0];
    if (!top) {
      return {
        available: false,
        ingredient: cleaned,
        genericNames: [],
        brandNames: [],
        source: 'OpenFDA Drug Labeling API',
      };
    }

    const result: FdaMonographResult = {
      available: true,
      ingredient: cleaned,
      genericNames: (top.openfda?.generic_name || []).slice(0, 4),
      brandNames: (top.openfda?.brand_name || []).slice(0, 4),
      indications: truncateSnippet(top.indications_and_usage),
      warnings:
        truncateSnippet(top.boxed_warning) ||
        truncateSnippet(top.warnings_and_cautions) ||
        truncateSnippet(top.warnings),
      drugInteractions: truncateSnippet(top.drug_interactions),
      adverseReactions: truncateSnippet(top.adverse_reactions),
      source: 'OpenFDA Drug Labeling API (api.fda.gov)',
    };

    if (fdaMonographCache.size >= 200) {
      const oldestKey = fdaMonographCache.keys().next().value;
      if (oldestKey) fdaMonographCache.delete(oldestKey);
    }
    fdaMonographCache.set(cacheKey, result);
    return result;
  } catch {
    return {
      available: false,
      ingredient: cleaned,
      genericNames: [],
      brandNames: [],
      source: 'OpenFDA Drug Labeling API',
    };
  }
}
