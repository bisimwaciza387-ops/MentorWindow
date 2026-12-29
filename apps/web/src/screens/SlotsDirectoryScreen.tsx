import { FormEvent, useEffect, useState } from 'react';
import { api, Page, SlotStatus, TutorSlot } from '../api';

const LIMIT = 6;

export function SlotsDirectoryScreen() {
  const [skillInput, setSkillInput] = useState('');
  const [skill, setSkill] = useState('');
  const [status, setStatus] = useState<SlotStatus | ''>('open');
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Page<TutorSlot> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.slots({ page, limit: LIMIT, skill, status })
      .then((data) => { if (active) setResult(data); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Slots could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, skill, status, retry]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSkill(skillInput.trim());
  }

  return (
    <section className="screen-wrap">
      <div className="screen-heading">
        <div><p className="eyebrow">Find your next session</p><h1>Open tutoring slots</h1><p className="muted">Browse practical peer tutoring by skill and availability.</p></div>
        {result && <span className="count-pill">{result.total} {result.total === 1 ? 'slot' : 'slots'}</span>}
      </div>
      <form className="filter-panel" onSubmit={applyFilters}>
        <label className="skill-filter">Skill<input value={skillInput} onChange={(event) => setSkillInput(event.target.value)} placeholder="For example, web development" /></label>
        <label>Status<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value as SlotStatus | ''); }}><option value="open">Open</option><option value="booked">Booked</option><option value="canceled">Canceled</option><option value="">All statuses</option></select></label>
        <button className="button button-primary" type="submit">Apply filters</button>
      </form>

      {loading && <div className="state-box" role="status"><span className="spinner" />Loading slots…</div>}
      {!loading && error && <div className="state-box state-error" role="alert"><strong>Slots couldn’t load</strong><p>{error}</p><button className="button button-quiet" onClick={() => setRetry((current) => current + 1)}>Try again</button></div>}
      {!loading && !error && result?.items.length === 0 && <div className="state-box"><span className="state-icon">⌕</span><strong>No slots match these filters</strong><p>Try another skill or choose a different status.</p></div>}
      {!loading && !error && result && result.items.length > 0 && <>
        <div className="slot-grid">
          {result.items.map((slot) => <article className="panel slot-card" key={`${slot.tutorProfileId}-${slot.slotId}`}>
            <div className="card-topline"><span className="skill-tag">{slot.skill}</span><span className={`status status-${slot.status}`}>{slot.status}</span></div>
            <h2>{formatDate(slot.startAt)}</h2>
            <p className="muted">Peer tutoring session</p>
            <p className="small-label">Tutor profile <code>{shortId(slot.tutorProfileId)}</code></p>
          </article>)}
        </div>
        <div className="pagination">
          <button className="button button-quiet" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</button>
          <span>Page {result.page} of {Math.max(result.totalPages, 1)}</span>
          <button className="button button-quiet" disabled={page >= result.totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next</button>
        </div>
      </>}
    </section>
  );
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function shortId(value: string): string {
  return value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-5)}` : value;
}
