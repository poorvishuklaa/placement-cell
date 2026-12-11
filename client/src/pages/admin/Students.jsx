import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Plus, Upload, Search, KeyRound, Trash2, Eye } from 'lucide-react';
import { api, downloadCsv, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, Table } from '../../components/ui.jsx';
import { BRANCHES, formatDate, lpa, parseCsv } from '../../utils/format.js';

const thisYear = new Date().getFullYear();

function CredentialsNote({ credentials }) {
  if (!credentials?.length) return null;
  return (
    <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
      <p className="font-medium">Email is not configured, so share these temporary passwords with the students:</p>
      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto font-mono text-xs">
        {credentials.map((c) => (
          <li key={c.registerNumber}>{c.registerNumber} → {c.tempPassword}</li>
        ))}
      </ul>
    </div>
  );
}

function AddStudent({ onDone }) {
  const [form, setForm] = useState({ name: '', email: '', registerNumber: '', branch: 'CSE', batch: thisYear + 1 });
  const [saving, setSaving] = useState(false);
  const [creds, setCreds] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/students', form);
      toast.success(`${data.student.name} added`);
      if (data.tempPassword) setCreds([{ registerNumber: data.student.registerNumber, tempPassword: data.tempPassword }]);
      else onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (creds) {
    return (
      <>
        <CredentialsNote credentials={creds} />
        <div className="mt-4 flex justify-end"><Button onClick={onDone}>Done</Button></div>
      </>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" className="sm:col-span-2"><input className="input" required value={form.name} onChange={set('name')} /></Field>
      <Field label="Email"><input className="input" type="email" required value={form.email} onChange={set('email')} /></Field>
      <Field label="Register number"><input className="input uppercase" required value={form.registerNumber} onChange={set('registerNumber')} /></Field>
      <Field label="Branch">
        <select className="input" value={form.branch} onChange={set('branch')}>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
      </Field>
      <Field label="Pass-out year"><input className="input" type="number" min="2000" max="2100" required value={form.batch} onChange={set('batch')} /></Field>
      <p className="text-xs text-slate-500 sm:col-span-2">A temporary password is generated and emailed to the student. They must change it on first login.</p>
      <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>Add student</Button></div>
    </form>
  );
}

function BulkImport({ onDone }) {
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = parseCsv(await file.text()).map((r) => ({
      name: r.name, email: r.email, registerNumber: r.registerNumber, branch: r.branch?.toUpperCase(), batch: r.batch,
    }));
    setRows(parsed);
    setResult(null);
  };

  const upload = async () => {
    setSaving(true);
    try {
      const { data } = await api.post('/students/bulk', { students: rows });
      setResult(data);
      toast.success(`${data.created} student(s) created`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const sample = 'name,email,registerNumber,branch,batch\nAsha Kumar,asha@example.com,22CS101,CSE,2026\n';
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Upload a CSV with the columns <code className="rounded bg-slate-100 px-1">name, email, registerNumber, branch, batch</code>.{' '}
        <a className="font-medium text-brand-600 hover:underline" href={`data:text/csv;charset=utf-8,${encodeURIComponent(sample)}`} download="students-template.csv">
          Download template
        </a>
      </p>
      <input type="file" accept=".csv,text/csv" onChange={onFile} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700" />
      {rows.length > 0 && !result && (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
          <span>{rows.length} rows ready to import</span>
          <Button size="sm" onClick={upload} loading={saving} icon={Upload}>Import</Button>
        </div>
      )}
      {result && (
        <div className="space-y-2 text-sm">
          <p className="font-medium text-emerald-700">{result.created} created</p>
          {result.failed.length > 0 && (
            <div className="rounded-lg bg-rose-50 p-3 text-rose-800">
              <p className="font-medium">{result.failed.length} row(s) skipped</p>
              <ul className="mt-1 max-h-32 list-inside list-disc overflow-y-auto text-xs">
                {result.failed.map((f) => <li key={f.row}>Row {f.row}: {f.message}</li>)}
              </ul>
            </div>
          )}
          <CredentialsNote credentials={result.credentials} />
          <div className="flex justify-end"><Button onClick={onDone}>Done</Button></div>
        </div>
      )}
    </div>
  );
}

function StudentDetails({ id }) {
  const { data, loading } = useFetch(`/students/${id}`);
  if (loading || !data) return <Spinner />;
  const { student: s, placements, drives } = data;
  const row = (label, value) => (
    <div><dt className="text-xs text-slate-500">{label}</dt><dd className="text-sm font-medium text-slate-900">{value || '—'}</dd></div>
  );
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {row('Register no', s.registerNumber)}
        {row('Branch / batch', `${s.branch} · ${s.batch}`)}
        {row('Email', s.email)}
        {row('Phone', s.phone)}
        {row('CGPA', s.cgpa)}
        {row('Backlogs', s.backlogs)}
        {row('10th', s.tenth?.percentage && `${s.tenth.percentage}%`)}
        {row('12th', s.twelfth?.percentage && `${s.twelfth.percentage}%`)}
        {row('Date of birth', s.dateOfBirth && formatDate(s.dateOfBirth))}
      </dl>
      {s.skills?.length > 0 && <div className="flex flex-wrap gap-1.5">{s.skills.map((k) => <Badge key={k} color="blue">{k}</Badge>)}</div>}
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Offers</h3>
        {placements.length === 0 ? <p className="text-sm text-slate-500">No offers yet</p> : (
          <ul className="space-y-1 text-sm">{placements.map((p) => <li key={p._id}>{p.company} · {lpa(p.ctc)} {p.verified ? <Badge color="green">Verified</Badge> : <Badge color="amber">Pending</Badge>}</li>)}</ul>
        )}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Applied drives</h3>
        {drives.length === 0 ? <p className="text-sm text-slate-500">Has not applied to any drive</p> : (
          <ul className="space-y-1 text-sm">{drives.map((d) => <li key={d._id}>{d.company} – {d.role} ({formatDate(d.driveDate)})</li>)}</ul>
        )}
      </div>
    </div>
  );
}

export default function Students() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [filters, setFilters] = useState({ page: 1, limit: 15, search: '', branch: '', batch: '', placed: '' });
  const [modal, setModal] = useState(null);
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
  const { data, loading, error, reload } = useFetch('/students', params);
  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value, page: 1 });
  const close = () => { setModal(null); reload(); };

  const resetPassword = async (s) => {
    try {
      const { data: res } = await api.post(`/students/${s._id}/reset-password`);
      if (res.tempPassword) window.alert(`New temporary password for ${s.registerNumber}: ${res.tempPassword}`);
      else toast.success('New password emailed to the student');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async (s) => {
    try {
      await api.delete(`/students/${s._id}`);
      toast.success('Student deleted');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const columns = [
    { key: 'registerNumber', label: 'Reg. no', className: 'font-mono text-xs' },
    { key: 'name', label: 'Name', render: (s) => <div><p className="font-medium text-slate-900">{s.name}</p><p className="text-xs text-slate-500">{s.email}</p></div> },
    { key: 'branch', label: 'Branch' },
    { key: 'batch', label: 'Batch' },
    { key: 'cgpa', label: 'CGPA', render: (s) => s.cgpa?.toFixed(2) ?? '—' },
    {
      key: 'status', label: 'Status',
      render: (s) => (s.offerCount ? <Badge color="green">{s.offerCount} offer{s.offerCount > 1 ? 's' : ''} · {lpa(s.bestCtc)}</Badge> : <Badge>Not placed</Badge>),
    },
    {
      key: 'actions', label: '', className: 'text-right',
      render: (s) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={Eye} onClick={() => setModal({ type: 'view', student: s })} aria-label="View" />
          {isAdmin && <Button size="sm" variant="ghost" icon={KeyRound} title="Reset password" onClick={() => resetPassword(s)} />}
          {isAdmin && <ConfirmButton size="sm" variant="ghost" icon={Trash2} message={`Delete ${s.name}? Their offers and applications will also be removed.`} onConfirm={() => remove(s)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Students"
        subtitle="Search, filter and manage every registered student"
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={() => downloadCsv('/students', params, 'students.csv')}>Export CSV</Button>
            {isAdmin && <Button variant="secondary" icon={Upload} onClick={() => setModal({ type: 'bulk' })}>Import CSV</Button>}
            {isAdmin && <Button icon={Plus} onClick={() => setModal({ type: 'add' })}>Add student</Button>}
          </>
        }
      />
      <Card>
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
            <input className="input pl-9" placeholder="Name, email or reg. no" value={filters.search} onChange={setFilter('search')} />
          </div>
          <select className="input" value={filters.branch} onChange={setFilter('branch')} aria-label="Branch">
            <option value="">All branches</option>
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
          <input className="input" type="number" placeholder="Batch (e.g. 2026)" value={filters.batch} onChange={setFilter('batch')} />
          <select className="input" value={filters.placed} onChange={setFilter('placed')} aria-label="Placement status">
            <option value="">Any status</option>
            <option value="true">Placed</option>
            <option value="false">Not placed</option>
          </select>
        </div>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : (
          <>
            <Table columns={columns} rows={data.items} empty="No students match these filters" />
            <Pagination page={data.page} limit={data.limit} total={data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </Card>

      <Modal open={modal?.type === 'add'} onClose={close} title="Add student"><AddStudent onDone={close} /></Modal>
      <Modal open={modal?.type === 'bulk'} onClose={close} title="Import students from CSV"><BulkImport onDone={close} /></Modal>
      <Modal open={modal?.type === 'view'} onClose={() => setModal(null)} title={modal?.student?.name} wide>
        {modal?.type === 'view' && <StudentDetails id={modal.student._id} />}
      </Modal>
    </>
  );
}
