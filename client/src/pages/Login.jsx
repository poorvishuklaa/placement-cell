import { useActionState, useState } from 'react';
import { useNavigate } from 'react-router';
import { Briefcase, ShieldCheck, LineChart } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import { Button, Field } from '../components/ui.jsx';

const DEMO = [
  { role: 'Admin', identifier: 'admin@placementcell.dev', password: 'Admin@123' },
  { role: 'Execom', identifier: 'execom@placementcell.dev', password: 'Execom@123' },
  { role: 'Student', identifier: '22CS001', password: 'Student@123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', password: '' });

  // React 19: useActionState handles pending state + the last error for the form action
  const [error, submit, pending] = useActionState(async () => {
    try {
      const user = await login(form.identifier, form.password);
      navigate(user.role === 'student' ? '/home' : '/dashboard', { replace: true });
      return null;
    } catch (err) {
      return errorMessage(err);
    }
  }, null);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-10" />
          <span className="text-lg font-semibold">Smart Placement Cell</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Every placement drive, student and offer in one place.</h1>
          <ul className="mt-8 space-y-4 text-slate-300">
            <li className="flex gap-3"><Briefcase className="size-5 shrink-0 text-brand-500" /> Students see the drives they are eligible for and apply in one click.</li>
            <li className="flex gap-3"><LineChart className="size-5 shrink-0 text-brand-500" /> Officers track placement rates, CTC and recruiters by batch and branch.</li>
            <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-brand-500" /> Role-based access for admins, execom members and students.</li>
          </ul>
        </div>
        <p className="relative text-sm text-slate-500">Built with MongoDB · Express · React · Node.js</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Students can use their register number or email.</p>

          <form action={submit} className="mt-8 space-y-4">
            <Field label="Email or register number">
              <input className="input" autoComplete="username" required value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
            </Field>
            <Field label="Password">
              <input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <Button type="submit" className="w-full" loading={pending}>
              Sign in
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEMO.map((d) => (
                <Button key={d.role} type="button" variant="secondary" size="sm" onClick={() => setForm({ identifier: d.identifier, password: d.password })}>
                  {d.role}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
