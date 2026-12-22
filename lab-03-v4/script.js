"use strict";

const form = document.getElementById("generator-form");
const intervalInput = document.getElementById("interval");
const startButton = document.getElementById("start");
const stopButton = document.getElementById("stop");
const clearButton = document.getElementById("clear");
const results = document.getElementById("results");
const dataBody = document.getElementById("data-body");
const count = document.getElementById("count");
const status = document.getElementById("status");
const statusText = document.getElementById("status-text");

let timerId = null;
let rowNumber = 0;

// Випадкове ціле число у включному діапазоні [min, max].
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function appendRow() {
  const timestamp = new Date().toLocaleTimeString("uk-UA");
  const values = [
    ++rowNumber,
    timestamp,
    randomInt(15, 30),
    randomInt(35, 75),
    randomInt(980, 1030)
  ];

  // Формуємо новий рядок DOM, не замінюючи наявні рядки.
  const row = document.createElement("tr");
  for (const value of values) {
    const cell = document.createElement("td");
    cell.textContent = String(value);
    row.appendChild(cell);
  }
  dataBody.appendChild(row);
  count.value = String(rowNumber);
}

function setRunning(running, message) {
  intervalInput.disabled = running;
  startButton.disabled = running;
  stopButton.disabled = !running;
  status.classList.toggle("running", running);
  statusText.textContent = message;
}

function stopGeneration() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  setRunning(false, "Генерацію зупинено");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (timerId !== null) return;

  const seconds = intervalInput.valueAsNumber;
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) {
    intervalInput.reportValidity();
    return;
  }

  results.hidden = false;
  setRunning(true, `Генерація активна · кожні ${seconds} с`);
  timerId = setInterval(appendRow, seconds * 1000);
});

stopButton.addEventListener("click", stopGeneration);
clearButton.addEventListener("click", () => {
  stopGeneration();
  dataBody.replaceChildren();
  rowNumber = 0;
  count.value = "0";
  results.hidden = true;
  setRunning(false, "Очікування запуску");
});
