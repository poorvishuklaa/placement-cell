import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Button, Card, ConfirmButton, ErrorState, Field, Modal, PageHeader, Spinner, Table } from '../../components/ui.jsx';
import { formatDate } from '../../utils/format.js';

function MemberForm({ onDone }) {
  const [form, setForm] = useState({ name: '', email: '', designation: '', password: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.post('/execom', form); toast.success('Member added'); onDone(); } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name"><input className="input" required value={form.name} onChange={set('name')} /></Field>
      <Field label="Email"><input className="input" type="email" required value={form.email} onChange={set('email')} /></Field>
      <Field label="Designation"><input className="input" required placeholder="e.g. Student Coordinator" value={form.designation} onChange={set('designation')} /></Field>
      <Field label="Initial password" hint="At least 8 characters with a letter and a number"><input className="input" type="password" required value={form.password} onChange={set('password')} /></Field>
      <div className="flex justify-end"><Button type="submit" loading={saving}>Add member</Button></div>
    </form>
  );
}

export default function Execom() {
  const { data, loading, error, reload } = useFetch('/execom');
  const [open, setOpen] = useState(false);
  const remove = async (m) => {
    try { await api.delete(`/execom/${m._id}`); toast.success('Member removed'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };
  return (
    <>
      <PageHeader title="Execom members" subtitle="Student coordinators who help run drives, the forum and bills" actions={<Button icon={Plus} onClick={() => setOpen(true)}>Add member</Button>} />
      <Card>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : (
          <Table
            rows={data.items}
            empty="No execom members yet"
            columns={[
              { key: 'name', label: 'Name', render: (m) => <span className="font-medium text-slate-900">{m.name}</span> },
              { key: 'designation', label: 'Designation' },
              { key: 'email', label: 'Email' },
              { key: 'lastLoginAt', label: 'Last login', render: (m) => formatDate(m.lastLoginAt) },
              { key: 'actions', label: '', className: 'text-right', render: (m) => <ConfirmButton size="sm" variant="ghost" icon={Trash2} message={`Remove ${m.name}?`} onConfirm={() => remove(m)} /> },
            ]}
          />
        )}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add execom member">{open && <MemberForm onDone={() => { setOpen(false); reload(); }} />}</Modal>
    </>
  );
}
