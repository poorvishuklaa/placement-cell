import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, ExternalLink, Mail } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, Empty, ErrorState, Field, Modal, PageHeader, Spinner } from '../../components/ui.jsx';
import { lpa } from '../../utils/format.js';

function AlumniForm({ onDone }) {
  const [form, setForm] = useState({ name: '', email: '', batch: '', branch: '', company: '', designation: '', ctc: '', linkedinUrl: '', willingToMentor: false });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
    try { await api.post('/alumni', body); toast.success('Alumni added'); onDone(); } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name"><input className="input" required value={form.name} onChange={set('name')} /></Field>
      <Field label="Email"><input className="input" type="email" required value={form.email} onChange={set('email')} /></Field>
      <Field label="Batch"><input className="input" type="number" value={form.batch} onChange={set('batch')} /></Field>
      <Field label="Branch"><input className="input" value={form.branch} onChange={set('branch')} /></Field>
      <Field label="Company"><input className="input" value={form.company} onChange={set('company')} /></Field>
      <Field label="Designation"><input className="input" value={form.designation} onChange={set('designation')} /></Field>
      <Field label="CTC (LPA)"><input className="input" type="number" step="0.1" value={form.ctc} onChange={set('ctc')} /></Field>
      <Field label="LinkedIn"><input className="input" type="url" value={form.linkedinUrl} onChange={set('linkedinUrl')} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" className="size-4 accent-brand-600" checked={form.willingToMentor} onChange={(e) => setForm({ ...form, willingToMentor: e.target.checked })} />
        Willing to mentor current students
      </label>
      <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>Save</Button></div>
    </form>
  );
}

export default function Alumni() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/alumni');
  const [open, setOpen] = useState(false);
  const remove = async (a) => {
    try { await api.delete(`/alumni/${a._id}`); toast.success('Removed'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };
  return (
    <>
      <PageHeader
        title="Alumni network"
        subtitle="Seniors who are happy to share interview tips and referrals"
        actions={user.role === 'admin' && <Button icon={Plus} onClick={() => setOpen(true)}>Add alumni</Button>}
      />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : data.items.length === 0 ? <Card><Empty title="No alumni added yet" /></Card> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((a) => (
            <Card key={a._id} className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-slate-900 font-semibold text-white">{a.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                  <div>
                    <p className="font-semibold text-slate-900">{a.name}</p>
                    <p className="text-sm text-slate-500">{a.designation}{a.company && ` · ${a.company}`}</p>
                  </div>
                </div>
                {user.role === 'admin' && <ConfirmButton size="sm" variant="ghost" icon={Trash2} message={`Remove ${a.name}?`} onConfirm={() => remove(a)} />}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {a.batch && <Badge>{a.branch} {a.batch}</Badge>}
                {a.ctc && <Badge>{lpa(a.ctc)}</Badge>}
                {a.willingToMentor && <Badge color="green">Open to mentoring</Badge>}
              </div>
              <div className="mt-4 flex gap-4 text-sm">
                <a href={`mailto:${a.email}`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"><Mail className="size-4" />Email</a>
                {a.linkedinUrl && <a href={a.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"><ExternalLink className="size-4" />LinkedIn</a>}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add alumni" wide>{open && <AlumniForm onDone={() => { setOpen(false); reload(); }} />}</Modal>
    </>
  );
}
