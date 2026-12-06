# Academy payments — setup

Students pay with **Paynow** (Zimbabwe, US$: EcoCash, OneMoney, Visa/Mastercard, ZimSwitch) or **PayFast** (South Africa, ZAR: card, instant EFT).
A course is unlocked **only by the server**, after the gateway confirms the payment. The browser can no longer mark a course as paid.

```
Student ──► /api/paynow-start.php or /api/payfast-start.php   (checks login, records a pending payment)
        ──► Paynow / PayFast payment page
Gateway ──► /api/paynow-result.php or /api/payfast-itn.php    (verifies, then unlocks the course in Firestore)
Student ──► /payment/success  ──► /api/payment-status.php     (waits until the server says "paid")
```

## One-time setup

### 1. Firebase service account
Firebase console → Project settings → **Service accounts** → **Generate new private key**.
Upload the downloaded JSON to your cPanel **home folder** (the folder that contains `public_html`, *not* inside it) and rename it `camluk-firebase-service-account.json`.

### 2. Firestore rules
Firebase console → Firestore Database → **Rules** → paste the contents of `firestore.rules` → **Publish**.

### 3. Server config
Edit `camluk-config.php` in the same home folder (it already holds the chatbot key) so it looks like this:

```php
<?php
return [
  'anthropic_api_key' => 'sk-ant-...',

  'firebase_project_id'      => 'your-firebase-project-id',
  'firebase_service_account' => __DIR__ . '/camluk-firebase-service-account.json',
  'academy_url'              => 'https://academy.camluk.co.zw',

  'payfast' => [
    'merchant_id'  => '...',
    'merchant_key' => '...',
    'passphrase'   => '...',   // PayFast dashboard → Settings → Developer settings
    'sandbox'      => false,
    'check_source_ip' => true, // set false only if PayFast notifications are rejected for "unexpected source IP"
  ],

  'paynow' => [
    'integration_id'  => '...', // Paynow → Receive payments → 3rd party integration
    'integration_key' => '...',
  ],
];
```

### 4. Firebase authorised domain
Firebase console → Authentication → Settings → **Authorized domains** → add `academy.camluk.co.zw`.

## Prices
Set in `src/data/courses.js`: `price` (rand, PayFast) and `priceUsd` (US$, Paynow).
The server charges what is in `public/api/prices.json`, generated from `courses.js` on every build.

## Testing
- **PayFast:** set `'sandbox' => true` and use the sandbox merchant details from sandbox.payfast.co.za.
- **Paynow:** while the integration is in test mode, Paynow only accepts payments where the payer email is the Paynow account's own email, and uses test phone numbers for mobile money. Switch the integration to live in the Paynow dashboard when done.

## Troubleshooting
Every rejection is written to the PHP error log with an `[academy]` prefix (cPanel → **Errors**, or `error_log` in `public_html/academy/api/`).
Payment records are in Firestore under `payments/<reference>`; the reference (e.g. `CA1F2E3D4C5B6A`) is shown to students if confirmation is slow.
