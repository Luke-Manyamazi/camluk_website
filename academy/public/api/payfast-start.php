<?php
/**
 * POST /api/payfast-start.php   { courseId }   Authorization: Bearer <Firebase ID token>
 * Records a pending payment and returns a signed PayFast form for the browser to submit.
 */

declare(strict_types=1);

require_once __DIR__ . '/payfast.php';

require_method('POST');
$user = require_user();
$courseId = (string) (read_json_body()['courseId'] ?? '');
$course = course($courseId);
if ($course === null || empty($course['zar'])) {
    fail(400, 'Unknown course.');
}

$pf = payfast_config();
$ref = new_reference();
$amount = money((float) $course['zar']);
create_payment($ref, $user, $courseId, 'payfast', $amount, 'ZAR');

$name = trim($user['name'] !== '' ? $user['name'] : 'Student');
$first = strtok($name, ' ') ?: 'Student';
$last = trim(substr($name, strlen($first)));
$base = academy_url();

// Field order matters for the signature — it follows PayFast's documented order.
$fields = [
    'merchant_id' => (string) $pf['merchant_id'],
    'merchant_key' => (string) $pf['merchant_key'],
    'return_url' => "$base/payment/success?ref=$ref&courseId=" . rawurlencode($courseId),
    'cancel_url' => "$base/payment/cancel?courseId=" . rawurlencode($courseId),
    'notify_url' => "$base/api/payfast-itn.php",
    'name_first' => $first,
    'name_last' => $last,
    'email_address' => $user['email'],
    'm_payment_id' => $ref,
    'amount' => $amount,
    'item_name' => substr((string) $course['title'], 0, 100),
    'item_description' => 'Camluk Academy course',
];
$fields = array_filter($fields, fn ($v) => trim((string) $v) !== '');
$fields['signature'] = payfast_signature($fields);

json_out(200, [
    'ref' => $ref,
    'action' => 'https://' . payfast_host() . '/eng/process',
    'fields' => $fields,
]);
