import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesSource = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes default-deny global safety net and rules_version 2', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2'/);
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('every collection in firebase-blueprint.json has a matching rules block', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const path of paths) {
    const collectionName = path.split('/')[1];
    assert.ok(
      rulesSource.includes(`match /${collectionName}/`),
      `Missing match block for collection ${collectionName}`
    );
  }
});

test('auditLogs, messages, labResults, and diagnosticFiles enforce immutable append-only rules', () => {
  assert.match(rulesSource, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesSource, /match \/messages\/\{messageId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesSource, /match \/labResults\/\{labId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesSource, /match \/diagnosticFiles\/\{fileId\}[\s\S]*allow update, delete: if false;/);
});

test('rules require email verification and reject blanket list reads', () => {
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.equal(/allow\s+list:\s*if\s*isSignedIn\(\)\s*;/.test(rulesSource), false);
});
