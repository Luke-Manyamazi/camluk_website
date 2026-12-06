import { auth } from '@/firebase';

// The payment endpoints are PHP files deployed with the Academy (public/api).
const API = '/api';

async function call(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please log in again.');
  const res = await fetch(`${API}/${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

/** Zimbabwe: EcoCash, OneMoney, Visa/Mastercard and ZimSwitch through Paynow (US$). */
export async function payWithPaynow(courseId) {
  const { redirect } = await call('paynow-start.php', { method: 'POST', body: JSON.stringify({ courseId }) });
  window.location.href = redirect;
}

/** South Africa: card and instant EFT through PayFast (ZAR). The form is signed on the server. */
export async function payWithPayFast(courseId) {
  const { action, fields } = await call('payfast-start.php', { method: 'POST', body: JSON.stringify({ courseId }) });
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

/** Asks the server whether a payment has been confirmed: pending | paid | cancelled | failed … */
export async function getPaymentStatus(ref) {
  return call(`payment-status.php?ref=${encodeURIComponent(ref)}`, { method: 'GET' });
}
