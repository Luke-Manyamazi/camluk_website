<?php
/**
 * PayFast Instant Transaction Notification (notify_url).
 * PayFast calls this server-to-server when a payment changes state.
 * The course is unlocked only after all four PayFast security checks pass:
 *   1. signature   2. request comes from PayFast   3. amount matches   4. PayFast confirms it is VALID
 */

declare(strict_types=1);

require_once __DIR__ . '/payfast.php';

// Tell PayFast straight away that we received it.
http_response_code(200);
header('Content-Type: text/plain');
echo 'OK';
if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
}

function itn_reject(string $why): void
{
    error_log('[academy] PayFast ITN rejected: ' . $why);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || empty($_POST)) {
    itn_reject('not a POST');
}

// PayFast posts fields in a set order; the signature covers them in that order.
$data = [];
foreach ($_POST as $k => $v) {
    $data[$k] = is_string($v) ? stripslashes($v) : '';
}
$ref = (string) ($data['m_payment_id'] ?? '');

// 1. Signature (ITN includes empty fields in the string, unlike the payment form).
if (!hash_equals(payfast_signature($data, false), strtolower((string) ($data['signature'] ?? '')))) {
    itn_reject("bad signature for $ref");
}

// 2. Source: the request must come from one of PayFast's servers.
if (payfast_config()['check_source_ip'] ?? true) {
    $valid = [];
    foreach (['www.payfast.co.za', 'sandbox.payfast.co.za', 'w1w.payfast.co.za', 'w2w.payfast.co.za'] as $host) {
        $valid = array_merge($valid, gethostbynamel($host) ?: []);
    }
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!in_array($ip, $valid, true)) {
        itn_reject("unexpected source IP $ip for $ref (set payfast.check_source_ip to false if the site is behind a proxy)");
    }
}

// 3. Amount: must match what we asked for.
if (!preg_match('/^CA[0-9A-F]{12}$/', $ref)) {
    itn_reject("unknown reference $ref");
}
$payment = fs_get("payments/$ref");
if ($payment === null || ($payment['provider'] ?? '') !== 'payfast') {
    itn_reject("no payfast payment $ref");
}
if (abs((float) $payment['amount'] - (float) ($data['amount_gross'] ?? -1)) > 0.01) {
    itn_reject("amount mismatch for $ref: expected {$payment['amount']}, got " . ($data['amount_gross'] ?? ''));
}

// 4. Ask PayFast to confirm the notification is genuine.
$check = http('POST', 'https://' . payfast_host() . '/eng/query/validate',
    ['Content-Type: application/x-www-form-urlencoded'], payfast_param_string($data, false));
if ($check['status'] !== 200 || trim($check['body']) !== 'VALID') {
    itn_reject("PayFast did not confirm $ref: {$check['status']} " . substr($check['body'], 0, 100));
}

$status = strtoupper((string) ($data['payment_status'] ?? ''));
if ($status === 'COMPLETE') {
    unlock_course($ref, $payment, (string) ($data['pf_payment_id'] ?? ''));
} elseif ($status === 'CANCELLED' || $status === 'FAILED') {
    fs_set("payments/$ref", ['status' => strtolower($status)]);
}
