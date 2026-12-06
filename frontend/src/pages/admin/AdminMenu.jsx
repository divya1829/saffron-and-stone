import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = [
  'Starters',
  'Vegetarian',
  'Non-Vegetarian',
  'Biryani and Rice',
  'Main Course',
  'Desserts',
  'Beverages'
];

const EMPTY_FORM = {
  name: '',
  description: '',
  priceInr: 450,
  category: 'Starters',
  isVegetarian: true,
  isAvailable: true,
  isBestseller: false,
  spiceLevel: 'Medium',
  imageUrl: '/images/starter-tikka.jpg'
};

export default function AdminMenu() {
  const { token, admin } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadMenu = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/menu', { token });
      setItems(res.items || []);
    } catch (err) {
      setFeedback(err.message);
    }
  }, [token]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      if (editingId) {
        await apiRequest(`/admin/menu/${editingId}`, {
          method: 'PUT',
          token,
          body: form
        });
        setFeedback('Menu item updated.');
      } else {
        await apiRequest('/admin/menu', {
          method: 'POST',
          token,
          body: form
        });
        setFeedback('New menu item created.');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadMenu();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const toggleAvailability = async (item) => {
    try {
      await apiRequest(`/admin/menu/${item._id}`, {
        method: 'PUT',
        token,
        body: { isAvailable: !item.isAvailable }
      });
      await loadMenu();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/admin/menu/${id}`, { method: 'DELETE', token });
      setFeedback('Menu item deleted.');
      await loadMenu();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-stonecream-100">
            Menu Management
          </h1>
          <p className="mt-1 text-sm text-stonecream-400">
            Add, edit, price, and toggle availability for live dishes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_FORM);
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-saffron-500 px-5 py-2.5 text-xs font-semibold text-charcoal-950 hover:bg-saffron-400"
        >
          <Plus className="h-4 w-4" />
          Add Menu Item
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-gold-400/30 bg-charcoal-850 p-3 text-xs text-gold-200">
          {feedback}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-gold-400/25 bg-charcoal-850 p-6 text-xs"
        >
          <h2 className="font-display text-2xl font-semibold text-stonecream-100">
            {editingId ? 'Edit Dish' : 'Add New Dish'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-stonecream-300">Dish Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-stonecream-300">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-stonecream-300">Price (INR) *</label>
              <input
                type="number"
                required
                min={1}
                value={form.priceInr}
                onChange={(e) => setForm({ ...form, priceInr: Number(e.target.value) })}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-stonecream-300">Description *</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-stonecream-300">Image Path or URL *</label>
              <input
                required
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-stonecream-300">Spice Level</label>
              <select
                value={form.spiceLevel}
                onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })}
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-stonecream-100"
              >
                {['Mild', 'Medium', 'Rich & Spiced', 'Fiery', 'None'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-stonecream-200">
              <input
                type="checkbox"
                checked={form.isVegetarian}
                onChange={(e) => setForm({ ...form, isVegetarian: e.target.checked })}
                className="accent-saffron-500"
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2 text-stonecream-200">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                className="accent-saffron-500"
              />
              Available
            </label>
            <label className="flex items-center gap-2 text-stonecream-200">
              <input
                type="checkbox"
                checked={form.isBestseller}
                onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                className="accent-saffron-500"
              />
              Bestseller Badge
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-full bg-saffron-500 px-5 py-2 font-semibold text-charcoal-950"
            >
              Save Dish
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-charcoal-700 px-5 py-2 text-stonecream-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-charcoal-700 bg-charcoal-850">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-charcoal-700 bg-charcoal-950/60 uppercase text-stonecream-400">
            <tr>
              <th className="px-4 py-3">Dish</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Diet</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Availability</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal-800">
            {items.map((item) => (
              <tr key={item._id} className="hover:bg-charcoal-800/40">
                <td className="px-4 py-3 font-semibold text-stonecream-100">
                  {item.name}
                  {item.isBestseller && (
                    <span className="ml-2 rounded bg-gold-400/20 px-1.5 py-0.5 text-[10px] text-gold-300">
                      Bestseller
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-stonecream-300">{item.category}</td>
                <td className="px-4 py-3">
                  {item.isVegetarian ? (
                    <span className="text-emerald-400">Veg</span>
                  ) : (
                    <span className="text-rose-400">Non-Veg</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-gold-300">&#8377;{item.priceInr}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleAvailability(item)}
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      item.isAvailable
                        ? 'bg-emerald-950 text-emerald-300'
                        : 'bg-amber-950 text-amber-300'
                    }`}
                  >
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item._id);
                        setForm({
                          name: item.name,
                          description: item.description,
                          priceInr: item.priceInr,
                          category: item.category,
                          isVegetarian: item.isVegetarian,
                          isAvailable: item.isAvailable,
                          isBestseller: item.isBestseller,
                          spiceLevel: item.spiceLevel,
                          imageUrl: item.imageUrl
                        });
                        setShowForm(true);
                      }}
                      className="rounded-lg bg-charcoal-700 p-1.5 text-stonecream-200 hover:bg-charcoal-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {admin?.role === 'owner' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        className="rounded-lg bg-rose-950/60 p-1.5 text-rose-300 hover:bg-rose-900"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
