import { useMemo, useState } from 'react';
import { Search, Leaf, Flame, Info } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import MenuCard from '../components/MenuCard';

const CATEGORY_ORDER = [
  'All',
  'Starters',
  'Vegetarian',
  'Non-Vegetarian',
  'Biryani and Rice',
  'Main Course',
  'Desserts',
  'Beverages'
];

export default function MenuPage() {
  const { menuItems, loading, backendOffline } = useRestaurant();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dietFilter, setDietFilter] = useState('all'); // 'all' | 'veg' | 'nonveg'
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (dietFilter === 'veg' && !item.isVegetarian) return false;
      if (dietFilter === 'nonveg' && item.isVegetarian) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, dietFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-charcoal-900 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-charcoal-800 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
              Curated Culinary Selection
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
              Our Interactive Menu
            </h1>
            <p className="mt-2 text-sm text-stonecream-300">
              All prices are listed in Indian Rupees (INR). Sample menu items represent configurable demo restaurant data.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-gold-400/25 bg-charcoal-850 px-3.5 py-1.5 text-xs text-gold-300">
            <Info className="h-3.5 w-3.5" />
            Demo Restaurant Menu ({menuItems.length} Dishes)
          </span>
        </div>

        {/* Filters */}
        <div className="mt-8 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stonecream-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients, or categories..."
                className="w-full rounded-xl border border-charcoal-700 bg-charcoal-850 py-2.5 pl-10 pr-4 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDietFilter('all')}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  dietFilter === 'all'
                    ? 'bg-saffron-500 text-charcoal-950'
                    : 'border border-charcoal-700 bg-charcoal-850 text-stonecream-300 hover:border-gold-400/40'
                }`}
              >
                All Dishes
              </button>
              <button
                type="button"
                onClick={() => setDietFilter('veg')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  dietFilter === 'veg'
                    ? 'bg-emerald-500 text-charcoal-950'
                    : 'border border-charcoal-700 bg-charcoal-850 text-stonecream-300 hover:border-emerald-400/40'
                }`}
              >
                <Leaf className="h-3.5 w-3.5" />
                Vegetarian
              </button>
              <button
                type="button"
                onClick={() => setDietFilter('nonveg')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  dietFilter === 'nonveg'
                    ? 'bg-rose-500 text-white'
                    : 'border border-charcoal-700 bg-charcoal-850 text-stonecream-300 hover:border-rose-400/40'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Non-Vegetarian
              </button>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {CATEGORY_ORDER.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'border border-gold-400/50 bg-gold-400/15 text-gold-300'
                    : 'border border-charcoal-700 bg-charcoal-850 text-stonecream-300 hover:text-stonecream-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-charcoal-800 bg-charcoal-850"
              />
            ))}
          </div>
        ) : backendOffline ? (
          <div className="mt-12 rounded-2xl border border-amber-500/30 bg-amber-950/30 p-8 text-center text-sm text-amber-200">
            Unable to load menu items from the backend API. Please verify the backend server and MongoDB connection are running.
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-charcoal-700 bg-charcoal-850 p-10 text-center">
            <p className="font-display text-2xl text-stonecream-100">No matching dishes found</p>
            <p className="mt-2 text-sm text-stonecream-400">
              Try clearing your search or switching category filters.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <MenuCard key={item._id || item.slug} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
