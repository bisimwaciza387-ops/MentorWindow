import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api, getUser, TutorBooking } from '../api';
import { formatDate, shortId } from './SlotsDirectoryScreen';

export function TutorConsoleScreen() {
  const user = getUser();
  const profileKey = useMemo(() => user ? `mentorwindow.tutorProfile.${user.id}` : '', [user]);
  const [profileId, setProfileId] = useState(() => profileKey ? localStorage.getItem(profileKey) ?? '' : '');
  const [profileInput, setProfileInput] = useState(profileId);
  const [skill, setSkill] = useState('');
  const [bio, setBio] = useState('');
  const [startAt, setStartAt] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [bookings, setBookings] = useState<TutorBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadBookedSlots = useCallback(async () => {
    setLoading(true);
    setBookingsError('');
    try {
      setBookings(await api.tutorMine());
    } catch (reason) {
      setBookingsError(reason instanceof Error ? reason.message : 'Tutor bookings could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBookedSlots(); }, [loadBookedSlots]);

  function useExistingProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = profileInput.trim();
    setProfileId(value);
    if (profileKey) localStorage.setItem(profileKey, value);
    setNotice('Tutor profile saved on this device.');
    setError('');
  }

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const profile = await api.createTutorProfile({ skill, bio });
      setProfileId(profile._id);
      setProfileInput(profile._id);
      if (profileKey) localStorage.setItem(profileKey, profile._id);
      setNotice('Your tutor profile is ready. Add an open slot below.');
      setSkill('');
      setBio('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Tutor profile could not be created.');
    } finally {
      setBusy(false);
    }
  }

  async function addSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profileId) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const slot = await api.addTutorSlot(profileId, new Date(startAt).toISOString());
      setNotice(`Open slot added. Slot ID: ${slot.slotId}`);
      setStartAt('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Slot could not be added.');
    } finally {
      setBusy(false);
    }
  }

  async function updateBooking(status: 'completed' | 'canceled', id = bookingId.trim()) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.bookingStatus(id, status);
      setNotice(`Booking marked ${status}.`);
      setBookingId('');
      await loadBookedSlots();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Booking status could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  if (!user || user.role !== 'tutor') {
    return <section className="screen-wrap"><div className="state-box state-error"><strong>Tutor access required</strong><p>Sign in with a tutor account to manage your profile and sessions.</p></div></section>;
  }

  return (
    <section className="screen-wrap">
      <div className="screen-heading"><div><p className="eyebrow">Tutor workspace</p><h1>Your teaching console</h1><p className="muted">Set up your profile, publish a time, and close out completed sessions.</p></div></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {notice && <p className="notice notice-success" role="status">{notice}</p>}

      <div className="tutor-columns">
        {!profileId ? <section className="panel form-panel"><p className="eyebrow">First step</p><h2>Create your tutor profile</h2><p className="muted">Share a skill you can help learners practice.</p>
          <form className="form-stack" onSubmit={createProfile}>
            <label>Skill<input required minLength={2} maxLength={100} value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="For example, data analysis" /></label>
            <label>Short introduction<textarea required maxLength={2000} rows={4} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="What can learners practice with you?" /></label>
            <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Create tutor profile'}</button>
          </form>
          <div className="divider-label"><span>Already have a profile?</span></div>
          <form className="inline-form" onSubmit={useExistingProfile}><label className="sr-only" htmlFor="existing-profile">Tutor profile ID</label><input id="existing-profile" required value={profileInput} onChange={(event) => setProfileInput(event.target.value)} placeholder="Paste your profile ID" /><button className="button button-quiet" type="submit">Use profile</button></form>
        </section> : <section className="panel form-panel"><p className="eyebrow">Your profile</p><h2>Ready for learners</h2><p className="muted">Use your own profile ID to add session times.</p><div className="profile-id">{profileId}</div>
          <form className="form-stack" onSubmit={addSlot}><label>New session time<input type="datetime-local" required value={startAt} onChange={(event) => setStartAt(event.target.value)} /></label><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Add open slot'}</button></form>
        </section>}

        <section className="panel form-panel"><p className="eyebrow">Session follow-up</p><h2>Update a booking</h2><p className="muted">Learners can copy their booking ID from My bookings and share it with you.</p>
          <form className="form-stack" onSubmit={(event) => event.preventDefault()}>
            <label>Booking ID<input value={bookingId} onChange={(event) => setBookingId(event.target.value)} placeholder="Paste booking ID" /></label>
            <div className="button-row"><button className="button button-primary" type="button" disabled={!bookingId.trim() || busy} onClick={() => void updateBooking('completed')}>Mark completed</button><button className="button button-quiet" type="button" disabled={!bookingId.trim() || busy} onClick={() => void updateBooking('canceled')}>Cancel session</button></div>
          </form>
        </section>
      </div>

      <section className="content-section"><div className="section-heading"><div><h2>Your bookings</h2><p className="muted">Bookings across all tutor profiles on your account.</p></div><button className="button button-quiet" onClick={() => void loadBookedSlots()} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button></div>
        {loading && <div className="state-box" role="status"><span className="spinner" />Loading your bookings…</div>}
        {!loading && bookingsError && <div className="state-box state-error"><strong>Bookings couldn’t load</strong><p>{bookingsError}</p><button className="button button-quiet" onClick={() => void loadBookedSlots()}>Try again</button></div>}
        {!loading && !bookingsError && bookings.length === 0 && <div className="state-box">No bookings for your tutor profiles yet.</div>}
        {!loading && !bookingsError && bookings.length > 0 && <div className="booking-list">{bookings.map((booking) => <article className="panel tutor-booking-card" key={booking._id}>
          <div className="tutor-booking-copy"><div className="card-topline"><span className="skill-tag">{booking.tutorProfile?.skill ?? 'Tutor session'}</span><span className={`status status-${booking.status}`}>{booking.status}</span></div>
            <h3>{booking.slot ? formatDate(booking.slot.startAt) : 'Slot details unavailable'}</h3>
            <p className="muted">Learner: {booking.learner?.name || 'Learner'}{booking.learner?.email ? ` · ${booking.learner.email}` : ''}</p>
            <p className="small-label">Booking <code>{booking._id}</code> · Slot <code>{shortId(booking.slotId)}</code></p>
            {booking.notes && <p className="small-label">Note: {booking.notes}</p>}
          </div>
          {booking.status === 'booked' && <div className="booking-actions"><button className="button button-primary" disabled={busy} onClick={() => void updateBooking('completed', booking._id)}>Mark completed</button><button className="button button-quiet" disabled={busy} onClick={() => void updateBooking('canceled', booking._id)}>Cancel session</button></div>}
        </article>)}</div>}
      </section>
    </section>
  );
}
