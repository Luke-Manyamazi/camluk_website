<?php
/**
 * Camluk Technologies — AI chat proxy.
 *
 * The chat widget (src/components/ui/Chatbot.jsx) posts here; this file calls
 * the Claude API server-side so the API key never reaches the browser.
 *
 * SETUP (once, in cPanel File Manager):
 *   Create a file named  camluk-config.php  in your HOME folder — the folder
 *   that contains public_html, NOT inside public_html — with:
 *
 *     <?php
 *     return [
 *       'anthropic_api_key' => 'sk-ant-...',
 *       // optional:
 *       // 'model' => 'claude-haiku-5-5',
 *       // 'allowed_origins' => ['https://camluk.co.zw', 'https://www.camluk.co.zw'],
 *     ];
 *
 * Nothing secret lives in this file, so it is safe in the git repository.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function substr_safe(string $s, int $start, int $len): string
{
    return function_exists('mb_substr') ? mb_substr($s, $start, $len) : substr($s, $start, $len);
}

// ── Configuration ────────────────────────────────────────────────────────────
$config = [];
$configPath = dirname(__DIR__) . '/camluk-config.php'; // home folder, outside public_html
if (is_readable($configPath)) {
    $loaded = require $configPath;
    if (is_array($loaded)) { $config = $loaded; }
}
$apiKey = $config['anthropic_api_key'] ?? getenv('ANTHROPIC_API_KEY') ?: '';
$model = $config['model'] ?? 'claude-haiku-5-5';
$allowedOrigins = $config['allowed_origins'] ?? [];

const MAX_MESSAGES = 20;          // conversation turns sent to the model
const MAX_MESSAGE_CHARS = 2000;   // per message
const MAX_SYSTEM_CHARS = 15000;   // the widget's company brief
const MAX_TOKENS = 800;           // length of each reply
const RATE_LIMIT = 20;            // requests …
const RATE_WINDOW = 600;          // … per 10 minutes, per visitor

if ($apiKey === '') {
    error_log('chat-proxy: no API key — create camluk-config.php in the home folder');
    respond(500, ['error' => 'Chat is not configured yet.']);
}

// ── Request checks ───────────────────────────────────────────────────────────
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Method not allowed.']);
}

// Same-site only: browsers always send Origin on a cross-site POST.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $sameSite = parse_url($origin, PHP_URL_HOST) === preg_replace('/:\d+$/', '', $host);
    if (!$sameSite && !in_array($origin, $allowedOrigins, true)) {
        respond(403, ['error' => 'Forbidden.']);
    }
}

// Simple per-visitor rate limit stored in the system temp folder.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = sys_get_temp_dir() . '/camluk-chat-' . hash('sha256', $ip);
$now = time();
$hits = array_filter(
    is_readable($bucket) ? (array) json_decode((string) file_get_contents($bucket), true) : [],
    fn ($t) => is_int($t) && $t > $now - RATE_WINDOW
);
if (count($hits) >= RATE_LIMIT) {
    header('Retry-After: ' . RATE_WINDOW);
    respond(429, ['error' => 'Too many messages — please try again in a few minutes.']);
}
$hits[] = $now;
@file_put_contents($bucket, json_encode(array_values($hits)), LOCK_EX);

$input = json_decode((string) file_get_contents('php://input', false, null, 0, 200000), true);
if (!is_array($input) || !is_array($input['history'] ?? null)) {
    respond(400, ['error' => 'Invalid request.']);
}

// Keep only well-formed user/assistant turns, trimmed, most recent last.
$messages = [];
foreach (array_slice($input['history'], -MAX_MESSAGES) as $m) {
    $role = $m['role'] ?? '';
    $content = $m['content'] ?? '';
    if (!in_array($role, ['user', 'assistant'], true) || !is_string($content) || trim($content) === '') {
        continue;
    }
    $messages[] = ['role' => $role, 'content' => substr_safe($content, 0, MAX_MESSAGE_CHARS)];
}
// The API needs the conversation to start with the user.
while ($messages && $messages[0]['role'] !== 'user') {
    array_shift($messages);
}
if (!$messages || end($messages)['role'] !== 'user') {
    respond(400, ['error' => 'Invalid request.']);
}

$system = is_string($input['systemPrompt'] ?? null)
    ? substr_safe($input['systemPrompt'], 0, MAX_SYSTEM_CHARS)
    : 'You are a friendly assistant for Camluk Technologies.';

// ── Call Claude ──────────────────────────────────────────────────────────────
$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 45,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'x-api-key: ' . $apiKey,
        'anthropic-version: 2023-06-01',
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'model' => $model,
        'max_tokens' => MAX_TOKENS,
        'system' => $system,
        'messages' => $messages,
    ]),
]);
$raw = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($raw === false || $status !== 200) {
    error_log("chat-proxy: Claude API error {$status} {$curlError} " . substr((string) $raw, 0, 500));
    respond(502, ['error' => 'The assistant is unavailable right now.']);
}

$data = json_decode($raw, true);
$reply = '';
foreach ($data['content'] ?? [] as $block) {
    if (($block['type'] ?? '') === 'text') {
        $reply .= $block['text'];
    }
}

// Same response shape the widget already reads: data.choices[0].message.content
respond(200, ['choices' => [['message' => ['role' => 'assistant', 'content' => trim($reply)]]]]);
