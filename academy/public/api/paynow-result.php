<?php
/**
 * Paynow result URL — Paynow posts here (server to server) whenever a
 * transaction's status changes. We check the message hash, then ask Paynow
 * directly for the status before unlocking anything.
 */

declare(strict_types=1);

require_once __DIR__ . '/paynow.php';

http_response_code(200);
header('Content-Type: text/plain');
echo 'OK';
if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
}

$msg = paynow_parse((string) file_get_contents('php://input', false, null, 0, 20000));
if ($msg === null || !isset($msg['hash'])) {
    error_log('[academy] Paynow result rejected: missing or invalid hash');
    exit;
}

$ref = (string) ($msg['reference'] ?? '');
if (!preg_match('/^CA[0-9A-F]{12}$/', $ref)) {
    error_log("[academy] Paynow result for unknown reference $ref");
    exit;
}
$payment = fs_get("payments/$ref");
if ($payment === null || ($payment['provider'] ?? '') !== 'paynow') {
    error_log("[academy] Paynow result: no paynow payment $ref");
    exit;
}

// Trust only what Paynow tells us on the poll URL we stored ourselves.
paynow_check($ref, $payment);
