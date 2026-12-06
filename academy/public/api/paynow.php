<?php
/** Paynow (Zimbabwe) helpers shared by paynow-start.php, paynow-result.php and payment-status.php. */

declare(strict_types=1);

require_once __DIR__ . '/lib.php';

const PAYNOW_INITIATE_URL = 'https://www.paynow.co.zw/interface/initiatetransaction';
const PAYNOW_PAID_STATUSES = ['paid', 'awaiting delivery', 'delivered'];

function paynow_config(): array
{
    $pn = config()['paynow'] ?? [];
    if (empty($pn['integration_id']) || empty($pn['integration_key'])) {
        fail(500, 'Paynow is not configured yet.', 'paynow integration_id/integration_key missing');
    }
    return $pn;
}

/** Paynow hash: all values (except hash) joined in order, plus the integration key, SHA-512, upper case. */
function paynow_hash(array $fields): string
{
    $string = '';
    foreach ($fields as $k => $v) {
        if (strtolower((string) $k) !== 'hash') {
            $string .= (string) $v;
        }
    }
    return strtoupper(hash('sha512', $string . paynow_config()['integration_key']));
}

/** Parse a urlencoded Paynow message, keeping field order, and check its hash. */
function paynow_parse(string $body): ?array
{
    $fields = [];
    foreach (explode('&', trim($body)) as $pair) {
        if ($pair === '') {
            continue;
        }
        [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
        $fields[strtolower(urldecode($k))] = urldecode($v);
    }
    if (!isset($fields['hash'])) {
        return $fields ?: null; // error responses carry no hash
    }
    return hash_equals(paynow_hash($fields), strtoupper($fields['hash'])) ? $fields : null;
}

/**
 * Ask Paynow for the current status of a payment via its poll URL, and unlock
 * the course if it is paid in full. Returns the payment status we stored.
 */
function paynow_check(string $ref, array $payment): string
{
    if (($payment['status'] ?? '') === 'paid') {
        return 'paid';
    }
    $pollUrl = (string) ($payment['pollUrl'] ?? '');
    if (!preg_match('#^https://www\.paynow\.co\.zw/#i', $pollUrl)) {
        return $payment['status'] ?? 'pending';
    }
    $res = http('POST', $pollUrl);
    $msg = $res['status'] === 200 ? paynow_parse($res['body']) : null;
    if ($msg === null || !isset($msg['hash'])) {
        error_log("[academy] Paynow poll for $ref failed or hash invalid: {$res['status']}");
        return $payment['status'] ?? 'pending';
    }
    if (($msg['reference'] ?? '') !== $ref) {
        error_log("[academy] Paynow poll reference mismatch for $ref");
        return $payment['status'] ?? 'pending';
    }
    $status = strtolower((string) ($msg['status'] ?? ''));
    if (in_array($status, PAYNOW_PAID_STATUSES, true)) {
        if (abs((float) $payment['amount'] - (float) ($msg['amount'] ?? -1)) > 0.01) {
            error_log("[academy] Paynow amount mismatch for $ref: expected {$payment['amount']}, got " . ($msg['amount'] ?? ''));
            return 'pending';
        }
        return unlock_course($ref, $payment, (string) ($msg['paynowreference'] ?? '')) ? 'paid' : 'pending';
    }
    if (in_array($status, ['cancelled', 'failed', 'disputed', 'refunded'], true)) {
        fs_set("payments/$ref", ['status' => $status]);
        return $status;
    }
    return 'pending';
}
