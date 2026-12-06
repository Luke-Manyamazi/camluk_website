<?php
/** PayFast helpers shared by payfast-start.php and payfast-itn.php. */

declare(strict_types=1);

require_once __DIR__ . '/lib.php';

function payfast_config(): array
{
    $pf = config()['payfast'] ?? [];
    if (empty($pf['merchant_id']) || empty($pf['merchant_key'])) {
        fail(500, 'Card payments are not configured yet.', 'payfast merchant_id/merchant_key missing');
    }
    return $pf;
}

function payfast_host(): string
{
    return !empty(payfast_config()['sandbox']) ? 'sandbox.payfast.co.za' : 'www.payfast.co.za';
}

/**
 * PayFast parameter string: fields in the given order, empty values left out,
 * values trimmed and URL-encoded (spaces as +), then the passphrase.
 */
function payfast_param_string(array $fields, bool $skipEmpty = true): string
{
    // Outgoing forms ($skipEmpty) are trimmed; incoming ITNs are hashed exactly as received.
    $pairs = [];
    foreach ($fields as $k => $v) {
        if ($k === 'signature') {
            continue;
        }
        $v = $skipEmpty ? trim((string) $v) : (string) $v;
        if ($skipEmpty && $v === '') {
            continue;
        }
        $pairs[] = $k . '=' . urlencode($v);
    }
    return implode('&', $pairs);
}

function payfast_signature(array $fields, bool $skipEmpty = true): string
{
    $string = payfast_param_string($fields, $skipEmpty);
    $passphrase = trim((string) (payfast_config()['passphrase'] ?? ''));
    if ($passphrase !== '') {
        $string .= '&passphrase=' . urlencode($passphrase);
    }
    return md5($string);
}
