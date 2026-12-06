import { MessageCircle } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export default function WhatsAppFloatingButton() {
  const { restaurant } = useRestaurant();
  const digits = String(restaurant.whatsappNumber || '919000000000').replace(/[^\d]/g, '');
  const prefill = encodeURIComponent(
    `Hello ${restaurant.restaurantName || 'SAFFRON & STONE'}, I would like to know more about your restaurant.`
  );
  const href = `https://wa.me/${digits}?text=${prefill}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SAFFRON & STONE on WhatsApp"
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-emerald-400/30 bg-[#1F9D55] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-black/40 transition hover:scale-105 hover:bg-[#198749]"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
