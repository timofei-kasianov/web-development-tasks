'use strict';
const assert = require('node:assert/strict');
const { calculate, parseMoney, parseDate } = require('./script.js');
let count = 0;
function check(balance, date, tariff, day, due, covered, remaining) {
  const r = calculate(balance, date, tariff, day);
  assert.equal(r.due, due); assert.equal(r.covered, covered);
  assert.equal(r.remaining, remaining);
  assert.equal(r.shortfall, tariff - remaining);
  assert.equal(r.topup, tariff); count++;
}
check(65500, '2025-10-23', 30000, 1, '2026-01-01', 2, 5500);
check(0, '2026-12-12', 30000, 'last', '2026-12-31', 0, 0);
check(30000, '2026-12-31', 30000, 'last', '2027-01-31', 1, 0);
check(29999, '2026-12-31', 30000, 'last', '2026-12-31', 0, 29999);
check(60000, '2024-01-30', 30000, 31, '2024-03-31', 2, 0);
check(30000, '2023-01-31', 30000, 31, '2023-02-28', 1, 0);
check(30000, '2024-01-31', 30000, 31, '2024-02-29', 1, 0);
check(30000, '2100-01-31', 30000, 31, '2100-02-28', 1, 0);
check(0, '2026-05-16', 100, 15, '2026-06-15', 0, 0);
check(31, '2026-01-01', 10, 1, '2026-04-01', 3, 1);
assert.equal(parseMoney('12,03'), 1203); count++;
assert.equal(parseMoney('0.1'), 10); count++;
for (const x of ['-1', '1.001', 'abc', '1e3', '', '1000000000']) {
  assert.throws(() => parseMoney(x)); count++;
}
for (const x of ['2025-02-29', '2026-13-01', '2026-04-31']) {
  assert.throws(() => parseDate(x)); count++;
}
assert.throws(() => calculate(0, '2026-01-01', 0, 1)); count++;
assert.throws(() => calculate(0, '2026-01-01', 1, 32)); count++;
assert.throws(() => calculate(1, '9999-12-31', 1, 31)); count++;
const long = calculate(3000, '2026-01-01', 100, 1);
assert.equal(long.rows.length, 13); assert.equal(long.omitted, 18); count++;
// Незалежна перевірка: послідовний пошук днів списання через UTC Date.
for (const year of [2023, 2024, 2025, 2026, 2100]) {
  for (let month = 0; month < 12; month++) {
    for (const day of [1, 15, 28, 29, 30, 31, 'last']) {
      for (const balance of [0, 99, 100, 250, 1000]) {
        const current = new Date(Date.UTC(year, month, 15));
        const iso = current.toISOString().slice(0, 10);
        let left = balance;
        const cursor = new Date(current);
        for (;;) {
          const last = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)).getUTCDate();
          if (cursor.getUTCDate() === (day === 'last' ? last : Math.min(day, last))) {
            if (left < 100) break;
            left -= 100;
          }
          cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
        check(balance, iso, 100, day, cursor.toISOString().slice(0, 10),
          Math.floor(balance / 100), left);
      }
    }
  }
}
console.log(`${count} перевірок пройдено успішно.`);
