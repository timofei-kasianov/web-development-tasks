'use strict';

const form = document.querySelector('#student-form');
const surname = document.querySelector('#surname');
const gradeInputs = [...form.querySelectorAll('[name="grade"]')];
const students = [];
const labels = {
  excellent: 'Відмінник', good: 'Хорошист',
  average: 'Задовільно', poor: 'Неуспішний'
};
const byId = id => document.getElementById(id);

// The lowest grade determines the category (2 has priority over 3).
function classify(grades) {
  if (grades.includes(2)) return 'poor';
  if (grades.every(grade => grade === 5)) return 'excellent';
  if (grades.every(grade => grade >= 4)) return 'good';
  return 'average';
}

function appendCell(row, value) {
  const cell = document.createElement('td');
  cell.textContent = value;
  row.append(cell);
}

function render() {
  const counts = { excellent: 0, good: 0, average: 0, poor: 0 };
  const rows = byId('rows');
  const poorList = byId('poor-list');
  rows.replaceChildren();
  poorList.replaceChildren();

  students.forEach((student, index) => {
    counts[student.category]++;
    const row = document.createElement('tr');
    const values = [index + 1, student.surname, ...student.grades,
      labels[student.category]];
    values.forEach(value => appendCell(row, value));
    rows.append(row);
    if (student.category === 'poor') {
      const item = document.createElement('li');
      item.textContent = student.surname;
      poorList.append(item);
    }
  });

  Object.entries(counts).forEach(([category, count]) => {
    byId(category).textContent = count;
  });
  byId('total').textContent = students.length;
  byId('no-poor').hidden = counts.poor > 0;
  poorList.hidden = counts.poor === 0;
  byId('empty').hidden = students.length > 0;
  byId('table-wrap').hidden = students.length === 0;
  byId('clear').disabled = students.length === 0;
}

surname.addEventListener('input', () => surname.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = surname.value.trim();
  const grades = gradeInputs.map(input => input.valueAsNumber);
  if (!name) {
    surname.setCustomValidity('Введіть прізвище, а не лише пробіли.');
    surname.reportValidity();
    return;
  }
  if (grades.some(grade => !Number.isInteger(grade) || grade < 2 || grade > 5)) {
    byId('message').textContent = 'Оцінки мають бути цілими числами від 2 до 5.';
    return;
  }
  const category = classify(grades);
  students.push({ surname: name, grades, category });
  render();
  form.reset();
  byId('message').textContent = `Додано: ${name} — ${labels[category]}.`;
  surname.focus();
});

byId('random').addEventListener('click', () => {
  gradeInputs.forEach(input => {
    input.value = Math.floor(Math.random() * 4) + 2;
  });
  byId('message').textContent = 'Оцінки згенеровано. Введіть прізвище та додайте студента.';
});

byId('clear').addEventListener('click', () => {
  students.length = 0;
  form.reset();
  surname.setCustomValidity('');
  render();
  byId('message').textContent = 'Відомість очищено.';
  surname.focus();
});

render();
