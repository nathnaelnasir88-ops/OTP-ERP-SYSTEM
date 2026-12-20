import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readLocalStorageJSON,
  writeLocalStorageJSON,
  isValidFirestoreDocId,
  sanitizeFirestoreData
} from './safeStorage.ts';

test('readLocalStorageJSON returns fallback when JSON is corrupted', () => {
  const brokenStorage = {
    getItem: () => '{{{not-valid-json'
  };
  const result = readLocalStorageJSON('clients', [{ id: 'c1' }], undefined, brokenStorage);
  assert.deepEqual(result, [{ id: 'c1' }]);
});

test('readLocalStorageJSON returns fallback when array key holds non-array JSON', () => {
  const wrongTypeStorage = {
    getItem: () => JSON.stringify({ oops: true })
  };
  const result = readLocalStorageJSON('clients', [{ id: 'c1' }], undefined, wrongTypeStorage);
  assert.deepEqual(result, [{ id: 'c1' }]);
});

test('readLocalStorageJSON merges object defaults when partial object is stored', () => {
  const partialStorage = {
    getItem: () => JSON.stringify({ companyName: 'Custom Agency' })
  };
  const fallback = { companyName: 'OTP', currency: 'ETB' };
  const result = readLocalStorageJSON('settings', fallback, undefined, partialStorage);
  assert.deepEqual(result, { companyName: 'Custom Agency', currency: 'ETB' });
});

test('readLocalStorageJSON enforces custom validator (e.g., non-empty array)', () => {
  const emptyArrayStorage = {
    getItem: () => JSON.stringify([])
  };
  const fallback = [{ userId: 'usr-1', todayActiveMinutes: 10 }];
  const result = readLocalStorageJSON(
    'time',
    fallback,
    (v): v is typeof fallback => Array.isArray(v) && v.length > 0,
    emptyArrayStorage
  );
  assert.deepEqual(result, fallback);
});

test('writeLocalStorageJSON handles QuotaExceededError without throwing', () => {
  const fullStorage = {
    setItem: () => {
      throw new Error('QuotaExceededError');
    }
  };
  assert.equal(writeLocalStorageJSON('clients', [{ id: 'c1' }], fullStorage), false);
});

test('isValidFirestoreDocId validates rules-compatible document IDs', () => {
  assert.equal(isValidFirestoreDocId('cli-1700000000_1'), true);
  assert.equal(isValidFirestoreDocId(''), false);
  assert.equal(isValidFirestoreDocId('bad/id'), false);
  assert.equal(isValidFirestoreDocId('has space'), false);
  assert.equal(isValidFirestoreDocId(null), false);
});

test('sanitizeFirestoreData strips undefined fields and sanitizes non-finite numbers', () => {
  const payload = {
    id: 'usr-1',
    fullName: 'Dawit',
    phone: undefined,
    nested: {
      note: 'ok',
      missing: undefined,
      ratio: Number.NaN,
      items: [1, undefined, { a: 2, b: undefined }]
    }
  };
  const cleaned = sanitizeFirestoreData(payload);
  assert.deepEqual(cleaned, {
    id: 'usr-1',
    fullName: 'Dawit',
    nested: {
      note: 'ok',
      ratio: 0,
      items: [1, { a: 2 }]
    }
  });
  assert.equal('phone' in cleaned, false);
});
