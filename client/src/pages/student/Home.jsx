import { Link } from 'react-router';
import { Briefcase, CheckCircle2, Award, UserRound, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Card, Empty, PageHeader, Spinner, StatCard } from '../../components/ui.jsx';
import { daysUntil, formatDate, lpa } from '../../utils/format.js';

const PROFILE_FIELDS = ['phone', 'gender', 'dateOfBirth', 'cgpa', 'tenth', 'twelfth', 'skills', 'resumeUrl'];

export default function StudentHome() {
  const { user } = useAuth();
  const drives = useFetch('/drives', { status: 'upcoming' });
  const me = useFetch('/students/me');

  const filled = PROFILE_FIELDS.filter((f) => {
    const v = me.data?.student?.[f];
    return Array.isArray(v) ? v.length : v && (typeof v !== 'object' || Object.values(v).some(Boolean));
  }).length;
  const completeness = Math.round((filled / PROFILE_FIELDS.length) * 100);

  const items = drives.data?.items ?? [];
  const eligible = items.filter((d) => d.isEligible && d.isOpen);
  const applied = items.filter((d) => d.hasApplied);
  const offers = me.data?.placements ?? [];

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]} 👋`} subtitle={`${user.branch} · ${user.batch} batch · ${user.registerNumber}`} />
      {drives.loading || me.loading ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Open drives for you" value={eligible.length} sub={`${items.length} upcoming in total`} icon={Briefcase} />
            <StatCard label="Applications" value={applied.length} sub="Upcoming drives you applied to" icon={CheckCircle2} tone="green" />
            <StatCard label="Offers" value={offers.length} sub={offers.length ? `Best ${lpa(Math.max(...offers.map((o) => o.ctc)))}` : 'Report offers from your profile'} icon={Award} tone="amber" />
            <StatCard label="Profile complete" value={`${completeness}%`} sub={<Link to="/profile" className="text-brand-600 hover:underline">Update profile</Link>} icon={UserRound} tone="rose" />
          </div>

          {completeness < 100 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm text-amber-900">Recruiters see your CGPA, marks and resume. Complete your profile so eligibility is checked correctly.</p>
              <Link to="/profile" className="inline-flex items-center gap-1 text-sm font-medium text-amber-900 hover:underline">Complete profile <ArrowRight className="size-4" /></Link>
            </div>
          )}

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Upcoming drives</h2>
              <Link to="/drives" className="text-sm font-medium text-brand-600 hover:underline">See all drives</Link>
            </div>
            {items.length === 0 ? <Empty title="No upcoming drives">We will email you when new drives are announced.</Empty> : (
              <ul className="divide-y divide-slate-100">
                {items.map((d) => (
                  <li key={d._id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 font-semibold text-brand-700">{d.company[0]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{d.company} <span className="font-normal text-slate-500">· {d.role}</span></p>
                      <p className="text-xs text-slate-500">{formatDate(d.driveDate)} · {lpa(d.ctc)} · {d.location}</p>
                    </div>
                    {d.hasApplied ? <Badge color="green">Applied</Badge> : d.isEligible ? <Badge color="blue">Eligible · {daysUntil(d.lastDateToApply)}d left</Badge> : <Badge color="red">Not eligible</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
