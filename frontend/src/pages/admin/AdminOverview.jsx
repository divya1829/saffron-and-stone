import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Bell,
  MessageSquare,
  CheckCheck
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminOverview() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadOverview = useCallback(() => {
    apiRequest('/admin/overview', { token })
      .then(setData)
      .catch((err) => setErrorMsg(err.message));
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const markAlertsRead = async () => {
    await apiRequest('/admin/notifications/mark-read', {
      method: 'PATCH',
      token
    });
    loadOverview();
  };

  if (errorMsg) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
        {errorMsg}
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-stonecream-400">Loading dashboard overview...</p>;
  }

  const { metrics, recentReservations, recentEnquiries, newBookingAlerts = [] } = data;

  const cards = [
    {
      label: 'Total Reservations',
      value: metrics.totalReservations,
      icon: CalendarCheck,
      color: 'text-gold-300'
    },
    {
      label: 'Pending Approval',
      value: metrics.pendingBookings,
      icon: Clock,
      color: 'text-saffron-400'
    },
    {
      label: 'Confirmed Bookings',
      value: metrics.confirmedBookings,
      icon: CheckCircle2,
      color: 'text-emerald-400'
    },
    {
      label: 'Cancelled / Rejected',
      value: metrics.cancelledBookings + metrics.rejectedBookings,
      icon: XCircle,
      color: 'text-rose-400'
    },
    {
      label: 'Unread Booking Alerts',
      value: metrics.unreadOwnerNotifications ?? 0,
      icon: Bell,
      color: 'text-amber-400'
    }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-stonecream-100 sm:text-4xl">
          Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-stonecream-400">
          Real-time snapshot of reservations, new booking alerts, enquiries, and DEMO notification logs.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-stonecream-400">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className="mt-3 font-mono text-3xl font-bold text-stonecream-100">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* New Booking Notifications Panel */}
      <div className="rounded-2xl border border-gold-400/25 bg-charcoal-850 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-saffron-400" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-stonecream-100">
                New Booking Notifications
              </h2>
              <p className="text-xs text-stonecream-400">
                Owner booking alerts delivered inside the dashboard (simulated DEMO logs when live WhatsApp API is disabled).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {metrics.unreadOwnerNotifications > 0 && (
              <button
                type="button"
                onClick={markAlertsRead}
                className="inline-flex items-center gap-1.5 rounded-full border border-charcoal-700 bg-charcoal-900 px-3.5 py-1.5 text-xs font-semibold text-gold-300 hover:border-saffron-400"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark Alerts Read
              </button>
            )}
            <Link
              to="/admin/notifications"
              className="text-xs font-semibold text-saffron-400 hover:underline"
            >
              View All Logs
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {newBookingAlerts.length === 0 ? (
            <p className="text-xs text-stonecream-400">No new booking notifications yet.</p>
          ) : (
            newBookingAlerts.map((alert) => (
              <div
                key={alert._id}
                className={`rounded-xl border p-4 text-xs ${
                  alert.isReadByAdmin
                    ? 'border-charcoal-800 bg-charcoal-900/70'
                    : 'border-saffron-500/40 bg-saffron-500/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-gold-300">
                    {alert.bookingRef}
                  </span>
                  <span className="rounded-full bg-amber-950 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    {alert.isDemoSimulated ? 'DEMO SIMULATED' : alert.status}
                  </span>
                </div>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-stonecream-300 line-clamp-5">
                  {alert.messagePreview}
                </pre>
                <div className="mt-2 flex items-center justify-between text-[11px] text-stonecream-400">
                  <span>{new Date(alert.createdAt).toLocaleString()}</span>
                  <Link
                    to="/admin/reservations"
                    className="font-semibold text-saffron-400 hover:underline"
                  >
                    Review Booking &rarr;
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-stonecream-100">
              Recent Reservations
            </h2>
            <Link
              to="/admin/reservations"
              className="text-xs font-semibold text-saffron-400 hover:underline"
            >
              Manage All
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {recentReservations.length === 0 ? (
              <p className="text-xs text-stonecream-400">No reservations yet.</p>
            ) : (
              recentReservations.map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between rounded-xl border border-charcoal-800 bg-charcoal-900 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-stonecream-100">
                      {r.customerName}{' '}
                      <span className="font-mono text-gold-300">({r.bookingRef})</span>
                    </p>
                    <p className="text-stonecream-400">
                      {r.date} at {r.timeSlot} &bull; {r.guests} guests
                    </p>
                  </div>
                  <span className="rounded-full bg-charcoal-800 px-2.5 py-1 font-semibold text-saffron-400">
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-stonecream-100">
              <MessageSquare className="h-5 w-5 text-saffron-400" />
              Recent Enquiries
            </h2>
            <Link
              to="/admin/enquiries"
              className="text-xs font-semibold text-saffron-400 hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {recentEnquiries.length === 0 ? (
              <p className="text-xs text-stonecream-400">No enquiries submitted yet.</p>
            ) : (
              recentEnquiries.map((e) => (
                <div
                  key={e._id}
                  className="rounded-xl border border-charcoal-800 bg-charcoal-900 px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stonecream-100">{e.subject}</span>
                    <span className="text-gold-300">{e.status}</span>
                  </div>
                  <p className="mt-1 text-stonecream-400">
                    {e.name} ({e.email})
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
