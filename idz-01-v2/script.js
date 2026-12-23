'use strict';

const ALPHABETS = [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'abcdefghijklmnopqrstuvwxyz',
  'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ',
  'абвгґдеєжзиіїйклмнопрстуфхцчшщьюя'
];

function mod(value, length) {
  return ((value % length) + length) % length;
}

// Кожна літера належить до свого алфавіту; регістр зберігається.
function transform(text, key, decrypt = false) {
  if (!Number.isSafeInteger(key)) {
    throw new RangeError('Ключ має бути цілим безпечним числом.');
  }
  return Array.from(text, char => {
    for (const alphabet of ALPHABETS) {
      const index = alphabet.indexOf(char);
      if (index === -1) continue;
      const shift = mod(decrypt ? -key : key, alphabet.length);
      return alphabet[mod(index + shift, alphabet.length)];
    }
    return char;
  }).join('');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { mod, transform, ALPHABETS };
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('#cipher-form');
  const source = document.querySelector('#source');
  const key = document.querySelector('#key');
  const result = document.querySelector('#result');
  const status = document.querySelector('#status');

  function showStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error', error);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const numericKey = Number(key.value);
    result.value = '';
    if (key.value.trim() === '' || !Number.isSafeInteger(numericKey)) {
      showStatus('Введіть цілий ключ від −9007199254740991 до 9007199254740991.', true);
      return;
    }
    if (source.value.trim() === '') {
      showStatus('Введіть непорожній текст.', true);
      return;
    }
    const decrypt = event.submitter?.value === 'decrypt';
    result.value = transform(source.value, numericKey, decrypt);
    showStatus(decrypt ? 'Текст розшифровано.' : 'Текст зашифровано.');
  });

  document.querySelector('#example').addEventListener('click', () => {
    source.value = 'Привіт, World! Ґанок, 2026.';
    key.value = '3';
    form.requestSubmit(form.querySelector('[value="encrypt"]'));
  });

  form.addEventListener('reset', () => {
    showStatus('Введіть текст і цілий ключ.');
  });

  form.addEventListener('input', event => {
    if (event.target === source || event.target === key) {
      result.value = '';
      showStatus('Натисніть кнопку перетворення.');
    }
  });
}
