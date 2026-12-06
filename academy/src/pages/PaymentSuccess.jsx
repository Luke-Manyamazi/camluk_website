import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getCourse } from '@/data/courses';
import { getPaymentStatus } from '@/utils/payments';
import { CheckCircle2, Loader2, Clock3, XCircle } from 'lucide-react';

// The course is unlocked by the server once PayFast or Paynow confirms the
// payment. This page only asks the server whether that has happened yet.
const POLL_EVERY_MS = 4000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const courseId = searchParams.get('courseId');
  const ref = searchParams.get('ref');
  const course = getCourse(courseId);

  // checking | paid | waiting (timed out) | failed | error
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    if (!ref || !course) { setStatus('error'); return; }

    let stopped = false;
    let timer;
    const started = Date.now();

    async function check() {
      try {
        const res = await getPaymentStatus(ref);
        if (stopped) return;
        if (res.status === 'paid') return setStatus('paid');
        if (['cancelled', 'failed', 'refunded', 'disputed'].includes(res.status)) return setStatus('failed');
      } catch {
        // network hiccup — keep trying until we give up
      }
      if (Date.now() - started > GIVE_UP_AFTER_MS) return setStatus('waiting');
      timer = setTimeout(check, POLL_EVERY_MS);
    }
    check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [user, authLoading, ref, courseId]);

  const contact = (
    <a href="mailto:info@camluk.co.zw" className="text-primary underline">info@camluk.co.zw</a>
  );

  if (status === 'checking' || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center flex-col gap-4 text-center px-4 text-muted-foreground">
        <Loader2 size={32} className="animate-spin text-primary" />
        <p className="font-medium text-foreground">Confirming your payment…</p>
        <p className="text-sm max-w-sm">This usually takes a few seconds. If you paid with EcoCash or OneMoney, approve the prompt on your phone.</p>
      </div>
    );
  }

  if (status !== 'paid') {
    const failed = status === 'failed';
    return (
      <div className="min-h-screen bg-background flex items-center justify-center flex-col gap-4 text-center px-4">
        {failed ? <XCircle size={40} className="text-red-400" /> : <Clock3 size={40} className="text-primary" />}
        <h2 className="text-xl font-bold">
          {failed ? 'The payment did not go through' : status === 'error' ? 'We could not find this payment' : 'Still waiting for confirmation'}
        </h2>
        <p className="text-muted-foreground text-sm max-w-sm">
          {failed
            ? 'No money was taken for this course. You can try again from the course page.'
            : status === 'error'
              ? <>If you have paid, please contact {contact} and we will sort it out.</>
              : <>Your payment has not been confirmed yet. Your course unlocks automatically as soon as it is — check your dashboard in a few minutes. If it has not unlocked within an hour, contact {contact} with reference <strong className="text-foreground">{ref}</strong>.</>}
        </p>
        <div className="flex gap-4 text-sm">
          {course && <Link to={`/courses/${courseId}`} className="text-primary hover:underline">Back to the course</Link>}
          <Link to="/dashboard" className="text-muted-foreground hover:text-foreground">Go to dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="glass-card rounded-2xl p-10 max-w-md w-full text-center flex flex-col items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center">
          <CheckCircle2 size={40} className="text-green-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Payment successful!</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            You now have full access to <strong className="text-foreground">{course?.title}</strong>.
          </p>
        </div>
        <Link
          to={`/courses/${courseId}`}
          className="w-full bg-primary text-primary-foreground font-semibold py-3 rounded-xl hover:bg-primary/90 transition-colors"
        >
          Start Learning →
        </Link>
        <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
