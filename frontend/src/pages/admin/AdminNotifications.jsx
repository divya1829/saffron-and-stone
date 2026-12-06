import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminNotifications() {
  const { token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');

  const loadLogs = useCallback(async () => {
    const params = statusFilter !== 'All' ? `?status=${statusFilter}` : '';
    const res = await apiRequest(`/admin/notifications${params}`, { token });
    setLogs(res.logs || []);
  }, [token, statusFilter]);

  useEffect(() => {
    loadLogs().catch(() => {});
  }, [loadLogs]);

  const badgeClass = (status) => {
    switch (status) {
      case 'demo_simulated':
        return 'bg-amber-950 text-amber-300 border border-amber-500/30';
      case 'delivered':
      case 'read':
        return 'bg-emerald-950 text-emerald-300';
      case 'sent':
        return 'bg-sky-950 text-sky-300';
      case 'failed':
        return 'bg-rose-950 text-rose-300';
      default:
        return 'bg-charcoal-800 text-stonecream-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-stonecream-100">
            Notification Logs (DEMO &amp; Live)
          </h1>
          <p className="mt-1 text-sm text-stonecream-400">
            Simulated owner &amp; customer notification logs in Free Demo Mode, plus optional live Meta Cloud API logs when enabled.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-charcoal-700 bg-charcoal-850 px-3 py-2 text-xs text-stonecream-100"
          >
            {['All', 'demo_simulated', 'sent', 'delivered', 'read', 'failed', 'not_configured'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadLogs().catch(() => {})}
            className="rounded-xl border border-charcoal-700 bg-charcoal-850 px-3 py-2 text-xs font-semibold text-stonecream-200 hover:border-saffron-400"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-charcoal-700 bg-charcoal-850">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-charcoal-700 bg-charcoal-950/60 uppercase text-stonecream-400">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Booking Ref</th>
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Message Preview / Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal-800">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stonecream-400">
                  No notification logs recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id} className="align-top hover:bg-charcoal-800/40">
                  <td className="px-4 py-3 text-stonecream-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-gold-300">
                    {log.bookingRef || '-'}
                  </td>
                  <td className="px-4 py-3 text-stonecream-200">
                    <span className="capitalize">{log.recipientType}</span>
                    <br />
                    <span className="font-mono text-[11px] text-stonecream-400">
                      {log.recipientPhone}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stonecream-300">{log.messageType}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${badgeClass(log.status)}`}>
                      {log.isDemoSimulated ? 'DEMO SIMULATED' : log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-md text-stonecream-300">
                    {log.providerMessageId && (
                      <p className="font-mono text-[11px] text-emerald-300">
                        ID: {log.providerMessageId}
                      </p>
                    )}
                    {log.errorMessage && (
                      <p className="text-rose-300">{log.errorMessage}</p>
                    )}
                    {log.messagePreview && (
                      <pre className="mt-1 whitespace-pre-wrap font-sans text-[11px] text-stonecream-300">
                        {log.messagePreview}
                      </pre>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
