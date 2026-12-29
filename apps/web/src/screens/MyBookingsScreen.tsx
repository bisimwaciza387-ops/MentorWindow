import { useCallback, useEffect, useState } from 'react';
import { api, Booking, TutorSlot } from '../api';
import { formatDate } from './SlotsDirectoryScreen';

export function MyBookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [openSlots, setOpenSlots] = useState<TutorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mine, slots] = await Promise.all([
        api.mine(),
        api.slots({ page: 1, limit: 100, status: 'open' }),
      ]);
      setBookings(mine);
      setOpenSlots(slots.items);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your bookings could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function book(slot: TutorSlot) {
    setBusyId(slot.slotId);
    setError('');
    try {
      await api.book({ tutorProfileId: slot.tutorProfileId, slotId: slot.slotId, notes });
      setNotes('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That slot could not be booked.');
    } finally {
      setBusyId('');
    }
  }

  async function updateBooking(booking: Booking, action: 'cancel' | 'delete') {
    setBusyId(booking._id);
    setError('');
    try {
      if (action === 'cancel') await api.bookingStatus(booking._id, 'canceled');
      else await api.deleteBooking(booking._id);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The booking could not be updated.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="screen-wrap">
      <div className="screen-heading"><div><p className="eyebrow">Your learning plan</p><h1>My bookings</h1><p className="muted">Book an open slot or manage a session you already reserved.</p></div></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {loading && <div className="state-box" role="status"><span className="spinner" />Loading your bookings…</div>}
      {!loading && !error && bookings.length === 0 && <div className="state-box"><span className="state-icon">＋</span><strong>No bookings yet</strong><p>Choose an open slot below to reserve your first session.</p></div>}

      {!loading && bookings.length > 0 && <section className="content-section"><div className="section-heading"><h2>Your sessions</h2><span className="count-pill">{bookings.length}</span></div><div className="booking-list">
        {bookings.map((booking) => <article className="panel booking-card" key={booking._id}>
          <div className="booking-main"><span className={`status status-${booking.status}`}>{booking.status}</span><h3>Booking <code>{booking._id}</code></h3><p className="small-label">Slot <code>{booking.slotId}</code></p>{booking.notes && <p className="muted">{booking.notes}</p>}</div>
          <div className="booking-actions">{booking.status === 'booked' && <button className="button button-quiet" disabled={busyId === booking._id} onClick={() => void updateBooking(booking, 'cancel')}>{busyId === booking._id ? 'Updating…' : 'Cancel session'}</button>}<button className="button button-link" disabled={busyId === booking._id} onClick={() => void updateBooking(booking, 'delete')}>Delete booking</button></div>
        </article>)}
      </div></section>}

      {!loading && <section className="content-section"><div className="section-heading"><div><h2>Open slots</h2><p className="muted">Choose a time that works for you.</p></div></div>
        {openSlots.length === 0 ? <div className="state-box state-compact">No open slots are available right now.</div> : <div className="slot-grid">
          {openSlots.map((slot) => <article className="panel slot-card" key={`${slot.tutorProfileId}-${slot.slotId}`}>
            <div className="card-topline"><span className="skill-tag">{slot.skill}</span><span className="status status-open">open</span></div>
            <h3>{formatDate(slot.startAt)}</h3><p className="small-label">Tutor profile <code>{slot.tutorProfileId.slice(0, 8)}</code></p>
            <label className="notes-label">Note to tutor <input value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} placeholder="What would you like to work on?" /></label>
            <button className="button button-primary button-full" disabled={busyId === slot.slotId} onClick={() => void book(slot)}>{busyId === slot.slotId ? 'Booking…' : 'Book this slot'}</button>
          </article>)}
        </div>}
      </section>}
    </section>
  );
}
