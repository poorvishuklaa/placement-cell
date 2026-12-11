import { useState } from 'react';
import { Link } from 'react-router';
import { Users, Award, IndianRupee, MessagesSquare, CalendarDays } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../../hooks/useFetch.js';
import { Card, ErrorState, PageHeader, Spinner, StatCard, Badge, Empty } from '../../components/ui.jsx';
import { formatDate, lpa, daysUntil } from '../../utils/format.js';

const AXIS = { fontSize: 12, fill: '#64748b' };

export default function Dashboard() {
  const [batch, setBatch] = useState('');
  const { data, loading, error, reload } = useFetch('/stats', batch ? { batch } : undefined);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="Placement overview"
        subtitle="Live numbers from every drive and reported offer"
        actions={
          <select className="input w-40" value={batch} onChange={(e) => setBatch(e.target.value)} aria-label="Batch">
            <option value="">All batches</option>
            {data?.batches?.map((b) => (
              <option key={b} value={b}>{b} batch</option>
            ))}
          </select>
        }
      />
      {loading && !data ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Students" value={data.totals.students} sub={`${data.totals.placedStudents} placed`} icon={Users} />
            <StatCard label="Placement rate" value={`${data.totals.placementRate}%`} sub={`${data.totals.offers} offers in total`} icon={Award} tone="green" />
            <StatCard label="Average CTC" value={lpa(data.totals.avgCtc)} sub={`Highest ${lpa(data.totals.maxCtc)}`} icon={IndianRupee} tone="amber" />
            <StatCard label="Unanswered questions" value={data.totals.openQueries} sub={<Link to="/forum" className="text-brand-600 hover:underline">Open forum</Link>} icon={MessagesSquare} tone="rose" />
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <Card className="p-5 xl:col-span-3">
              <h2 className="font-semibold text-slate-900">Branch-wise placement</h2>
              <p className="text-sm text-slate-500">Placed students vs total students</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer>
                  <BarChart data={data.byBranch} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="branch" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#f1f5f9' }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="total" name="Total" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="placed" name="Placed" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 xl:col-span-2">
              <h2 className="font-semibold text-slate-900">Top recruiters</h2>
              <p className="text-sm text-slate-500">By number of offers</p>
              <ul className="mt-4 divide-y divide-slate-100">
                {data.topRecruiters.length === 0 && <Empty title="No offers yet" />}
                {data.topRecruiters.map((r, i) => (
                  <li key={r.company} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="flex items-center gap-3">
                      <span className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
                      {r.company}
                    </span>
                    <span className="text-slate-500">
                      <span className="font-medium text-slate-900">{r.offers}</span> offers · up to {lpa(r.maxCtc)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <Card className="p-5 xl:col-span-3">
              <h2 className="font-semibold text-slate-900">Year-wise report</h2>
              <p className="text-sm text-slate-500">Students placed and average CTC per batch</p>
              <div className="mt-4 h-64">
                <ResponsiveContainer>
                  <LineChart data={data.byBatch}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="batch" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="l" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis yAxisId="r" orientation="right" tick={AXIS} axisLine={false} tickLine={false} unit=" L" />
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Line yAxisId="l" type="monotone" dataKey="placed" name="Students placed" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line yAxisId="r" type="monotone" dataKey="avgCtc" name="Avg CTC (LPA)" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 xl:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">Upcoming drives</h2>
                <Link to="/drives" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
              </div>
              <ul className="mt-4 space-y-3">
                {data.upcomingDrives.length === 0 && <Empty title="No upcoming drives" />}
                {data.upcomingDrives.map((d) => (
                  <li key={d._id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                    <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><CalendarDays className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{d.company}</p>
                      <p className="truncate text-xs text-slate-500">{d.role} · {lpa(d.ctc)} · {d.applicantCount} applied</p>
                    </div>
                    <Badge color={daysUntil(d.driveDate) <= 3 ? 'amber' : 'blue'}>{formatDate(d.driveDate, { day: 'numeric', month: 'short' })}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
