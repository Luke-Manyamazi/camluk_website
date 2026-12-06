<?php
/**
 * Camluk Academy — shared server code for payments.
 *
 * Secrets live in camluk-config.php in the hosting account's HOME folder
 * (the folder that contains public_html), never in this repository:
 *
 *   <?php
 *   return [
 *     'anthropic_api_key' => '...',                       // chat proxy (main site)
 *     'firebase_project_id' => 'your-project-id',
 *     'firebase_service_account' => __DIR__ . '/camluk-firebase-service-account.json',
 *     'academy_url' => 'https://academy.camluk.co.zw',
 *     'payfast' => [
 *       'merchant_id' => '...', 'merchant_key' => '...', 'passphrase' => '...',
 *       'sandbox' => false,
 *       'check_source_ip' => true,
 *     ],
 *     'paynow' => [
 *       'integration_id' => '...', 'integration_key' => '...',
 *     ],
 *   ];
 */

declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}

// ── Responses ────────────────────────────────────────────────────────────────
function json_out(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(int $status, string $message, string $log = ''): void
{
    if ($log !== '') {
        error_log('[academy] ' . $log);
    }
    json_out($status, ['error' => $message]);
}

// ── Configuration ────────────────────────────────────────────────────────────
function config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    // Walk up from this file and use the first camluk-config.php found
    // outside public_html (so it can never be downloaded).
    $dir = __DIR__;
    for ($i = 0; $i < 8 && $dir !== dirname($dir); $i++) {
        $dir = dirname($dir);
        if (strpos($dir . '/', '/public_html/') !== false) {
            continue;
        }
        $file = $dir . '/camluk-config.php';
        if (is_readable($file)) {
            $loaded = require $file;
            $config = is_array($loaded) ? $loaded : [];
            return $config;
        }
    }
    $config = [];
    return $config;
}

function academy_url(): string
{
    $url = config()['academy_url'] ?? ('https://' . ($_SERVER['HTTP_HOST'] ?? 'academy.camluk.co.zw'));
    return rtrim($url, '/');
}

// ── Course prices (generated at build time from src/data/courses.js) ─────────
function course(string $id): ?array
{
    static $prices = null;
    if ($prices === null) {
        $prices = json_decode((string) @file_get_contents(__DIR__ . '/prices.json'), true) ?: [];
    }
    return $prices[$id] ?? null;
}

// ── HTTP ─────────────────────────────────────────────────────────────────────
function http(string $method, string $url, array $headers = [], ?string $body = null): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_HEADER => true,
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $raw = curl_exec($ch);
    if ($raw === false) {
        $err = curl_error($ch);
        curl_close($ch);
        return ['status' => 0, 'body' => '', 'headers' => '', 'error' => $err];
    }
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    curl_close($ch);
    return ['status' => $status, 'headers' => substr($raw, 0, $headerSize), 'body' => substr($raw, $headerSize), 'error' => ''];
}

function b64url_decode(string $s): string
{
    return (string) base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));
}

function b64url_encode(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

// ── Firebase: verify the student's ID token ──────────────────────────────────
function google_certs(): array
{
    $cache = sys_get_temp_dir() . '/camluk-securetoken-certs.json';
    $cached = @json_decode((string) @file_get_contents($cache), true);
    if (is_array($cached) && ($cached['expires'] ?? 0) > time()) {
        return $cached['certs'];
    }
    $res = http('GET', 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    $certs = json_decode($res['body'], true);
    if ($res['status'] !== 200 || !is_array($certs)) {
        fail(503, 'Could not verify your login right now. Please try again.', 'cert fetch failed: ' . $res['status'] . ' ' . $res['error']);
    }
    $maxAge = preg_match('/max-age=(\d+)/i', $res['headers'], $m) ? (int) $m[1] : 3600;
    @file_put_contents($cache, json_encode(['expires' => time() + $maxAge, 'certs' => $certs]), LOCK_EX);
    return $certs;
}

/** Returns ['uid' => ..., 'email' => ..., 'name' => ...] or stops with 401. */
function require_user(): array
{
    $projectId = config()['firebase_project_id'] ?? '';
    if ($projectId === '') {
        fail(500, 'Payments are not configured yet.', 'firebase_project_id missing in camluk-config.php');
    }
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(\S+)$/', $auth, $m)) {
        fail(401, 'Please log in again.');
    }
    $parts = explode('.', $m[1]);
    if (count($parts) !== 3) {
        fail(401, 'Please log in again.');
    }
    [$h, $p, $s] = $parts;
    $header = json_decode(b64url_decode($h), true);
    $claims = json_decode(b64url_decode($p), true);
    $certs = google_certs();
    $now = time();
    $ok = is_array($header) && is_array($claims)
        && ($header['alg'] ?? '') === 'RS256'
        && isset($certs[$header['kid'] ?? ''])
        && openssl_verify("$h.$p", b64url_decode($s), $certs[$header['kid']], OPENSSL_ALGO_SHA256) === 1
        && ($claims['aud'] ?? '') === $projectId
        && ($claims['iss'] ?? '') === "https://securetoken.google.com/$projectId"
        && ($claims['exp'] ?? 0) > $now - 60
        && ($claims['iat'] ?? PHP_INT_MAX) <= $now + 300
        && is_string($claims['sub'] ?? null) && $claims['sub'] !== '';
    if (!$ok) {
        fail(401, 'Please log in again.');
    }
    return ['uid' => $claims['sub'], 'email' => $claims['email'] ?? '', 'name' => $claims['name'] ?? ''];
}

// ── Firebase: server access to Firestore with the service account ────────────
function google_access_token(): string
{
    static $token = null;
    if ($token !== null) {
        return $token;
    }
    $path = config()['firebase_service_account'] ?? '';
    $sa = json_decode((string) @file_get_contents($path), true);
    if (!is_array($sa) || empty($sa['client_email']) || empty($sa['private_key'])) {
        fail(500, 'Payments are not configured yet.', 'service account file missing or invalid: ' . $path);
    }
    $now = time();
    $jwtHead = b64url_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
    $jwtBody = b64url_encode(json_encode([
        'iss' => $sa['client_email'],
        'scope' => 'https://www.googleapis.com/auth/datastore',
        'aud' => 'https://oauth2.googleapis.com/token',
        'iat' => $now,
        'exp' => $now + 3600,
    ]));
    openssl_sign("$jwtHead.$jwtBody", $sig, $sa['private_key'], OPENSSL_ALGO_SHA256);
    $res = http('POST', 'https://oauth2.googleapis.com/token', ['Content-Type: application/x-www-form-urlencoded'], http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion' => "$jwtHead.$jwtBody." . b64url_encode($sig),
    ]));
    $data = json_decode($res['body'], true);
    if ($res['status'] !== 200 || empty($data['access_token'])) {
        fail(503, 'Could not reach the Academy database. Please try again.', 'oauth failed: ' . $res['status'] . ' ' . substr($res['body'], 0, 300));
    }
    return $token = $data['access_token'];
}

const TS = '__timestamp__';

function fs_encode($v): array
{
    if ($v === TS) {
        return ['timestampValue' => gmdate('Y-m-d\TH:i:s\Z')];
    }
    if ($v === null) {
        return ['nullValue' => null];
    }
    if (is_bool($v)) {
        return ['booleanValue' => $v];
    }
    if (is_int($v)) {
        return ['integerValue' => (string) $v];
    }
    if (is_float($v)) {
        return ['doubleValue' => $v];
    }
    if (is_array($v)) {
        if ($v !== [] && array_keys($v) !== range(0, count($v) - 1)) {
            $fields = [];
            foreach ($v as $k => $x) {
                $fields[$k] = fs_encode($x);
            }
            return ['mapValue' => ['fields' => (object) $fields]];
        }
        return ['arrayValue' => ['values' => array_map('fs_encode', $v)]];
    }
    if ($v instanceof stdClass) {
        return ['mapValue' => ['fields' => (object) []]];
    }
    return ['stringValue' => (string) $v];
}

function fs_decode(array $v)
{
    foreach ($v as $type => $x) {
        switch ($type) {
            case 'nullValue': return null;
            case 'booleanValue': return (bool) $x;
            case 'integerValue': return (int) $x;
            case 'doubleValue': return (float) $x;
            case 'mapValue':
                $out = [];
                foreach ($x['fields'] ?? [] as $k => $y) {
                    $out[$k] = fs_decode($y);
                }
                return $out;
            case 'arrayValue': return array_map('fs_decode', $x['values'] ?? []);
            default: return $x;
        }
    }
    return null;
}

function fs_url(string $path): string
{
    $project = rawurlencode(config()['firebase_project_id'] ?? '');
    $segments = implode('/', array_map('rawurlencode', explode('/', $path)));
    return "https://firestore.googleapis.com/v1/projects/$project/databases/(default)/documents/$segments";
}

/** Read a document. Returns its fields, or null if it does not exist. */
function fs_get(string $path): ?array
{
    $res = http('GET', fs_url($path), ['Authorization: Bearer ' . google_access_token()]);
    if ($res['status'] === 404) {
        return null;
    }
    $doc = json_decode($res['body'], true);
    if ($res['status'] !== 200 || !is_array($doc)) {
        fail(503, 'Could not reach the Academy database. Please try again.', "fs_get $path: {$res['status']} " . substr($res['body'], 0, 300));
    }
    $out = [];
    foreach ($doc['fields'] ?? [] as $k => $v) {
        $out[$k] = fs_decode($v);
    }
    return $out;
}

/**
 * Write fields to a document (other fields are kept).
 * $mustNotExist = true makes the write fail if the document already exists.
 */
function fs_set(string $path, array $fields, bool $mustNotExist = false): bool
{
    $query = [];
    foreach (array_keys($fields) as $k) {
        $query[] = 'updateMask.fieldPaths=' . rawurlencode($k);
    }
    if ($mustNotExist) {
        $query[] = 'currentDocument.exists=false';
    }
    $encoded = [];
    foreach ($fields as $k => $v) {
        $encoded[$k] = fs_encode($v);
    }
    $res = http('PATCH', fs_url($path) . '?' . implode('&', $query), [
        'Authorization: Bearer ' . google_access_token(),
        'Content-Type: application/json',
    ], json_encode(['fields' => (object) $encoded]));
    if ($res['status'] !== 200) {
        error_log("[academy] fs_set $path: {$res['status']} " . substr($res['body'], 0, 300));
        return false;
    }
    return true;
}

// ── Payments ─────────────────────────────────────────────────────────────────
function new_reference(): string
{
    return 'CA' . strtoupper(bin2hex(random_bytes(6)));
}

function money(float $amount): string
{
    return number_format($amount, 2, '.', '');
}

/** Record a payment before sending the student to the gateway. */
function create_payment(string $ref, array $user, string $courseId, string $provider, string $amount, string $currency): void
{
    $ok = fs_set("payments/$ref", [
        'uid' => $user['uid'],
        'email' => $user['email'],
        'courseId' => $courseId,
        'provider' => $provider,
        'amount' => $amount,
        'currency' => $currency,
        'status' => 'pending',
        'createdAt' => TS,
    ], true);
    if (!$ok) {
        fail(503, 'Could not start the payment. Please try again.');
    }
}

/** Mark a verified payment as paid and give the student the course. Safe to call twice. */
function unlock_course(string $ref, array $payment, string $providerRef): bool
{
    if (($payment['status'] ?? '') === 'paid') {
        return true;
    }
    $enrollmentPath = "users/{$payment['uid']}/enrollments/{$payment['courseId']}";
    $existing = fs_get($enrollmentPath);
    $paidFields = ['paid' => true, 'paymentId' => $ref, 'paymentProvider' => $payment['provider'], 'paidAt' => TS];
    $fields = $existing === null
        ? $paidFields + ['enrolledAt' => TS, 'completedLessons' => [], 'quizScores' => new stdClass(), 'completed' => false, 'completedAt' => null]
        : $paidFields;
    if (!fs_set($enrollmentPath, $fields)) {
        return false;
    }
    fs_set("payments/$ref", ['status' => 'paid', 'paidAt' => TS, 'providerRef' => $providerRef]);
    error_log("[academy] unlocked {$payment['courseId']} for {$payment['uid']} via {$payment['provider']} ($ref)");
    return true;
}

function read_json_body(): array
{
    $data = json_decode((string) file_get_contents('php://input', false, null, 0, 10000), true);
    return is_array($data) ? $data : [];
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header("Allow: $method");
        fail(405, 'Method not allowed.');
    }
}
