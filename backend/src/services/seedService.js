import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { mapSettings } from '../db/mappers.js';
import { env } from '../config/env.js';

export const DEFAULT_SETTINGS = {
  restaurantName: 'SAFFRON & STONE',
  tagline: 'A Taste Worth Remembering.',
  demoNotice:
    'Demo Restaurant Brand — All contact details, menu prices, and testimonials shown are configurable placeholders for demonstration.',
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
  advanceBookingDays: 60,
  requireOwnerApproval: true,
  bookingPolicyText:
    'Reservations are held for 15 minutes past the scheduled time. Parties larger than 12 guests may contact us directly via WhatsApp or the enquiry form for private dining.',
  story:
    'Born from a reverence for heirloom Indian spices and slow open-hearth cooking, SAFFRON & STONE pairs age-old regional techniques with contemporary presentation in an intimate charcoal-and-stone dining room.',
  chefName: 'Chef Aarav Kulkarni (Demo Profile)',
  chefBio:
    'Trained across heritage kitchens in Lucknow, Hyderabad, and coastal Kerala, Chef Aarav crafts seasonal tasting plates celebrating hand-pounded masalas, clay-oven char, and single-origin saffron.',
  servicesAndFacilities: [
    'Chef Tasting & A La Carte Dining',
    'Private Dining Alcove (Up to 12 Guests)',
    'Vegetarian & Jain-Friendly Customizations on Request',
    'Artisanal Non-Alcoholic Spice Elixirs',
    'Valet Parking & Wheelchair Accessible Entrance'
  ],
  testimonials: [
    {
      guestName: 'Meera S.',
      occasion: 'Anniversary Dinner (Illustrative)',
      quote:
        'The copper-sealed saffron biryani and smoky tandoori starters felt like an occasion in themselves. Warm, unhurried hospitality from start to finish.',
      rating: 5,
      isIllustrative: true
    },
    {
      guestName: 'Rohan & Kavya V.',
      occasion: 'Weekend Dining (Illustrative)',
      quote:
        'The dark stone dining room glows at night, and the 24-hour black dal paired with blistered garlic naan is unforgettable.',
      rating: 5,
      isIllustrative: true
    },
    {
      guestName: 'Dr. Siddharth N.',
      occasion: 'Family Celebration (Illustrative)',
      quote:
        'Seamless booking process and thoughtful attention to our dietary preferences. A benchmark modern Indian experience.',
      rating: 5,
      isIllustrative: true
    }
  ]
};

export const SAMPLE_MENU_ITEMS = [
  {
    name: 'Charred Saffron Paneer Tikka',
    slug: 'charred-saffron-paneer-tikka',
    description:
      'House-pressed cottage cheese marinated in Kashmiri saffron yogurt, roasted cumin, and crushed coriander, finished over live charcoal with pickled shallots.',
    priceInr: 445,
    category: 'Starters',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Medium',
    imageUrl: '/images/starter-tikka.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 1
  },
  {
    name: 'Smoked Charcoal Murgh Tikka',
    slug: 'smoked-charcoal-murgh-tikka',
    description:
      'Free-range chicken thigh morsels steeped in Tellicherry pepper, malt vinegar, and Kashmiri chili, charred in our clay tandoor.',
    priceInr: 525,
    category: 'Starters',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Medium',
    imageUrl: '/images/starter-tikka.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 2
  },
  {
    name: 'Crispy Lotus Stem & Tamarind Glaze',
    slug: 'crispy-lotus-stem-tamarind-glaze',
    description:
      'Crisp-fried lotus root tossed with aged jaggery tamarind reduction, roasted sesame, and curry leaf crumble.',
    priceInr: 395,
    category: 'Starters',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Mild',
    imageUrl: '/images/starter-tikka.jpg',
    allergens: ['Sesame'],
    isDemoData: true,
    sortOrder: 3
  },
  {
    name: '24-Hour Stone Hearth Dal Makhani',
    slug: '24-hour-stone-hearth-dal-makhani',
    description:
      'Whole black urad lentils simmered overnight over dying embers with vine-ripened tomato puree, fenugreek, and cultured white butter.',
    priceInr: 495,
    category: 'Vegetarian',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Mild',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 4
  },
  {
    name: 'Heirloom Smoked Baingan Bharta',
    slug: 'heirloom-smoked-baingan-bharta',
    description:
      'Fire-roasted purple aubergine folded with caramelized shallots, green peas, ginger juliennes, and mustard oil.',
    priceInr: 435,
    category: 'Vegetarian',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Medium',
    imageUrl: '/images/curry-main.jpg',
    allergens: [],
    isDemoData: true,
    sortOrder: 5
  },
  {
    name: 'Burrata & Spinach Palak Paneer',
    slug: 'burrata-spinach-palak-paneer',
    description:
      'Velvety baby spinach puree tempered with toasted garlic, soft cottage cheese medallions, and a drizzle of saffron cream.',
    priceInr: 515,
    category: 'Vegetarian',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Mild',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 6
  },
  {
    name: 'Old Delhi Smoked Butter Chicken',
    slug: 'old-delhi-smoked-butter-chicken',
    description:
      'Tandoor-roasted chicken simmered in velvety smoked tomato makhani gravy with wild kasuri methi and saffron butter.',
    priceInr: 625,
    category: 'Non-Vegetarian',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Mild',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Dairy', 'Tree Nuts'],
    isDemoData: true,
    sortOrder: 7
  },
  {
    name: 'Malabar Peppercorn Lamb Roast',
    slug: 'malabar-peppercorn-lamb-roast',
    description:
      'Slow-braised lamb shoulder tossed with Tellicherry black peppercorns, shallots, coconut shards, and crisp curry leaves.',
    priceInr: 745,
    category: 'Non-Vegetarian',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Rich & Spiced',
    imageUrl: '/images/curry-main.jpg',
    allergens: [],
    isDemoData: true,
    sortOrder: 8
  },
  {
    name: 'Coastal Kokum Prawn Curry',
    slug: 'coastal-kokum-prawn-curry',
    description:
      'Wild tiger prawns poached in a stone-ground coconut, dried kokum, and roasted red chili emulsion.',
    priceInr: 765,
    category: 'Non-Vegetarian',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Medium',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Shellfish'],
    isDemoData: true,
    sortOrder: 9
  },
  {
    name: 'Royal Saffron Lamb Dum Biryani',
    slug: 'royal-saffron-lamb-dum-biryani',
    description:
      'Aged Himalayan basmati rice layered with marinated lamb, Pampore saffron, rose water, and crisp shallots, slow-cooked under a flaky pastry seal.',
    priceInr: 725,
    category: 'Biryani and Rice',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Medium',
    imageUrl: '/images/biryani-feast.jpg',
    allergens: ['Dairy', 'Gluten'],
    isDemoData: true,
    sortOrder: 10
  },
  {
    name: 'Awadhi Jackfruit & Morel Subz Biryani',
    slug: 'awadhi-jackfruit-morel-subz-biryani',
    description:
      'Tender young jackfruit and seasonal vegetables slow-steamed in a copper handi with saffron milk, mint, and whole aromatic spices.',
    priceInr: 585,
    category: 'Biryani and Rice',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'Medium',
    imageUrl: '/images/biryani-feast.jpg',
    allergens: ['Dairy', 'Gluten'],
    isDemoData: true,
    sortOrder: 11
  },
  {
    name: 'Toasted Cumin & Saffron Ghee Rice',
    slug: 'toasted-cumin-saffron-ghee-rice',
    description:
      'Fluffy long-grain basmati finished with A2 cow ghee, roasted shahi jeera, and toasted cashews.',
    priceInr: 295,
    category: 'Biryani and Rice',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Mild',
    imageUrl: '/images/biryani-feast.jpg',
    allergens: ['Dairy', 'Tree Nuts'],
    isDemoData: true,
    sortOrder: 12
  },
  {
    name: 'Rajasthani Laal Maas',
    slug: 'rajasthani-laal-maas',
    description:
      'Heritage slow-cooked mutton curry infused with Mathania red chilies, smoked cloves, and whipped yogurt.',
    priceInr: 755,
    category: 'Main Course',
    isVegetarian: false,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Fiery',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 13
  },
  {
    name: 'Nizami Paneer Pasanda',
    slug: 'nizami-paneer-pasanda',
    description:
      'Stuffed cottage cheese medallions in a silky saffron, cashew, and green cardamom royal korma.',
    priceInr: 545,
    category: 'Main Course',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Mild',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Dairy', 'Tree Nuts'],
    isDemoData: true,
    sortOrder: 14
  },
  {
    name: 'Blistered Truffle Garlic Naan',
    slug: 'blistered-truffle-garlic-naan',
    description:
      'Hand-stretched sourdough flatbread baked in our charcoal tandoor and brushed with roasted garlic ghee and flaky sea salt.',
    priceInr: 145,
    category: 'Main Course',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'None',
    imageUrl: '/images/curry-main.jpg',
    allergens: ['Gluten', 'Dairy'],
    isDemoData: true,
    sortOrder: 15
  },
  {
    name: 'Saffron Pistachio Rasmalai Tres Leches',
    slug: 'saffron-pistachio-rasmalai-tres-leches',
    description:
      'Chilled saffron-cardamom sponge soaked in reduced rabri milk, topped with Iranian pistachios, dried rose petals, and edible gold.',
    priceInr: 365,
    category: 'Desserts',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'None',
    imageUrl: '/images/dessert-saffron.jpg',
    allergens: ['Dairy', 'Gluten', 'Tree Nuts'],
    isDemoData: true,
    sortOrder: 16
  },
  {
    name: 'Warm Jaggery & Cardamom Gulab Jamun',
    slug: 'warm-jaggery-cardamom-gulab-jamun',
    description:
      'Slow-browned khoya dumplings steeped in palm jaggery and saffron syrup, served with artisanal vanilla bean kulfi.',
    priceInr: 325,
    category: 'Desserts',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'None',
    imageUrl: '/images/dessert-saffron.jpg',
    allergens: ['Dairy', 'Gluten'],
    isDemoData: true,
    sortOrder: 17
  },
  {
    name: 'Smoked Saffron Mango Lassi',
    slug: 'smoked-saffron-mango-lassi',
    description:
      'Alphonso mango churned with velvety probiotic curd, roasted green cardamom, and Kashmir saffron threads.',
    priceInr: 245,
    category: 'Beverages',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: true,
    spiceLevel: 'None',
    imageUrl: '/images/beverage-cocktail.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 18
  },
  {
    name: 'Spiced Tamarind & Star Anise Cooler',
    slug: 'spiced-tamarind-star-anise-cooler',
    description:
      'Zero-proof botanical elixir of roasted tamarind pulp, charred orange peel, star anise, and sparkling soda.',
    priceInr: 225,
    category: 'Beverages',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'None',
    imageUrl: '/images/beverage-cocktail.jpg',
    allergens: [],
    isDemoData: true,
    sortOrder: 19
  },
  {
    name: 'Single-Estate Nilgiri Masala Chai',
    slug: 'single-estate-nilgiri-masala-chai',
    description:
      'Slow-brewed loose-leaf black tea simmered with crushed ginger, green cardamom, cinnamon bark, and farm milk.',
    priceInr: 175,
    category: 'Beverages',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    spiceLevel: 'Mild',
    imageUrl: '/images/beverage-cocktail.jpg',
    allergens: ['Dairy'],
    isDemoData: true,
    sortOrder: 20
  }
];

export async function ensureRestaurantSettings() {
  const existing = await query(
    `SELECT * FROM restaurant_settings WHERE singleton_key = 'default' LIMIT 1`
  );
  if (existing.rows[0]) {
    return mapSettings(existing.rows[0]);
  }

  const id = crypto.randomUUID();
  const inserted = await query(
    `INSERT INTO restaurant_settings (
      id, singleton_key, restaurant_name, tagline, demo_notice, address, phone,
      whatsapp_number, email, map_embed_url, map_directions_url, opening_hours,
      time_slots, total_capacity_per_slot, max_guests_per_booking, advance_booking_days,
      require_owner_approval, booking_policy_text, story, chef_name, chef_bio,
      services_and_facilities, testimonials
    ) VALUES (
      $1, 'default', $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11::jsonb,
      $12::jsonb, $13, $14, $15,
      $16, $17, $18, $19, $20,
      $21::jsonb, $22::jsonb
    )
    ON CONFLICT (singleton_key) DO NOTHING
    RETURNING *`,
    [
      id,
      DEFAULT_SETTINGS.restaurantName,
      DEFAULT_SETTINGS.tagline,
      DEFAULT_SETTINGS.demoNotice,
      DEFAULT_SETTINGS.address,
      DEFAULT_SETTINGS.phone,
      DEFAULT_SETTINGS.whatsappNumber,
      DEFAULT_SETTINGS.email,
      DEFAULT_SETTINGS.mapEmbedUrl,
      DEFAULT_SETTINGS.mapDirectionsUrl,
      JSON.stringify(DEFAULT_SETTINGS.openingHours),
      JSON.stringify(DEFAULT_SETTINGS.timeSlots),
      DEFAULT_SETTINGS.totalCapacityPerSlot,
      DEFAULT_SETTINGS.maxGuestsPerBooking,
      DEFAULT_SETTINGS.advanceBookingDays,
      DEFAULT_SETTINGS.requireOwnerApproval,
      DEFAULT_SETTINGS.bookingPolicyText,
      DEFAULT_SETTINGS.story,
      DEFAULT_SETTINGS.chefName,
      DEFAULT_SETTINGS.chefBio,
      JSON.stringify(DEFAULT_SETTINGS.servicesAndFacilities),
      JSON.stringify(DEFAULT_SETTINGS.testimonials)
    ]
  );

  if (inserted.rows[0]) {
    return mapSettings(inserted.rows[0]);
  }
  const retry = await query(
    `SELECT * FROM restaurant_settings WHERE singleton_key = 'default' LIMIT 1`
  );
  return mapSettings(retry.rows[0]);
}

export async function seedInitialData({ forceMenu = false } = {}) {
  const settings = await ensureRestaurantSettings();

  const countRes = await query('SELECT COUNT(*)::int AS cnt FROM menu_items');
  const existingMenuCount = countRes.rows[0]?.cnt || 0;

  if (existingMenuCount === 0 || forceMenu) {
    for (const item of SAMPLE_MENU_ITEMS) {
      await query(
        `INSERT INTO menu_items (
          id, name, slug, description, price_inr, category, is_vegetarian,
          is_available, is_bestseller, spice_level, image_url, allergens,
          is_demo_data, sort_order
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12::jsonb,
          $13, $14
        )
        ON CONFLICT (slug) DO NOTHING`,
        [
          crypto.randomUUID(),
          item.name,
          item.slug,
          item.description,
          item.priceInr,
          item.category,
          item.isVegetarian,
          item.isAvailable,
          item.isBestseller,
          item.spiceLevel,
          item.imageUrl,
          JSON.stringify(item.allergens || []),
          item.isDemoData,
          item.sortOrder
        ]
      );
    }
  }

  let seededAdminEmail = null;
  if (env.adminSeedEmail && env.adminSeedPassword) {
    const emailLower = env.adminSeedEmail.toLowerCase();
    const existingAdmin = await query('SELECT id FROM admins WHERE email = $1 LIMIT 1', [
      emailLower
    ]);
    if (existingAdmin.rows.length === 0) {
      const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
      await query(
        `INSERT INTO admins (id, name, email, password_hash, role)
         VALUES ($1, $2, $3, $4, 'owner')
         ON CONFLICT (email) DO NOTHING`,
        [crypto.randomUUID(), env.adminSeedName || 'Restaurant Owner', emailLower, passwordHash]
      );
      seededAdminEmail = emailLower;
    }
  }

  const finalCountRes = await query('SELECT COUNT(*)::int AS cnt FROM menu_items');
  return {
    settingsId: settings.id,
    menuCount: finalCountRes.rows[0]?.cnt || 0,
    seededAdminEmail
  };
}
