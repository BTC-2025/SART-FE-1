import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { AppState, Booking, CartItem, NotificationItem, Transaction } from './types';

const DEFAULT_STATE: AppState = {
  wallet: {
    balance: 15000.00,
    points: 2450,
    cashback: 350.00,
    transactions: [
      { id: 'tx-001', title: 'Airport Taxi Booking', amount: 800.00, date: new Date(Date.now() - 7200000).toLocaleString(), isCredit: false, category: 'Ride' },
      { id: 'tx-002', title: 'Tire Air Replacement Kit', amount: 3500.00, date: new Date(Date.now() - 86400000).toLocaleString(), isCredit: false, category: 'Store' },
      { id: 'tx-003', title: 'Visa Top-up Loaded', amount: 10000.00, date: new Date(Date.now() - 172800000).toLocaleString(), isCredit: true, category: 'Deposit' }
    ]
  },
  bookings: [
    {
      id: 'bk-001',
      title: 'Tata Nexon EV Rental',
      type: 'rental',
      dateTime: new Date(Date.now() + 172800000).toLocaleString(),
      details: 'Pickup: 10:00 AM • 3 Days Duration',
      status: 'Active',
      cost: 4500.00
    },
    {
      id: 'bk-002',
      title: 'Tire Diagnostics & Balance',
      type: 'mechanic',
      dateTime: new Date(Date.now() - 259200000).toLocaleString(),
      details: 'Assigned: Rajesh Kumar • Completed',
      status: 'Completed',
      cost: 1200.00
    }
  ],
  cart: [],
  wishlist: [],
  notifications: [
    { id: 'notif-1', title: 'Gold Tier Perks Unlocked!', desc: 'Enjoy free airport terminal lounge access & priority dispatch.', read: false, date: 'Today' },
    { id: 'notif-2', title: 'EV Battery Status Optimized', desc: 'Tata Nexon EV charge finished cycle. Ready for commutes.', read: false, date: 'Yesterday' },
    { id: 'notif-3', title: 'Toll Refund Processed', desc: '₹120 refund credited for NH-44 Fastag anomaly.', read: true, date: '3 days ago' }
  ],
  location: "Indiranagar, Bengaluru",
  activeBookingId: null,
  activeTab: 'home',
  activeRideMode: 'bike'
};

interface SartStore extends AppState {
  isBitToolOpen: boolean;
  wishlistUnseenCount: number;
  markWishlistSeen: () => void;
  toggleBitTool: () => void;
  setBitToolOpen: (open: boolean) => void;
  // Actions
  addTransaction: (tx: Transaction) => void;
  updateBalance: (amount: number, isDeposit: boolean) => void;
  addBooking: (booking: Booking) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (itemId: string) => void;
  clearWishlist: () => void;
  cleanExpiredCart: () => void;
  setLocation: (loc: string) => void;
  setActiveBookingId: (id: string | null) => void;
  setActiveTab: (tab: string) => void;
  setActiveRideMode: (mode: 'bike' | 'auto' | 'car' | 'bus' | 'train' | 'flight' | 'helicopter' | 'ship' | 'metro') => void;
}

export const useSartStore = create<SartStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_STATE,
      isBitToolOpen: false,
      wishlistUnseenCount: 0,
      markWishlistSeen: () => set({ wishlistUnseenCount: 0 }),
      toggleBitTool: () => set((state) => ({ isBitToolOpen: !state.isBitToolOpen })),
      setBitToolOpen: (open) => set({ isBitToolOpen: open }),

      addTransaction: (tx) =>
        set((state) => ({
          wallet: {
            ...state.wallet,
            transactions: [tx, ...state.wallet.transactions],
          },
        })),

      updateBalance: (amount, isDeposit) =>
        set((state) => {
          const newBalance = isDeposit
            ? state.wallet.balance + amount
            : state.wallet.balance - amount;
          return {
            wallet: {
              ...state.wallet,
              balance: newBalance,
            },
          };
        }),

      addBooking: (booking) =>
        set((state) => ({
          bookings: [booking, ...state.bookings],
          activeBookingId: booking.id,
        })),

      addToCart: (item) =>
        set((state) => {
          const safeImage =
            typeof item.image === 'string' && item.image.startsWith('data:image/') && item.image.length > 2048
              ? undefined
              : item.image;
          const itemWithTimestamp = {
            ...item,
            image: safeImage,
            savedAt: item.savedAt || Date.now(),
          };
          const existing = state.cart.find((i) => i.id === item.id);
          if (existing) {
            return {
              cart: state.cart.map((i) =>
                i.id === item.id ? { ...i, quantity: i.quantity + 1, savedAt: Date.now() } : i
              ),
            };
          }
          return { cart: [...state.cart, itemWithTimestamp] };
        }),

      removeFromCart: (itemId) =>
        set((state) => ({
          cart: state.cart.filter((i) => i.id !== itemId),
        })),

      updateCartQuantity: (itemId, quantity) =>
        set((state) => ({
          cart: state.cart.map((i) =>
            i.id === itemId ? { ...i, quantity } : i
          ),
        })),

      clearCart: () => set({ cart: [] }),

      clearWishlist: () => set({ wishlist: [], wishlistUnseenCount: 0 }),

      cleanExpiredCart: () => {
        // Only expire items after 24h if user is not logged in
        if (typeof window === 'undefined') return;
        const userSession = localStorage.getItem('sart_user_session');
        if (userSession) return; // Logged in user: keep permanently

        const now = Date.now();
        const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
        set((state) => ({
          cart: state.cart.filter((item) => {
            if (!item.savedAt) return true;
            return now - item.savedAt < TWENTY_FOUR_HOURS_MS;
          }),
        }));
      },

      toggleWishlist: (itemId) =>
        set((state) => {
          const exists = state.wishlist.includes(itemId);
          return {
            wishlist: exists
              ? state.wishlist.filter((id) => id !== itemId)
              : [...state.wishlist, itemId],
            wishlistUnseenCount: exists
              ? Math.max(0, state.wishlistUnseenCount - 1)
              : state.wishlistUnseenCount + 1,
          };
        }),

      setLocation: (loc) => set({ location: loc }),

      setActiveBookingId: (id) => set({ activeBookingId: id }),

      setActiveTab: (tab) => {
        set({ activeTab: tab });

        if (typeof window !== 'undefined') {
          // Cosmetic URL update logic
          let newUrl = '/';
          const topLevelTabs = ['store', 'booking', 'wallet', 'profile'];
          if (tab === 'store') {
            if (window.location.pathname.startsWith('/store/') && window.location.pathname !== '/store') {
              newUrl = window.location.pathname;
            } else {
              newUrl = '/store';
            }
          } else if (topLevelTabs.includes(tab)) {
            newUrl = `/${tab}`;
          } else if (tab === 'ride') {
            // Keep specific ride mode if already on /home/ride/xxx, otherwise respect user's activeRideMode or bike
            if (window.location.pathname.startsWith('/home/ride/') && window.location.pathname !== '/home/ride') {
              newUrl = window.location.pathname;
            } else {
              const currentMode = get().activeRideMode || (localStorage.getItem('sart_active_ride_mode') as any) || 'bike';
              newUrl = `/home/ride/${currentMode}`;
            }
          } else if (tab !== 'home') {
            // It's a sub-page of home (like carrier, rental, etc.)
            newUrl = `/home/${tab}`;
          }

          if (window.location.pathname !== newUrl) {
            window.history.pushState({ tab }, '', newUrl);
          }

          // Also trigger the legacy Map resize if 'home' is selected
          if (tab === 'home') {
            setTimeout(() => {
              if ((window as any).leafletMap) {
                (window as any).leafletMap.invalidateSize();
                if ((window as any).recenterMap) (window as any).recenterMap();
              }
            }, 200);
          }
        }
      },

      setActiveRideMode: (mode) => set({ activeRideMode: mode }),
    }),
    {
      name: 'sart-storage-v2', // unique name
      storage: createJSONStorage(() => ({
        getItem: (name) => {
          if (typeof window === 'undefined') return null;
          try {
            return window.localStorage.getItem(name);
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          if (typeof window === 'undefined') return;
          try {
            window.localStorage.setItem(name, value);
          } catch {
            try {
              const slim = JSON.parse(value);
              if (Array.isArray(slim?.state?.cart)) {
                slim.state.cart = slim.state.cart.map((c: any) => ({
                  ...c,
                  image: typeof c?.image === 'string' && c.image.startsWith('data:image/') ? undefined : c?.image,
                }));
              }
              window.localStorage.setItem(name, JSON.stringify(slim));
            } catch {
              // ignore storage quota errors so UI never crashes
            }
          }
        },
        removeItem: (name) => {
          if (typeof window === 'undefined') return;
          try {
            window.localStorage.removeItem(name);
          } catch {
            // ignore
          }
        },
      })),
      partialize: (state) => ({
        wallet: state.wallet,
        bookings: state.bookings,
        cart: state.cart.map((c) => ({
          ...c,
          image: typeof c.image === 'string' && c.image.startsWith('data:image/') && c.image.length > 2048 ? undefined : c.image,
        })),
        wishlist: state.wishlist,
        location: state.location,
      }), // only persist these fields
    }
  )
);
