import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';

export default function AdminSettings() {
  const { token, admin } = useAuth();
  const { refreshPublicData } = useRestaurant();
  const [settings, setSettings] = useState(null);
  const [timeSlotsText, setTimeSlotsText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/admin/settings', { token })
      .then((res) => {
        setSettings(res.settings);
        setTimeSlotsText((res.settings.timeSlots || []).join(', '));
      })
      .catch((err) => setFeedback(err.message));
  }, [token]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const parsedSlots = timeSlotsText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => /^\d{2}:\d{2}$/.test(s));

      const res = await apiRequest('/admin/settings', {
        method: 'PUT',
        token,
        body: {
          restaurantName: settings.restaurantName,
          tagline: settings.tagline,
          address: settings.address,
          phone: settings.phone,
          whatsappNumber: settings.whatsappNumber,
          email: settings.email,
          totalCapacityPerSlot: Number(settings.totalCapacityPerSlot),
          maxGuestsPerBooking: Number(settings.maxGuestsPerBooking),
          advanceBookingDays: Number(settings.advanceBookingDays),
          requireOwnerApproval: Boolean(settings.requireOwnerApproval),
          bookingPolicyText: settings.bookingPolicyText,
          openingHours: settings.openingHours,
          timeSlots: parsedSlots.length ? parsedSlots : settings.timeSlots
        }
      });
      setSettings(res.settings);
      await refreshPublicData();
      setFeedback('Restaurant settings saved successfully.');
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <p className="text-sm text-stonecream-400">Loading settings...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-stonecream-100">
          Restaurant Settings
        </h1>
        <p className="mt-1 text-sm text-stonecream-400">
          Configure brand info, contact placeholders, capacity, and booking rules.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-gold-400/30 bg-charcoal-850 p-3 text-xs text-gold-200">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-charcoal-700 bg-charcoal-850 p-6 text-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-stonecream-300">Restaurant Name</label>
            <input
              value={settings.restaurantName}
              onChange={(e) => setSettings({ ...settings, restaurantName: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Tagline</label>
            <input
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-stonecream-300">Address (Demo)</label>
            <input
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Phone Placeholder</label>
            <input
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">WhatsApp Number (digits with country code)</label>
            <input
              value={settings.whatsappNumber}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Time Slots (HH:mm, comma-separated)</label>
            <input
              value={timeSlotsText}
              onChange={(e) => setTimeSlotsText(e.target.value)}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 font-mono text-stonecream-100"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-stonecream-300">Total Capacity / Slot (Guests)</label>
            <input
              type="number"
              min={2}
              max={500}
              value={settings.totalCapacityPerSlot}
              onChange={(e) =>
                setSettings({ ...settings, totalCapacityPerSlot: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Max Guests / Online Booking</label>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.maxGuestsPerBooking}
              onChange={(e) =>
                setSettings({ ...settings, maxGuestsPerBooking: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-stonecream-300">Advance Booking Window (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={settings.advanceBookingDays}
              onChange={(e) =>
                setSettings({ ...settings, advanceBookingDays: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-stonecream-200">
          <input
            type="checkbox"
            checked={Boolean(settings.requireOwnerApproval)}
            onChange={(e) =>
              setSettings({ ...settings, requireOwnerApproval: e.target.checked })
            }
            className="accent-saffron-500"
          />
          Require owner approval before confirming new reservations (starts as Pending)
        </label>

        <div>
          <label className="mb-1 block text-stonecream-300">Booking Policy Text</label>
          <textarea
            rows={2}
            value={settings.bookingPolicyText}
            onChange={(e) => setSettings({ ...settings, bookingPolicyText: e.target.value })}
            className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
          />
        </div>

        {admin?.role === 'owner' ? (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-saffron-500 px-6 py-2.5 font-semibold text-charcoal-950 hover:bg-saffron-400"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Restaurant Settings'}
          </button>
        ) : (
          <p className="text-amber-300">Only owner accounts can modify restaurant settings.</p>
        )}
      </form>
    </div>
  );
}
