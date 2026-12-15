/**
 * ============================================================================
 * WHITE-LABEL BRAND CONFIGURATION (brand.js)
 * ============================================================================
 * Change ONLY this file to rebrand the entire application for a new barbershop
 * or salon client. No other code changes required.
 */

export const BRAND = {
  // 1. Business Identity
  businessName: "Crown & Blade",
  tagline: "Precision cuts, hot towel shaves, and modern grooming.",
  address: "42 Redchurch Street, Shoreditch, London E2 7DP",
  phone: "+44 20 7946 0199",
  // Optional logo image URL. Leave empty "" to use the built-in monogram mark.
  logoUrl: "",

  // 2. Brand Colors (Gradients and hex codes used for primary buttons, active states, accents)
  colors: {
    primary: "#18181b", // Deep charcoal for primary actions
    accent: "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)", // Warm luxury amber/gold gradient
    accentSolid: "#d97706",
  },

  // 3. Currency & Deposit Rules
  currency: "GBP",
  currencySymbol: "£",
  // Percentage of service price required as an upfront booking deposit (0 - 100)
  depositPercentage: 30,
  // Set true to let customers optionally pay in-shop on arrival
  allowPayOnArrival: false,

  // 4. UK Card / Stripe Payment Configuration
  // Replace with the business owner's live Stripe publishable key
  paystackPublicKey: "pk_test_replace_with_owner_stripe_key",

  // 5. Owner Dashboard Access
  ownerPin: "1234",
  ownerEmail: "kadisa2030@gmail.com",

  // 6. Opening Hours & Closed Days
  // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  closedDays: [0], // Closed on Sundays
  openingHours: {
    start: "09:00", // 24-hour format HH:MM
    end: "20:00",   // 24-hour format HH:MM
    slotIntervalMinutes: 30,
  },

  // 7. Services Menu (UK High-Street & Boutique Pricing in £ GBP)
  services: [
    {
      id: "svc-fade",
      name: "Signature Skin Fade",
      description: "Precision taper fade, razor line-up, and styling finish.",
      price: 32,
      durationMinutes: 45,
    },
    {
      id: "svc-cut-beard",
      name: "Haircut & Beard Sculpt",
      description: "Full haircut, beard trim, hot towel, and conditioning oil.",
      price: 45,
      durationMinutes: 60,
    },
    {
      id: "svc-beard",
      name: "Beard Trim & Hot Towel",
      description: "Crisp beard shaping with steam towel and straight-razor edge.",
      price: 22,
      durationMinutes: 30,
    },
    {
      id: "svc-kids",
      name: "Junior Cut (Under 12)",
      description: "Clean, patient styling for young gentlemen.",
      price: 20,
      durationMinutes: 30,
    },
    {
      id: "svc-vip",
      name: "The Royal Grooming",
      description: "Haircut, beard sculpt, charcoal facial, and scalp massage.",
      price: 65,
      durationMinutes: 90,
    },
  ],

  // 8. Staff / Barbers
  staff: [
    {
      id: "barber-oliver",
      name: "Oliver Bennett",
      role: "Master Barber",
      specialty: "Skin fades & scissor work",
    },
    {
      id: "barber-marcus",
      name: "Marcus Grant",
      role: "Senior Barber",
      specialty: "Beard sculpting & hot towel shaves",
    },
    {
      id: "barber-liam",
      name: "Liam Callaghan",
      role: "Barber",
      specialty: "Classic tapers & textured crops",
    },
  ],

  // 9. Automated Reminders (WhatsApp / SMS)
  reminders: {
    channel: "WhatsApp", // "WhatsApp" or "SMS"
    send24hBefore: true,
    send2hBefore: true,
    sendThankYouAfter: true,
    templates: {
      before24h: "Hi {name}, reminder from {shop}: your {service} with {barber} is tomorrow at {time}.",
      before2h: "Hi {name}, your {service} at {shop} starts in 2 hours ({time}) with {barber}. See you soon!",
      thankYou: "Cheers for visiting {shop}, {name}! Hope you rate your fresh trim. Book anytime!",
    },
  },
};
