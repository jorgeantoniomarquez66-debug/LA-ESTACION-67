import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  completeGoogleRedirectSignIn,
  db,
  describeGoogleAuthError,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  BEER_OPTIONS,
  DEFAULT_CATEGORIES,
  DEFAULT_STORE_SETTINGS,
  INITIAL_PRODUCTS,
  QUICK_ACCESS_CATEGORIES,
  SNACK_PRODUCTS,
  formatLps,
  formatWhatsAppPhone,
  makeCategorySlug,
  makeSafeDocId,
  sanitizeText,
  type BeerOption,
  type BusinessExpense,
  type CartEntry,
  type CatalogCategory,
  type CustomerProfile,
  type DeliveryOrder,
  type ExpenseCategory,
  type PrintableReceipt,
  type Product,
  type ProductCategory,
  type ProductIconKey,
  type PromoBanner,
  type PromoTheme,
  type SaleRecord,
  type StoreSettings,
  type VendorAccount,
} from '../data/catalog';

export interface ToastOptions {
  durationMs?: number;
  compact?: boolean;
  replaceKey?: string;
}

export interface ToastNotice {
  id: number;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
  compact?: boolean;
  replaceKey?: string;
}

export interface NewProductInput {
  name: string;
  description?: string;
  price: number;
  costPrice: number;
  stock: number;
  category: ProductCategory;
  unit: string;
  iconKey: ProductIconKey;
  barcode: string;
  expiryDate: string;
  photoDataUrl?: string;
}

export interface UpdateProductDetailsInput {
  name: string;
  description: string;
  unit: string;
  category: ProductCategory;
  costPrice: number;
  price: number;
  barcode: string;
  expiryDate: string;
  /** string => save/replace photo, null => delete existing photo, undefined => leave unchanged */
  photoDataUrl?: string | null;
}

export interface NewExpenseInput {
  concept: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
}

export interface SavePromotionInput {
  id?: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaLabel: string;
  targetCategory: string;
  theme: PromoTheme;
  active: boolean;
  /** string => save/replace photo, null => remove photo, undefined => leave unchanged */
  photoDataUrl?: string | null;
}

export interface PosTicketItem {
  product: Product;
  quantity: number;
}

export interface UpdateStoreSettingsInput {
  deliveryFee: number;
  minOrderForDelivery: number;
  deliveryTimeLabel: string;
  catalogMessage: string;
  cartMessage: string;
}

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  activeCustomerUid: string | null;
  isAdmin: boolean;
  isVendor: boolean;
  isStaff: boolean;
  authBusy: boolean;
  hideOutOfStock: boolean;
  storeSettings: StoreSettings;
  setHideOutOfStockSetting: (hide: boolean) => Promise<void>;
  updateStoreSettings: (input: UpdateStoreSettingsInput) => Promise<boolean>;
  products: Product[];
  productPhotos: Record<string, string>;
  productsLoading: boolean;
  isCloudCatalogEmpty: boolean;
  hasMissingSnacks: boolean;
  categories: CatalogCategory[];
  visibleCategories: CatalogCategory[];
  expenses: BusinessExpense[];
  promotions: PromoBanner[];
  promotionPhotos: Record<string, string>;
  orders: DeliveryOrder[];
  sales: SaleRecord[];
  customerProfile: CustomerProfile | null;
  customerProfileLoaded: boolean;
  registeredCustomers: CustomerProfile[];
  vendors: VendorAccount[];
  cart: CartEntry[];
  cartItemCount: number;
  cartSubtotal: number;
  cartDeliveryFee: number;
  cartTotal: number;
  qualifiesForFreePanTostado: boolean;
  favoriteIds: string[];
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  toasts: ToastNotice[];
  dismissToast: (id: number) => void;
  notify: (
    tone: ToastNotice['tone'],
    title: string,
    detail?: string,
    options?: ToastOptions,
  ) => void;
  loginWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  addToCart: (product: Product) => void;
  updateCartQty: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  saveCustomerProfile: (input: {
    fullName: string;
    phone: string;
    address: string;
    reference?: string;
  }) => Promise<boolean>;
  placeCatalogOrder: (customerName: string, address: string) => Promise<DeliveryOrder | null>;
  placeBeerOrder: (
    beer: BeerOption,
    quantity: number,
    customerName: string,
    address: string,
    withDelivery: boolean,
  ) => Promise<DeliveryOrder | null>;
  seedInitialCatalog: () => Promise<void>;
  seedMissingSnacks: () => Promise<void>;
  recordPosTicketSale: (
    items: PosTicketItem[],
    cashReceived?: number,
  ) => Promise<PrintableReceipt | null>;
  deliverOrder: (order: DeliveryOrder) => Promise<boolean>;
  cancelOrder: (order: DeliveryOrder) => Promise<boolean>;
  restockProduct: (
    productId: string,
    delta: number,
    newExpiryDate?: string,
  ) => Promise<boolean>;
  updateProductMeta: (
    productId: string,
    barcode: string,
    expiryDate: string,
  ) => Promise<boolean>;
  updateProductDetails: (
    productId: string,
    input: UpdateProductDetailsInput,
  ) => Promise<boolean>;
  createProduct: (input: NewProductInput) => Promise<boolean>;
  createCategory: (name: string) => Promise<boolean>;
  renameCategory: (categoryId: string, newName: string) => Promise<boolean>;
  toggleCategoryVisible: (categoryId: string) => Promise<boolean>;
  moveCategoryOrder: (categoryId: string, direction: 'up' | 'down') => Promise<boolean>;
  addExpense: (input: NewExpenseInput) => Promise<boolean>;
  deleteExpense: (expenseId: string) => Promise<boolean>;
  savePromotion: (input: SavePromotionInput) => Promise<boolean>;
  togglePromotionActive: (promo: PromoBanner) => Promise<boolean>;
  movePromotionOrder: (promoId: string, direction: 'up' | 'down') => Promise<boolean>;
  deletePromotion: (promoId: string) => Promise<boolean>;
  authorizeVendor: (email: string, name: string) => Promise<boolean>;
  toggleVendorActive: (vendor: VendorAccount) => Promise<boolean>;
  removeVendor: (email: string) => Promise<boolean>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'estacion67_cart_v1';
const FAVORITES_STORAGE_KEY = 'estacion67_favorites_v1';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isVendor, setIsVendor] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const hideOutOfStock = storeSettings.hideOutOfStock;
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [productPhotos, setProductPhotos] = useState<Record<string, string>>({});
  const [productsLoading, setProductsLoading] = useState(true);
  const [cloudCategories, setCloudCategories] = useState<CatalogCategory[]>([]);
  const [expenses, setExpenses] = useState<BusinessExpense[]>([]);
  const [promotions, setPromotions] = useState<PromoBanner[]>([]);
  const [promotionPhotos, setPromotionPhotos] = useState<Record<string, string>>({});
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [customerProfileLoaded, setCustomerProfileLoaded] = useState(false);
  const [registeredCustomers, setRegisteredCustomers] = useState<CustomerProfile[]>([]);
  const [vendors, setVendors] = useState<VendorAccount[]>([]);

  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, number>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore malformed local storage
    }
    return {};
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // Ignore malformed local storage
    }
    return [];
  });

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const isStaff = isAdmin || isVendor;
  const activeCustomerUid = user?.uid ?? null;

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (
      tone: ToastNotice['tone'],
      title: string,
      detail?: string,
      options?: ToastOptions,
    ) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const durationMs = options?.durationMs ?? 4200;
      const compact = Boolean(options?.compact);
      const replaceKey = options?.replaceKey;

      setToasts((prev) => {
        const filtered = replaceKey
          ? prev.filter((item) => item.replaceKey !== replaceKey)
          : prev;
        return [...filtered.slice(-2), { id, tone, title, detail, compact, replaceKey }];
      });

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartQuantities));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartQuantities]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback(
    (productId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          notify('info', 'Quitado de favoritos');
          return prev.filter((id) => id !== productId);
        }
        notify('success', 'Guardado en tus favoritos');
        return [...prev, productId];
      });
    },
    [notify],
  );

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.includes(productId),
    [favoriteIds],
  );

  // Complete any pending Google redirect sign-in on standalone mobile browsers / PWAs
  useEffect(() => {
    void completeGoogleRedirectSignIn().then((cred) => {
      if (cred?.user) {
        notify('success', 'Sesión iniciada', cred.user.displayName || cred.user.email || undefined);
      }
    });
  }, [notify]);

  // Auth readiness & separate Owner vs Local Vendor RBAC checks
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setIsVendor(false);
        setCustomerProfile(null);
        setAuthReady(true);
        return;
      }

      const lowerEmail = (nextUser.email ?? '').toLowerCase();
      const emailMatchesOwner =
        nextUser.emailVerified && lowerEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let adminFlag = emailMatchesOwner;
      let vendorFlag = false;

      if (!adminFlag && nextUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          if (adminSnap.exists()) adminFlag = true;
        } catch {
          // Non-admin user
        }
      }

      if (nextUser.emailVerified && lowerEmail) {
        try {
          const vendorSnap = await getDoc(doc(db, 'vendors', lowerEmail));
          if (vendorSnap.exists() && Boolean(vendorSnap.data().active)) {
            vendorFlag = true;
          }
        } catch {
          // Not a vendor
        }
      }

      setIsAdmin(adminFlag);
      setIsVendor(vendorFlag);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // Public Store Settings (hideOutOfStock, deliveryFee, deliveryTimeLabel, custom messages — no PII)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'storeMeta', 'settings'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setStoreSettings({
            hideOutOfStock: Boolean(data.hideOutOfStock),
            deliveryFee:
              typeof data.deliveryFee === 'number' && !Number.isNaN(data.deliveryFee) && data.deliveryFee >= 0
                ? Number(data.deliveryFee)
                : DEFAULT_STORE_SETTINGS.deliveryFee,
            minOrderForDelivery:
              typeof data.minOrderForDelivery === 'number' &&
              !Number.isNaN(data.minOrderForDelivery) &&
              data.minOrderForDelivery >= 0
                ? Number(data.minOrderForDelivery)
                : DEFAULT_STORE_SETTINGS.minOrderForDelivery,
            deliveryTimeLabel:
              typeof data.deliveryTimeLabel === 'string' && data.deliveryTimeLabel.trim().length > 0
                ? data.deliveryTimeLabel.trim()
                : DEFAULT_STORE_SETTINGS.deliveryTimeLabel,
            catalogMessage:
              typeof data.catalogMessage === 'string'
                ? data.catalogMessage
                : DEFAULT_STORE_SETTINGS.catalogMessage,
            cartMessage:
              typeof data.cartMessage === 'string'
                ? data.cartMessage
                : DEFAULT_STORE_SETTINGS.cartMessage,
          });
        }
      },
      () => {
        // Ignore if settings doc does not exist yet
      },
    );
    return unsubscribe;
  }, []);

  // Public live catalog subscription (bounded, no PII)
  useEffect(() => {
    const path = 'products';
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: Product[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const fallback = INITIAL_PRODUCTS.find((p) => p.id === docSnap.id);
          return {
            id: docSnap.id,
            name: String(data.name ?? ''),
            description:
              typeof data.description === 'string' && data.description.trim().length > 0
                ? data.description
                : (fallback?.description ?? ''),
            price: Number(data.price ?? 0),
            costPrice:
              typeof data.costPrice === 'number' && !Number.isNaN(data.costPrice)
                ? Number(data.costPrice)
                : (fallback?.costPrice ?? 0),
            stock: Number(data.stock ?? 0),
            category: (data.category as ProductCategory) || 'despensa',
            unit: String(data.unit ?? 'Unidad'),
            iconKey: (data.iconKey as ProductIconKey) || 'generico',
            barcode:
              typeof data.barcode === 'string' && data.barcode.length > 0
                ? data.barcode
                : (fallback?.barcode ?? ''),
            expiryDate:
              typeof data.expiryDate === 'string'
                ? data.expiryDate
                : (fallback?.expiryDate ?? ''),
            vidrio: Boolean(data.vidrio),
            active: Boolean(data.active),
          };
        });
        next.sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setCloudProducts(next);
        setProductsLoading(false);
      },
      (error) => {
        setProductsLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, []);

  // Public product photos subscription (separated from stock writes for quota efficiency)
  useEffect(() => {
    const path = 'productPhotos';
    const q = query(collection(db, path), where('active', '==', true), limit(60));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: Record<string, string> = {};
        for (const docSnap of snapshot.docs) {
          const data = docSnap.data();
          if (typeof data.imageData === 'string' && data.imageData.startsWith('data:image/')) {
            next[docSnap.id] = data.imageData;
          }
        }
        setProductPhotos(next);
      },
      () => {
        // Keep existing artwork fallback if photos collection is empty or unavailable
      },
    );

    return unsubscribe;
  }, []);

  // Dynamic Catalog Categories subscription (QAP-compliant: public reads visible==true, admin reads all)
  useEffect(() => {
    if (!authReady) return;
    const path = 'categories';
    const catQuery = isAdmin
      ? query(collection(db, path), limit(40))
      : query(collection(db, path), where('visible', '==', true), limit(40));

    const unsubscribe = onSnapshot(
      catQuery,
      (snapshot) => {
        const next: CatalogCategory[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: String(data.name ?? docSnap.id),
            order: Number(data.order ?? 0),
            visible: Boolean(data.visible),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        next.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
        setCloudCategories(next);
      },
      () => {
        // Fallback smoothly to DEFAULT_CATEGORIES if collection is unavailable
      },
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Promotional Banners subscription (QAP-compliant: public reads active==true, admin reads all)
  useEffect(() => {
    if (!authReady) return;
    const path = 'promotions';
    const promoQuery = isAdmin
      ? query(collection(db, path), limit(30))
      : query(collection(db, path), where('active', '==', true), limit(30));

    const unsubscribe = onSnapshot(
      promoQuery,
      (snapshot) => {
        const next: PromoBanner[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const theme: PromoTheme =
            data.theme === 'amarillo' || data.theme === 'rojo' || data.theme === 'oscuro'
              ? data.theme
              : 'verde';
          return {
            id: docSnap.id,
            title: String(data.title ?? ''),
            subtitle: String(data.subtitle ?? ''),
            badgeText: String(data.badgeText ?? ''),
            ctaLabel: String(data.ctaLabel ?? ''),
            targetCategory: String(data.targetCategory ?? ''),
            theme,
            order: Number(data.order ?? 0),
            active: Boolean(data.active),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        next.sort((a, b) => a.order - b.order || b.updatedAtMs - a.updatedAtMs);
        setPromotions(next);
      },
      () => {
        // Fallback to default promos if empty or unavailable
      },
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Promotional Banner Photos subscription (separated from text/order updates)
  useEffect(() => {
    if (!authReady) return;
    const path = 'promotionPhotos';
    const photoQuery = isAdmin
      ? query(collection(db, path), limit(30))
      : query(collection(db, path), where('active', '==', true), limit(30));

    const unsubscribe = onSnapshot(
      photoQuery,
      (snapshot) => {
        const next: Record<string, string> = {};
        for (const docSnap of snapshot.docs) {
          const data = docSnap.data();
          if (typeof data.imageData === 'string' && data.imageData.startsWith('data:image/')) {
            next[docSnap.id] = data.imageData;
          }
        }
        setPromotionPhotos(next);
      },
      () => {
        // Ignore if empty
      },
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Own customer profile subscription (works for both Google Auth and Phone-registered customers)
  const userUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady) {
      setCustomerProfileLoaded(false);
      return;
    }
    if (!activeCustomerUid) {
      setCustomerProfile(null);
      setCustomerProfileLoaded(true);
      return;
    }

    setCustomerProfileLoaded(false);
    const path = `customers/${activeCustomerUid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'customers', activeCustomerUid),
      (snap) => {
        if (!snap.exists()) {
          setCustomerProfile(null);
          setCustomerProfileLoaded(true);
          return;
        }
        const data = snap.data();
        setCustomerProfile({
          uid: String(data.uid ?? activeCustomerUid),
          fullName: String(data.fullName ?? ''),
          phone: String(data.phone ?? ''),
          address: String(data.address ?? ''),
          reference: String(data.reference ?? ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
        setCustomerProfileLoaded(true);
      },
      (error) => {
        setCustomerProfileLoaded(true);
        handleFirestoreError(error, OperationType.GET, path);
      },
    );

    return unsubscribe;
  }, [authReady, activeCustomerUid]);

  // Scoped Orders subscription (Staff sees all in real-time; Verified Google/Phone customer sees own)
  useEffect(() => {
    if (!authReady || !userUid) {
      setOrders([]);
      return;
    }

    const path = 'orders';
    const ordersQuery = isStaff
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(150))
      : query(collection(db, path), where('customerUid', '==', userUid), limit(40));

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const next: DeliveryOrder[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            customerUid: String(data.customerUid ?? ''),
            customerName: String(data.customerName ?? ''),
            customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : undefined,
            address: String(data.address ?? ''),
            orderType: data.orderType === 'cerveza' ? 'cerveza' : 'catalogo',
            itemsSummary: String(data.itemsSummary ?? ''),
            itemIds: Array.isArray(data.itemIds) ? data.itemIds.map(String) : [],
            itemQuantities: Array.isArray(data.itemQuantities)
              ? data.itemQuantities.map(Number)
              : [],
            itemCount: Number(data.itemCount ?? 0),
            subtotal: Number(data.subtotal ?? 0),
            deliveryFee: Number(data.deliveryFee ?? 0),
            total: Number(data.total ?? 0),
            includesFreePanTostado: Boolean(data.includesFreePanTostado),
            status:
              data.status === 'entregado' || data.status === 'cancelado'
                ? data.status
                : 'pendiente',
            createdAtMs: toMillis(data.createdAt),
          };
        });
        next.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setOrders(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, userUid, isStaff]);

  // Sales subscription (Owner sees all, Vendor sees own register sales)
  useEffect(() => {
    if (!authReady || !userUid || !isStaff) {
      setSales([]);
      return;
    }

    const path = 'sales';
    const salesQuery = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(250))
      : query(collection(db, path), where('recordedByUid', '==', userUid), limit(50));

    const unsubscribe = onSnapshot(
      salesQuery,
      (snapshot) => {
        const next: SaleRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            recordedByUid: String(data.recordedByUid ?? ''),
            channel:
              data.channel === 'delivery' || data.channel === 'cerveza'
                ? data.channel
                : 'caja_local',
            summary: String(data.summary ?? ''),
            itemCount: Number(data.itemCount ?? 0),
            total: Number(data.total ?? 0),
            costTotal:
              typeof data.costTotal === 'number' && !Number.isNaN(data.costTotal)
                ? Number(data.costTotal)
                : undefined,
            netProfit:
              typeof data.netProfit === 'number' && !Number.isNaN(data.netProfit)
                ? Number(data.netProfit)
                : undefined,
            itemIds: Array.isArray(data.itemIds) ? data.itemIds.map(String) : undefined,
            itemNames: Array.isArray(data.itemNames) ? data.itemNames.map(String) : undefined,
            itemQuantities: Array.isArray(data.itemQuantities)
              ? data.itemQuantities.map(Number)
              : undefined,
            itemUnitPrices: Array.isArray(data.itemUnitPrices)
              ? data.itemUnitPrices.map(Number)
              : undefined,
            itemUnitCosts: Array.isArray(data.itemUnitCosts)
              ? data.itemUnitCosts.map(Number)
              : undefined,
            orderId: String(data.orderId ?? ''),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        next.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSales(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, userUid, isAdmin, isStaff]);

  // Staff (Vendedor Local & Gerente): Registered customers directory
  useEffect(() => {
    if (!authReady || !userUid || !isStaff) {
      setRegisteredCustomers([]);
      return;
    }

    const unsubCustomers = onSnapshot(
      query(collection(db, 'customers'), limit(150)),
      (snap) => {
        const list: CustomerProfile[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid ?? d.id),
            fullName: String(data.fullName ?? ''),
            phone: String(data.phone ?? ''),
            address: String(data.address ?? ''),
            reference: String(data.reference ?? ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRegisteredCustomers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'customers');
      },
    );

    return unsubCustomers;
  }, [authReady, userUid, isStaff]);

  // Owner-only: Authorized vendors list
  useEffect(() => {
    if (!authReady || !userUid || !isAdmin) {
      setVendors([]);
      return;
    }

    const unsubVendors = onSnapshot(
      query(collection(db, 'vendors'), limit(50)),
      (snap) => {
        const list: VendorAccount[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            email: String(data.email ?? d.id),
            name: String(data.name ?? ''),
            active: Boolean(data.active),
            addedByUid: String(data.addedByUid ?? ''),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setVendors(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'vendors');
      },
    );

    return unsubVendors;
  }, [authReady, userUid, isAdmin]);

  // Owner-only: Private Operating Expenses Ledger
  useEffect(() => {
    if (!authReady || !userUid || !isAdmin) {
      setExpenses([]);
      return;
    }

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        const list: BusinessExpense[] = snap.docs.map((d) => {
          const data = d.data();
          const cat: ExpenseCategory =
            data.category === 'mercaderia' ||
            data.category === 'servicios' ||
            data.category === 'alquiler' ||
            data.category === 'salarios' ||
            data.category === 'transporte' ||
            data.category === 'publicidad'
              ? data.category
              : 'otros';
          return {
            id: d.id,
            concept: String(data.concept ?? ''),
            category: cat,
            amount: Number(data.amount ?? 0),
            date: String(data.date ?? ''),
            notes: String(data.notes ?? ''),
            recordedByUid: String(data.recordedByUid ?? ''),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setExpenses(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'expenses');
      },
    );

    return unsubExpenses;
  }, [authReady, userUid, isAdmin]);

  const categories = useMemo<CatalogCategory[]>(() => {
    const base = cloudCategories.length === 0 ? DEFAULT_CATEGORIES : cloudCategories;
    const existingIds = new Set(base.map((c) => c.id.toLowerCase()));
    const existingNames = new Set(
      base.map((c) =>
        c.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim(),
      ),
    );
    const extras = QUICK_ACCESS_CATEGORIES.filter((q) => {
      const normName = q.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      return !existingIds.has(q.id) && !existingNames.has(normName);
    });
    return [...base, ...extras];
  }, [cloudCategories]);

  const visibleCategories = useMemo<CatalogCategory[]>(
    () => categories.filter((c) => c.visible),
    [categories],
  );

  const isCloudCatalogEmpty = !productsLoading && cloudProducts.length === 0;
  const hasMissingSnacks = useMemo(
    () =>
      !productsLoading &&
      cloudProducts.length > 0 &&
      !cloudProducts.some((p) => p.category === 'snacks'),
    [productsLoading, cloudProducts],
  );

  const products = useMemo(() => {
    if (cloudProducts.length === 0) return INITIAL_PRODUCTS;
    if (hasMissingSnacks) {
      return [...cloudProducts, ...SNACK_PRODUCTS];
    }
    return cloudProducts;
  }, [cloudProducts, hasMissingSnacks]);

  const cart = useMemo<CartEntry[]>(() => {
    const entries: CartEntry[] = [];
    for (const [productId, quantity] of Object.entries(cartQuantities)) {
      if (quantity <= 0) continue;
      const product = products.find((p) => p.id === productId);
      if (product) {
        entries.push({ product, quantity });
      }
    }
    return entries;
  }, [cartQuantities, products]);

  const cartItemCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart],
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
    [cart],
  );
  const cartDeliveryFee = cart.length > 0 ? storeSettings.deliveryFee : 0;
  const cartTotal = cartSubtotal + cartDeliveryFee;
  const qualifiesForFreePanTostado = false;

  const loginWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      const cred = await signInWithGoogle();
      if (!cred) {
        // Redirecting to Google Sign-In in standalone mobile browser
        return null;
      }
      notify('success', 'Sesión iniciada', cred.user.displayName || cred.user.email || undefined);
      return cred.user;
    } catch (err) {
      const info = describeGoogleAuthError(err);
      if (!info.cancelled) {
        notify('error', info.title, info.detail);
      }
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const logout = useCallback(async () => {
    if (user) {
      await signOutUser();
    }
    setCustomerProfile(null);
    setOrders([]);
    notify('info', 'Sesión cerrada');
  }, [user, notify]);

  const addToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        notify('error', `${product.name} agotado`, 'Pronto estará disponible nuevamente.');
        return;
      }
      setCartQuantities((prev) => {
        const current = prev[product.id] ?? 0;
        if (current >= product.stock) {
          notify('info', 'Límite disponible alcanzado', `Ya tienes el máximo disponible en tu pedido.`);
          return prev;
        }
        return { ...prev, [product.id]: current + 1 };
      });
      notify('success', `Agregado · ${product.name}`, undefined, {
        durationMs: 1000,
        compact: true,
        replaceKey: 'cart-add',
      });
    },
    [notify],
  );

  const updateCartQty = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      setCartQuantities((prev) => {
        const current = prev[productId] ?? 0;
        const nextQty = current + delta;
        if (nextQty <= 0) {
          const copy = { ...prev };
          delete copy[productId];
          return copy;
        }
        if (product && nextQty > product.stock) {
          notify('info', 'Límite disponible alcanzado', 'No hay más unidades disponibles por ahora.');
          return prev;
        }
        return { ...prev, [productId]: nextQty };
      });
    },
    [products, notify],
  );

  const removeFromCart = useCallback((productId: string) => {
    setCartQuantities((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartQuantities({});
  }, []);

  const setHideOutOfStockSetting = useCallback(
    async (hide: boolean) => {
      if (!user || !isAdmin) return;
      try {
        await setDoc(
          doc(db, 'storeMeta', 'settings'),
          {
            hideOutOfStock: hide,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        notify(
          'success',
          hide ? 'Productos agotados ocultos en tienda' : 'Productos agotados visibles como "Agotado"',
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeMeta/settings');
      }
    },
    [user, isAdmin, notify],
  );

  const updateStoreSettings = useCallback(
    async (input: UpdateStoreSettingsInput): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const feeNum = Math.round((Number(input.deliveryFee) || 0) * 100) / 100;
      const deliveryFee = Math.max(0, Math.min(500, feeNum));
      const minOrderNum = Math.round((Number(input.minOrderForDelivery) || 0) * 100) / 100;
      const minOrderForDelivery = Math.max(0, Math.min(10000, minOrderNum));
      const deliveryTimeLabel = sanitizeText(input.deliveryTimeLabel, 50);
      const catalogMessage = sanitizeText(input.catalogMessage || '', 160);
      const cartMessage = sanitizeText(input.cartMessage || '', 160);

      if (!deliveryTimeLabel) {
        notify('error', 'Falta el tiempo estimado de envío', 'Ej. 20–30 min');
        return false;
      }

      try {
        await setDoc(
          doc(db, 'storeMeta', 'settings'),
          {
            hideOutOfStock: storeSettings.hideOutOfStock,
            deliveryFee,
            minOrderForDelivery,
            deliveryTimeLabel,
            catalogMessage,
            cartMessage,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        notify(
          'success',
          'Configuración de envíos y mensajes guardada',
          `${deliveryFee <= 0 ? 'Envío gratis' : `Envío Lps ${deliveryFee}`} · ${
            minOrderForDelivery > 0 ? `Mínimo Lps ${minOrderForDelivery}` : 'Sin mínimo'
          } · ${deliveryTimeLabel}`,
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeMeta/settings');
      }
    },
    [user, isAdmin, storeSettings.hideOutOfStock, notify],
  );

  const saveCustomerProfile = useCallback(
    async (input: {
      fullName: string;
      phone: string;
      address: string;
      reference?: string;
    }): Promise<boolean> => {
      let targetUid = activeCustomerUid;
      if (!targetUid) {
        const signedIn = await loginWithGoogle();
        if (!signedIn) return false;
        targetUid = signedIn.uid;
      }

      const fullName = sanitizeText(input.fullName || user?.displayName || '', 80);
      const formattedPhone = formatWhatsAppPhone(input.phone, '504');
      const address = sanitizeText(input.address || '', 160);
      const reference = sanitizeText(input.reference ?? customerProfile?.reference ?? '', 160);

      if (!fullName) {
        notify('error', 'Falta tu nombre completo', 'Escribe tu nombre completo para registrarte.');
        return false;
      }

      if (!formattedPhone) {
        notify(
          'error',
          'Número de WhatsApp inválido',
          'Ingresa tus 8 dígitos de Honduras (ej. 9988-7766) para poder coordinar tu entrega.',
        );
        return false;
      }

      if (!address) {
        notify(
          'error',
          'Falta tu Barrio o Colonia',
          'Escribe tu barrio o colonia para llevar tus pedidos rápido.',
        );
        return false;
      }

      const path = `customers/${targetUid}`;
      try {
        const ref = doc(db, 'customers', targetUid);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          await updateDoc(ref, {
            fullName,
            phone: formattedPhone,
            address,
            reference,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            uid: targetUid,
            fullName,
            phone: formattedPhone,
            address,
            reference,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        notify('success', '¡Registro guardado!', 'Tus datos quedaron respaldados para tus envíos.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [activeCustomerUid, user, customerProfile, loginWithGoogle, notify],
  );

  const seedInitialCatalog = useCallback(async () => {
    if (!user || !isAdmin) {
      notify('error', 'Acceso restringido', 'Solo el gerente puede inicializar el catálogo.');
      return;
    }
    const path = 'products';
    try {
      const batch = writeBatch(db);
      for (const item of INITIAL_PRODUCTS) {
        batch.set(doc(db, path, item.id), {
          name: item.name,
          description: item.description,
          price: item.price,
          costPrice: item.costPrice,
          stock: item.stock,
          category: item.category,
          unit: item.unit,
          iconKey: item.iconKey,
          barcode: item.barcode,
          expiryDate: item.expiryDate,
          vidrio: item.vidrio,
          active: item.active,
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'storeMeta', 'seed'), {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      notify(
        'success',
        'Catálogo completo cargado en Firebase',
        'Los 15 productos con costos, códigos de barras y vencimientos ya están activos.',
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [user, isAdmin, notify]);

  const seedMissingSnacks = useCallback(async () => {
    if (!user || !isAdmin) return;
    const path = 'products';
    try {
      const batch = writeBatch(db);
      for (const item of SNACK_PRODUCTS) {
        batch.set(doc(db, path, item.id), {
          name: item.name,
          description: item.description,
          price: item.price,
          costPrice: item.costPrice,
          stock: item.stock,
          category: item.category,
          unit: item.unit,
          iconKey: item.iconKey,
          barcode: item.barcode,
          expiryDate: item.expiryDate,
          vidrio: item.vidrio,
          active: item.active,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      notify('success', 'Snacks guardados en Firebase', 'Los 5 snacks navideños ya están en vivo.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [user, isAdmin, notify]);

  const placeCatalogOrder = useCallback(
    async (rawName: string, rawAddress: string): Promise<DeliveryOrder | null> => {
      if (cart.length === 0) {
        notify('error', 'Tu pedido está vacío', 'Agrega productos del catálogo primero.');
        return null;
      }

      let customerUid = activeCustomerUid;
      let fallbackName = user?.displayName || '';
      if (!customerUid) {
        const signedIn = await loginWithGoogle();
        if (!signedIn) return null;
        customerUid = signedIn.uid;
        fallbackName = signedIn.displayName || '';
      }

      const customerName = sanitizeText(
        rawName || customerProfile?.fullName || fallbackName || 'Cliente',
        80,
      );
      const address = sanitizeText(rawAddress || customerProfile?.address || '', 160);
      if (!address) {
        notify('error', 'Falta la dirección de entrega', 'Indica dónde entregaremos tu pedido.');
        return null;
      }

      const boundedCart = cart.slice(0, 20);
      const itemIds = boundedCart.map((entry) => entry.product.id);
      const itemQuantities = boundedCart.map((entry) => entry.quantity);
      const itemCount = boundedCart.reduce((sum, entry) => sum + entry.quantity, 0);
      const subtotal = boundedCart.reduce(
        (sum, entry) => sum + entry.product.price * entry.quantity,
        0,
      );

      if (storeSettings.minOrderForDelivery > 0 && subtotal < storeSettings.minOrderForDelivery) {
        const remaining = storeSettings.minOrderForDelivery - subtotal;
        notify(
          'error',
          `Compra mínima de ${formatLps(storeSettings.minOrderForDelivery)} para envío`,
          `Agrega ${formatLps(remaining)} más en productos para activar tu envío a domicilio.`,
        );
        return null;
      }

      const customerPhone = sanitizeText(customerProfile?.phone || '', 30);
      const deliveryFee = storeSettings.deliveryFee;
      const total = subtotal + deliveryFee;
      const includesFreePanTostado = false;
      const itemsSummary = sanitizeText(
        boundedCart.map((e) => `${e.quantity}x ${e.product.name}`).join(', '),
        400,
      );

      const orderId = makeSafeDocId('ord');
      const path = `orders/${orderId}`;

      try {
        await setDoc(doc(db, 'orders', orderId), {
          customerUid,
          customerName,
          customerPhone,
          address,
          orderType: 'catalogo',
          itemsSummary,
          itemIds,
          itemQuantities,
          itemCount,
          subtotal,
          deliveryFee,
          total,
          includesFreePanTostado,
          status: 'pendiente',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Save delivery address silently into profile if not saved yet
        if (customerProfile && !customerProfile.address && address) {
          try {
            await updateDoc(doc(db, 'customers', customerUid), {
              fullName: customerProfile.fullName || customerName,
              phone: customerProfile.phone || '',
              address,
              reference: customerProfile.reference || '',
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking convenience update
          }
        }

        clearCart();
        notify('success', 'Pedido enviado al instante', 'Lo estamos preparando para enviarlo en moto.');

        return {
          id: orderId,
          customerUid,
          customerName,
          customerPhone,
          address,
          orderType: 'catalogo',
          itemsSummary,
          itemIds,
          itemQuantities,
          itemCount,
          subtotal,
          deliveryFee,
          total,
          includesFreePanTostado,
          status: 'pendiente',
          createdAtMs: Date.now(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [
      cart,
      activeCustomerUid,
      user,
      customerProfile,
      storeSettings.deliveryFee,
      storeSettings.minOrderForDelivery,
      loginWithGoogle,
      clearCart,
      notify,
    ],
  );

  const placeBeerOrder = useCallback(
    async (
      beer: BeerOption,
      quantity: number,
      rawName: string,
      rawAddress: string,
      withDelivery: boolean,
    ): Promise<DeliveryOrder | null> => {
      const safeQty = Math.max(1, Math.min(10, Math.floor(quantity)));
      let customerUid = activeCustomerUid;
      let fallbackName = user?.displayName || '';
      if (!customerUid) {
        const signedIn = await loginWithGoogle();
        if (!signedIn) return null;
        customerUid = signedIn.uid;
        fallbackName = signedIn.displayName || '';
      }

      const customerName = sanitizeText(
        rawName || customerProfile?.fullName || fallbackName || 'Cliente',
        80,
      );
      const customerPhone = sanitizeText(customerProfile?.phone || '', 30);
      const resolvedAddr = rawAddress.trim() || customerProfile?.address || '';
      const address = sanitizeText(
        withDelivery ? resolvedAddr : 'Retiro en tienda — La Estación 67',
        160,
      );
      if (withDelivery && !resolvedAddr) {
        notify('error', 'Falta tu dirección', 'Escribe dónde entregaremos tu pedido.');
        return null;
      }

      const subtotal = beer.price * safeQty;
      if (
        withDelivery &&
        storeSettings.minOrderForDelivery > 0 &&
        subtotal < storeSettings.minOrderForDelivery
      ) {
        const remaining = storeSettings.minOrderForDelivery - subtotal;
        notify(
          'error',
          `Compra mínima de ${formatLps(storeSettings.minOrderForDelivery)} para envío`,
          `Agrega ${formatLps(remaining)} más o selecciona retiro en tienda.`,
        );
        return null;
      }

      const deliveryFee = withDelivery ? storeSettings.deliveryFee : 0;
      const total = subtotal + deliveryFee;
      const itemsSummary = sanitizeText(`${safeQty}x ${beer.name} (Apartado Cerveza)`, 400);

      const orderId = makeSafeDocId('cerv');
      const path = `orders/${orderId}`;

      try {
        await setDoc(doc(db, 'orders', orderId), {
          customerUid,
          customerName,
          customerPhone,
          address,
          orderType: 'cerveza',
          itemsSummary,
          itemIds: [beer.id],
          itemQuantities: [safeQty],
          itemCount: safeQty,
          subtotal,
          deliveryFee,
          total,
          includesFreePanTostado: false,
          status: 'pendiente',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        notify('success', 'Pedido de cerveza anotado', `${safeQty}x ${beer.name} · Lps ${total}`);

        return {
          id: orderId,
          customerUid,
          customerName,
          customerPhone,
          address,
          orderType: 'cerveza',
          itemsSummary,
          itemIds: [beer.id],
          itemQuantities: [safeQty],
          itemCount: safeQty,
          subtotal,
          deliveryFee,
          total,
          includesFreePanTostado: false,
          status: 'pendiente',
          createdAtMs: Date.now(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [
      activeCustomerUid,
      user,
      customerProfile,
      storeSettings.deliveryFee,
      storeSettings.minOrderForDelivery,
      loginWithGoogle,
      notify,
    ],
  );

  // Multi-item POS Ticket Sale (for Vendedor Local & Owner)
  const recordPosTicketSale = useCallback(
    async (items: PosTicketItem[], cashReceived?: number): Promise<PrintableReceipt | null> => {
      if (!user || !isStaff) {
        notify('error', 'Acceso restringido', 'Inicia sesión como vendedor local o gerente.');
        return null;
      }
      if (isCloudCatalogEmpty) {
        notify('info', 'Catálogo sin inicializar', 'El gerente debe cargar el catálogo inicial en Firebase.');
        return null;
      }
      if (items.length === 0) {
        notify('error', 'Ticket vacío', 'Escanea o agrega al menos un producto.');
        return null;
      }

      // Validate live stock for all ticket lines
      for (const line of items) {
        const live = cloudProducts.find((p) => p.id === line.product.id);
        if (!live) {
          notify('error', `${line.product.name} no está en Firebase`, 'Sincroniza el inventario primero.');
          return null;
        }
        if (live.stock < line.quantity) {
          notify('error', `Stock insuficiente de ${live.name}`, `Solo quedan ${live.stock} unidades.`);
          return null;
        }
      }

      const saleId = makeSafeDocId('pos');
      const total = items.reduce((s, line) => s + line.product.price * line.quantity, 0);
      const itemCount = items.reduce((s, line) => s + line.quantity, 0);
      const summary = sanitizeText(
        items.map((l) => `${l.quantity}x ${l.product.name}`).join(', '),
        300,
      );

      const boundedLines = items.slice(0, 20);
      const itemIds: string[] = [];
      const itemNames: string[] = [];
      const itemQuantities: number[] = [];
      const itemUnitPrices: number[] = [];
      const itemUnitCosts: number[] = [];
      let rawCostTotal = 0;

      for (const line of boundedLines) {
        const live = cloudProducts.find((p) => p.id === line.product.id) ?? line.product;
        const unitCost = Math.max(0, Number(live.costPrice) || 0);
        const unitPrice = Math.max(0, Number(live.price) || 0);
        itemIds.push(live.id);
        itemNames.push(sanitizeText(live.name, 80) || 'Producto');
        itemQuantities.push(Math.max(1, Math.floor(line.quantity)));
        itemUnitPrices.push(unitPrice);
        itemUnitCosts.push(unitCost);
        rawCostTotal += unitCost * line.quantity;
      }

      const costTotal = Math.round(rawCostTotal * 100) / 100;
      const netProfit = Math.round((total - costTotal) * 100) / 100;

      try {
        const batch = writeBatch(db);
        for (const line of items) {
          const live = cloudProducts.find((p) => p.id === line.product.id)!;
          batch.update(doc(db, 'products', live.id), {
            stock: live.stock - line.quantity,
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'sales', saleId), {
          recordedByUid: user.uid,
          channel: 'caja_local',
          summary,
          itemCount,
          total,
          costTotal,
          netProfit,
          itemIds,
          itemNames,
          itemQuantities,
          itemUnitPrices,
          itemUnitCosts,
          orderId: '',
          createdAt: serverTimestamp(),
        });
        await batch.commit();

        const receipt: PrintableReceipt = {
          ticketId: saleId.toUpperCase().slice(0, 14),
          dateLabel: new Date().toLocaleString('es-HN', {
            dateStyle: 'short',
            timeStyle: 'short',
          }),
          cashierName: user.displayName || user.email || 'Vendedor Local',
          channelLabel: 'Venta en Caja Local',
          items: items.map((l) => ({
            name: l.product.name,
            quantity: l.quantity,
            unitPrice: l.product.price,
            lineTotal: l.product.price * l.quantity,
          })),
          subtotal: total,
          deliveryFee: 0,
          total,
          cashReceived: cashReceived && cashReceived >= total ? cashReceived : total,
          changeGiven: cashReceived && cashReceived >= total ? cashReceived - total : 0,
        };

        notify('success', 'Venta cobrada y stock rebajado', `Ticket ${receipt.ticketId} · Lps ${total}`);
        return receipt;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `sales/${saleId}`);
      }
    },
    [user, isStaff, isCloudCatalogEmpty, cloudProducts, notify],
  );

  const deliverOrder = useCallback(
    async (order: DeliveryOrder): Promise<boolean> => {
      if (!user || !isStaff) return false;
      if (order.status !== 'pendiente') return false;

      const saleId = makeSafeDocId('sale');
      const boundedIds = order.itemIds.slice(0, 20);
      const itemIds: string[] = [];
      const itemNames: string[] = [];
      const itemQuantities: number[] = [];
      const itemUnitPrices: number[] = [];
      const itemUnitCosts: number[] = [];
      let rawCostTotal = 0;

      boundedIds.forEach((itemId, idx) => {
        const qty = Math.max(1, Math.floor(order.itemQuantities[idx] ?? 1));
        if (order.orderType === 'cerveza') {
          const beer = BEER_OPTIONS.find((b) => b.id === itemId);
          const unitPrice = beer?.price ?? Math.round((order.subtotal / Math.max(1, order.itemCount)) * 100) / 100;
          const unitCost = beer?.costPrice ?? 0;
          itemIds.push(itemId);
          itemNames.push(sanitizeText(beer?.name ?? 'Cerveza 6 pack', 80));
          itemQuantities.push(qty);
          itemUnitPrices.push(unitPrice);
          itemUnitCosts.push(unitCost);
          rawCostTotal += unitCost * qty;
        } else {
          const liveProd =
            cloudProducts.find((p) => p.id === itemId) ??
            INITIAL_PRODUCTS.find((p) => p.id === itemId);
          const unitPrice = liveProd?.price ?? 0;
          const unitCost = Math.max(0, Number(liveProd?.costPrice) || 0);
          itemIds.push(itemId);
          itemNames.push(sanitizeText(liveProd?.name ?? itemId, 80));
          itemQuantities.push(qty);
          itemUnitPrices.push(unitPrice);
          itemUnitCosts.push(unitCost);
          rawCostTotal += unitCost * qty;
        }
      });

      const costTotal = Math.round(rawCostTotal * 100) / 100;
      const productRevenue = order.subtotal > 0 ? order.subtotal : order.total;
      const netProfit = Math.round((productRevenue - costTotal) * 100) / 100;

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', order.id), {
          status: 'entregado',
          updatedAt: serverTimestamp(),
        });

        if (order.orderType === 'catalogo' && cloudProducts.length > 0) {
          order.itemIds.forEach((itemId, idx) => {
            const qty = order.itemQuantities[idx] ?? 1;
            const liveProd = cloudProducts.find((p) => p.id === itemId);
            if (liveProd) {
              const nextStock = Math.max(0, liveProd.stock - qty);
              batch.update(doc(db, 'products', liveProd.id), {
                stock: nextStock,
                updatedAt: serverTimestamp(),
              });
            }
          });
        }

        batch.set(doc(db, 'sales', saleId), {
          recordedByUid: user.uid,
          channel: order.orderType === 'cerveza' ? 'cerveza' : 'delivery',
          summary: sanitizeText(`${order.customerName}: ${order.itemsSummary}`, 300),
          itemCount: order.itemCount,
          total: order.total,
          costTotal,
          netProfit,
          itemIds,
          itemNames,
          itemQuantities,
          itemUnitPrices,
          itemUnitCosts,
          orderId: order.id,
          createdAt: serverTimestamp(),
        });

        await batch.commit();
        notify('success', 'Pedido entregado y rebajado', `${order.customerName} · Lps ${order.total}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
      }
    },
    [user, isStaff, cloudProducts, notify],
  );

  const cancelOrder = useCallback(
    async (order: DeliveryOrder): Promise<boolean> => {
      if (!user || !isStaff) return false;
      if (order.status !== 'pendiente') return false;

      try {
        await updateDoc(doc(db, 'orders', order.id), {
          status: 'cancelado',
          updatedAt: serverTimestamp(),
        });
        notify('info', 'Pedido cancelado', order.customerName);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
      }
    },
    [user, isStaff, notify],
  );

  const restockProduct = useCallback(
    async (productId: string, rawDelta: number, newExpiryDate?: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      if (isCloudCatalogEmpty) {
        notify('info', 'Inicializa el catálogo primero');
        return false;
      }
      const delta = Math.floor(rawDelta);
      if (delta <= 0 || delta > 10000) {
        notify('error', 'Cantidad inválida', 'Ingresa un número mayor a 0.');
        return false;
      }
      const product = cloudProducts.find((p) => p.id === productId);
      if (!product) {
        notify('info', 'Sincroniza el inventario primero');
        return false;
      }

      const nextStock = Math.min(100000, product.stock + delta);
      const validDate =
        typeof newExpiryDate === 'string' &&
        (newExpiryDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(newExpiryDate));

      try {
        const payload: Record<string, unknown> = {
          stock: nextStock,
          updatedAt: serverTimestamp(),
        };
        if (validDate && newExpiryDate !== undefined) {
          payload.expiryDate = newExpiryDate;
        }
        await updateDoc(doc(db, 'products', product.id), payload);
        notify('success', 'Stock actualizado', `${product.name}: ahora hay ${nextStock} unidades.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
      }
    },
    [user, isAdmin, isCloudCatalogEmpty, cloudProducts, notify],
  );

  const updateProductMeta = useCallback(
    async (productId: string, rawBarcode: string, rawExpiryDate: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const product = cloudProducts.find((p) => p.id === productId);
      if (!product) {
        notify('info', 'Sincroniza el catálogo primero');
        return false;
      }
      const barcode = sanitizeText(rawBarcode, 120);
      const expiryDate = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiryDate.trim())
        ? rawExpiryDate.trim()
        : '';

      try {
        await updateDoc(doc(db, 'products', product.id), {
          barcode,
          expiryDate,
          updatedAt: serverTimestamp(),
        });
        notify('success', 'Datos actualizados', `${product.name} guardado.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
      }
    },
    [user, isAdmin, cloudProducts, notify],
  );

  const updateProductDetails = useCallback(
    async (productId: string, input: UpdateProductDetailsInput): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const product = cloudProducts.find((p) => p.id === productId);
      if (!product) {
        notify('info', 'Sincroniza el catálogo primero');
        return false;
      }
      const name = sanitizeText(input.name, 80);
      const description = sanitizeText(input.description || '', 240);
      const unit = sanitizeText(input.unit || 'Unidad', 40);
      const price = Math.max(1, Math.min(100000, Number(input.price)));
      const costPrice = Math.max(0, Math.min(100000, Number(input.costPrice) || 0));
      const barcode = sanitizeText(input.barcode, 120);
      const expiryDate = /^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate.trim())
        ? input.expiryDate.trim()
        : '';

      if (!name) {
        notify('error', 'Nombre requerido');
        return false;
      }

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'products', product.id), {
          name,
          description,
          unit,
          category: input.category,
          price,
          costPrice,
          barcode,
          expiryDate,
          updatedAt: serverTimestamp(),
        });

        if (typeof input.photoDataUrl === 'string' && input.photoDataUrl.startsWith('data:image/')) {
          batch.set(doc(db, 'productPhotos', product.id), {
            imageData: input.photoDataUrl,
            active: true,
            updatedAt: serverTimestamp(),
          });
        } else if (input.photoDataUrl === null && productPhotos[product.id]) {
          batch.delete(doc(db, 'productPhotos', product.id));
        }

        await batch.commit();
        notify('success', 'Producto actualizado', `${name} · Venta Lps ${price}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
      }
    },
    [user, isAdmin, cloudProducts, productPhotos, notify],
  );

  const createProduct = useCallback(
    async (input: NewProductInput): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const name = sanitizeText(input.name, 80);
      const description = sanitizeText(input.description || '', 240);
      const unit = sanitizeText(input.unit || 'Unidad', 40);
      const price = Math.max(1, Math.min(100000, Number(input.price)));
      const costPrice = Math.max(0, Math.min(100000, Number(input.costPrice) || 0));
      const stock = Math.max(0, Math.min(100000, Math.floor(Number(input.stock))));
      const barcode = sanitizeText(
        input.barcode || `740100${Date.now().toString().slice(-6)}`,
        120,
      );
      const expiryDate = /^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate.trim())
        ? input.expiryDate.trim()
        : '';

      if (!name) {
        notify('error', 'Nombre requerido');
        return false;
      }

      const slug =
        name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 48) || makeSafeDocId('prod');
      const docId = cloudProducts.some((p) => p.id === slug)
        ? `${slug}-${Date.now().toString().slice(-4)}`
        : slug;

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'products', docId), {
          name,
          description,
          price,
          costPrice,
          stock,
          category: input.category,
          unit,
          iconKey: input.iconKey,
          barcode,
          expiryDate,
          vidrio: false,
          active: true,
          updatedAt: serverTimestamp(),
        });

        if (typeof input.photoDataUrl === 'string' && input.photoDataUrl.startsWith('data:image/')) {
          batch.set(doc(db, 'productPhotos', docId), {
            imageData: input.photoDataUrl,
            active: true,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        notify('success', 'Producto agregado al catálogo', `${name} · Venta Lps ${price}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `products/${docId}`);
      }
    },
    [user, isAdmin, cloudProducts, notify],
  );

  const authorizeVendor = useCallback(
    async (rawEmail: string, rawName: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const email = rawEmail.trim().toLowerCase();
      const name = sanitizeText(rawName, 80);
      if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
        notify('error', 'Correo inválido', 'Ingresa un correo de Google válido.');
        return false;
      }
      if (!name) {
        notify('error', 'Nombre requerido', 'Escribe el nombre del vendedor.');
        return false;
      }

      try {
        await setDoc(doc(db, 'vendors', email), {
          email,
          name,
          active: true,
          addedByUid: user.uid,
          createdAt: serverTimestamp(),
        });
        notify('success', 'Vendedor autorizado', `${name} ya puede entrar a Panel Vendedor.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `vendors/${email}`);
      }
    },
    [user, isAdmin, notify],
  );

  const toggleVendorActive = useCallback(
    async (vendor: VendorAccount): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      try {
        await updateDoc(doc(db, 'vendors', vendor.email), {
          name: vendor.name,
          active: !vendor.active,
        });
        notify(
          'info',
          !vendor.active ? 'Vendedor reactivado' : 'Acceso de vendedor pausado',
          vendor.name,
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `vendors/${vendor.email}`);
      }
    },
    [user, isAdmin, notify],
  );

  const removeVendor = useCallback(
    async (email: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      try {
        await deleteDoc(doc(db, 'vendors', email));
        notify('info', 'Vendedor eliminado', email);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `vendors/${email}`);
      }
    },
    [user, isAdmin, notify],
  );

  // ---------------- Dynamic Categories CRUD (Owner Only) ----------------
  const persistCategorySnapshot = useCallback(
    async (nextList: CatalogCategory[], toastTitle: string, toastDetail?: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      try {
        const batch = writeBatch(db);
        nextList.forEach((cat, idx) => {
          batch.set(doc(db, 'categories', cat.id), {
            name: sanitizeText(cat.name, 40) || cat.id,
            order: idx,
            visible: Boolean(cat.visible),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        notify('success', toastTitle, toastDetail);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'categories');
      }
    },
    [user, isAdmin, notify],
  );

  const createCategory = useCallback(
    async (rawName: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const name = sanitizeText(rawName, 40);
      if (!name) {
        notify('error', 'Nombre requerido', 'Escribe el nombre de la nueva pestaña.');
        return false;
      }
      const baseSlug = makeCategorySlug(name);
      const uniqueId = categories.some((c) => c.id === baseSlug)
        ? `${baseSlug.slice(0, 32)}-${Date.now().toString(36).slice(-4)}`
        : baseSlug;

      const nextList: CatalogCategory[] = [
        ...categories,
        { id: uniqueId, name, order: categories.length, visible: true },
      ];
      return persistCategorySnapshot(nextList, 'Nueva pestaña creada', name);
    },
    [user, isAdmin, categories, persistCategorySnapshot, notify],
  );

  const renameCategory = useCallback(
    async (categoryId: string, rawName: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const name = sanitizeText(rawName, 40);
      if (!name) {
        notify('error', 'Nombre requerido', 'Escribe un nombre válido para la pestaña.');
        return false;
      }
      if (cloudCategories.length === 0) {
        const nextList = categories.map((c) => (c.id === categoryId ? { ...c, name } : c));
        return persistCategorySnapshot(nextList, 'Pestaña renombrada', name);
      }
      try {
        await updateDoc(doc(db, 'categories', categoryId), {
          name,
          updatedAt: serverTimestamp(),
        });
        notify('success', 'Pestaña renombrada', name);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `categories/${categoryId}`);
      }
    },
    [user, isAdmin, cloudCategories.length, categories, persistCategorySnapshot, notify],
  );

  const toggleCategoryVisible = useCallback(
    async (categoryId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const target = categories.find((c) => c.id === categoryId);
      if (!target) return false;
      const nextVisible = !target.visible;
      if (cloudCategories.length === 0) {
        const nextList = categories.map((c) =>
          c.id === categoryId ? { ...c, visible: nextVisible } : c,
        );
        return persistCategorySnapshot(
          nextList,
          nextVisible ? 'Pestaña visible en catálogo' : 'Pestaña ocultada en catálogo',
          target.name,
        );
      }
      try {
        await updateDoc(doc(db, 'categories', categoryId), {
          visible: nextVisible,
          updatedAt: serverTimestamp(),
        });
        notify(
          'info',
          nextVisible ? 'Pestaña visible en catálogo' : 'Pestaña ocultada en catálogo',
          target.name,
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `categories/${categoryId}`);
      }
    },
    [user, isAdmin, cloudCategories.length, categories, persistCategorySnapshot, notify],
  );

  const moveCategoryOrder = useCallback(
    async (categoryId: string, direction: 'up' | 'down'): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const idx = categories.findIndex((c) => c.id === categoryId);
      if (idx === -1) return false;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= categories.length) return false;

      const reordered = [...categories];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);
      return persistCategorySnapshot(reordered, 'Orden de pestañas actualizado');
    },
    [user, isAdmin, categories, persistCategorySnapshot],
  );

  // ---------------- Operating Expenses CRUD (Owner Only) ----------------
  const addExpense = useCallback(
    async (input: NewExpenseInput): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const concept = sanitizeText(input.concept, 100);
      const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
      const notes = sanitizeText(input.notes || '', 200);
      const todayIso = new Date().toISOString().slice(0, 10);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date.trim()) ? input.date.trim() : todayIso;

      if (!concept) {
        notify('error', 'Falta el concepto del gasto');
        return false;
      }
      if (amount <= 0 || amount > 500000) {
        notify('error', 'Monto inválido', 'Ingresa un monto mayor a Lps 0.');
        return false;
      }

      const expenseId = makeSafeDocId('gasto');
      try {
        await setDoc(doc(db, 'expenses', expenseId), {
          concept,
          category: input.category,
          amount,
          date,
          notes,
          recordedByUid: user.uid,
          createdAt: serverTimestamp(),
        });
        notify('success', 'Gasto registrado', `${concept} · Lps ${amount}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `expenses/${expenseId}`);
      }
    },
    [user, isAdmin, notify],
  );

  const deleteExpense = useCallback(
    async (expenseId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      try {
        await deleteDoc(doc(db, 'expenses', expenseId));
        notify('info', 'Gasto eliminado');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `expenses/${expenseId}`);
      }
    },
    [user, isAdmin, notify],
  );

  // ---------------- Promotional Banners CRUD (Owner Only) ----------------
  const savePromotion = useCallback(
    async (input: SavePromotionInput): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const title = sanitizeText(input.title, 90);
      const subtitle = sanitizeText(input.subtitle || '', 200);
      const badgeText = sanitizeText(input.badgeText || '', 40);
      const ctaLabel = sanitizeText(input.ctaLabel || '', 40);
      const targetCategory =
        input.targetCategory && /^[a-z0-9_-]{1,40}$/.test(input.targetCategory)
          ? input.targetCategory
          : '';

      if (!title) {
        notify('error', 'Falta el título del anuncio');
        return false;
      }

      const existing = input.id ? promotions.find((p) => p.id === input.id) : undefined;
      const promoId = existing ? existing.id : makeSafeDocId('promo');
      const order = existing ? existing.order : promotions.length;

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'promotions', promoId), {
          title,
          subtitle,
          badgeText,
          ctaLabel,
          targetCategory,
          theme: input.theme,
          order,
          active: Boolean(input.active),
          updatedAt: serverTimestamp(),
        });

        if (typeof input.photoDataUrl === 'string' && input.photoDataUrl.startsWith('data:image/')) {
          batch.set(doc(db, 'promotionPhotos', promoId), {
            imageData: input.photoDataUrl,
            active: Boolean(input.active),
            updatedAt: serverTimestamp(),
          });
        } else if (input.photoDataUrl === null && promotionPhotos[promoId]) {
          batch.delete(doc(db, 'promotionPhotos', promoId));
        } else if (existing && promotionPhotos[promoId] && existing.active !== input.active) {
          batch.update(doc(db, 'promotionPhotos', promoId), {
            active: Boolean(input.active),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        notify(
          'success',
          existing ? 'Anuncio actualizado' : 'Anuncio publicado en el carrusel',
          title,
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `promotions/${promoId}`);
      }
    },
    [user, isAdmin, promotions, promotionPhotos, notify],
  );

  const togglePromotionActive = useCallback(
    async (promo: PromoBanner): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const nextActive = !promo.active;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'promotions', promo.id), {
          active: nextActive,
          updatedAt: serverTimestamp(),
        });
        if (promotionPhotos[promo.id]) {
          batch.update(doc(db, 'promotionPhotos', promo.id), {
            active: nextActive,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        notify(
          'info',
          nextActive ? 'Anuncio activado en tienda' : 'Anuncio pausado',
          promo.title,
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `promotions/${promo.id}`);
      }
    },
    [user, isAdmin, promotionPhotos, notify],
  );

  const movePromotionOrder = useCallback(
    async (promoId: string, direction: 'up' | 'down'): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const idx = promotions.findIndex((p) => p.id === promoId);
      if (idx === -1) return false;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= promotions.length) return false;

      const reordered = [...promotions];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);

      try {
        const batch = writeBatch(db);
        reordered.forEach((item, orderIdx) => {
          batch.update(doc(db, 'promotions', item.id), {
            order: orderIdx,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        notify('success', 'Orden del carrusel actualizado');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'promotions');
      }
    },
    [user, isAdmin, promotions, notify],
  );

  const deletePromotion = useCallback(
    async (promoId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'promotions', promoId));
        if (promotionPhotos[promoId]) {
          batch.delete(doc(db, 'promotionPhotos', promoId));
        }
        await batch.commit();
        notify('info', 'Anuncio eliminado');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `promotions/${promoId}`);
      }
    },
    [user, isAdmin, promotionPhotos, notify],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      authReady,
      user,
      activeCustomerUid,
      isAdmin,
      isVendor,
      isStaff,
      authBusy,
      hideOutOfStock,
      storeSettings,
      setHideOutOfStockSetting,
      updateStoreSettings,
      products,
      productPhotos,
      productsLoading,
      isCloudCatalogEmpty,
      hasMissingSnacks,
      categories,
      visibleCategories,
      expenses,
      promotions,
      promotionPhotos,
      orders,
      sales,
      customerProfile,
      customerProfileLoaded,
      registeredCustomers,
      vendors,
      cart,
      cartItemCount,
      cartSubtotal,
      cartDeliveryFee,
      cartTotal,
      qualifiesForFreePanTostado,
      favoriteIds,
      toggleFavorite,
      isFavorite,
      toasts,
      dismissToast,
      notify,
      loginWithGoogle,
      logout,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      saveCustomerProfile,
      placeCatalogOrder,
      placeBeerOrder,
      seedInitialCatalog,
      seedMissingSnacks,
      recordPosTicketSale,
      deliverOrder,
      cancelOrder,
      restockProduct,
      updateProductMeta,
      updateProductDetails,
      createProduct,
      createCategory,
      renameCategory,
      toggleCategoryVisible,
      moveCategoryOrder,
      addExpense,
      deleteExpense,
      savePromotion,
      togglePromotionActive,
      movePromotionOrder,
      deletePromotion,
      authorizeVendor,
      toggleVendorActive,
      removeVendor,
    }),
    [
      authReady,
      user,
      activeCustomerUid,
      isAdmin,
      isVendor,
      isStaff,
      authBusy,
      hideOutOfStock,
      storeSettings,
      setHideOutOfStockSetting,
      updateStoreSettings,
      products,
      productPhotos,
      productsLoading,
      isCloudCatalogEmpty,
      hasMissingSnacks,
      categories,
      visibleCategories,
      expenses,
      promotions,
      promotionPhotos,
      orders,
      sales,
      customerProfile,
      customerProfileLoaded,
      registeredCustomers,
      vendors,
      cart,
      cartItemCount,
      cartSubtotal,
      cartDeliveryFee,
      cartTotal,
      qualifiesForFreePanTostado,
      favoriteIds,
      toggleFavorite,
      isFavorite,
      toasts,
      dismissToast,
      notify,
      loginWithGoogle,
      logout,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      saveCustomerProfile,
      placeCatalogOrder,
      placeBeerOrder,
      seedInitialCatalog,
      seedMissingSnacks,
      recordPosTicketSale,
      deliverOrder,
      cancelOrder,
      restockProduct,
      updateProductMeta,
      updateProductDetails,
      createProduct,
      createCategory,
      renameCategory,
      toggleCategoryVisible,
      moveCategoryOrder,
      addExpense,
      deleteExpense,
      savePromotion,
      togglePromotionActive,
      movePromotionOrder,
      deletePromotion,
      authorizeVendor,
      toggleVendorActive,
      removeVendor,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
