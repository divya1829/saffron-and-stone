import { useEffect, useState, useCallback } from 'react';
import { Search, Check, X, Ban, Eye } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const STATUSES = ['All', 'Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'];

export default function AdminReservations() {
  const { token } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [selected, setSelected] = useState(null);
  const [ownerNotes, setOwnerNotes] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadReservations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (dateFilter) params.set('date', dateFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await apiRequest(`/admin/reservations?${params.toString()}`, { token });
      setReservations(res.reservations || []);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, dateFilter, searchQuery]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    setFeedback('');
    try {
      const res = await apiRequest(`/admin/reservations/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status: newStatus, ownerNotes }
      });

      const wa = res.whatsappNotification?.customer;
      const waSummary = !res.whatsappNotification
        ? ''
        : res.whatsappNotification.mode === 'demo' || wa?.isDemoSimulated
          ? ' (Customer status update logged as DEMO SIMULATED — no real WhatsApp sent; visible on customer booking lookup).'
          : wa?.status === 'sent'
            ? ` (WhatsApp accepted by Meta API: ${wa.providerMessageId}).`
            : ` (WhatsApp status: ${wa?.status} — ${wa?.reason || 'see logs'}).`;

      setFeedback(`${res.message}${waSummary}`);
      setSelected(null);
      setOwnerNotes('');
      await loadReservations();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-stonecream-100">
          Reservation Management
        </h1>
        <p className="mt-1 text-sm text-stonecream-400">
          Confirm, reject, cancel, or inspect guest table bookings.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-gold-400/30 bg-charcoal-850 p-3.5 text-xs text-gold-200">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stonecream-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guest name, ref, or phone..."
            className="w-full rounded-xl border border-charcoal-700 bg-charcoal-850 py-2 pl-9 pr-3 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-charcoal-700 bg-charcoal-850 px-3 py-2 text-sm text-stonecream-100"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-charcoal-700 bg-charcoal-850 px-3 py-2 text-sm text-stonecream-100"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {(dateFilter || searchQuery || statusFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setDateFilter('');
              setSearchQuery('');
              setStatusFilter('All');
            }}
            className="rounded-xl border border-charcoal-700 px-3 py-2 text-xs text-stonecream-300 hover:text-stonecream-100"
          >
            Reset
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-charcoal-700 bg-charcoal-850">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-charcoal-700 bg-charcoal-950/60 text-stonecream-400 uppercase">
            <tr>
              <th className="px-4 py-3">Booking Ref</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Guests</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stonecream-400">
                  Loading reservations...
                </td>
              </tr>
            ) : reservations.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stonecream-400">
                  No matching reservations found.
                </td>
              </tr>
            ) : (
              reservations.map((r) => (
                <tr key={r._id} className="hover:bg-charcoal-800/50">
                  <td className="px-4 py-3 font-mono font-semibold text-gold-300">
                    {r.bookingRef}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-stonecream-100">{r.customerName}</p>
                    <p className="text-stonecream-400">+{r.whatsappNumber}</p>
                  </td>
                  <td className="px-4 py-3 text-stonecream-200">
                    {r.date} &bull; <span className="font-mono">{r.timeSlot}</span>
                  </td>
                  <td className="px-4 py-3 text-stonecream-200">{r.guests}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-charcoal-900 px-2.5 py-1 font-semibold text-saffron-400">
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {r.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            disabled={updatingId === r._id}
                            onClick={() => handleStatusChange(r._id, 'Confirmed')}
                            title="Confirm Reservation"
                            className="rounded-lg bg-emerald-600/20 p-1.5 text-emerald-300 hover:bg-emerald-600/40"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === r._id}
                            onClick={() => handleStatusChange(r._id, 'Rejected')}
                            title="Reject Reservation"
                            className="rounded-lg bg-rose-600/20 p-1.5 text-rose-300 hover:bg-rose-600/40"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {['Pending', 'Confirmed'].includes(r.status) && (
                        <button
                          type="button"
                          disabled={updatingId === r._id}
                          onClick={() => handleStatusChange(r._id, 'Cancelled')}
                          title="Cancel Reservation"
                          className="rounded-lg bg-amber-600/20 p-1.5 text-amber-300 hover:bg-amber-600/40"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(r);
                          setOwnerNotes(r.ownerNotes || '');
                        }}
                        title="View Details"
                        className="rounded-lg bg-charcoal-700 p-1.5 text-stonecream-200 hover:bg-charcoal-600"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-gold-400/25 bg-charcoal-900 p-6 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-2xl font-semibold text-stonecream-100">
              Reservation {selected.bookingRef}
            </h2>
            <div className="mt-4 space-y-2 text-xs text-stonecream-300">
              <p><strong>Customer:</strong> {selected.customerName}</p>
              <p><strong>Mobile:</strong> +{selected.mobile}</p>
              <p><strong>WhatsApp:</strong> +{selected.whatsappNumber}</p>
              <p><strong>Email:</strong> {selected.email || 'Not provided'}</p>
              <p><strong>Date &amp; Time:</strong> {selected.date} at {selected.timeSlot}</p>
              <p><strong>Guests:</strong> {selected.guests}</p>
              <p><strong>Occasion:</strong> {selected.occasion || 'None'}</p>
              <p><strong>Special Requests:</strong> {selected.specialRequests || 'None'}</p>
              <p><strong>Current Status:</strong> {selected.status}</p>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-stonecream-300">
                Owner Notes (included on rejection if provided)
              </label>
              <textarea
                rows={2}
                value={ownerNotes}
                onChange={(e) => setOwnerNotes(e.target.value)}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-950 p-2.5 text-xs text-stonecream-100"
              />
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {['Confirmed', 'Rejected', 'Cancelled', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={updatingId === selected._id}
                  onClick={() => handleStatusChange(selected._id, st)}
                  className="rounded-lg border border-charcoal-700 bg-charcoal-800 px-3 py-1.5 text-xs font-semibold text-stonecream-100 hover:border-saffron-400"
                >
                  Mark {st}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-1.5 text-xs text-stonecream-400 hover:text-stonecream-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
