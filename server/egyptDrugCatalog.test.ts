import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEgyptCatalogStats,
  normalizeCatalogText,
  searchEgyptDrugCatalog,
} from './egyptDrugCatalog';

test('loads full Egyptian drug registry (>= 27,000 products) with bilingual coverage', () => {
  const stats = getEgyptCatalogStats();
  assert.ok(stats.totalDrugs >= 27000, `Expected >= 27,000 drugs, got ${stats.totalDrugs}`);
  assert.ok(stats.withArabicCount >= 27000);
  assert.ok(stats.withActiveCount >= 24000);
});

test('searches Egyptian market brands in English and Arabic including Alef/Teh-Marbuta normalization', () => {
  const congestalEn = searchEgyptDrugCatalog('Congestal', 15, 0);
  assert.ok(congestalEn.total >= 1);
  assert.ok(
    congestalEn.items.some((d) => d.name.toLowerCase().includes('congestal'))
  );

  const antinalEn = searchEgyptDrugCatalog('Antinal', 15, 0);
  assert.ok(antinalEn.total >= 1);
  assert.ok(
    antinalEn.items.some((d) => d.active.toLowerCase().includes('nifuroxazide'))
  );

  const hibiotic = searchEgyptDrugCatalog('Hibiotic 1gm', 15, 0);
  assert.ok(hibiotic.total >= 1);
  assert.ok(
    hibiotic.items.some((d) => d.active.toLowerCase().includes('amoxicillin'))
  );

  assert.equal(normalizeCatalogText('أدوية كبدية'), 'ادويه كبديه');
});
