import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BRAND } from './brand';
import { auth, signInWithGoogle, signOutGoogle } from './firebase';
import { Header, type AppView } from './components/Header';
import { BookingFlow } from './components/BookingFlow';
import { ManageBooking } from './components/ManageBooking';
import { OwnerDashboard } from './components/OwnerDashboard';
import type {
  BookedSlot,
  Booking,
  BookingStatus,
  ChatMessage,
  ReminderLog,
  ShopSettings,
} from './types';
import { buildReminderLogs } from './utils/booking';
import {
  checkInBookingInFirestore,
  createBookingInFirestore,
  loadAllChatMessages,
  loadBookings,
  loadReminders,
  loadSettings,
  markReminderSentInFirestore,
  requestRefundInFirestore,
  rescheduleBookingInFirestore,
  resolveRefundInFirestore,
  saveAllChatMessages,
  saveBookings,
  saveReminders,
  saveSettings,
  saveSettingsInFirestore,
  sendChatMessageInFirestore,
  subscribeToAllBookingsForAdmin,
  subscribeToAllChatMessagesForAdmin,
  subscribeToBookedSlots,
  subscribeToCustomerBookings,
  subscribeToCustomerChatMessages,
  subscribeToRemindersForAdmin,
  subscribeToSettings,
  updateBookingStatusInFirestore,
  upsertUserProfileInFirestore,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'manage' || hash === 'owner') return hash;
    return 'book';
  });
  const [manageCode, setManageCode] = useState<string>('');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wl_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Firebase Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [settings, setSettings] = useState<ShopSettings>(() => loadSettings());
  const [reminders, setReminders] = useState<ReminderLog[]>(() => loadReminders());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadAllChatMessages());

  const isOwnerUser = Boolean(
    currentUser?.emailVerified &&
      currentUser.email?.toLowerCase() === BRAND.ownerEmail.toLowerCase()
  );

  // Track Google Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        void upsertUserProfileInFirestore(user).catch(() => {
          // Non-fatal if offline
        });
      }
    });
    return () => unsub();
  }, []);

  // Public listeners: shop settings & non-PII slot availability
  useEffect(() => {
    const unsubSettings = subscribeToSettings(setSettings);
    const unsubSlots = subscribeToBookedSlots(setBookedSlots);
    return () => {
      unsubSettings();
      unsubSlots();
    };
  }, []);

  // Authenticated listeners: only attach once auth is ready & user is signed in
  useEffect(() => {
    if (!authReady || !currentUser) return;

    const mergeBookings = (remote: Booking[]) => {
      setBookings((prev) => {
        const map = new Map<string, Booking>();
        for (const item of prev) map.set(item.id, item);
        for (const item of remote) map.set(item.id, item);
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        saveBookings(merged);
        return merged;
      });
    };

    const mergeMessages = (remote: ChatMessage[]) => {
      setChatMessages((prev) => {
        const map = new Map<string, ChatMessage>();
        for (const m of prev) map.set(m.id, m);
        for (const m of remote) map.set(m.id, m);
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        saveAllChatMessages(merged);
        return merged;
      });
    };

    if (isOwnerUser) {
      const unsubAdminBookings = subscribeToAllBookingsForAdmin(mergeBookings);
      const unsubAdminChats = subscribeToAllChatMessagesForAdmin(mergeMessages);
      const unsubAdminReminders = subscribeToRemindersForAdmin(setReminders);
      return () => {
        unsubAdminBookings();
        unsubAdminChats();
        unsubAdminReminders();
      };
    }

    const unsubCustomerBookings = subscribeToCustomerBookings(currentUser.uid, mergeBookings);
    const unsubCustomerChats = subscribeToCustomerChatMessages(currentUser.uid, mergeMessages);
    return () => {
      unsubCustomerBookings();
      unsubCustomerChats();
    };
  }, [authReady, currentUser, isOwnerUser]);

  // Merge public slot availability into booking list for double-booking protection
  const availabilityBookings = useMemo(() => {
    const byId = new Map<string, Booking>();
    for (const b of bookings) byId.set(b.id, b);
    for (const slot of bookedSlots) {
      if (!byId.has(slot.bookingId)) {
        byId.set(slot.bookingId, {
          id: slot.bookingId,
          code: 'RESERVED',
          serviceId: '',
          serviceName: 'Reserved Slot',
          servicePrice: 0,
          durationMinutes: slot.durationMinutes,
          barberId: slot.barberId,
          barberName: '',
          date: slot.date,
          time: slot.time,
          customerName: '',
          customerPhone: '',
          depositAmount: 0,
          paystackRef: '',
          status: slot.status,
          createdAt: slot.createdAt,
        });
      }
    }
    return Array.from(byId.values());
  }, [bookings, bookedSlots]);

  useEffect(() => {
    const accent = settings.accentColor || BRAND.colors.accent;
    document.documentElement.style.setProperty('--brand-accent', accent);

    let glow = 'rgba(245, 158, 11, 0.14)';
    let glowSoft = 'rgba(217, 119, 6, 0.07)';
    if (accent.includes('#10b981')) {
      glow = 'rgba(16, 185, 129, 0.14)';
      glowSoft = 'rgba(4, 120, 87, 0.07)';
    } else if (accent.includes('#6366f1')) {
      glow = 'rgba(99, 102, 241, 0.14)';
      glowSoft = 'rgba(67, 56, 202, 0.07)';
    } else if (accent.includes('#f43f5e')) {
      glow = 'rgba(244, 63, 94, 0.14)';
      glowSoft = 'rgba(190, 18, 60, 0.07)';
    } else if (accent.includes('#475569')) {
      glow = 'rgba(71, 85, 105, 0.16)';
      glowSoft = 'rgba(15, 23, 42, 0.08)';
    }
    document.documentElement.style.setProperty('--brand-accent-glow', glow);
    document.documentElement.style.setProperty('--brand-accent-glow-soft', glowSoft);
  }, [settings.accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('wl_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Support deep-linking to ?code=CB-XXXX for reschedule/cancel links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      setManageCode(code);
      setActiveView('manage');
      window.location.hash = 'manage';
    }
  }, []);

  const handleGoogleSignIn = async (): Promise<User | null> => {
    setAuthNotice(null);
    try {
      const user = await signInWithGoogle();
      return user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/popup-blocked') {
        setAuthNotice('Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthNotice('This preview domain is not yet authorized in Firebase Auth settings.');
      } else {
        setAuthNotice('Could not complete Google sign-in right now. Please try again.');
      }
      return null;
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthNotice(null);
    try {
      await signOutGoogle();
    } catch {
      // ignore
    }
  };

  const handleCreateBooking = (newBooking: Booking) => {
    const enrichedBooking: Booking = {
      ...newBooking,
      ...(currentUser?.uid ? { customerUid: currentUser.uid } : {}),
      ...(currentUser?.email ? { customerEmail: currentUser.email } : {}),
    };

    const updatedBookings = [enrichedBooking, ...bookings];
    setBookings(updatedBookings);
    saveBookings(updatedBookings);

    const newLogs = buildReminderLogs(
      enrichedBooking,
      BRAND.businessName,
      BRAND.reminders.channel as 'WhatsApp' | 'SMS',
      settings.reminderTemplates
    );
    const updatedReminders = [...newLogs, ...reminders];
    setReminders(updatedReminders);
    saveReminders(updatedReminders);

    void createBookingInFirestore(enrichedBooking, newLogs).catch(() => {
      // Local cache updated
    });
  };

  const handleUpdateBookingStatus = (bookingId: string, status: BookingStatus) => {
    const updated = bookings.map((b) => (b.id === bookingId ? { ...b, status } : b));
    setBookings(updated);
    saveBookings(updated);
    void updateBookingStatusInFirestore(bookingId, status).catch(() => {});
  };

  const handleReschedule = (bookingId: string, newDate: string, newTime: string) => {
    const updated = bookings.map((b) =>
      b.id === bookingId ? { ...b, date: newDate, time: newTime } : b
    );
    setBookings(updated);
    saveBookings(updated);
    void rescheduleBookingInFirestore(bookingId, newDate, newTime).catch(() => {});
  };

  const handleCancel = (bookingId: string) => {
    handleUpdateBookingStatus(bookingId, 'cancelled');
  };

  const handleCheckIn = (bookingId: string) => {
    const timestamp = new Date().toISOString();
    const updated = bookings.map((b) =>
      b.id === bookingId ? { ...b, checkedInAt: timestamp } : b
    );
    setBookings(updated);
    saveBookings(updated);
    void checkInBookingInFirestore(bookingId, timestamp).catch(() => {});
  };

  const handleRequestRefund = (bookingId: string, reason: string, bankDetails: string) => {
    const requestedAt = new Date().toISOString();
    const updated = bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            refundStatus: 'requested' as const,
            refundReason: reason,
            refundBankDetails: bankDetails,
            refundRequestedAt: requestedAt,
          }
        : b
    );
    setBookings(updated);
    saveBookings(updated);
    void requestRefundInFirestore(bookingId, reason, bankDetails).catch(() => {});
  };

  const handleResolveRefund = (
    bookingId: string,
    status: 'refunded' | 'rejected',
    adminNote?: string
  ) => {
    const resolvedAt = new Date().toISOString();
    const updated = bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            refundStatus: status,
            refundResolvedAt: resolvedAt,
            ...(adminNote ? { refundAdminNote: adminNote } : {}),
            ...(status === 'refunded' ? { status: 'cancelled' as BookingStatus } : {}),
          }
        : b
    );
    setBookings(updated);
    saveBookings(updated);
    void resolveRefundInFirestore(bookingId, status, adminNote).catch(() => {});
  };

  const handleSendMessage = (msg: ChatMessage) => {
    const targetBooking = bookings.find((b) => b.id === msg.bookingId);
    const ownerUid = targetBooking?.customerUid || currentUser?.uid;
    const enriched: ChatMessage = {
      ...msg,
      ...(ownerUid ? { customerUid: ownerUid } : {}),
    };
    const updated = [...chatMessages, enriched];
    setChatMessages(updated);
    saveAllChatMessages(updated);
    void sendChatMessageInFirestore(enriched, ownerUid).catch(() => {});
  };

  const handleUpdateSettings = (nextSettings: ShopSettings) => {
    setSettings(nextSettings);
    saveSettings(nextSettings);
    void saveSettingsInFirestore(nextSettings).catch(() => {});
  };

  const handleMarkReminderSent = (reminderId: string) => {
    const updated = reminders.map((r) => (r.id === reminderId ? { ...r, sent: true } : r));
    setReminders(updated);
    saveReminders(updated);
    void markReminderSentInFirestore(reminderId).catch(() => {});
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-stone-900 dark:text-stone-100 transition-colors">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.location.hash = view;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        currentUser={currentUser}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
      />

      {authNotice && (
        <div
          role="alert"
          className="max-w-5xl mx-auto w-full px-3 sm:px-6 pt-4"
        >
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'book' && (
          <BookingFlow
            settings={settings}
            bookings={availabilityBookings}
            currentUser={currentUser}
            onGoogleSignIn={handleGoogleSignIn}
            onCreateBooking={handleCreateBooking}
            onOpenManage={(code) => {
              setManageCode(code);
              setActiveView('manage');
              window.location.hash = 'manage';
            }}
          />
        )}

        {activeView === 'manage' && (
          <ManageBooking
            bookings={bookings}
            settings={settings}
            chatMessages={chatMessages}
            currentUser={currentUser}
            onGoogleSignIn={handleGoogleSignIn}
            initialCode={manageCode}
            onReschedule={handleReschedule}
            onCancel={handleCancel}
            onCheckIn={handleCheckIn}
            onRequestRefund={handleRequestRefund}
            onSendMessage={handleSendMessage}
            onBackToBook={() => {
              setActiveView('book');
              window.location.hash = 'book';
            }}
          />
        )}

        {activeView === 'owner' && (
          <OwnerDashboard
            bookings={bookings}
            settings={settings}
            reminders={reminders}
            chatMessages={chatMessages}
            currentUser={currentUser}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onResolveRefund={handleResolveRefund}
            onSendMessage={handleSendMessage}
            onCreateBooking={handleCreateBooking}
            onUpdateSettings={handleUpdateSettings}
            onMarkReminderSent={handleMarkReminderSent}
          />
        )}
      </main>

      <footer className="border-t border-stone-200/70 dark:border-stone-800/70 glass-header py-5 px-4 text-center text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span>
          {BRAND.businessName} · {BRAND.address}
        </span>
        {activeView !== 'owner' && (
          <button
            type="button"
            onClick={() => {
              setActiveView('owner');
              window.location.hash = 'owner';
            }}
            className="underline hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
          >
            Owner Portal
          </button>
        )}
      </footer>
    </div>
  );
}
