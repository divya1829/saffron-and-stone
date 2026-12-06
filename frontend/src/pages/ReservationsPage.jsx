import { useEffect, useState, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertTriangle,
  Search,
  MessageSquare,
  MessageCircle,
  RefreshCw,
  Info
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useRestaurant } from '../context/RestaurantContext';

const RECENT_REFS_KEY = 'ss_recent_booking_refs';

function getTodayLocalDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getSavedRefs() {
  try {
    const raw = localStorage.getItem(RECENT_REFS_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRefLocally(bookingRef) {
  const existing = getSavedRefs().filter((r) => r !== bookingRef);
  const updated = [bookingRef, ...existing].slice(0, 5);
  localStorage.setItem(RECENT_REFS_KEY, JSON.stringify(updated));
  return updated;
}

function statusBadgeStyle(status) {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-950 text-emerald-300 border border-emerald-500/30';
    case 'Rejected':
    case 'Cancelled':
      return 'bg-rose-950 text-rose-300 border border-rose-500/30';
    case 'Completed':
      return 'bg-sky-950 text-sky-300 border border-sky-500/30';
    default:
      return 'bg-saffron-500/20 text-saffron-400 border border-saffron-500/30';
  }
}

export default function ReservationsPage() {
  const { restaurant, reservationDraft, setReservationDraft } = useRestaurant();
  const today = getTodayLocalDate();

  const [form, setForm] = useState({
    customerName: '',
    mobile: '',
    whatsappNumber: '',
    sameAsMobile: true,
    email: '',
    date: today,
    timeSlot: '',
    guests: reservationDraft?.guests || 2,
    occasion: '',
    specialRequests: '',
    source: reservationDraft?.source || 'web'
  });

  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const [recentBookings, setRecentBookings] = useState([]);
  const [refreshingRecent, setRefreshingRecent] = useState(false);

  const [lookupRef, setLookupRef] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const digits = String(restaurant.whatsappNumber || '919000000000').replace(/[^\d]/g, '');

  const loadRecentBookings = useCallback(async (refsList) => {
    const refs = refsList || getSavedRefs();
    if (!refs.length) {
      setRecentBookings([]);
      return;
    }
    setRefreshingRecent(true);
    try {
      const res = await apiRequest(
        `/reservations/recent?refs=${encodeURIComponent(refs.join(','))}`
      );
      setRecentBookings(res.reservations || []);
    } catch {
      // Ignore silent refresh failures
    } finally {
      setRefreshingRecent(false);
    }
  }, []);

  useEffect(() => {
    loadRecentBookings();
  }, [loadRecentBookings]);

  useEffect(() => {
    if (reservationDraft) {
      setForm((prev) => ({
        ...prev,
        guests: reservationDraft.guests || prev.guests,
        source: reservationDraft.source || 'chatbot_handoff'
      }));
      setReservationDraft(null);
    }
  }, [reservationDraft, setReservationDraft]);

  useEffect(() => {
    if (!form.date) return;
    let active = true;
    setLoadingSlots(true);
    apiRequest(`/reservations/availability?date=${encodeURIComponent(form.date)}`)
      .then((res) => {
        if (!active) return;
        setAvailability(res);
        setForm((prev) => {
          const validCurrent = res.slots?.find(
            (s) => s.timeSlot === prev.timeSlot && s.available && s.remainingCapacity >= prev.guests
          );
          if (validCurrent) return prev;
          const firstOpen = res.slots?.find(
            (s) => s.available && s.remainingCapacity >= prev.guests
          );
          return { ...prev, timeSlot: firstOpen ? firstOpen.timeSlot : '' };
        });
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message || 'Could not load slot availability.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [form.date]);

  const handleMobileChange = (val) => {
    setForm((prev) => ({
      ...prev,
      mobile: val,
      whatsappNumber: prev.sameAsMobile ? val : prev.whatsappNumber
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.timeSlot) {
      setErrorMsg('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        mobile: form.mobile.trim(),
        whatsappNumber: (form.sameAsMobile ? form.mobile : form.whatsappNumber).trim(),
        email: form.email.trim(),
        date: form.date,
        timeSlot: form.timeSlot,
        guests: Number(form.guests),
        occasion: form.occasion.trim(),
        specialRequests: form.specialRequests.trim(),
        source: form.source
      };

      const res = await apiRequest('/reservations', {
        method: 'POST',
        body: payload
      });
      setConfirmation(res);
      const updatedRefs = saveRefLocally(res.reservation.bookingRef);
      await loadRecentBookings(updatedRefs);
    } catch (err) {
      setErrorMsg(
        err.details?.length
          ? `${err.message} (${err.details.map((d) => d.message).join('; ')})`
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupRef.trim()) return;
    setLookupError('');
    setLookupResult(null);
    setLookupLoading(true);
    try {
      const res = await apiRequest(
        `/reservations/lookup/${encodeURIComponent(lookupRef.trim())}`
      );
      setLookupResult(res.reservation);
    } catch (err) {
      setLookupError(err.message || 'Booking reference not found.');
    } finally {
      setLookupLoading(false);
    }
  };

  const renderNotificationStatus = (notif, reservation) => {
    if (!notif) return null;

    const freeWhatsAppUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
      `Hello ${restaurant.restaurantName}, I just submitted table reservation ${reservation.bookingRef} for ${reservation.date} at ${reservation.timeSlot} (${reservation.guests} guests).`
    )}`;

    if (notif.mode === 'demo' || notif.isDemoSimulated) {
      return (
        <div className="space-y-3 rounded-2xl border border-gold-400/30 bg-charcoal-900/90 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
            <div>
              <p className="font-semibold text-gold-300">
                DEMO / SIMULATED NOTIFICATIONS (Free Demo Mode)
              </p>
              <p className="mt-1 leading-relaxed text-stonecream-300">
                No actual WhatsApp message was sent. Your booking alert has been delivered directly to the{' '}
                <strong className="text-stonecream-100">Admin Dashboard</strong>, and simulated owner &amp; customer notification logs were recorded.
              </p>
            </div>
          </div>

          {notif.customer?.messagePreview && (
            <pre className="whitespace-pre-wrap rounded-xl border border-charcoal-700 bg-charcoal-950 p-3 font-sans text-[11px] leading-relaxed text-stonecream-300">
              {notif.customer.messagePreview}
            </pre>
          )}

          <div className="pt-1">
            <a
              href={freeWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#1F9D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#198749]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Optional: Message Restaurant via Free WhatsApp Click-to-Chat
            </a>
          </div>
        </div>
      );
    }

    const cust = notif.customer;
    const owner = notif.owner;
    const anyFailed = cust?.status === 'failed' || owner?.status === 'failed';

    return (
      <div
        className={`rounded-xl border p-4 text-xs ${
          anyFailed
            ? 'border-amber-500/30 bg-amber-950/35 text-amber-200'
            : 'border-emerald-500/30 bg-emerald-950/35 text-emerald-200'
        }`}
      >
        <p className="font-semibold">WhatsApp Cloud API Dispatch Status</p>
        <ul className="mt-2 space-y-1">
          <li>
            <strong>Customer Update:</strong>{' '}
            {cust?.status === 'sent'
              ? `Accepted by Meta Cloud API (Message ID: ${cust.providerMessageId}).`
              : `${cust?.status} — ${cust?.reason || 'Not delivered.'}`}
          </li>
          <li>
            <strong>Owner Alert:</strong>{' '}
            {owner?.status === 'sent'
              ? `Accepted by Meta Cloud API (Message ID: ${owner.providerMessageId}).`
              : `${owner?.status} — ${owner?.reason || 'Not delivered.'}`}
          </li>
        </ul>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-charcoal-900 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
            Live Availability &amp; Instant Reference
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
            Reserve a Table
          </h1>
          <p className="mt-3 text-sm text-stonecream-300">
            {restaurant.bookingPolicyText}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {/* Left: Form or Confirmation */}
          <div className="space-y-6 lg:col-span-2">
            {confirmation ? (
              <div className="rounded-3xl border border-gold-400/30 bg-charcoal-850 p-8">
                <div className="flex items-center gap-3 text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-gold-300">
                      Reservation Saved in Database
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-stonecream-100">
                      {confirmation.reservation.status === 'Pending'
                        ? 'Awaiting Owner Confirmation'
                        : 'Table Confirmed'}
                    </h2>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-charcoal-700 bg-charcoal-900 p-5">
                  <p className="text-xs uppercase tracking-wider text-stonecream-400">
                    Unique Booking Reference
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-saffron-400">
                    {confirmation.reservation.bookingRef}
                  </p>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-stonecream-400">Guest:</span>{' '}
                      <span className="font-medium text-stonecream-100">
                        {confirmation.reservation.customerName}
                      </span>
                    </div>
                    <div>
                      <span className="text-stonecream-400">Status:</span>{' '}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyle(
                          confirmation.reservation.status
                        )}`}
                      >
                        {confirmation.reservation.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-stonecream-400">Date:</span>{' '}
                      <span className="text-stonecream-100">{confirmation.reservation.date}</span>
                    </div>
                    <div>
                      <span className="text-stonecream-400">Time:</span>{' '}
                      <span className="text-stonecream-100">{confirmation.reservation.timeSlot}</span>
                    </div>
                    <div>
                      <span className="text-stonecream-400">Guests:</span>{' '}
                      <span className="text-stonecream-100">{confirmation.reservation.guests}</span>
                    </div>
                    {confirmation.reservation.occasion && (
                      <div>
                        <span className="text-stonecream-400">Occasion:</span>{' '}
                        <span className="text-stonecream-100">
                          {confirmation.reservation.occasion}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5">
                  {renderNotificationStatus(
                    confirmation.notificationStatus || confirmation.whatsappNotification,
                    confirmation.reservation
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="mt-6 rounded-full border border-gold-400/35 px-6 py-2.5 text-sm font-semibold text-gold-300 hover:border-saffron-400"
                >
                  Make Another Reservation
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-6 rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6 sm:p-8"
              >
                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Reservation Date *
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-saffron-400" />
                      <input
                        type="date"
                        required
                        min={today}
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value })}
                        className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 py-2.5 pl-10 pr-3 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Number of Guests *
                    </label>
                    <div className="relative">
                      <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-saffron-400" />
                      <select
                        value={form.guests}
                        onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                        className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 py-2.5 pl-10 pr-3 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                      >
                        {Array.from(
                          { length: restaurant.maxGuestsPerBooking || 12 },
                          (_, idx) => idx + 1
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Guest' : 'Guests'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Live Time Slots */}
                <div>
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                    <Clock className="h-3.5 w-3.5 text-saffron-400" />
                    Available Time Slots *
                  </label>
                  {loadingSlots ? (
                    <p className="text-xs text-stonecream-400">Checking live slot availability...</p>
                  ) : availability && !availability.isBookableDate ? (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-200">
                      {availability.reason || 'No reservable slots available on this date.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(availability?.slots || []).map((slot) => {
                        const fitsParty =
                          slot.available && slot.remainingCapacity >= Number(form.guests);
                        const selected = form.timeSlot === slot.timeSlot;
                        return (
                          <button
                            key={slot.timeSlot}
                            type="button"
                            disabled={!fitsParty}
                            onClick={() => setForm({ ...form, timeSlot: slot.timeSlot })}
                            className={`rounded-xl border px-3 py-2.5 text-left transition ${
                              selected
                                ? 'border-saffron-400 bg-saffron-500 text-charcoal-950'
                                : fitsParty
                                  ? 'border-charcoal-700 bg-charcoal-900 text-stonecream-100 hover:border-gold-400/50'
                                  : 'cursor-not-allowed border-charcoal-800 bg-charcoal-950/50 text-stonecream-400/40'
                            }`}
                          >
                            <span className="block font-mono text-sm font-semibold">
                              {slot.timeSlot}
                            </span>
                            <span
                              className={`block text-[10px] ${
                                selected ? 'text-charcoal-900' : 'text-stonecream-400'
                              }`}
                            >
                              {slot.isPastSlot
                                ? 'Past time'
                                : !slot.withinOpeningHours
                                  ? 'Closed'
                                  : slot.remainingCapacity < Number(form.guests)
                                    ? 'Full'
                                    : `${slot.remainingCapacity} seats left`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Customer Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="ananya@example.com"
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.mobile}
                      onChange={(e) => handleMobileChange(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                        WhatsApp Number *
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-gold-300">
                        <input
                          type="checkbox"
                          checked={form.sameAsMobile}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              sameAsMobile: e.target.checked,
                              whatsappNumber: e.target.checked ? prev.mobile : prev.whatsappNumber
                            }))
                          }
                          className="accent-saffron-500"
                        />
                        Same as Mobile
                      </label>
                    </div>
                    <input
                      type="tel"
                      required
                      disabled={form.sameAsMobile}
                      value={form.sameAsMobile ? form.mobile : form.whatsappNumber}
                      onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Occasion (Optional)
                    </label>
                    <select
                      value={form.occasion}
                      onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                    >
                      <option value="">None / Casual Dining</option>
                      <option value="Birthday">Birthday Celebration</option>
                      <option value="Anniversary">Anniversary</option>
                      <option value="Business Dinner">Business Dinner</option>
                      <option value="Family Gathering">Family Gathering</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                      Special Requests
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={form.specialRequests}
                      onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                      placeholder="Jain preferences, high chair, quiet corner..."
                      className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !form.timeSlot}
                  className="w-full rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 py-3.5 text-sm font-semibold text-charcoal-950 shadow-lg shadow-saffron-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? 'Checking Availability & Submitting...' : 'Submit Table Reservation'}
                </button>
              </form>
            )}

            {/* Live Status Updates for Customer's Recent Bookings */}
            {recentBookings.length > 0 && (
              <div className="rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-stonecream-100">
                      Your Recent Bookings &amp; Live Status
                    </h2>
                    <p className="text-xs text-stonecream-400">
                      Automatically reflects owner confirmation or rejection updates from the Admin Dashboard.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadRecentBookings()}
                    disabled={refreshingRecent}
                    className="inline-flex items-center gap-1.5 rounded-full border border-charcoal-700 bg-charcoal-900 px-3 py-1.5 text-xs font-semibold text-gold-300 hover:border-saffron-400"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshingRecent ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {recentBookings.map((b) => (
                    <div
                      key={b.bookingRef}
                      className="rounded-2xl border border-charcoal-800 bg-charcoal-900 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-gold-300">
                            {b.bookingRef}
                          </span>
                          <span className="ml-2 text-stonecream-200">
                            {b.date} at {b.timeSlot} &bull; {b.guests} guests
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${statusBadgeStyle(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      </div>

                      {b.ownerNotes && (
                        <p className="mt-2 text-stonecream-300">
                          <strong>Restaurant Note:</strong> {b.ownerNotes}
                        </p>
                      )}

                      {b.customerNotifications?.[0] && (
                        <div className="mt-2 rounded-xl border border-charcoal-800 bg-charcoal-950/80 p-2.5 text-[11px] text-stonecream-400">
                          <span className="font-semibold text-gold-300">
                            {b.customerNotifications[0].isDemoSimulated
                              ? 'DEMO Simulated Update:'
                              : 'Notification:'}
                          </span>{' '}
                          <span className="line-clamp-2">
                            {b.customerNotifications[0].messagePreview}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Lookup & Policies */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6">
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-stonecream-100">
                <Search className="h-5 w-5 text-saffron-400" />
                Check Booking Status
              </h2>
              <p className="mt-1 text-xs text-stonecream-400">
                Enter your booking reference (e.g. SS-20261207-A1B2) to view live approval status and simulated DEMO notifications.
              </p>
              <form onSubmit={handleLookup} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="SS-YYYYMMDD-XXXX"
                  className="flex-1 rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 font-mono text-xs uppercase text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="rounded-xl bg-charcoal-700 px-4 py-2 text-xs font-semibold text-stonecream-100 hover:bg-saffron-500 hover:text-charcoal-950"
                >
                  {lookupLoading ? '...' : 'Check'}
                </button>
              </form>

              {lookupError && (
                <p className="mt-3 text-xs text-rose-300">{lookupError}</p>
              )}

              {lookupResult && (
                <div className="mt-4 space-y-2.5 rounded-xl border border-gold-400/25 bg-charcoal-900 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-saffron-400">
                      {lookupResult.bookingRef}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${statusBadgeStyle(
                        lookupResult.status
                      )}`}
                    >
                      {lookupResult.status}
                    </span>
                  </div>
                  <p className="text-stonecream-100">
                    {lookupResult.customerName} &bull; {lookupResult.guests} guests
                  </p>
                  <p className="text-stonecream-300">
                    {lookupResult.date} at {lookupResult.timeSlot}
                  </p>
                  {lookupResult.ownerNotes && (
                    <p className="text-stonecream-200">
                      <strong>Owner Note:</strong> {lookupResult.ownerNotes}
                    </p>
                  )}
                  {lookupResult.customerNotifications?.length > 0 && (
                    <div className="border-t border-charcoal-800 pt-2">
                      <p className="font-semibold text-gold-300">
                        Latest Customer Notification ({lookupResult.customerNotifications[0].isDemoSimulated ? 'DEMO' : 'Live'})
                      </p>
                      <pre className="mt-1 whitespace-pre-wrap font-sans text-[11px] text-stonecream-300">
                        {lookupResult.customerNotifications[0].messagePreview}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6 text-xs leading-relaxed text-stonecream-300">
              <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-stonecream-100">
                <MessageSquare className="h-4 w-4 text-saffron-400" />
                Booking Guidelines
              </h3>
              <ul className="mt-3 space-y-2">
                <li>
                  &bull; Maximum online party size:{' '}
                  <strong className="text-stonecream-100">
                    {restaurant.maxGuestsPerBooking} guests
                  </strong>
                  .
                </li>
                <li>
                  &bull; Approval mode:{' '}
                  <strong className="text-stonecream-100">
                    {restaurant.requireOwnerApproval
                      ? 'Owner confirmation required (Pending until approved)'
                      : 'Instant confirmation when seats are available'}
                  </strong>
                  .
                </li>
                <li>&bull; {restaurant.bookingPolicyText}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
