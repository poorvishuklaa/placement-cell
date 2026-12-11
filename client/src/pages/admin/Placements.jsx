import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Check, Undo2, Trash2 } from 'lucide-react';
import { api, downloadCsv, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, ErrorState, PageHeader, Spinner, Table } from '../../components/ui.jsx';
import { formatDate, lpa } from '../../utils/format.js';

export default function Placements() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [filters, setFilters] = useState({ batch: '', verified: '' });
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  const { data, loading, error, reload } = useFetch('/placements', params);

  const run = async (fn, msg) => {
    try { await fn(); toast.success(msg); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  const columns = [
    { key: 'student', label: 'Student', render: (p) => <div><p className="font-medium text-slate-900">{p.student.name}</p><p className="font-mono text-xs text-slate-500">{p.student.registerNumber}</p></div> },
    { key: 'branch', label: 'Branch', render: (p) => `${p.student.branch} · ${p.student.batch}` },
    { key: 'company', label: 'Company', render: (p) => <div><p className="font-medium">{p.company}</p><p className="text-xs text-slate-500">{p.role}</p></div> },
    { key: 'ctc', label: 'CTC', render: (p) => lpa(p.ctc) },
    { key: 'offerDate', label: 'Offer date', render: (p) => formatDate(p.offerDate) },
    { key: 'verified', label: 'Status', render: (p) => (p.verified ? <Badge color="green">Verified</Badge> : <Badge color="amber">Pending review</Badge>) },
    ...(isAdmin ? [{
      key: 'actions', label: '', className: 'text-right',
      render: (p) => (
        <div className="flex justify-end gap-1">
          {p.verified ? (
            <Button size="sm" variant="ghost" icon={Undo2} onClick={() => run(() => api.patch(`/placements/${p._id}/verify`, { verified: false }), 'Marked as pending')}>Unverify</Button>
          ) : (
            <Button size="sm" variant="secondary" icon={Check} onClick={() => run(() => api.patch(`/placements/${p._id}/verify`, { verified: true }), 'Offer verified')}>Verify</Button>
          )}
          <ConfirmButton size="sm" variant="ghost" icon={Trash2} message="Delete this placement record?" onConfirm={() => run(() => api.delete(`/placements/${p._id}`), 'Removed')} />
        </div>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Placements"
        subtitle="Offers reported by students. Verify them against the offer letters."
        actions={<Button variant="secondary" icon={Download} onClick={() => downloadCsv('/placements', params, 'placements.csv')}>Export CSV</Button>}
      />
      <Card>
        <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4">
          <input className="input w-44" type="number" placeholder="Batch (e.g. 2025)" value={filters.batch} onChange={(e) => setFilters({ ...filters, batch: e.target.value })} />
          <select className="input w-44" value={filters.verified} onChange={(e) => setFilters({ ...filters, verified: e.target.value })} aria-label="Verification">
            <option value="">All offers</option>
            <option value="false">Pending review</option>
            <option value="true">Verified</option>
          </select>
          {data && <span className="ml-auto self-center text-sm text-slate-500">{data.items.length} offers</span>}
        </div>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : <Table columns={columns} rows={data.items} empty="No offers recorded yet" />}
      </Card>
    </>
  );
}
