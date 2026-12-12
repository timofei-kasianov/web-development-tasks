'use strict';

// Грошові суми зберігаються у цілих копійках.
function parseMoney(value) {
  const text = String(value).trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(text)) {
    throw new Error('Введіть суму від 0 до 999999999,99 грн (до двох знаків після коми).');
  }
  const [whole, fraction = ''] = text.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

function daysInMonth(year, month) {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) throw new Error('Вкажіть коректну дату.');
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 1900 || year > 9999 || month < 1 || month > 12 ||
      day < 1 || day > daysInMonth(year, month)) {
    throw new Error('Вкажіть коректну дату у межах 1900–9999 років.');
  }
  return { year, month, day };
}

function chargeDate(monthIndex, day) {
  const year = Math.floor(monthIndex / 12);
  const month = monthIndex % 12 + 1;
  if (year > 9999) throw new Error('Дата наступного платежу виходить за 9999 рік.');
  const last = daysInMonth(year, month);
  const date = day === 'last' ? last : Math.min(day, last);
  return `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
}

function calculate(balance, currentDate, tariff, day) {
  if (!Number.isSafeInteger(balance) || balance < 0 ||
      !Number.isSafeInteger(tariff) || tariff <= 0) {
    throw new Error('Баланс не може бути від’ємним, тариф має бути більшим за нуль.');
  }
  if (day !== 'last' && (!Number.isInteger(day) || day < 1 || day > 31)) {
    throw new Error('День списання має бути від 1 до 31.');
  }
  const { year, month } = parseDate(currentDate);
  let first = year * 12 + month - 1;
  if (chargeDate(first, day) < currentDate) first++;
  const covered = Math.floor(balance / tariff);
  const remaining = balance % tariff;
  const due = chargeDate(first + covered, day);
  const rows = [];
  for (let i = 0; i < Math.min(covered, 12); i++) {
    rows.push({ date: chargeDate(first + i, day), amount: tariff,
      remaining: balance - (i + 1) * tariff, paid: true });
  }
  // Не будуємо необмежено велику таблицю для великих балансів.
  rows.push({ date: due, amount: tariff, remaining, paid: false });
  return { due, covered, remaining, topup: tariff,
    shortfall: tariff - remaining, omitted: Math.max(0, covered - 12), rows };
}

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const money = value => new Intl.NumberFormat('uk-UA', {
  style: 'currency', currency: 'UAH' }).format(value / 100);
const displayDate = iso => iso.split('-').reverse().join('.');

function init() {
  const $ = id => document.getElementById(id);
  for (let i = 1; i <= 31; i++) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = `${i} число місяця`;
    $('day').append(option);
  }
  $('date').value = localToday();

  function clearResult() {
    $('result').hidden = true;
    $('empty').hidden = false;
    $('error').hidden = true;
    $('error').textContent = '';
  }
  function render(data) {
    $('due').textContent = displayDate(data.due);
    $('due-note').textContent = data.due === $('date').value
      ? 'Поповнення потрібне сьогодні.' : 'До цього списання коштів уже не вистачить.';
    $('topup').textContent = money(data.topup);
    $('covered').textContent = data.covered;
    $('remaining').textContent = money(data.remaining);
    $('shortfall').textContent = money(data.shortfall);
    const tbody = $('schedule');
    tbody.replaceChildren();
    for (const row of data.rows) {
      if (!row.paid && data.omitted) {
        const cell = tbody.insertRow().insertCell();
        cell.colSpan = 4;
        cell.textContent = `Пропущено оплачених списань: ${data.omitted}`;
      }
      const tr = tbody.insertRow();
      if (!row.paid) tr.className = 'due';
      for (const text of [displayDate(row.date), money(row.amount),
        money(row.remaining), row.paid ? 'Оплачено' : 'Потрібне поповнення']) {
        tr.insertCell().textContent = text;
      }
    }
    $('empty').hidden = true;
    $('result').hidden = false;
  }
  function run(event) {
    if (event) event.preventDefault();
    clearResult();
    try {
      const day = $('day').value;
      render(calculate(parseMoney($('balance').value), $('date').value,
        parseMoney($('tariff').value), day === 'last' ? day : Number(day)));
    } catch (error) {
      $('error').textContent = error.message;
      $('error').hidden = false;
    }
  }
  $('payment-form').addEventListener('submit', run);
  $('payment-form').addEventListener('input', clearResult);
  $('example').addEventListener('click', () => {
    $('balance').value = '655'; $('date').value = '2025-10-23';
    $('tariff').value = '300'; $('day').value = '1'; run();
  });
  $('reset-button').addEventListener('click', () => {
    $('payment-form').reset(); $('date').value = localToday(); clearResult();
  });
  run();
}

if (typeof module !== 'undefined') {
  module.exports = { parseMoney, parseDate, daysInMonth, chargeDate, calculate };
}
if (typeof document !== 'undefined') init();
