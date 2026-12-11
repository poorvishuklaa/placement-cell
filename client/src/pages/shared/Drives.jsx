import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, MapPin, CalendarDays, IndianRupee, Users, Pencil, Trash2, Download, ExternalLink, CheckCircle2, XCircle, Search } from 'lucide-react';
import { api, downloadCsv, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, Empty, ErrorState, Field, Modal, PageHeader, Spinner, Table } from '../../components/ui.jsx';
import { BRANCHES, daysUntil, formatDate, lpa, toInputDate } from '../../utils/format.js';

const emptyDrive = {
  company: '', role: '', description: '', location: '', ctc: '', driveDate: '', lastDateToApply: '', contactEmail: '', applyUrl: '',
  eligibility: { branches: [], batch: new Date().getFullYear() + 1, minCgpa: 6, maxBacklogs: 0, minTenth: 0, minTwelfth: 0 },
};

function DriveForm({ initial, onDone }) {
  const [form, setForm] = useState(() =>
    initial
      ? { ...emptyDrive, ...initial, driveDate: toInputDate(initial.driveDate), lastDateToApply: toInputDate(initial.lastDateToApply), eligibility: { ...emptyDrive.eligibility, ...initial.eligibility } }
      : emptyDrive,
  );
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setE = (k) => (e) => setForm({ ...form, eligibility: { ...form.eligibility, [k]: e.target.value } });
  const toggleBranch = (b) => {
    const list = form.eligibility.branches.includes(b) ? form.eligibility.branches.filter((x) => x !== b) : [...form.eligibility.branches, b];
    setForm({ ...form, eligibility: { ...form.eligibility, branches: list } });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const FIELDS = ['company', 'role', 'description', 'location', 'ctc', 'driveDate', 'lastDateToApply', 'contactEmail', 'applyUrl', 'eligibility'];
    const body = Object.fromEntries(FIELDS.filter((k) => form[k] !== '' && form[k] != null).map((k) => [k, form[k]]));
    try {
      if (initial) await api.put(`/drives/${initial._id}`, body);
      else await api.post('/drives', body);
      toast.success(initial ? 'Drive updated' : 'Drive published');
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Company"><input className="input" required value={form.company} onChange={set('company')} /></Field>
      <Field label="Role"><input className="input" required value={form.role} onChange={set('role')} /></Field>
      <Field label="Description" className="sm:col-span-2"><textarea className="input min-h-24" required minLength={10} value={form.description} onChange={set('description')} /></Field>
      <Field label="Location"><input className="input" value={form.location ?? ''} onChange={set('location')} /></Field>
      <Field label="CTC (LPA)"><input className="input" type="number" step="0.1" min="0" value={form.ctc ?? ''} onChange={set('ctc')} /></Field>
      <Field label="Drive date"><input className="input" type="date" required value={form.driveDate} onChange={set('driveDate')} /></Field>
      <Field label="Last date to apply"><input className="input" type="date" required value={form.lastDateToApply} onChange={set('lastDateToApply')} /></Field>
      <Field label="Contact email"><input className="input" type="email" value={form.contactEmail ?? ''} onChange={set('contactEmail')} /></Field>
      <Field label="Company / job link"><input className="input" type="url" placeholder="https://" value={form.applyUrl ?? ''} onChange={set('applyUrl')} /></Field>

      <fieldset className="rounded-lg border border-slate-200 p-4 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold text-slate-900">Eligibility criteria</legend>
        <div className="mb-4">
          <span className="label">Branches <span className="font-normal text-slate-500">(none selected = all)</span></span>
          <div className="flex flex-wrap gap-2">
            {BRANCHES.map((b) => (
              <button type="button" key={b} onClick={() => toggleBranch(b)} className={`rounded-full border px-3 py-1 text-xs font-medium ${form.eligibility.branches.includes(b) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Batch"><input className="input" type="number" value={form.eligibility.batch ?? ''} onChange={setE('batch')} /></Field>
          <Field label="Min CGPA"><input className="input" type="number" step="0.1" min="0" max="10" value={form.eligibility.minCgpa} onChange={setE('minCgpa')} /></Field>
          <Field label="Max backlogs"><input className="input" type="number" min="0" value={form.eligibility.maxBacklogs} onChange={setE('maxBacklogs')} /></Field>
          <Field label="Min 10th %"><input className="input" type="number" min="0" max="100" value={form.eligibility.minTenth} onChange={setE('minTenth')} /></Field>
          <Field label="Min 12th %"><input className="input" type="number" min="0" max="100" value={form.eligibility.minTwelfth} onChange={setE('minTwelfth')} /></Field>
        </div>
      </fieldset>
      <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>{initial ? 'Save changes' : 'Publish drive'}</Button></div>
    </form>
  );
}

function Applicants({ drive }) {
  const { data, loading } = useFetch(`/drives/${drive._id}/applicants`);
  if (loading || !data) return <Spinner />;
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-slate-600">{data.applicants.length} student(s) applied</p>
        <Button size="sm" variant="secondary" icon={Download} onClick={() => downloadCsv(`/drives/${drive._id}/applicants`, {}, `${drive.company}-applicants.csv`)}>Export CSV</Button>
      </div>
      <Table
        rows={data.applicants}
        empty="No applications yet"
        columns={[
          { key: 'registerNumber', label: 'Reg. no', className: 'font-mono text-xs' },
          { key: 'name', label: 'Name' },
          { key: 'branch', label: 'Branch' },
          { key: 'cgpa', label: 'CGPA' },
          { key: 'email', label: 'Email' },
        ]}
      />
    </>
  );
}

function DriveCard({ drive, role, onEdit, onApplicants, onChanged }) {
  const [busy, setBusy] = useState(false);
  const days = daysUntil(drive.driveDate);
  const past = days < 0;

  const act = async (fn, msg) => {
    setBusy(true);
    try {
      const { data } = await fn();
      toast.success(data.message ?? msg);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const e = drive.eligibility ?? {};
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-lg bg-brand-50 text-lg font-semibold text-brand-700">{drive.company[0]}</span>
          <div>
            <h3 className="font-semibold text-slate-900">{drive.company}</h3>
            <p className="text-sm text-slate-500">{drive.role}</p>
          </div>
        </div>
        {past ? <Badge>Completed</Badge> : drive.isOpen ? <Badge color={days <= 3 ? 'amber' : 'blue'}>{days === 0 ? 'Today' : `In ${days} day${days > 1 ? 's' : ''}`}</Badge> : <Badge color="red">Closed</Badge>}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-600">
        <span className="flex items-center gap-1.5"><IndianRupee className="size-4 text-slate-400" />{lpa(drive.ctc)}</span>
        <span className="flex items-center gap-1.5"><MapPin className="size-4 text-slate-400" />{drive.location || '—'}</span>
        <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-slate-400" />{formatDate(drive.driveDate)}</span>
        <span className="flex items-center gap-1.5"><Users className="size-4 text-slate-400" />{drive.applicantCount} applied</span>
      </div>

      <p className="mt-3 line-clamp-3 text-sm text-slate-600">{drive.description}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {e.batch && <Badge>{e.batch} batch</Badge>}
        <Badge>{e.branches?.length ? e.branches.join(', ') : 'All branches'}</Badge>
        {e.minCgpa > 0 && <Badge>CGPA ≥ {e.minCgpa}</Badge>}
        <Badge>{e.maxBacklogs ? `≤ ${e.maxBacklogs} backlogs` : 'No backlogs'}</Badge>
      </div>

      {role === 'student' && !past && (
        <div className={`mt-4 rounded-lg px-3 py-2 text-sm ${drive.isEligible ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
          {drive.isEligible ? (
            <span className="flex items-center gap-1.5"><CheckCircle2 className="size-4" /> You are eligible · apply by {formatDate(drive.lastDateToApply, { day: 'numeric', month: 'short' })}</span>
          ) : (
            <span className="flex items-start gap-1.5"><XCircle className="mt-0.5 size-4 shrink-0" /> Not eligible: {drive.eligibilityGaps.join(', ')}</span>
          )}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {role === 'student' && !past && drive.isOpen && (drive.hasApplied ? (
          <ConfirmButton variant="secondary" loading={busy} message="Withdraw your application?" onConfirm={() => act(() => api.delete(`/drives/${drive._id}/apply`))}>Withdraw</ConfirmButton>
        ) : (
          <Button disabled={!drive.isEligible} loading={busy} onClick={() => act(() => api.post(`/drives/${drive._id}/apply`))}>Apply now</Button>
        ))}
        {role === 'student' && drive.hasApplied && <Badge color="green">Applied</Badge>}
        {role !== 'student' && <Button variant="secondary" size="sm" icon={Users} onClick={onApplicants}>Applicants</Button>}
        {role === 'admin' && (
          <>
            <Button variant="ghost" size="sm" icon={Pencil} onClick={onEdit}>Edit</Button>
            <ConfirmButton variant="ghost" size="sm" icon={Trash2} message={`Delete the ${drive.company} drive?`} onConfirm={() => act(() => api.delete(`/drives/${drive._id}`))}>Delete</ConfirmButton>
          </>
        )}
        {drive.applyUrl && (
          <a href={drive.applyUrl} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            Company page <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>
    </Card>
  );
}

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Completed' },
  { id: 'all', label: 'All' },
];

export default function Drives() {
  const { user } = useAuth();
  const [status, setStatus] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const { data, loading, error, reload } = useFetch('/drives', { status, ...(search.trim().length > 1 && { search: search.trim() }) });
  const close = () => { setModal(null); reload(); };

  return (
    <>
      <PageHeader
        title="Placement drives"
        subtitle={user.role === 'student' ? 'Drives you are eligible for are marked in green' : 'Publish drives and track who has applied'}
        actions={user.role === 'admin' && <Button icon={Plus} onClick={() => setModal({ type: 'form' })}>New drive</Button>}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setStatus(t.id)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === t.id ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search company or role" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : data.items.length === 0 ? (
        <Card><Empty title="No drives here">{status === 'upcoming' ? 'New drives will show up here as soon as they are published.' : 'Try another tab.'}</Empty></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((d) => (
            <DriveCard
              key={d._id}
              drive={d}
              role={user.role}
              onChanged={reload}
              onEdit={() => setModal({ type: 'form', drive: d })}
              onApplicants={() => setModal({ type: 'applicants', drive: d })}
            />
          ))}
        </div>
      )}

      <Modal open={modal?.type === 'form'} onClose={() => setModal(null)} title={modal?.drive ? 'Edit drive' : 'New placement drive'} wide>
        {modal?.type === 'form' && <DriveForm initial={modal.drive} onDone={close} />}
      </Modal>
      <Modal open={modal?.type === 'applicants'} onClose={() => setModal(null)} title={`Applicants · ${modal?.drive?.company ?? ''}`} wide>
        {modal?.type === 'applicants' && <Applicants drive={modal.drive} />}
      </Modal>
    </>
  );
}
