<?php
declare(strict_types=1);

const CONTENT_DIR = __DIR__ . '/../content';

function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function validSlug(string $slug): bool
{
    return preg_match('/\A[a-z0-9][a-z0-9-]{0,39}\z/', $slug) === 1;
}

function pagePath(string $slug): string
{
    if (!validSlug($slug)) {
        throw new InvalidArgumentException('Некоректна адреса сторінки.');
    }
    return CONTENT_DIR . '/' . $slug . '.txt';
}

function readPage(string $slug): array
{
    $path = pagePath($slug);
    $raw = @file_get_contents($path);
    if ($raw === false) {
        throw new RuntimeException('Не вдалося прочитати сторінку.');
    }
    [$title, $body] = array_pad(explode("\n", $raw, 2), 2, '');
    return ['slug' => $slug, 'title' => rtrim($title, "\r"), 'body' => $body];
}

function listPages(): array
{
    $pages = [];
    foreach (glob(CONTENT_DIR . '/*.txt') ?: [] as $file) {
        $slug = basename($file, '.txt');
        if (validSlug($slug)) {
            $pages[$slug] = readPage($slug);
        }
    }
    uasort($pages, fn($a, $b) => strcmp($a['title'], $b['title']));
    return $pages;
}

function savePage(string $slug, string $title, string $body, bool $create): void
{
    $path = pagePath($slug);
    if ($title === '' || strlen($title) > 240 || strpbrk($title, "\r\n") !== false) {
        throw new InvalidArgumentException('Вкажіть назву (до 240 байтів, один рядок).');
    }
    if (trim($body) === '' || strlen($body) > 50000) {
        throw new InvalidArgumentException('Вміст має бути непорожнім, до 50000 байтів.');
    }
    if ($create && file_exists($path)) {
        throw new InvalidArgumentException('Сторінка з такою адресою вже існує.');
    }
    if (!$create && !is_file($path)) {
        throw new InvalidArgumentException('Сторінку для редагування не знайдено.');
    }

    // Prepare a complete file before replacing the visible page.
    $temp = @tempnam(CONTENT_DIR, '.page-');
    if ($temp === false) {
        throw new RuntimeException('Не вдалося створити тимчасовий файл.');
    }
    try {
        if (dirname($temp) !== realpath(CONTENT_DIR)) {
            throw new RuntimeException('Каталог вмісту недоступний для запису.');
        }
        $text = $title . "\n" . str_replace(["\r\n", "\r"], "\n", $body);
        if (file_put_contents($temp, $text, LOCK_EX) !== strlen($text)) {
            throw new RuntimeException('Не вдалося записати текст.');
        }
        // A hard link creates a new name only if it does not exist.
        $saved = $create ? @link($temp, $path) : @rename($temp, $path);
        if (!$saved) {
            throw new RuntimeException('Не вдалося зберегти файл. Перевірте адресу і права доступу.');
        }
    } finally {
        if (is_file($temp)) {
            unlink($temp);
        }
    }
}
