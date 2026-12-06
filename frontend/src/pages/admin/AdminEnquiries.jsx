import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminEnquiries() {
  const { token } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [feedback, setFeedback] = useState('');

  const loadEnquiries = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/enquiries', { token });
      setEnquiries(res.enquiries || []);
    } catch (err) {
      setFeedback(err.message);
    }
  }, [token]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const updateStatus = async (id, status) => {
    try {
      await apiRequest(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        token,
        body: { status }
      });
      setFeedback(`Enquiry marked ${status}.`);
      await loadEnquiries();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-stonecream-100">
          Customer Enquiries
        </h1>
        <p className="mt-1 text-sm text-stonecream-400">
          Review messages submitted through the public Contact page.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-gold-400/30 bg-charcoal-850 p-3 text-xs text-gold-200">
          {feedback}
        </div>
      )}

      <div className="space-y-4">
        {enquiries.length === 0 ? (
          <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-8 text-center text-sm text-stonecream-400">
            No customer enquiries yet.
          </div>
        ) : (
          enquiries.map((e) => (
            <div
              key={e._id}
              className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-stonecream-100">
                    {e.subject}
                  </h2>
                  <p className="mt-0.5 text-stonecream-400">
                    {e.name} &bull; {e.email} {e.phone ? `• ${e.phone}` : ''}
                  </p>
                </div>
                <select
                  value={e.status}
                  onChange={(ev) => updateStatus(e._id, ev.target.value)}
                  className="rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-1.5 text-xs font-semibold text-gold-300"
                >
                  <option value="New">New</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stonecream-200">
                {e.message}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
