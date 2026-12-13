import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LogOut, Plus, Search, Ticket, User, Wallet, X } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import HolographicTicket3D from './components/HolographicTicket3D';
import EventCard from './components/EventCard';
import BookingModal from './components/BookingModal';
import MyBookingsView from './components/MyBookingsView';
import AdminEventModal from './components/AdminEventModal';
import CancelRefundModal from './components/CancelRefundModal';
import AuthPageView from './components/AuthPageView';
import ProfileView from './components/ProfileView';
import HelpView from './components/HelpView';

const CATEGORIES = [
  'all',
  'cinema',
  'soundtrack',
  'pop expo',
  'concert',
  'conference',
  'sports',
  'theatre',
];
const PRICE_RANGES = [
  { id: 'all', label: 'All Prices' },
  { id: 'under_400', label: 'Under ₹400', max: 399 },
  { id: '400_500', label: '₹400 – ₹500', min: 400, max: 500 },
  { id: 'above_500', label: 'Above ₹500', min: 501 },
];

export default function App() {
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');

  // activeTab: 'events' | 'bookings' | 'profile' | 'help' | 'auth'
  const [activeTab, setActiveTab] = useState('events');
  const [returnTab, setReturnTab] = useState('events');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [bookingEvent, setBookingEvent] = useState(null);
  const [cancelTargetBooking, setCancelTargetBooking] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [addSeatsEvent, setAddSeatsEvent] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState('20');
  const [addingSeats, setAddingSeats] = useState(false);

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
    const range = PRICE_RANGES.find((r) => r.id === priceFilter);
    const startMs = startDate ? new Date(`${startDate}T00:00:00.000Z`).getTime() : null;
    const endMs = endDate ? new Date(`${endDate}T23:59:59.999Z`).getTime() : null;

    return events.filter((ev) => {
      const matchesCat = category === 'all' || ev.category === category;
      const matchesQuery =
        !q ||
        ev.name.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        (ev.event_code || '').toLowerCase().includes(q);
      const matchesMin = range?.min === undefined || ev.ticket_price >= range.min;
      const matchesMax = range?.max === undefined || ev.ticket_price <= range.max;
      const evMs = ev.date_time ? new Date(ev.date_time).getTime() : null;
      const matchesStart = startMs === null || (evMs !== null && evMs >= startMs);
      const matchesEnd = endMs === null || (evMs !== null && evMs <= endMs);
      return matchesCat && matchesQuery && matchesMin && matchesMax && matchesStart && matchesEnd;
    });
  }, [events, searchQuery, category, priceFilter, startDate, endDate]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    category !== 'all' ||
    priceFilter !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate);

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategory('all');
    setPriceFilter('all');
    setStartDate('');
    setEndDate('');
  };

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

  const handleConfirmBooking = async ({ event, seats, tickets, paymentMethod, paymentDetails }) => {
    const data = seats
      ? await api.createBooking({
          eventId: event.id,
          seats,
          paymentMethod,
          paymentDetails,
        })
      : await api.bookEvent(event.id, {
          tickets,
          paymentMethod,
          paymentDetails,
        });
    setBookings((prev) => [data.booking, ...prev]);
    if (data.event) {
      setEvents((prev) => prev.map((ev) => (ev.id === data.event.id ? data.event : ev)));
    }
    if (data.velvetMoneyBalance !== undefined) {
      setUser((prev) => (prev ? { ...prev, velvet_money_balance: data.velvetMoneyBalance } : prev));
    }
    setBookingEvent(null);
    setActiveTab('bookings');
    const paymentMsg =
      data.booking.paymentStatus === 'paid'
        ? `Paid ₹${Number(data.booking.totalPrice).toFixed(2)} (${data.booking.paymentReference})`
        : `Pay ₹${Number(data.booking.totalPrice).toFixed(2)} on event at the venue box office`;
    setStatusMessage(`Confirmed reservation ${data.booking.reference} — ${paymentMsg}`);
  };

  const handleConfirmCancelBooking = async (bookingId, refundPayload) => {
    setCancellingId(bookingId);
    try {
      const data = await api.cancelBooking(bookingId, refundPayload);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? data.booking : b))
      );
      if (data.event) {
        setEvents((prev) => prev.map((ev) => (ev.id === data.event.id ? data.event : ev)));
      }
      if (data.velvetMoneyBalance !== undefined) {
        setUser((prev) =>
          prev ? { ...prev, velvet_money_balance: data.velvetMoneyBalance } : prev
        );
      }
      setCancelTargetBooking(null);

      if (data.booking.refundMethod === 'velvet_money') {
        setStatusMessage(
          `Cancelled ${data.booking.reference}. ₹${Number(data.booking.refundAmount).toFixed(2)} credited to VelvetMoney (${data.booking.refundReference}).`
        );
      } else if (data.booking.refundMethod === 'bank_account') {
        setStatusMessage(
          `Cancelled ${data.booking.reference}. Bank refund of ₹${Number(data.booking.refundAmount).toFixed(2)} initiated (${data.booking.refundReference}).`
        );
      } else {
        setStatusMessage(`Cancelled booking ${data.booking.reference} and restored seats.`);
      }
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveEvent = async (payload, eventId) => {
    if (eventId) {
      const data = await api.updateEvent(eventId, payload);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? data.event : ev)));
      setStatusMessage(`Updated "${data.event.name}"`);
    } else {
      const data = await api.createEvent(payload);
      setEvents((prev) => [...prev, data.event]);
      setStatusMessage(`Published "${data.event.name}"`);
    }
  };

  const handleAddSeatsSubmit = async (e) => {
    e.preventDefault();
    if (!addSeatsEvent) return;
    setAddingSeats(true);
    try {
      const count = Number(seatsToAdd);
      const data = await api.addEventSeats(addSeatsEvent.id, count);
      setEvents((prev) => prev.map((ev) => (ev.id === addSeatsEvent.id ? data.event : ev)));
      setStatusMessage(`Added ${count} seats to "${data.event.name}".`);
      setAddSeatsEvent(null);
      setSeatsToAdd('20');
    } catch (err) {
      setStatusMessage(err.message || 'Could not add seats.');
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await api.deleteEvent(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setStatusMessage('Event deleted.');
      if (user) {
        loadBookings();
      }
    } catch (err) {
      setStatusMessage(err.message || 'Could not delete event.');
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
      setAuthPassword('');
      setActiveTab(returnTab === 'auth' ? 'events' : returnTab);
      setStatusMessage(`Signed in as ${data.user.email} (${data.user.role}).`);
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
    setCancelTargetBooking(null);
    setBookingEvent(null);
    setActiveTab('events');
    setStatusMessage('You have been logged out.');
  };

  const openAuthPage = (mode = 'login') => {
    setAuthError('');
    setAuthMode(mode);
    if (activeTab !== 'auth') {
      setReturnTab(activeTab);
    }
    setBookingEvent(null);
    setActiveTab('auth');
  };

  return (
    <div className="min-h-screen bg-[#090a0f] text-[#f3f1ec]">
      {/* Realistic Cinema Platform Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#1d202d] bg-[#090a0f]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-7">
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

            <nav className="flex items-center gap-5 text-sm">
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
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`transition ${
                  activeTab === 'profile'
                    ? 'font-medium text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('help')}
                className={`transition ${
                  activeTab === 'help'
                    ? 'font-medium text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Help
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setEditingEvent(null);
                  setShowAdminModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#c8a656]/15 px-3 py-1.5 text-xs font-medium text-[#e5c97b] transition hover:bg-[#c8a656]/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </button>
            )}

            {user ? (
              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  title="Open Profile & VelvetMoney Wallet"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  VelvetMoney: ₹{Number(user.velvet_money_balance || 0).toFixed(0)}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-slate-300 hover:text-white md:inline-flex"
                >
                  <span>{user.email}</span>
                  <span className="rounded bg-[#1b1e2b] px-1.5 py-0.5 text-[10px] uppercase text-[#c8a656]">
                    {user.role}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#252838] px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-500/40 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthPage('login')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#252838] bg-[#12141e] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#c8a656]/50"
              >
                <User className="h-3.5 w-3.5 text-[#c8a656]" />
                Login / Register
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

      {activeTab === 'events' && (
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
            <div className="flex flex-col gap-4 border-b border-[#1d202d] pb-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Upcoming Screenings &amp; Events
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'} available
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search title, venue, or code..."
                      className="w-52 rounded-lg border border-[#252838] bg-[#12141e] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-[#c8a656]/60"
                    />
                  </div>

                  <select
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value)}
                    aria-label="Price Range"
                    className="rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#c8a656]/60"
                  >
                    {PRICE_RANGES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    title="From date"
                    aria-label="From date"
                    className="rounded-lg border border-[#252838] bg-[#12141e] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-[#c8a656]/60"
                  />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    title="To date"
                    aria-label="To date"
                    className="rounded-lg border border-[#252838] bg-[#12141e] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-[#c8a656]/60"
                  />

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-lg border border-[#252838] px-2.5 py-2 text-xs text-[#c8a656] hover:bg-[#171a26]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1 rounded-lg border border-[#252838] bg-[#12141e] p-1 self-start">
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
                No events matched your filters.
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={user?.role === 'admin'}
                    onEdit={(ev) => {
                      setEditingEvent(ev);
                      setShowAdminModal(true);
                    }}
                    onAddSeats={(ev) => {
                      setAddSeatsEvent(ev);
                      setSeatsToAdd('20');
                    }}
                    onDelete={handleDeleteEvent}
                    onBook={handleOpenBooking}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      {activeTab === 'bookings' && (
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
            onSignIn={() => openAuthPage('login')}
            onCancelBooking={(booking) => setCancelTargetBooking(booking)}
            onBrowseEvents={() => setActiveTab('events')}
          />
        </main>
      )}

      {activeTab === 'profile' && (
        <ProfileView
          user={user}
          bookings={bookings}
          onGoToLogin={() => openAuthPage('login')}
          onLogout={handleSignOut}
          onGoToBookings={() => setActiveTab('bookings')}
          onGoToEvents={() => setActiveTab('events')}
        />
      )}

      {activeTab === 'help' && (
        <HelpView
          onGoToEvents={() => setActiveTab('events')}
          onGoToBookings={() => setActiveTab('bookings')}
          onGoToProfile={() => setActiveTab('profile')}
        />
      )}

      {activeTab === 'auth' && (
        <AuthPageView
          authMode={authMode}
          setAuthMode={setAuthMode}
          authEmail={authEmail}
          setAuthEmail={setAuthEmail}
          authPassword={authPassword}
          setAuthPassword={setAuthPassword}
          authRole={authRole}
          setAuthRole={setAuthRole}
          authError={authError}
          setAuthError={setAuthError}
          authLoading={authLoading}
          onSubmit={handleAuthSubmit}
          onBack={() => setActiveTab('events')}
        />
      )}

      {/* Interactive Seat Picker Modal */}
      <AnimatePresence>
        {bookingEvent && (
          <BookingModal
            event={bookingEvent}
            isAuthenticated={Boolean(user)}
            velvetMoneyBalance={user?.velvet_money_balance || 0}
            onRequireAuth={() => openAuthPage('login')}
            onClose={() => setBookingEvent(null)}
            onConfirm={handleConfirmBooking}
          />
        )}
      </AnimatePresence>

      {/* Cancel & Refund Destination Modal */}
      <AnimatePresence>
        {cancelTargetBooking && (
          <CancelRefundModal
            booking={cancelTargetBooking}
            onClose={() => setCancelTargetBooking(null)}
            onConfirm={handleConfirmCancelBooking}
          />
        )}
      </AnimatePresence>

      {/* Admin Add / Edit Event Modal */}
      <AnimatePresence>
        {showAdminModal && (
          <AdminEventModal
            eventToEdit={editingEvent}
            onClose={() => {
              setShowAdminModal(false);
              setEditingEvent(null);
            }}
            onSave={handleSaveEvent}
          />
        )}
      </AnimatePresence>

      {/* Admin Add Seats Modal */}
      <AnimatePresence>
        {addSeatsEvent && (
          <div
            onClick={() => setAddSeatsEvent(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#252838] bg-[#12141e] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold text-white">Add Seats</h3>
                <button
                  type="button"
                  onClick={() => setAddSeatsEvent(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {addSeatsEvent.name} (currently {addSeatsEvent.seats_available} available)
              </p>
              <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Number of seats to add
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={seatsToAdd}
                    onChange={(e) => setSeatsToAdd(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="w-full rounded-lg bg-[#c8a656] py-2.5 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73] disabled:opacity-50"
                >
                  {addingSeats ? 'Updating...' : 'Add Seats'}
                </button>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
