import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  where,
  query,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import { BRAND } from '../brand';
import type {
  BookedSlot,
  Booking,
  BookingStatus,
  ChatMessage,
  ReminderLog,
  ShopSettings,
  UserProfile,
} from '../types';
import { buildReminderLogs } from './booking';

const BOOKINGS_KEY = 'wl_barber_bookings_v2_uk';
const SETTINGS_KEY = 'wl_barber_settings_v2_uk';
const REMINDERS_KEY = 'wl_barber_reminders_v2_uk';
const CHATS_KEY = 'wl_barber_chats_v2_uk';
const MY_BOOKINGS_KEY = 'wl_customer_saved_booking_ids';
const MY_PHONE_KEY = 'wl_customer_phone';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getTodayStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getSeedBookings(): Booking[] {
  const today = getTodayStr(0);
  const tomorrow = getTodayStr(1);
  return [
    {
      id: 'seed-1',
      code: 'CB-2041',
      serviceId: BRAND.services[0].id,
      serviceName: BRAND.services[0].name,
      servicePrice: BRAND.services[0].price,
      durationMinutes: BRAND.services[0].durationMinutes,
      barberId: BRAND.staff[0].id,
      barberName: BRAND.staff[0].name,
      date: today,
      time: '11:00',
      customerName: 'Callum Hughes',
      customerPhone: '+44 7700 900412',
      depositAmount: Math.round((BRAND.services[0].price * BRAND.depositPercentage) / 100),
      paystackRef: 'STR-SEED-2041',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-2',
      code: 'CB-3819',
      serviceId: BRAND.services[1].id,
      serviceName: BRAND.services[1].name,
      servicePrice: BRAND.services[1].price,
      durationMinutes: BRAND.services[1].durationMinutes,
      barberId: BRAND.staff[1].id,
      barberName: BRAND.staff[1].name,
      date: today,
      time: '14:00',
      customerName: 'Ethan Brooks',
      customerPhone: '+44 7700 900738',
      depositAmount: Math.round((BRAND.services[1].price * BRAND.depositPercentage) / 100),
      paystackRef: 'STR-SEED-3819',
      status: 'completed',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-3',
      code: 'CB-5512',
      serviceId: BRAND.services[0].id,
      serviceName: BRAND.services[0].name,
      servicePrice: BRAND.services[0].price,
      durationMinutes: BRAND.services[0].durationMinutes,
      barberId: BRAND.staff[0].id,
      barberName: BRAND.staff[0].name,
      date: tomorrow,
      time: '10:30',
      customerName: 'Harry Patel',
      customerPhone: '+44 7700 900185',
      depositAmount: Math.round((BRAND.services[0].price * BRAND.depositPercentage) / 100),
      paystackRef: 'STR-SEED-5512',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
  ];
}

export function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    if (!raw) {
      const seed = getSeedBookings();
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Booking[];
  } catch {
    return getSeedBookings();
  }
}

export function saveBookings(bookings: Booking[]): void {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

export function loadSettings(): ShopSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const defaults: ShopSettings = {
        services: BRAND.services,
        staff: BRAND.staff,
        openingHours: BRAND.openingHours,
        closedDays: BRAND.closedDays,
        blockedDates: [],
        depositPercentage: BRAND.depositPercentage,
      };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw) as ShopSettings;
  } catch {
    return {
      services: BRAND.services,
      staff: BRAND.staff,
      openingHours: BRAND.openingHours,
      closedDays: BRAND.closedDays,
      blockedDates: [],
      depositPercentage: BRAND.depositPercentage,
    };
  }
}

export function saveSettings(settings: ShopSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadReminders(): ReminderLog[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) {
      const seedBookings = loadBookings();
      const logs = seedBookings.flatMap((b) =>
        buildReminderLogs(b, BRAND.businessName, BRAND.reminders.channel as 'WhatsApp' | 'SMS')
      );
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(logs));
      return logs;
    }
    return JSON.parse(raw) as ReminderLog[];
  } catch {
    return [];
  }
}

export function saveReminders(logs: ReminderLog[]): void {
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(logs));
}

// ============================================================================
// FIRESTORE REAL-TIME SYNC & GOOGLE AUTH PROFILE HELPERS
// ============================================================================

export async function upsertUserProfileInFirestore(
  user: User,
  phone?: string
): Promise<void> {
  if (!user.uid || !user.email) return;
  const path = `users/${user.uid}`;
  const now = new Date().toISOString();
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const profile: UserProfile = {
        uid: user.uid,
        displayName: (user.displayName || user.email.split('@')[0] || 'Customer').slice(0, 120),
        email: user.email.slice(0, 160),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
        ...(phone ? { phone: phone.slice(0, 40) } : {}),
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, profile);
    } else {
      await updateDoc(ref, {
        displayName: (user.displayName || user.email.split('@')[0] || 'Customer').slice(0, 120),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
        ...(phone ? { phone: phone.slice(0, 40) } : {}),
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToSettings(
  onUpdate: (settings: ShopSettings) => void
): Unsubscribe {
  const path = 'settings/shop';
  return onSnapshot(
    doc(db, 'settings', 'shop'),
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data() as ShopSettings;
      saveSettings(data);
      onUpdate(data);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToBookedSlots(
  onUpdate: (slots: BookedSlot[]) => void
): Unsubscribe {
  const path = 'booked_slots';
  return onSnapshot(
    collection(db, 'booked_slots'),
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as BookedSlot);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToCustomerBookings(
  uid: string,
  onUpdate: (bookings: Booking[]) => void
): Unsubscribe {
  const path = `bookings?customerUid=${uid}`;
  const q = query(collection(db, 'bookings'), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Booking);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAllBookingsForAdmin(
  onUpdate: (bookings: Booking[]) => void
): Unsubscribe {
  const path = 'bookings';
  return onSnapshot(
    collection(db, 'bookings'),
    (snapshot) => {
      if (snapshot.empty) return;
      const items = snapshot.docs.map((d) => d.data() as Booking);
      saveBookings(items);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createBookingInFirestore(
  booking: Booking,
  reminders: ReminderLog[]
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const uid = auth.currentUser.uid;
  const bookingPayload: Booking = {
    ...booking,
    customerUid: booking.customerUid || uid,
    ...(auth.currentUser.email ? { customerEmail: auth.currentUser.email } : {}),
  };

  try {
    await setDoc(doc(db, 'bookings', booking.id), bookingPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${booking.id}`);
  }

  const slotPayload: BookedSlot = {
    bookingId: booking.id,
    barberId: booking.barberId,
    date: booking.date,
    time: booking.time,
    durationMinutes: booking.durationMinutes,
    status: booking.status,
    createdAt: booking.createdAt,
  };
  try {
    await setDoc(doc(db, 'booked_slots', booking.id), slotPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `booked_slots/${booking.id}`);
  }

  for (const r of reminders) {
    const reminderPayload: ReminderLog = {
      ...r,
      customerUid: bookingPayload.customerUid,
    };
    try {
      await setDoc(doc(db, 'reminders', r.id), reminderPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reminders/${r.id}`);
    }
  }
}

export async function updateBookingStatusInFirestore(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const updatedAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), { status, updatedAt });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
  try {
    await updateDoc(doc(db, 'booked_slots', bookingId), { status, updatedAt });
  } catch {
    // Slot doc may not exist for legacy/local-only seed bookings
  }
}

export async function checkInBookingInFirestore(
  bookingId: string,
  checkedInAt: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const updatedAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), { checkedInAt, updatedAt });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function rescheduleBookingInFirestore(
  bookingId: string,
  date: string,
  time: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const updatedAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), { date, time, updatedAt });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
  try {
    await updateDoc(doc(db, 'booked_slots', bookingId), { date, time, updatedAt });
  } catch {
    // Ignore if legacy local seed slot
  }
}

export async function saveSettingsInFirestore(
  settings: ShopSettings
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  try {
    await setDoc(doc(db, 'settings', 'shop'), settings);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/shop');
  }
}

export async function markReminderSentInFirestore(
  reminderId: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  try {
    await updateDoc(doc(db, 'reminders', reminderId), { sent: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reminders/${reminderId}`);
  }
}

// ============================================================================
// CUSTOMER LOCAL DEVICE MEMORY (NO CODE NEEDED ON RETURN)
// ============================================================================

export function getSavedBookingIds(): string[] {
  try {
    const raw = localStorage.getItem(MY_BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function rememberBookingId(bookingId: string): void {
  try {
    const current = getSavedBookingIds();
    if (!current.includes(bookingId)) {
      current.unshift(bookingId);
      localStorage.setItem(MY_BOOKINGS_KEY, JSON.stringify(current));
    }
  } catch {
    // ignore
  }
}

export function getSavedCustomerPhone(): string {
  try {
    return localStorage.getItem(MY_PHONE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCustomerPhone(phone: string): void {
  try {
    if (phone) localStorage.setItem(MY_PHONE_KEY, phone.trim());
  } catch {
    // ignore
  }
}

// ============================================================================
// REFUND WORKFLOW
// ============================================================================

export async function requestRefundInFirestore(
  bookingId: string,
  reason: string,
  bankDetails: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      refundStatus: 'requested',
      refundReason: reason,
      refundBankDetails: bankDetails,
      refundRequestedAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function resolveRefundInFirestore(
  bookingId: string,
  status: 'refunded' | 'rejected',
  adminNote?: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      refundStatus: status,
      refundResolvedAt: now,
      updatedAt: now,
      ...(adminNote ? { refundAdminNote: adminNote } : {}),
      ...(status === 'refunded' ? { status: 'cancelled' } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

// ============================================================================
// REAL-TIME IN-APP CHAT (BARBER <-> CUSTOMER)
// ============================================================================

export function loadAllChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) {
      const seed: ChatMessage[] = [
        {
          id: 'msg-seed-1',
          bookingId: 'seed-1',
          sender: 'barber',
          senderName: 'Oliver Bennett',
          text: 'Hi Callum! Looking forward to your Signature Skin Fade. Shoreditch High St Overground is 3 minutes from the shop.',
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ];
      localStorage.setItem(CHATS_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as ChatMessage[];
  } catch {
    return [];
  }
}

export function saveAllChatMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(messages));
  } catch {
    // ignore
  }
}

export async function sendChatMessageInFirestore(
  message: ChatMessage,
  customerUid?: string
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const payload: ChatMessage = {
    ...message,
    customerUid: customerUid || message.customerUid || auth.currentUser.uid,
  };
  try {
    await setDoc(doc(db, 'messages', message.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${message.id}`);
  }
}

export function subscribeToCustomerChatMessages(
  uid: string,
  onUpdate: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = `messages?customerUid=${uid}`;
  const q = query(collection(db, 'messages'), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as ChatMessage);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAllChatMessagesForAdmin(
  onUpdate: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = 'messages';
  return onSnapshot(
    collection(db, 'messages'),
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as ChatMessage);
      saveAllChatMessages(items);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToRemindersForAdmin(
  onUpdate: (reminders: ReminderLog[]) => void
): Unsubscribe {
  const path = 'reminders';
  return onSnapshot(
    collection(db, 'reminders'),
    (snapshot) => {
      if (snapshot.empty) return;
      const items = snapshot.docs.map((d) => d.data() as ReminderLog);
      saveReminders(items);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
