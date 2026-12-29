import { useEffect, useState } from 'react';
import { clearSession, getToken, getUser } from './api';
import { AuthScreen } from './screens/AuthScreen';
import { MyBookingsScreen } from './screens/MyBookingsScreen';
import { SlotsDirectoryScreen } from './screens/SlotsDirectoryScreen';
import { TutorConsoleScreen } from './screens/TutorConsoleScreen';

type Screen = 'login' | 'slots' | 'bookings' | 'tutor';

function currentScreen(): Screen {
  const value = window.location.hash.slice(1);
  return value === 'slots' || value === 'bookings' || value === 'tutor' ? value : 'login';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(currentScreen);
  const [sessionVersion, setSessionVersion] = useState(0);
  const user = getUser();
  const authenticated = Boolean(getToken() && user);

  useEffect(() => {
    const syncScreen = () => setScreen(currentScreen());
    const syncSession = () => setSessionVersion((version) => version + 1);
    window.addEventListener('hashchange', syncScreen);
    window.addEventListener('mentorwindow:session', syncSession);
    return () => {
      window.removeEventListener('hashchange', syncScreen);
      window.removeEventListener('mentorwindow:session', syncSession);
    };
  }, []);

  function navigate(next: Screen) {
    window.location.hash = `#${next}`;
    setScreen(next);
  }

  function logout() {
    clearSession();
    navigate('login');
  }

  const visibleScreen = authenticated ? (screen === 'login' ? 'slots' : screen) : 'login';
  void sessionVersion;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#slots" onClick={(event) => { event.preventDefault(); navigate('slots'); }} aria-label="MentorWindow home">
          <span className="brand-mark">M</span><span>Mentor<span className="brand-light">Window</span></span>
        </a>
        {authenticated && user ? <>
          <nav className="main-nav" aria-label="Main navigation">
            <button className={visibleScreen === 'slots' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('slots')}>Find a slot</button>
            {user.role === 'learner' && <button className={visibleScreen === 'bookings' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('bookings')}>My bookings</button>}
            {user.role === 'tutor' && <button className={visibleScreen === 'tutor' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('tutor')}>Tutor console</button>}
          </nav>
          <div className="account-chip"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="account-name">{user.name}</span><button className="logout-button" onClick={logout}>Sign out</button></div>
        </> : <span className="topbar-note">Peer tutoring for practical skills</span>}
      </header>
      <main>
        {visibleScreen === 'login' && <AuthScreen onSuccess={() => navigate('slots')} />}
        {visibleScreen === 'slots' && <SlotsDirectoryScreen />}
        {visibleScreen === 'bookings' && <MyBookingsScreen />}
        {visibleScreen === 'tutor' && <TutorConsoleScreen />}
      </main>
      <footer className="footer"><span>MentorWindow</span><span>Practical skills, shared peer to peer.</span></footer>
    </div>
  );
}
