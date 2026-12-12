import despensaBannerImg from '../assets/images/despensa_pan_cafe_1796822470308.jpg';
import snacksBannerImg from '../assets/images/promo_pachanga_snacks_1796822467538.jpg';

export type ProductCategory = string;

export interface CatalogCategory {
  id: string;
  name: string;
  order: number;
  visible: boolean;
  updatedAtMs?: number;
}

export type ExpenseCategory =
  | 'mercaderia'
  | 'servicios'
  | 'alquiler'
  | 'salarios'
  | 'transporte'
  | 'publicidad'
  | 'otros';

export interface BusinessExpense {
  id: string;
  concept: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  recordedByUid: string;
  createdAtMs: number;
}

export type PromoTheme = 'verde' | 'amarillo' | 'rojo' | 'oscuro';

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaLabel: string;
  targetCategory: string; // category id or 'todos' or ''
  theme: PromoTheme;
  order: number;
  active: boolean;
  updatedAtMs: number;
}

export type ProductIconKey =
  | 'papel'
  | 'detergente'
  | 'cloro'
  | 'soda'
  | 'huevos'
  | 'pan_tostado'
  | 'pan_molde'
  | 'pan_blanco'
  | 'azucar'
  | 'cafe'
  | 'tortillitas'
  | 'tajaditas'
  | 'mani'
  | 'galletas'
  | 'churros'
  | 'generico';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  costPrice: number;
  stock: number;
  category: ProductCategory;
  unit: string;
  iconKey: ProductIconKey;
  barcode: string;
  expiryDate: string; // YYYY-MM-DD or '' if non-perishable
  vidrio: boolean;
  active: boolean;
}

export interface BeerOption {
  id: string;
  name: string;
  packLabel: string;
  origin: string;
  price: number;
  costPrice: number;
  notes: string;
}

export interface DeliveryOrder {
  id: string;
  customerUid: string;
  customerName: string;
  customerPhone?: string;
  address: string;
  orderType: 'catalogo' | 'cerveza';
  itemsSummary: string;
  itemIds: string[];
  itemQuantities: number[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  includesFreePanTostado: boolean;
  status: 'pendiente' | 'entregado' | 'cancelado';
  createdAtMs: number;
}

export interface SaleRecord {
  id: string;
  recordedByUid: string;
  channel: 'caja_local' | 'delivery' | 'cerveza';
  summary: string;
  itemCount: number;
  total: number;
  costTotal?: number;
  netProfit?: number;
  itemIds?: string[];
  itemNames?: string[];
  itemQuantities?: number[];
  itemUnitPrices?: number[];
  itemUnitCosts?: number[];
  orderId: string;
  createdAtMs: number;
}

export interface CustomerProfile {
  uid: string;
  fullName: string;
  phone: string;
  address: string;
  reference: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VendorAccount {
  email: string;
  name: string;
  active: boolean;
  addedByUid: string;
  createdAtMs: number;
}

export interface CartEntry {
  product: Product;
  quantity: number;
}

export interface PrintableReceipt {
  ticketId: string;
  dateLabel: string;
  cashierName: string;
  channelLabel: string;
  customerName?: string;
  address?: string;
  items: { name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  cashReceived?: number;
  changeGiven?: number;
}

export interface StoreSettings {
  hideOutOfStock: boolean;
  deliveryFee: number;
  minOrderForDelivery: number;
  deliveryTimeLabel: string;
  catalogMessage: string;
  cartMessage: string;
}

export const DELIVERY_FEE_LPS = 30;
export const DEFAULT_MIN_ORDER_FOR_DELIVERY_LPS = 150;
export const FREE_PAN_TOSTADO_THRESHOLD_LPS = 200;
export const LOW_STOCK_THRESHOLD = 5;
export const EXPIRY_WARNING_DAYS = 14;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  hideOutOfStock: false,
  deliveryFee: DELIVERY_FEE_LPS,
  minOrderForDelivery: DEFAULT_MIN_ORDER_FOR_DELIVERY_LPS,
  deliveryTimeLabel: '25–35 min',
  catalogMessage: 'Productos frescos directo hasta tu puerta en Barrio Naco, Cortés.',
  cartMessage: 'Pago en efectivo al recibir tu pedido en casa.',
};

export function formatDeliveryFee(fee: number): string {
  if (!Number.isFinite(fee) || fee <= 0) return 'Envío gratis';
  return formatLps(fee);
}

/**
 * Formats a Honduras 8-digit phone number or international phone into a clean WhatsApp string.
 * Returns null if invalid.
 */
export function formatWhatsAppPhone(rawPhone: string, defaultCountryCode = '504'): string | null {
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('+')) {
    const digits = trimmed.slice(1).replace(/\D/g, '');
    if (!/^[1-9][0-9]{7,14}$/.test(digits)) return null;
    if (digits.startsWith(defaultCountryCode) && digits.length === defaultCountryCode.length + 8) {
      const local = digits.slice(defaultCountryCode.length);
      return `+${defaultCountryCode} ${local.slice(0, 4)}-${local.slice(4)}`;
    }
    return `+${digits}`;
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 8) {
    return `+${defaultCountryCode} ${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  if (digits.startsWith(defaultCountryCode) && digits.length === defaultCountryCode.length + 8) {
    const local = digits.slice(defaultCountryCode.length);
    return `+${defaultCountryCode} ${local.slice(0, 4)}-${local.slice(4)}`;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

/**
 * Builds a safe https://wa.me/... link for coordinating customer deliveries over WhatsApp.
 */
export function buildWhatsAppContactUrl(
  rawPhone: string,
  message: string,
  defaultCountryCode = '504',
): string | null {
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 8) {
    digits = `${defaultCountryCode}${digits}`;
  }
  if (!/^[1-9][0-9]{7,14}$/.test(digits)) {
    return null;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const DEFAULT_CATEGORIES: CatalogCategory[] = [
  { id: 'despensa', name: 'Despensa', order: 0, visible: true },
  { id: 'panaderia', name: 'Panadería', order: 1, visible: true },
  { id: 'snacks', name: 'Snacks', order: 2, visible: true },
  { id: 'bebidas', name: 'Bebidas', order: 3, visible: true },
  { id: 'hogar', name: 'Hogar', order: 4, visible: true },
];

export const QUICK_ACCESS_CATEGORIES: CatalogCategory[] = [
  { id: 'promociones', name: 'Promociones', order: 100, visible: true },
  { id: 'gas_y_agua', name: 'Gas y Agua', order: 101, visible: true },
  { id: 'farmacia', name: 'Farmacia', order: 102, visible: true },
];

export const CATEGORY_LABELS: Record<string, string> = {
  todos: 'Todos',
  snacks: 'Snacks',
  despensa: 'Despensa',
  panaderia: 'Panadería',
  bebidas: 'Bebidas',
  hogar: 'Hogar',
  promociones: 'Promociones',
  gas_y_agua: 'Gas y Agua',
  farmacia: 'Farmacia',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  mercaderia: 'Compra de mercadería',
  servicios: 'Luz, agua e internet',
  alquiler: 'Alquiler del local',
  salarios: 'Salarios y pagos',
  transporte: 'Gasolina y fletes',
  publicidad: 'Publicidad y ofertas',
  otros: 'Otros gastos',
};

export const PROMO_THEME_LABELS: Record<PromoTheme, string> = {
  verde: 'Verde Estación',
  amarillo: 'Amarillo Oferta',
  rojo: 'Rojo Destacado',
  oscuro: 'Bosque Premium',
};

export const DEFAULT_PROMO_BANNERS: (PromoBanner & { fallbackImage: string })[] = [
  {
    id: 'default-despensa-fresca',
    title: 'Despensa fresca y pan del día hasta tu casa',
    subtitle: 'Haz tu pedido desde tu teléfono y recíbelo rápido en Barrio Naco, Cortés.',
    badgeText: 'Pulpería La Estación 67',
    ctaLabel: 'Ver Despensa',
    targetCategory: 'despensa',
    theme: 'verde',
    order: 0,
    active: true,
    updatedAtMs: 0,
    fallbackImage: despensaBannerImg,
  },
  {
    id: 'default-snacks-tarde',
    title: 'Snacks crujientes y bebidas bien heladas',
    subtitle: 'Abrimos todos los días de 6:00 AM a 12:00 PM con entregas rápidas en moto.',
    badgeText: 'Favoritos del barrio',
    ctaLabel: 'Explorar Snacks',
    targetCategory: 'snacks',
    theme: 'amarillo',
    order: 1,
    active: true,
    updatedAtMs: 0,
    fallbackImage: snacksBannerImg,
  },
];

export function makeCategorySlug(rawName: string): string {
  const cleaned = rawName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return cleaned || `cat-${Date.now().toString(36).slice(-5)}`;
}

export function resolveCategoryLabel(
  categoryId: string,
  categories?: CatalogCategory[],
): string {
  if (categoryId === 'todos') return 'Todos';
  const match = categories?.find((c) => c.id === categoryId);
  if (match) return match.name;
  if (CATEGORY_LABELS[categoryId]) return CATEGORY_LABELS[categoryId];
  return categoryId
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const STORE_IMAGES = {
  hero: '/src/assets/images/hero_pulperia_estacion_1796822466659.jpg',
  promo: '/src/assets/images/promo_pachanga_snacks_1796822467538.jpg',
  cerveza: '/src/assets/images/cerveza_sixpack_chilled_1796822470960.jpg',
  despensa: '/src/assets/images/despensa_pan_cafe_1796822470308.jpg',
  navidadSnacks: '/src/assets/images/navidad_snacks_pulperia_1796824190565.jpg',
} as const;

function offsetDateIso(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysUntilExpiry(expiryDate: string): number | null {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return null;
  const [y, m, d] = expiryDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatExpiryBadge(expiryDate: string): {
  label: string;
  severity: 'expired' | 'soon' | 'ok' | 'none';
} {
  const days = getDaysUntilExpiry(expiryDate);
  if (days === null) return { label: 'Sin vencimiento', severity: 'none' };
  if (days < 0) return { label: `Vencido hace ${Math.abs(days)} d.`, severity: 'expired' };
  if (days === 0) return { label: 'Vence hoy', severity: 'expired' };
  if (days <= EXPIRY_WARNING_DAYS) {
    return {
      label: days === 1 ? 'Vence mañana' : `Vence en ${days} días`,
      severity: 'soon',
    };
  }
  return { label: `Vence ${expiryDate}`, severity: 'ok' };
}

export const SNACK_PRODUCTS: Product[] = [
  {
    id: 'tortillitas-limon',
    name: 'Tortillitas con Limón',
    description: 'Crujientes tortillitas de maíz sazonadas con toque ácido de limón, ideales para compartir en la tarde.',
    price: 15,
    costPrice: 10,
    stock: 28,
    category: 'snacks',
    unit: 'Bolsa 80 g',
    iconKey: 'tortillitas',
    barcode: '740100100011',
    expiryDate: offsetDateIso(45),
    vidrio: false,
    active: true,
  },
  {
    id: 'tajaditas-platano',
    name: 'Tajaditas de Plátano',
    description: 'Tajaditas de plátano verde bien tostaditas con el punto justo de sal, frescas y crujientes.',
    price: 20,
    costPrice: 13,
    stock: 22,
    category: 'snacks',
    unit: 'Bolsa crujiente 90 g',
    iconKey: 'tajaditas',
    barcode: '740100100012',
    expiryDate: offsetDateIso(30),
    vidrio: false,
    active: true,
  },
  {
    id: 'mani-salado',
    name: 'Maní Salado Tostado',
    description: 'Maní seleccionado y tostado con sal fina, práctico para merendar o acompañar tus bebidas.',
    price: 18,
    costPrice: 12,
    stock: 24,
    category: 'snacks',
    unit: 'Paquete 100 g',
    iconKey: 'mani',
    barcode: '740100100013',
    expiryDate: offsetDateIso(60),
    vidrio: false,
    active: true,
  },
  {
    id: 'galletas-navidenas',
    name: 'Galletas Navideñas',
    description: 'Caja surtida de galletas dulces estilo navideño con mantequilla, perfectas para acompañar el café.',
    price: 45,
    costPrice: 31,
    stock: 14,
    category: 'snacks',
    unit: 'Caja surtida 250 g',
    iconKey: 'galletas',
    barcode: '740100100014',
    expiryDate: offsetDateIso(10),
    vidrio: false,
    active: true,
  },
  {
    id: 'churros-queso',
    name: 'Churros de Queso',
    description: 'Bocados horneados con intenso sabor a queso cheddar, livianos y favoritos de grandes y pequeños.',
    price: 15,
    costPrice: 10,
    stock: 30,
    category: 'snacks',
    unit: 'Bolsa grande 75 g',
    iconKey: 'churros',
    barcode: '740100100015',
    expiryDate: offsetDateIso(40),
    vidrio: false,
    active: true,
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'papel-higienico',
    name: 'Papel Higiénico',
    description: 'Paquete familiar de 4 rollos suaves, resistentes y rendidores para el uso diario del hogar.',
    price: 45,
    costPrice: 33,
    stock: 20,
    category: 'hogar',
    unit: 'Paquete 4 rollos',
    iconKey: 'papel',
    barcode: '740100100001',
    expiryDate: '',
    vidrio: false,
    active: true,
  },
  {
    id: 'detergente',
    name: 'Detergente',
    description: 'Detergente en polvo de limpieza profunda con aroma fresco, cuida ropa blanca y de color.',
    price: 60,
    costPrice: 45,
    stock: 15,
    category: 'hogar',
    unit: 'Bolsa 900 g',
    iconKey: 'detergente',
    barcode: '740100100002',
    expiryDate: '',
    vidrio: false,
    active: true,
  },
  {
    id: 'cloro',
    name: 'Cloro',
    description: 'Cloro desinfectante de 1 litro para limpieza de pisos, baños, cocina y blanqueado de ropa.',
    price: 40,
    costPrice: 28,
    stock: 10,
    category: 'hogar',
    unit: 'Botella 1 L',
    iconKey: 'cloro',
    barcode: '740100100003',
    expiryDate: offsetDateIso(180),
    vidrio: false,
    active: true,
  },
  {
    id: 'coca-cola-mega',
    name: 'Coca Cola Mega',
    description: 'Refresco Coca Cola familiar de 3 litros bien helado, ideal para las comidas en familia.',
    price: 65,
    costPrice: 50,
    stock: 25,
    category: 'bebidas',
    unit: 'Envase 3 L',
    iconKey: 'soda',
    barcode: '740100100004',
    expiryDate: offsetDateIso(90),
    vidrio: false,
    active: true,
  },
  {
    id: 'huevos-carton',
    name: 'Huevos cartón',
    description: 'Cartón completo de 30 huevos frescos seleccionados, revisados uno a uno antes de enviar.',
    price: 120,
    costPrice: 96,
    stock: 8,
    category: 'despensa',
    unit: 'Cartón 30 unidades',
    iconKey: 'huevos',
    barcode: '740100100005',
    expiryDate: offsetDateIso(6),
    vidrio: false,
    active: true,
  },
  {
    id: 'pan-tostado',
    name: 'Pan Tostado',
    description: 'Pan tostado dorado y crujiente listo para el desayuno o la merienda con café o mantequilla.',
    price: 55,
    costPrice: 38,
    stock: 12,
    category: 'panaderia',
    unit: 'Bolsa crujiente',
    iconKey: 'pan_tostado',
    barcode: '740100100006',
    expiryDate: offsetDateIso(12),
    vidrio: false,
    active: true,
  },
  {
    id: 'pan-molde',
    name: 'Pan Molde',
    description: 'Pan tajado suave y esponjoso en presentación grande, ideal para sándwiches y tostadas.',
    price: 50,
    costPrice: 36,
    stock: 5,
    category: 'panaderia',
    unit: 'Tajado grande',
    iconKey: 'pan_molde',
    barcode: '740100100007',
    expiryDate: offsetDateIso(3),
    vidrio: false,
    active: true,
  },
  {
    id: 'pan-blanco',
    name: 'Pan Blanco',
    description: 'Pan blanco horneado del día, suavecito y fresco para acompañar tus desayunos y cenas.',
    price: 35,
    costPrice: 24,
    stock: 18,
    category: 'panaderia',
    unit: 'Bolsa del día',
    iconKey: 'pan_blanco',
    barcode: '740100100008',
    expiryDate: offsetDateIso(2),
    vidrio: false,
    active: true,
  },
  {
    id: 'azucar',
    name: 'Azúcar',
    description: 'Azúcar blanca refinada de primera calidad en presentación práctica de una libra.',
    price: 30,
    costPrice: 23,
    stock: 30,
    category: 'despensa',
    unit: 'Libra refinada',
    iconKey: 'azucar',
    barcode: '740100100009',
    expiryDate: offsetDateIso(365),
    vidrio: false,
    active: true,
  },
  {
    id: 'cafe',
    name: 'Café',
    description: 'Café molido hondureño de aroma intenso y tueste tradicional, bolsa de 400 g.',
    price: 85,
    costPrice: 62,
    stock: 3,
    category: 'despensa',
    unit: 'Bolsa molido 400 g',
    iconKey: 'cafe',
    barcode: '740100100010',
    expiryDate: offsetDateIso(120),
    vidrio: false,
    active: true,
  },
  ...SNACK_PRODUCTS,
];

export function getProductDescription(product: Product, categories?: CatalogCategory[]): string {
  if (product.description && product.description.trim().length > 0) {
    return product.description.trim();
  }
  const catLabel = resolveCategoryLabel(product.category, categories);
  return `${product.name} (${product.unit}) en nuestra sección de ${catLabel}. Producto disponible en Pulpería La Estación 67.`;
}

export const BEER_OPTIONS: BeerOption[] = [
  {
    id: 'cerveza-corona',
    name: 'Corona 6 pack',
    packLabel: '6 botellas · 355 ml',
    origin: 'Rubia clara bien helada',
    price: 350,
    costPrice: 275,
    notes: 'Lista para llevar o envío en moto',
  },
  {
    id: 'cerveza-heineken',
    name: 'Heineken 6 pack',
    packLabel: '6 botellas · 330 ml',
    origin: 'Lager premium importada',
    price: 380,
    costPrice: 295,
    notes: 'Refrigerada a punto de escarcha',
  },
  {
    id: 'cerveza-salva-vida',
    name: 'Salva Vida 6 pack',
    packLabel: '6 botellas · 355 ml',
    origin: 'Clásica hondureña de Cortés',
    price: 300,
    costPrice: 235,
    notes: 'La favorita del barrio Naco',
  },
];

export function formatLps(amount: number): string {
  return `Lps ${amount.toLocaleString('es-HN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function makeSafeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`;
}
