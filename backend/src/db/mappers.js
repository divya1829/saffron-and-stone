export const MENU_CATEGORIES = [
  'Starters',
  'Vegetarian',
  'Non-Vegetarian',
  'Biryani and Rice',
  'Main Course',
  'Desserts',
  'Beverages'
];

export const RESERVATION_STATUSES = [
  'Pending',
  'Confirmed',
  'Rejected',
  'Cancelled',
  'Completed'
];

export const ACTIVE_CAPACITY_STATUSES = ['Pending', 'Confirmed'];

export function mapAdmin(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapMenuItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    priceInr: Number(row.price_inr),
    category: row.category,
    isVegetarian: Boolean(row.is_vegetarian),
    isAvailable: Boolean(row.is_available),
    isBestseller: Boolean(row.is_bestseller),
    spiceLevel: row.spice_level,
    imageUrl: row.image_url,
    allergens: row.allergens || [],
    isDemoData: Boolean(row.is_demo_data),
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapReservation(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    bookingRef: row.booking_ref,
    customerName: row.customer_name,
    mobile: row.mobile,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    date: row.date,
    timeSlot: row.time_slot,
    guests: Number(row.guests),
    occasion: row.occasion,
    specialRequests: row.special_requests,
    status: row.status,
    ownerNotes: row.owner_notes,
    statusHistory: row.status_history || [],
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapEnquiry(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    status: row.status,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapSettings(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    singletonKey: row.singleton_key,
    restaurantName: row.restaurant_name,
    tagline: row.tagline,
    demoNotice: row.demo_notice,
    address: row.address,
    phone: row.phone,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    mapEmbedUrl: row.map_embed_url,
    mapDirectionsUrl: row.map_directions_url,
    openingHours: row.opening_hours || [],
    timeSlots: row.time_slots || [],
    totalCapacityPerSlot: Number(row.total_capacity_per_slot),
    maxGuestsPerBooking: Number(row.max_guests_per_booking),
    advanceBookingDays: Number(row.advance_booking_days),
    requireOwnerApproval: Boolean(row.require_owner_approval),
    bookingPolicyText: row.booking_policy_text,
    story: row.story,
    chefName: row.chef_name,
    chefBio: row.chef_bio,
    servicesAndFacilities: row.services_and_facilities || [],
    testimonials: row.testimonials || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapNotificationLog(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    reservationId: row.reservation_id,
    bookingRef: row.booking_ref,
    recipientType: row.recipient_type,
    recipientPhone: row.recipient_phone,
    channel: row.channel,
    mode: row.mode,
    isDemoSimulated: Boolean(row.is_demo_simulated),
    isReadByAdmin: Boolean(row.is_read_by_admin),
    messageType: row.message_type,
    templateName: row.template_name,
    status: row.status,
    providerMessageId: row.provider_message_id,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    messagePreview: row.message_preview,
    webhookStatuses: row.webhook_statuses || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
