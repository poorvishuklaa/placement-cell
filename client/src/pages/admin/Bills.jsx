import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, ErrorState, Field, Modal, PageHeader, Spinner, StatCard, Table } from '../../components/ui.jsx';
import { formatDate, rupees, toInputDate } from '../../utils/format.js';

const CATEGORIES = ['Travel', 'Food', 'Printing', 'Event', 'Other'];

function BillForm({ onDone }) {
  const [form, setForm] = useState({ title: '', amount: '', date: toInputDate(new Date()), category: 'Other', description: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.post('/bills', form); toast.success('Bill added'); onDone(); } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" className="sm:col-span-2"><input className="input" required value={form.title} onChange={set('title')} /></Field>
      <Field label="Amount (₹)"><input className="input" type="number" min="0" required value={form.amount} onChange={set('amount')} /></Field>
      <Field label="Date"><input className="input" type="date" required value={form.date} onChange={set('date')} /></Field>
      <Field label="Category"><select className="input" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Description" className="sm:col-span-2"><textarea className="input" value={form.description} onChange={set('description')} /></Field>
      <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>Save bill</Button></div>
    </form>
  );
}

export default function Bills() {
  const { data, loading, error, reload } = useFetch('/bills');
  const [open, setOpen] = useState(false);

  const remove = async (b) => {
    try { await api.delete(`/bills/${b._id}`); toast.success('Bill deleted'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Bills & expenses" subtitle="Track what the placement cell spends on drives and events" actions={<Button icon={Plus} onClick={() => setOpen(true)}>Add bill</Button>} />
      {loading && !data ? <Spinner /> : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total spent" value={rupees(data.total)} sub={`${data.items.length} bills`} />
            {data.byCategory.slice(0, 3).map((c) => <StatCard key={c._id} label={c._id} value={rupees(c.total)} sub={`${c.count} bill(s)`} />)}
          </div>
          <Card>
            <Table
              rows={data.items}
              empty="No bills recorded"
              columns={[
                { key: 'title', label: 'Title', render: (b) => <div><p className="font-medium text-slate-900">{b.title}</p>{b.description && <p className="text-xs text-slate-500">{b.description}</p>}</div> },
                { key: 'category', label: 'Category', render: (b) => <Badge>{b.category}</Badge> },
                { key: 'date', label: 'Date', render: (b) => formatDate(b.date) },
                { key: 'amount', label: 'Amount', render: (b) => <span className="font-medium">{rupees(b.amount)}</span> },
                { key: 'createdBy', label: 'Added by', render: (b) => b.createdBy?.name ?? '—' },
                { key: 'actions', label: '', className: 'text-right', render: (b) => <ConfirmButton size="sm" variant="ghost" icon={Trash2} message="Delete this bill?" onConfirm={() => remove(b)} /> },
              ]}
            />
          </Card>
        </>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add bill">{open && <BillForm onDone={() => { setOpen(false); reload(); }} />}</Modal>
    </>
  );
}
