<?php
/**
 * GET /api/payment-status.php?ref=CA…   Authorization: Bearer <Firebase ID token>
 * Used by the payment success page while it waits for confirmation.
 * For Paynow it also asks Paynow directly, so access is granted even if the
 * result callback is slow.
 */

declare(strict_types=1);

require_once __DIR__ . '/paynow.php';

require_method('GET');
$user = require_user();
$ref = (string) ($_GET['ref'] ?? '');
if (!preg_match('/^CA[0-9A-F]{12}$/', $ref)) {
    fail(400, 'Unknown payment.');
}
$payment = fs_get("payments/$ref");
if ($payment === null || ($payment['uid'] ?? '') !== $user['uid']) {
    fail(404, 'Unknown payment.');
}

$status = $payment['status'] ?? 'pending';
if ($status === 'pending' && ($payment['provider'] ?? '') === 'paynow') {
    $status = paynow_check($ref, $payment);
}

json_out(200, ['status' => $status, 'courseId' => $payment['courseId'], 'provider' => $payment['provider']]);
