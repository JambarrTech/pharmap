<?php
declare(strict_types=1);

$configPath = __DIR__ . '/mail-relay-config.php';
$cfg = is_file($configPath) ? require $configPath : [];
$secret = (string) ($cfg['secret'] ?? getenv('MAIL_RELAY_SECRET') ?: ($_SERVER['MAIL_RELAY_SECRET'] ?? ''));
$from = (string) ($cfg['from'] ?? getenv('MAIL_FROM') ?: ($_SERVER['MAIL_FROM'] ?? ''));

header('Content-Type: application/json; charset=UTF-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method']);
    exit;
}

$got = (string) ($_SERVER['HTTP_X_MAIL_RELAY_SECRET'] ?? '');
if ($secret === '' || !hash_equals($secret, $got)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'unauthorized']);
    exit;
}

$data = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'body']);
    exit;
}

$to = trim((string) ($data['to'] ?? ''));
$subject = trim((string) ($data['subject'] ?? ''));
$text = (string) ($data['text'] ?? '');

if (
    !filter_var($to, FILTER_VALIDATE_EMAIL) ||
    !filter_var($from, FILTER_VALIDATE_EMAIL) ||
    $subject === '' ||
    strlen($subject) > 200 ||
    preg_match('/[\r\n]/', $subject) ||
    $text === '' ||
    strlen($text) > 20000
) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'invalid_payload']);
    exit;
}

$headers = implode("\r\n", [
    'From: ' . $from,
    'Reply-To: ' . $from,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PharMap',
]);
$subjectEncoded = '=?UTF-8?B?' . base64_encode($subject) . '?=';
$body = str_replace(["\r\n", "\r"], "\n", $text);
$body = preg_replace('/^\./m', '..', $body) ?? $body;

$ok = mail($to, $subjectEncoded, $body, $headers, '-f' . $from);
http_response_code($ok ? 200 : 502);
echo json_encode(['ok' => (bool) $ok]);
