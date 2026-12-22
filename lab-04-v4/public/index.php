<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/pages.php';
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$csrf = $_SESSION['csrf'];
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? 'view';
$slug = $_GET['page'] ?? 'home';
if (!is_string($action) || !in_array($action, ['view', 'edit', 'add'], true)) {
    $action = 'view';
}
$error = '';
$notice = $_SESSION['notice'] ?? '';
unset($_SESSION['notice']);
$pages = [];
$form = ['slug' => '', 'title' => '', 'body' => ''];
$page = null;

function field(string $name): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? $value : '';
}

try {
    $pages = listPages();
    if ($method === 'POST') {
        $action = field('action') === 'edit' ? 'edit' : 'add';
        $form = [
            'slug' => trim(field('slug')),
            'title' => trim(field('title')),
            'body' => field('body'),
        ];
        if (!hash_equals($csrf, field('csrf'))) {
            http_response_code(403);
            throw new InvalidArgumentException('Оновіть сторінку та повторіть дію.');
        }
        savePage($form['slug'], $form['title'], $form['body'], $action === 'add');
        $_SESSION['notice'] = $action === 'add' ? 'Сторінку додано.' : 'Зміни збережено.';
        header('Location: index.php?page=' . rawurlencode($form['slug']), true, 303);
        exit;
    }
    if ($action !== 'add') {
        if (!is_string($slug) || !validSlug($slug) || !isset($pages[$slug])) {
            http_response_code(404);
            $error = 'Сторінку не знайдено.';
            $action = 'view';
        } else {
            $page = $pages[$slug];
            if ($action === 'edit') {
                $form = $page;
            }
        }
    }
} catch (InvalidArgumentException $e) {
    if (http_response_code() !== 403) {
        http_response_code(400);
    }
    $error = $e->getMessage();
} catch (RuntimeException $e) {
    http_response_code(500);
    $error = $e->getMessage();
}
$editing = $action === 'edit';
$showForm = $editing || $action === 'add';
?>
<!doctype html>
<html lang="uk">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Мінібібліотека — Лабораторна №4</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
    <div class="wrap">
        <p class="eyebrow">Веб-розробка · Лабораторна робота №4 · Варіант 4</p>
        <h1>Мінібібліотека матеріалів</h1>
        <p>Сторінки зберігаються у текстових файлах і завантажуються за допомогою PHP.</p>
    </div>
</header>
<main class="wrap layout">
    <aside class="card sidebar">
        <h2>Сторінки</h2>
        <nav aria-label="Сторінки бібліотеки">
            <?php foreach ($pages as $item): ?>
                <a class="nav-link"
                   <?= !$showForm && $page && $page['slug'] === $item['slug']
                       ? 'aria-current="page"' : '' ?>
                   href="index.php?page=<?= h($item['slug']) ?>">
                    <?= h($item['title']) ?>
                </a>
            <?php endforeach; ?>
        </nav>
        <a class="button add" href="index.php?action=add">+ Додати сторінку</a>
    </aside>
    <section class="card content">
        <?php if ($error !== ''): ?>
            <p class="message error" role="alert"><?= h($error) ?></p>
        <?php endif; ?>
        <?php if ($notice !== ''): ?>
            <p class="message success" role="status"><?= h($notice) ?></p>
        <?php endif; ?>
        <?php if ($showForm): ?>
            <h2><?= $editing ? 'Редагувати сторінку' : 'Нова сторінка' ?></h2>
            <form action="index.php" method="post">
                <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
                <input type="hidden" name="action" value="<?= $editing ? 'edit' : 'add' ?>">
                <label for="slug">Адреса сторінки (назва файлу без .txt)</label>
                <input id="slug" name="slug" required maxlength="40"
                       pattern="[a-z0-9][a-z0-9\-]{0,39}"
                       value="<?= h($form['slug']) ?>" <?= $editing ? 'readonly' : '' ?>>
                <p class="hint">Латинські малі літери, цифри та дефіс.</p>
                <label for="title">Заголовок</label>
                <input id="title" name="title" required maxlength="120"
                       value="<?= h($form['title']) ?>">
                <label for="body">Вміст сторінки</label>
                <textarea id="body" name="body" rows="8" required
                          maxlength="12500"><?= h($form['body']) ?></textarea>
                <div class="actions">
                    <button class="button" type="submit">Зберегти</button>
                    <a class="button secondary" href="index.php">Скасувати</a>
                </div>
            </form>
        <?php elseif ($page !== null): ?>
            <div class="content-head">
                <h2><?= h($page['title']) ?></h2>
                <a class="button secondary"
                   href="index.php?action=edit&amp;page=<?= h($page['slug']) ?>">
                    Редагувати
                </a>
            </div>
            <p class="file-label">Файл: <?= h($page['slug']) ?>.txt</p>
            <div class="article-text"><?= h($page['body']) ?></div>
        <?php else: ?>
            <h2>Оберіть сторінку</h2>
            <p>Відкрийте матеріал у меню або додайте нову сторінку.</p>
        <?php endif; ?>
    </section>
</main>
<footer class="wrap">
    Касьянов Тимофій Володимирович · КІУКІ-24-1
</footer>
</body>
</html>
