import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Plus, Search, Ticket, User, X } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import HolographicTicket3D from './components/HolographicTicket3D';
import EventCard from './components/EventCard';
import BookingModal from './components/BookingModal';
import MyBookingsView from './components/MyBookingsView';
import AdminEventModal from './components/AdminEventModal';

const CATEGORIES = ['all', 'cinema', 'soundtrack', 'pop expo'];

export default function App() {
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');

  const [activeTab, setActiveTab] = useState('events');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');

  const [bookingEvent, setBookingEvent] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authRole, setAuthRole] = useState('user');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const loadEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError('');
    try {
      const data = await api.listEvents();
      setEvents(data.events || []);
    } catch (err) {
      setEventsError(err.message || 'Unable to connect to the booking server.');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!getStoredToken()) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const data = await api.listBookings();
      setBookings(data.bookings || []);
    } catch {
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();

    const token = getStoredToken();
    if (token) {
      api
        .me()
        .then((data) => {
          setUser(data.user);
          return loadBookings();
        })
        .catch(() => {
          setStoredToken(null);
          setUser(null);
        });
    }
  }, [loadEvents, loadBookings]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesCat = category === 'all' || ev.category === category;
      const matchesQuery =
        !q || ev.name.toLowerCase().includes(q) || ev.venue.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [events, searchQuery, category]);

  const handleOpenBooking = async (event) => {
    setBookingEvent(event);
    try {
      const data = await api.getEvent(event.id);
      if (data.event) {
        setBookingEvent(data.event);
        setEvents((prev) => prev.map((ev) => (ev.id === data.event.id ? data.event : ev)));
      }
    } catch {
      // Keep the card event snapshot if refresh fails
    }
  };

  const handleConfirmBooking = async ({ event, seats }) => {
    const data = await api.createBooking({ eventId: event.id, seats });
    setBookings((prev) => [data.booking, ...prev]);
    if (data.event) {
      setEvents((prev) => prev.map((ev) => (ev.id === data.event.id ? data.event : ev)));
    }
    setBookingEvent(null);
    setActiveTab('bookings');
    setStatusMessage(`Confirmed reservation ${data.booking.reference}`);
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      const data = await api.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? data.booking : b))
      );
      if (data.event) {
        setEvents((prev) => prev.map((ev) => (ev.id === data.event.id ? data.event : ev)));
      }
    } finally {
      setCancellingId(null);
    }
  };

  const handleCreateEvent = async (payload) => {
    const data = await api.createEvent(payload);
    setEvents((prev) => [...prev, data.event]);
    setStatusMessage(`Published "${data.event.name}"`);
  };

  const handleDeleteEvent = async (eventId) => {
    await api.deleteEvent(eventId);
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    if (user) {
      loadBookings();
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const data =
        authMode === 'login'
          ? await api.login({ email: authEmail, password: authPassword })
          : await api.register({ email: authEmail, password: authPassword, role: authRole });

      setStoredToken(data.token);
      setUser(data.user);
      setShowAuthModal(false);
      setAuthPassword('');
      await loadBookings();
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setUser(null);
    setBookings([]);
    setStatusMessage('');
  };

  const openAuthModal = () => {
    setAuthError('');
    setShowAuthModal(true);
  };

  return (
    <div className="min-h-screen bg-[#090a0f] text-[#f3f1ec]">
      {/* Realistic Cinema Platform Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#1d202d] bg-[#090a0f]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className="flex items-center gap-2.5 text-left"
            >
              <Ticket className="h-5 w-5 text-[#c8a656]" />
              <span className="font-serif text-xl font-semibold tracking-tight text-white">
                Velvet &amp; Reel
              </span>
            </button>

            <nav className="flex items-center gap-6 text-sm">
              <button
                type="button"
                onClick={() => setActiveTab('events')}
                className={`transition ${
                  activeTab === 'events'
                    ? 'font-medium text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Events
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className={`flex items-center gap-1.5 transition ${
                  activeTab === 'bookings'
                    ? 'font-medium text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>My Bookings</span>
                <span className="rounded-full bg-[#1b1e2b] px-2 py-0.5 text-[11px] text-[#c8a656]">
                  {bookings.filter((b) => b.status === 'confirmed').length}
                </span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#c8a656]/15 px-3 py-1.5 text-xs font-medium text-[#e5c97b] transition hover:bg-[#c8a656]/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-xs text-slate-300 sm:inline">
                  {user.email}{' '}
                  <span className="ml-1 rounded bg-[#1b1e2b] px-1.5 py-0.5 text-[10px] uppercase text-[#c8a656]">
                    {user.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg border border-[#252838] px-3 py-1.5 text-xs text-slate-300 hover:bg-[#171a26]"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#252838] bg-[#12141e] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#c8a656]/50"
              >
                <User className="h-3.5 w-3.5 text-[#c8a656]" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {statusMessage && (
        <div className="border-b border-[#c8a656]/30 bg-[#c8a656]/10 px-6 py-2 text-center text-xs text-[#e5c97b]">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="ml-3 text-slate-300 underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'events' ? (
        <main>
          {/* Editorial Cinema Hero with Atmospheric Backdrop & Seamless 3D Pass */}
          <section className="relative overflow-hidden border-b border-[#1d202d]">
            <div className="absolute inset-0">
              <img
                src="/images/cinema-premiere.jpg"
                alt=""
                className="h-full w-full object-cover opacity-20"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090a0f] via-[#090a0f]/90 to-[#090a0f]/75" />
            </div>

            <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 lg:grid-cols-12 lg:py-16">
              <div className="space-y-5 lg:col-span-6">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-[#c8a656]">
                  <span>Now Booking</span>
                  <span>•</span>
                  <span>Winter Season 2026</span>
                </div>

                <h1 className="font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl">
                  Midnight 35mm &amp; Live Pop Culture
                </h1>

                <p className="max-w-lg text-base leading-relaxed text-slate-300">
                  Reserve seats for archival 35mm premieres, soundtrack listening sessions, and
                  rooftop screenings at Grand Imperial Theatre and partner venues.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={events.length === 0 || events[0]?.seats_available === 0}
                    onClick={() => events[0] && handleOpenBooking(events[0])}
                    className="rounded-lg bg-[#c8a656] px-5 py-2.5 text-sm font-semibold text-[#090a0f] transition hover:bg-[#dcbe73] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Book Featured Screening
                  </button>
                  <a
                    href="#catalog"
                    className="rounded-lg border border-[#2a2e3e] bg-[#12141e]/80 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-[#c8a656]/40"
                  >
                    View All Events
                  </a>
                </div>
              </div>

              {/* Seamless Floating 3D Ticket (No Bordered Box) */}
              <div className="lg:col-span-6">
                <HolographicTicket3D />
              </div>
            </div>
          </section>

          {/* Events Catalog */}
          <section id="catalog" className="mx-auto max-w-6xl px-6 py-12">
            <div className="flex flex-col justify-between gap-4 border-b border-[#1d202d] pb-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-white">
                  Upcoming Screenings &amp; Events
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'} available
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title or venue..."
                    className="w-56 rounded-lg border border-[#252838] bg-[#12141e] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-[#c8a656]/60"
                  />
                </div>

                <div className="flex gap-1 rounded-lg border border-[#252838] bg-[#12141e] p-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                        category === cat
                          ? 'bg-[#c8a656] text-[#090a0f]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {eventsLoading ? (
              <div className="mt-8 rounded-xl border border-[#222533] bg-[#12141e] p-10 text-center text-sm text-slate-400">
                Loading screenings &amp; events...
              </div>
            ) : eventsError ? (
              <div className="mt-8 rounded-xl border border-rose-500/35 bg-rose-500/10 p-8 text-center text-sm text-rose-200">
                <p>{eventsError}</p>
                <button
                  type="button"
                  onClick={loadEvents}
                  className="mt-4 rounded-lg bg-[#c8a656] px-4 py-2 text-xs font-semibold text-[#090a0f]"
                >
                  Retry
                </button>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="mt-8 rounded-xl border border-[#222533] bg-[#12141e] p-10 text-center text-sm text-slate-400">
                No events matched “{searchQuery}”.
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={user?.role === 'admin'}
                    onDelete={handleDeleteEvent}
                    onBook={handleOpenBooking}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      ) : (
        <main className="mx-auto max-w-4xl px-6 py-12">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="font-serif text-3xl font-semibold text-white">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-400">
                Manage your confirmed tickets and seat reservations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className="text-xs font-medium text-[#c8a656] hover:underline"
            >
              ← Back to Events
            </button>
          </div>

          <MyBookingsView
            bookings={bookings}
            isAuthenticated={Boolean(user)}
            loading={bookingsLoading}
            cancellingId={cancellingId}
            onSignIn={openAuthModal}
            onCancelBooking={handleCancelBooking}
            onBrowseEvents={() => setActiveTab('events')}
          />
        </main>
      )}

      {/* Interactive Seat Picker Modal */}
      <AnimatePresence>
        {bookingEvent && (
          <BookingModal
            event={bookingEvent}
            isAuthenticated={Boolean(user)}
            onRequireAuth={openAuthModal}
            onClose={() => setBookingEvent(null)}
            onConfirm={handleConfirmBooking}
          />
        )}
      </AnimatePresence>

      {/* Admin Add Event Modal */}
      <AnimatePresence>
        {showAdminModal && (
          <AdminEventModal
            onClose={() => setShowAdminModal(false)}
            onCreate={handleCreateEvent}
          />
        )}
      </AnimatePresence>

      {/* Clean Sign In / Register Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div
            onClick={() => setShowAuthModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#252838] bg-[#12141e] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-semibold text-white">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                {authError && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {authError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300">Email</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
                  />
                </div>

                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300">Account Role</label>
                    <select
                      value={authRole}
                      onChange={(e) => setAuthRole(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
                    >
                      <option value="user">User (Customer)</option>
                      <option value="admin">Admin (Event Manager)</option>
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-lg bg-[#c8a656] py-2.5 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73] disabled:opacity-50"
                >
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'login'
                    ? 'Sign In'
                    : 'Register'}
                </button>
              </form>

              <p className="mt-4 text-center text-xs text-slate-400">
                {authMode === 'login' ? 'New to Velvet & Reel?' : 'Already have an account?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                  }}
                  className="font-medium text-[#c8a656] hover:underline"
                >
                  {authMode === 'login' ? 'Create account' : 'Sign in'}
                </button>
              </p>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
