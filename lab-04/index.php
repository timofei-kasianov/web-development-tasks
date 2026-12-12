<?php
declare(strict_types=1);

function h(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function readStudents(string $path): array {
    $expected = ['Прізвище', 'Математика', 'Інформатика',
        'Англійська', 'Фізика', 'Програмування'];
    if (!is_file($path) || !is_readable($path)) {
        throw new RuntimeException('CSV-файл недоступний.');
    }
    $file = @fopen($path, 'rb');
    if ($file === false) {
        throw new RuntimeException('Не вдалося відкрити CSV-файл.');
    }
    try {
        $header = fgetcsv($file, 0, ';', '"', '');
        if ($header === false || $header === [null]) {
            throw new RuntimeException('CSV-файл порожній.');
        }
        $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', $header[0]);
        if ($header !== $expected) {
            throw new RuntimeException('Некоректні заголовки CSV-файлу.');
        }
        $rows = [];
        $line = 1;
        while (($row = fgetcsv($file, 0, ';', '"', '')) !== false) {
            $line++;
            if ($row === [null]) continue;
            if (count($row) !== count($header) || trim($row[0]) === '') {
                throw new RuntimeException("Некоректний запис №$line.");
            }
            $grades = array_slice($row, 1);
            foreach ($grades as $grade) {
                if (!in_array($grade, ['2', '3', '4', '5'], true)) {
                    throw new RuntimeException("Некоректна оцінка у записі №$line.");
                }
            }
            $rows[] = [trim($row[0]), array_map('intval', $grades)];
        }
        return [$header, $rows];
    } finally {
        fclose($file);
    }
}

$error = null;
$rows = [];
$total = $failed = 0;
try {
    [$header, $rows] = readStudents(__DIR__ . '/students.csv');
    foreach ($rows as [$name, $grades]) {
        $total += array_sum($grades);
        if (in_array(2, $grades, true)) $failed++;
    }
} catch (RuntimeException $e) {
    $error = $e->getMessage();
    http_response_code(500);
}
$count = count($rows);
$average = $count ? number_format($total / ($count * 5), 2, ',', '') : '—';
?>
<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Електронна відомість успішності</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
<header>
  <p>НАВЧАЛЬНИЙ ПОРТАЛ · PHP / CSV</p>
  <h1>Електронна відомість успішності</h1>
  <p>Лабораторна робота №4 · Варіант №5</p>
</header>
<main>
  <section class="panel" aria-labelledby="title">
    <h2 id="title">Оцінки студентів</h2>
    <p>Джерело: <code>students.csv</code>. Дані зчитуються на сервері
      під час кожного запиту. Прізвища умовні.</p>
    <?php if ($error !== null): ?>
      <p class="error" role="alert"><?= h($error) ?></p>
    <?php else: ?>
      <dl class="stats">
        <div><dt>Студентів</dt><dd><?= $count ?></dd></div>
        <div><dt>Середній бал</dt><dd><?= h($average) ?></dd></div>
        <div><dt>Неуспішних</dt><dd><?= $failed ?></dd></div>
      </dl>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Відомість">
        <table>
          <caption>Відомість за п’ятьма дисциплінами</caption>
          <thead><tr>
            <?php foreach ($header as $column): ?>
              <th scope="col"><?= h($column) ?></th>
            <?php endforeach; ?>
            <th scope="col">Середній бал</th>
          </tr></thead>
          <tbody>
            <?php foreach ($rows as [$name, $grades]): ?>
              <tr><th scope="row"><?= h($name) ?></th>
                <?php foreach ($grades as $grade): ?>
                  <td class="<?= $grade === 2 ? 'low' : '' ?>"><?= $grade ?></td>
                <?php endforeach; ?>
                <td><?= number_format(array_sum($grades) / 5, 2, ',', '') ?></td>
              </tr>
            <?php endforeach; ?>
            <?php if ($count === 0): ?>
              <tr><td colspan="7">Записів поки немає.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
      <p class="note">Оцінки від 2 до 5. Неуспішний студент має хоча б одну 2.</p>
    <?php endif; ?>
  </section>
  <section class="panel">
    <h2>Як оновити відомість</h2>
    <p>Відредагуйте CSV-файл у кодуванні UTF-8, збережіть зміни та
      оновіть сторінку. Роздільник полів — крапка з комою.</p>
    <a class="button" href="index.php">Оновити відомість</a>
  </section>
</main>
<footer>Касьянов Тимофій Володимирович · КІУКІ-24-1</footer>
</body>
</html>
