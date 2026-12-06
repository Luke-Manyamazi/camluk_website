<?php
/**
 * POST /api/paynow-start.php   { courseId }   Authorization: Bearer <Firebase ID token>
 * Records a pending payment, starts a Paynow transaction and returns the Paynow
 * page (EcoCash, OneMoney, Visa/Mastercard, ZimSwitch) to send the student to.
 */

declare(strict_types=1);

require_once __DIR__ . '/paynow.php';

require_method('POST');
$user = require_user();
$courseId = (string) (read_json_body()['courseId'] ?? '');
$course = course($courseId);
if ($course === null || empty($course['usd'])) {
    fail(400, 'Unknown course.');
}

$pn = paynow_config();
$ref = new_reference();
$amount = money((float) $course['usd']);
create_payment($ref, $user, $courseId, 'paynow', $amount, 'USD');

$base = academy_url();
// Field order matters for the hash.
$fields = [
    'id' => (string) $pn['integration_id'],
    'reference' => $ref,
    'amount' => $amount,
    'additionalinfo' => 'Camluk Academy: ' . $course['title'],
    'returnurl' => "$base/payment/success?ref=$ref&courseId=" . rawurlencode($courseId),
    'resulturl' => "$base/api/paynow-result.php",
    'authemail' => $user['email'],
    'status' => 'Message',
];
$fields['hash'] = paynow_hash($fields);

$res = http('POST', PAYNOW_INITIATE_URL, ['Content-Type: application/x-www-form-urlencoded'], http_build_query($fields));
$reply = $res['status'] === 200 ? paynow_parse($res['body']) : null;

if ($reply === null) {
    fs_set("payments/$ref", ['status' => 'failed']);
    fail(502, 'Paynow is not responding. Please try again in a moment.', "paynow initiate $ref: {$res['status']} " . substr($res['body'], 0, 200));
}
if (strtolower($reply['status'] ?? '') !== 'ok' || empty($reply['browserurl'])) {
    fs_set("payments/$ref", ['status' => 'failed']);
    fail(502, 'Paynow could not start the payment: ' . ($reply['error'] ?? 'unknown error'), "paynow initiate $ref error: " . ($reply['error'] ?? json_encode($reply)));
}

fs_set("payments/$ref", ['pollUrl' => $reply['pollurl'] ?? '']);
json_out(200, ['ref' => $ref, 'redirect' => $reply['browserurl']]);
