import { useState } from 'react';
import toast from 'react-hot-toast';
import { MessageCircleQuestion, Trash2, Pencil } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { Badge, Button, Card, ConfirmButton, Empty, ErrorState, PageHeader, Spinner } from '../../components/ui.jsx';
import { formatDate } from '../../utils/format.js';

function QuestionItem({ q, user, onChanged }) {
  const [answer, setAnswer] = useState('');
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(q.question);
  const [busy, setBusy] = useState(false);
  const isStaff = user.role !== 'student';
  const isMine = q.askedBy?._id === user._id;

  const run = async (fn, msg) => {
    setBusy(true);
    try { await fn(); toast.success(msg); onChanged(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex gap-2">
              <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
              <Button size="sm" loading={busy} onClick={() => run(() => api.patch(`/forum/${q._id}`, { question: text }), 'Question updated').then(() => setEditing(false))}>Save</Button>
            </div>
          ) : (
            <p className="font-medium text-slate-900">{q.question}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            {q.askedBy?.name ?? 'Deleted student'} {q.askedBy?.branch && `· ${q.askedBy.branch} ${q.askedBy.batch}`} · {formatDate(q.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {q.answer?.text ? <Badge color="green">Answered</Badge> : <Badge color="amber">Awaiting answer</Badge>}
          {isMine && !q.answer?.text && !editing && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(true)} aria-label="Edit" />}
          {(isStaff || (isMine && !q.answer?.text)) && (
            <ConfirmButton size="sm" variant="ghost" icon={Trash2} message="Delete this question?" onConfirm={() => run(() => api.delete(`/forum/${q._id}`), 'Question deleted')} />
          )}
        </div>
      </div>

      {q.answer?.text && (
        <div className="mt-4 rounded-lg border-l-4 border-brand-500 bg-brand-50/60 p-3">
          <p className="text-sm text-slate-800">{q.answer.text}</p>
          <p className="mt-1 text-xs text-slate-500">
            {q.answer.answeredBy?.name} · {q.answer.answeredBy?.designation ?? (q.answer.answeredBy?.role === 'admin' ? 'Placement Officer' : '')} · {formatDate(q.answer.answeredAt)}
          </p>
        </div>
      )}

      {isStaff && (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api.post(`/forum/${q._id}/answer`, { answer }), 'Answer posted').then(() => setAnswer(''));
          }}
        >
          <input className="input" placeholder={q.answer?.text ? 'Update the answer…' : 'Write an answer…'} value={answer} onChange={(e) => setAnswer(e.target.value)} required minLength={2} />
          <Button type="submit" variant="secondary" loading={busy}>{q.answer?.text ? 'Update' : 'Answer'}</Button>
        </form>
      )}
    </Card>
  );
}

export default function Forum() {
  const { user } = useAuth();
  const [unanswered, setUnanswered] = useState(false);
  const { data, loading, error, reload } = useFetch('/forum', unanswered ? { unanswered: 'true' } : undefined);
  const [question, setQuestion] = useState('');
  const [posting, setPosting] = useState(false);

  const ask = async (e) => {
    e.preventDefault();
    setPosting(true);
    try { await api.post('/forum', { question }); setQuestion(''); toast.success('Question posted'); reload(); } catch (err) { toast.error(errorMessage(err)); } finally { setPosting(false); }
  };

  return (
    <>
      <PageHeader
        title="Discussion forum"
        subtitle={user.role === 'student' ? 'Ask the placement cell anything about drives and the process' : 'Answer questions from students'}
        actions={
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="size-4 accent-brand-600" checked={unanswered} onChange={(e) => setUnanswered(e.target.checked)} />
            Only unanswered
          </label>
        }
      />
      {user.role === 'student' && (
        <Card className="mb-6 p-4">
          <form onSubmit={ask} className="flex gap-2">
            <MessageCircleQuestion className="mt-2 size-5 shrink-0 text-slate-400" />
            <input className="input" placeholder="Ask a question (at least 10 characters)…" value={question} onChange={(e) => setQuestion(e.target.value)} minLength={10} required />
            <Button type="submit" loading={posting}>Ask</Button>
          </form>
        </Card>
      )}
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : data.items.length === 0 ? <Card><Empty title="No questions yet" /></Card> : (
        <div className="space-y-4">{data.items.map((q) => <QuestionItem key={q._id} q={q} user={user} onChanged={reload} />)}</div>
      )}
    </>
  );
}
