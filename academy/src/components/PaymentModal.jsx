import { useState } from 'react';
import { X, CheckCircle2, CreditCard, Building2, Smartphone, ShieldCheck, Loader2 } from 'lucide-react';
import { payWithPaynow, payWithPayFast } from '@/utils/payments';
import { getTotalLessons } from '@/data/courses';

const REGIONS = {
  zw: {
    label: 'Zimbabwe',
    flag: '🇿🇼',
    gateway: 'Paynow',
    currency: 'US$',
    methods: [
      { icon: <Smartphone size={18} />, label: 'EcoCash & OneMoney', desc: 'Pay from your mobile wallet' },
      { icon: <CreditCard size={18} />, label: 'Visa, Mastercard & ZimSwitch', desc: 'Local and international cards' },
    ],
  },
  za: {
    label: 'South Africa',
    flag: '🇿🇦',
    gateway: 'PayFast',
    currency: 'R',
    methods: [
      { icon: <CreditCard size={18} />, label: 'Credit / Debit Card', desc: 'Visa, Mastercard, Amex' },
      { icon: <Building2 size={18} />, label: 'Instant EFT', desc: 'All major SA banks' },
    ],
  },
};

function defaultRegion() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Africa/Johannesburg' ? 'za' : 'zw';
  } catch {
    return 'zw';
  }
}

export default function PaymentModal({ course, onClose }) {
  const totalLessons = getTotalLessons(course);
  const [region, setRegion] = useState(course.priceUsd ? defaultRegion() : 'za');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const r = REGIONS[region];
  const amount = region === 'zw' ? course.priceUsd : course.price;

  async function handlePay() {
    setBusy(true);
    setError('');
    try {
      if (region === 'zw') await payWithPaynow(course.id);
      else await payWithPayFast(course.id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="pay-title">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto">
        <div className="flex items-start justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{course.icon}</span>
            <div>
              <h2 id="pay-title" className="font-bold text-lg">{course.title}</h2>
              <p className="text-xs text-muted-foreground">{course.level} · {course.duration}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground hover:text-foreground transition-colors mt-1">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* Where are you paying from? */}
          {course.priceUsd && (
            <div role="radiogroup" aria-label="Where are you paying from?" className="grid grid-cols-2 gap-2 rounded-xl bg-secondary/50 p-1">
              {Object.entries(REGIONS).map(([key, reg]) => (
                <button
                  key={key}
                  role="radio"
                  aria-checked={region === key}
                  onClick={() => { setRegion(key); setError(''); }}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${region === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {reg.flag} {reg.label}
                </button>
              ))}
            </div>
          )}

          <div className="text-center">
            <div className="text-4xl font-bold text-primary">{r.currency}{amount}</div>
            <p className="text-sm text-muted-foreground mt-1">Once-off payment · Lifetime access</p>
          </div>

          <div className="bg-secondary/50 rounded-xl p-4 flex flex-col gap-2">
            {[
              `${totalLessons} structured lessons`,
              `${course.modules.length} module quizzes`,
              'Downloadable notes, workbook & practice files',
              'Certificate of completion',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 size={14} className="text-green-400 shrink-0" />
                {item}
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Pay with</p>
            <div className="flex flex-col gap-2">
              {r.methods.map((m) => (
                <div key={m.label} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-secondary/40">
                  <span className="text-primary">{m.icon}</span>
                  <div>
                    <div className="text-sm font-medium">{m.label}</div>
                    <div className="text-xs text-muted-foreground">{m.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

          <button
            onClick={handlePay}
            disabled={busy}
            className="w-full bg-primary text-primary-foreground font-bold py-3.5 rounded-xl hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
            {busy ? `Opening ${r.gateway}…` : `Pay ${r.currency}${amount} securely`}
          </button>

          <p className="text-center text-xs text-muted-foreground">
            Secured by {r.gateway} · You will be redirected to complete payment
          </p>
        </div>
      </div>
    </div>
  );
}
