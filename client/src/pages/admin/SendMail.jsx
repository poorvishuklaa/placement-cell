import { useState } from 'react';
import toast from 'react-hot-toast';
import { Send } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Button, Card, Field, PageHeader } from '../../components/ui.jsx';
import { BRANCHES } from '../../utils/format.js';

export default function SendMail() {
  const { data: drives } = useFetch('/drives', { status: 'all', limit: 100 });
  const [form, setForm] = useState({ type: 'batch', batch: new Date().getFullYear() + 1, branch: '', driveId: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const audience =
      form.type === 'all' ? { type: 'all' }
      : form.type === 'drive' ? { type: 'drive', driveId: form.driveId }
      : { type: 'batch', batch: Number(form.batch), ...(form.branch && { branch: form.branch }) };
    setSending(true);
    try {
      const { data } = await api.post('/mail', { subject: form.subject, message: form.message, audience });
      toast.success(data.delivered === false && data.sent ? `${data.message} (logged to server console: SMTP not configured)` : data.message);
      setForm({ ...form, subject: '', message: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader title="Send email" subtitle="Announce drives, results and reminders to groups of students" />
      <Card className="max-w-2xl p-6">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Send to">
            <select className="input" value={form.type} onChange={set('type')}>
              <option value="batch">A batch (optionally one branch)</option>
              <option value="drive">Applicants of a drive</option>
              <option value="all">All students</option>
            </select>
          </Field>
          {form.type === 'batch' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Batch"><input className="input" type="number" required value={form.batch} onChange={set('batch')} /></Field>
              <Field label="Branch"><select className="input" value={form.branch} onChange={set('branch')}><option value="">All branches</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
            </div>
          )}
          {form.type === 'drive' && (
            <Field label="Drive">
              <select className="input" required value={form.driveId} onChange={set('driveId')}>
                <option value="">Select a drive</option>
                {drives?.items.map((d) => <option key={d._id} value={d._id}>{d.company} – {d.role} ({d.applicantCount} applicants)</option>)}
              </select>
            </Field>
          )}
          <Field label="Subject"><input className="input" required minLength={3} value={form.subject} onChange={set('subject')} /></Field>
          <Field label="Message"><textarea className="input min-h-40" required minLength={5} value={form.message} onChange={set('message')} /></Field>
          <div className="flex justify-end"><Button type="submit" icon={Send} loading={sending}>Send email</Button></div>
        </form>
      </Card>
    </>
  );
}
