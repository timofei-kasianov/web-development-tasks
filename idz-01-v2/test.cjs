const assert = require('node:assert/strict');
const { transform, mod, ALPHABETS } = require('./script.js');
assert.equal(transform('ABC xyz', 3), 'DEF abc');
assert.equal(transform('АБВГҐ', 3), 'ГҐДЕЄ');
assert.equal(transform('Яя Zz', 1), 'Аа Aa');
assert.equal(transform('Аа Aa', -1), 'Яя Zz');
assert.equal(transform('123 !🙂', 3), '123 !🙂');
assert.equal(transform('abc', 26), 'abc');
assert.equal(transform('Привіт', 33), 'Привіт');
assert.equal(transform('text', 0), 'text');
assert.equal(mod(-1, 33), 32);
assert.deepEqual(ALPHABETS.map(a => a.length), [26, 26, 33, 33]);
for (const key of [-9007199254740991, -100, -3, 0, 3, 100, 9007199254740991]) {
  const sample = 'Привіт, World! Ґанок, 2026. 🙂';
  assert.equal(transform(transform(sample, key), key, true), sample);
}
for (const n of [NaN, Infinity, 1.5, 9007199254740992]) {
  assert.throws(() => transform('abc', n), RangeError);
}
console.log('OK: Latin, Ukrainian, case, wrap-around, nonletters, large/negative keys, inverse, invalid keys.');
