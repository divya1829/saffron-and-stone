import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../api/client';

const RestaurantContext = createContext(null);

const FALLBACK_RESTAURANT = {
  restaurantName: 'SAFFRON & STONE',
  tagline: 'A Taste Worth Remembering.',
  demoNotice:
    'Demo Restaurant Brand — Contact details, address, menu pricing, and testimonials shown are configurable placeholders.',
  address: 'Demo Address: 14 Hearthstone Courtyard, Indiranagar 100 Feet Road, Bengaluru 560038',
  phone: '+91 90000 00000',
  whatsappNumber: '919000000000',
  email: 'reservations@saffronandstone.demo',
  mapEmbedUrl: 'https://www.google.com/maps?q=Indiranagar+Bengaluru+India&output=embed',
  mapDirectionsUrl: 'https://www.google.com/maps/search/?api=1&query=Indiranagar+Bengaluru+India',
  openingHours: [
    { day: 'Monday', isOpen: true, openTime: '12:00', closeTime: '22:30' },
    { day: 'Tuesday', isOpen: true, openTime: '12:00', closeTime: '22:30' },
    { day: 'Wednesday', isOpen: true, openTime: '12:00', closeTime: '22:30' },
    { day: 'Thursday', isOpen: true, openTime: '12:00', closeTime: '23:00' },
    { day: 'Friday', isOpen: true, openTime: '12:00', closeTime: '23:30' },
    { day: 'Saturday', isOpen: true, openTime: '12:00', closeTime: '23:30' },
    { day: 'Sunday', isOpen: true, openTime: '12:00', closeTime: '23:00' }
  ],
  timeSlots: ['12:30', '13:30', '14:30', '18:30', '19:30', '20:30', '21:30', '22:00'],
  totalCapacityPerSlot: 40,
  maxGuestsPerBooking: 12,
  requireOwnerApproval: true,
  bookingPolicyText:
    'Reservations are held for 15 minutes past the scheduled time. Parties larger than 12 guests may contact us directly.',
  story:
    'Born from a reverence for heirloom Indian spices and slow open-hearth cooking, SAFFRON & STONE pairs age-old regional techniques with contemporary presentation.',
  chefName: 'Chef Aarav Kulkarni (Demo Profile)',
  chefBio:
    'Trained across heritage kitchens in Lucknow, Hyderabad, and coastal Kerala, Chef Aarav celebrates hand-pounded masalas, clay-oven char, and single-origin saffron.',
  servicesAndFacilities: [
    'Chef Tasting & A La Carte Dining',
    'Private Dining Alcove (Up to 12 Guests)',
    'Vegetarian & Jain-Friendly Customizations on Request',
    'Artisanal Non-Alcoholic Spice Elixirs',
    'Valet Parking & Wheelchair Accessible Entrance'
  ],
  testimonials: []
};

export function RestaurantProvider({ children }) {
  const [restaurant, setRestaurant] = useState(FALLBACK_RESTAURANT);
  const [integrations, setIntegrations] = useState({
    openaiConfigured: false,
    whatsappConfigured: false
  });
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendOffline, setBackendOffline] = useState(false);

  // Used when handing off from AI Chatbot to Reservation form
  const [reservationDraft, setReservationDraft] = useState(null);

  const refreshPublicData = useCallback(async () => {
    try {
      setLoading(true);
      const [restRes, menuRes] = await Promise.all([
        apiRequest('/public/restaurant'),
        apiRequest('/public/menu?includeUnavailable=true')
      ]);
      if (restRes.restaurant) setRestaurant(restRes.restaurant);
      if (restRes.integrations) setIntegrations(restRes.integrations);
      if (menuRes.items) setMenuItems(menuRes.items);
      if (menuRes.categories) setCategories(menuRes.categories);
      setBackendOffline(false);
    } catch (_err) {
      setBackendOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  return (
    <RestaurantContext.Provider
      value={{
        restaurant,
        integrations,
        menuItems,
        categories,
        loading,
        backendOffline,
        reservationDraft,
        setReservationDraft,
        refreshPublicData
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error('useRestaurant must be used inside RestaurantProvider');
  return ctx;
}
