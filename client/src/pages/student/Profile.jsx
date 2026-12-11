import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, X } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, Field, Modal, PageHeader, Spinner } from '../../components/ui.jsx';
import { formatDate, lpa, toInputDate } from '../../utils/format.js';

function OfferForm({ onDone }) {
  const [form, setForm] = useState({ company: '', role: '', ctc: '', offerDate: toInputDate(new Date()) });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.post('/placements', form); toast.success('Offer reported. The placement officer will verify it.'); onDone(); } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Company"><input className="input" required value={form.company} onChange={set('company')} /></Field>
      <Field label="Role"><input className="input" value={form.role} onChange={set('role')} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="CTC (LPA)"><input className="input" type="number" step="0.1" min="0" required value={form.ctc} onChange={set('ctc')} /></Field>
        <Field label="Offer date"><input className="input" type="date" value={form.offerDate} onChange={set('offerDate')} /></Field>
      </div>
      <div className="flex justify-end"><Button type="submit" loading={saving}>Report offer</Button></div>
    </form>
  );
}

export default function Profile() {
  const { setUser } = useAuth();
  const { data, loading, reload } = useFetch('/students/me');
  const [form, setForm] = useState(null);
  const [skill, setSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);

  useEffect(() => {
    if (!data) return;
    const s = data.student;
    setForm({
      name: s.name, phone: s.phone ?? '', gender: s.gender ?? '', dateOfBirth: toInputDate(s.dateOfBirth),
      cgpa: s.cgpa ?? '', backlogs: s.backlogs ?? 0,
      tenth: { percentage: s.tenth?.percentage ?? '' }, twelfth: { percentage: s.twelfth?.percentage ?? '' },
      skills: s.skills ?? [], resumeUrl: s.resumeUrl ?? '', linkedinUrl: s.linkedinUrl ?? '',
      address: { line1: s.address?.line1 ?? '', city: s.address?.city ?? '', state: s.address?.state ?? '', zip: s.address?.zip ?? '' },
    });
  }, [data]);

  if (loading || !form) return <Spinner />;
  const s = data.student;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setNested = (k, sub) => (e) => setForm({ ...form, [k]: { ...form[k], [sub]: e.target.value } });

  const addSkill = () => {
    const v = skill.trim();
    if (v && !form.skills.includes(v)) setForm({ ...form, skills: [...form.skills, v] });
    setSkill('');
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    // Drop empty optional values so the API keeps them unset
    const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined));
    const body = clean({ ...form, tenth: clean(form.tenth), twelfth: clean(form.twelfth), address: clean(form.address) });
    try {
      const res = await api.patch('/students/me', body);
      setUser((u) => ({ ...u, ...res.data.student }));
      toast.success('Profile saved');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeOffer = async (id) => {
    try { await api.delete(`/placements/${id}`); toast.success('Offer removed'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="My profile" subtitle="Keep this up to date. Drive eligibility is checked against these details." />
      <div className="grid gap-6 xl:grid-cols-3">
        <form onSubmit={save} className="space-y-6 xl:col-span-2">
          <Card className="p-6">
            <h2 className="mb-4 font-semibold text-slate-900">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><input className="input" required value={form.name} onChange={set('name')} /></Field>
              <Field label="Email" hint="Contact the placement office to change this"><input className="input" value={s.email} disabled /></Field>
              <Field label="Phone"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
              <Field label="Gender">
                <select className="input" value={form.gender} onChange={set('gender')}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select>
              </Field>
              <Field label="Date of birth"><input className="input" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></Field>
              <Field label="City"><input className="input" value={form.address.city} onChange={setNested('address', 'city')} /></Field>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 font-semibold text-slate-900">Academics</h2>
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="CGPA"><input className="input" type="number" step="0.01" min="0" max="10" value={form.cgpa} onChange={set('cgpa')} /></Field>
              <Field label="Active backlogs"><input className="input" type="number" min="0" value={form.backlogs} onChange={set('backlogs')} /></Field>
              <Field label="10th %"><input className="input" type="number" step="0.1" min="0" max="100" value={form.tenth.percentage} onChange={setNested('tenth', 'percentage')} /></Field>
              <Field label="12th %"><input className="input" type="number" step="0.1" min="0" max="100" value={form.twelfth.percentage} onChange={setNested('twelfth', 'percentage')} /></Field>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 font-semibold text-slate-900">Skills & links</h2>
            <div className="mb-3 flex flex-wrap gap-2">
              {form.skills.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                  {k}
                  <button type="button" onClick={() => setForm({ ...form, skills: form.skills.filter((x) => x !== k) })} aria-label={`Remove ${k}`}><X className="size-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input className="input" placeholder="Add a skill and press Enter" value={skill} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} />
              <Button type="button" variant="secondary" icon={Plus} onClick={addSkill}>Add</Button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Resume link" hint="Google Drive / OneDrive link with view access"><input className="input" type="url" placeholder="https://" value={form.resumeUrl} onChange={set('resumeUrl')} /></Field>
              <Field label="LinkedIn"><input className="input" type="url" placeholder="https://linkedin.com/in/…" value={form.linkedinUrl} onChange={set('linkedinUrl')} /></Field>
            </div>
          </Card>
          <div className="flex justify-end"><Button type="submit" loading={saving}>Save profile</Button></div>
        </form>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-600 text-xl font-semibold text-white">{s.name[0]}</span>
              <div>
                <p className="font-semibold text-slate-900">{s.name}</p>
                <p className="font-mono text-xs text-slate-500">{s.registerNumber}</p>
                <p className="text-sm text-slate-500">{s.branch} · {s.batch} batch</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">My offers</h2>
              <Button size="sm" icon={Plus} onClick={() => setOfferOpen(true)}>Report offer</Button>
            </div>
            {data.placements.length === 0 ? <p className="text-sm text-slate-500">Got an offer? Report it here so the placement cell can count it.</p> : (
              <ul className="space-y-3">
                {data.placements.map((p) => (
                  <li key={p._id} className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 p-3">
                    <div>
                      <p className="font-medium text-slate-900">{p.company}</p>
                      <p className="text-xs text-slate-500">{p.role} · {lpa(p.ctc)} · {formatDate(p.offerDate)}</p>
                      <div className="mt-1.5">{p.verified ? <Badge color="green">Verified</Badge> : <Badge color="amber">Pending verification</Badge>}</div>
                    </div>
                    {!p.verified && <ConfirmButton size="sm" variant="ghost" icon={Trash2} message="Remove this offer?" onConfirm={() => removeOffer(p._id)} />}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      <Modal open={offerOpen} onClose={() => setOfferOpen(false)} title="Report a placement offer">
        {offerOpen && <OfferForm onDone={() => { setOfferOpen(false); reload(); }} />}
      </Modal>
    </>
  );
}
