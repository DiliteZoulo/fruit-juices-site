import type { FlavourId, FlavourSpec } from '../data/flavours';

export type FulfillmentMethod = 'delivery' | 'pickup';
export type PaymentMethod = 'cash' | 'card';
export type PickupTimeOption = 'Dès que possible' | 'Dans 1 heure' | 'Ce soir';

export interface CartItem {
  flavourId: FlavourId;
  qty: number;
}

export interface CartTotals {
  subtotal: number;
  delivery: number;
  total: number;
  freeDeliveryThreshold: number;
  remainingForFreeDelivery: number;
}

export interface CheckoutFormData {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  instructions: string;
  pickupTime: PickupTimeOption;
  paymentMethod: PaymentMethod;
}

export interface CheckoutValidationErrors {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export const CART_STORAGE_KEY = 'fruvia_cart_v1';
export const DELIVERY_FEE_DA = 300;
export const FREE_DELIVERY_THRESHOLD_DA = 2500;
export const PICKUP_TIME_OPTIONS: readonly PickupTimeOption[] = [
  'Dès que possible',
  'Dans 1 heure',
  'Ce soir',
];

const VALID_FLAVOUR_IDS = new Set<FlavourId>(['berry', 'kiwi', 'banana', 'strawberry']);

export function formatDa(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  return `${formatted}\u00A0DA`;
}

export function addToCart(items: readonly CartItem[], flavourId: FlavourId): CartItem[] {
  const existing = items.find((item) => item.flavourId === flavourId);
  if (existing) {
    return items.map((item) =>
      item.flavourId === flavourId ? { ...item, qty: item.qty + 1 } : item,
    );
  }
  return [...items, { flavourId, qty: 1 }];
}

export function updateCartQty(
  items: readonly CartItem[],
  flavourId: FlavourId,
  delta: number,
): CartItem[] {
  return items
    .map((item) =>
      item.flavourId === flavourId ? { ...item, qty: item.qty + delta } : item,
    )
    .filter((item) => item.qty > 0);
}

export function removeFromCart(
  items: readonly CartItem[],
  flavourId: FlavourId,
): CartItem[] {
  return items.filter((item) => item.flavourId !== flavourId);
}

export function getCartCount(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.qty, 0);
}

export function computeCartTotals(
  items: readonly CartItem[],
  flavours: readonly FlavourSpec[],
  fulfillment: FulfillmentMethod = 'delivery',
): CartTotals {
  const priceMap = new Map<FlavourId, number>(flavours.map((f) => [f.id, f.priceDa]));
  const subtotal = items.reduce(
    (sum, item) => sum + (priceMap.get(item.flavourId) ?? 0) * item.qty,
    0,
  );
  const isFreeDelivery =
    subtotal === 0 || fulfillment === 'pickup' || subtotal >= FREE_DELIVERY_THRESHOLD_DA;
  const delivery = isFreeDelivery ? 0 : DELIVERY_FEE_DA;
  const remainingForFreeDelivery =
    fulfillment === 'delivery' && subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD_DA
      ? FREE_DELIVERY_THRESHOLD_DA - subtotal
      : 0;

  return {
    subtotal,
    delivery,
    total: subtotal + delivery,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD_DA,
    remainingForFreeDelivery,
  };
}

export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const merged = new Map<FlavourId, number>();
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === 'object' &&
        'flavourId' in entry &&
        'qty' in entry
      ) {
        const id = (entry as { flavourId: unknown }).flavourId;
        const qty = (entry as { qty: unknown }).qty;
        if (
          typeof id === 'string' &&
          VALID_FLAVOUR_IDS.has(id as FlavourId) &&
          typeof qty === 'number' &&
          Number.isInteger(qty) &&
          qty > 0
        ) {
          merged.set(id as FlavourId, (merged.get(id as FlavourId) ?? 0) + Math.min(qty, 99));
        }
      }
    }
    return [...merged.entries()].map(([flavourId, qty]) => ({ flavourId, qty }));
  } catch {
    return [];
  }
}

export function validateCheckoutForm(
  form: CheckoutFormData,
  fulfillment: FulfillmentMethod,
): { valid: boolean; errors: CheckoutValidationErrors } {
  const errors: CheckoutValidationErrors = {};

  if (!form.fullName.trim() || form.fullName.trim().length < 2) {
    errors.fullName = 'Veuillez saisir votre nom complet.';
  }

  const digits = form.phone.replace(/[^\d]/g, '');
  if (!form.phone.trim() || digits.length < 8) {
    errors.phone = 'Veuillez saisir un numéro de téléphone valide.';
  }

  if (fulfillment === 'delivery') {
    if (!form.address.trim() || form.address.trim().length < 5) {
      errors.address = 'Veuillez saisir votre adresse complète de livraison.';
    }
    if (!form.city.trim() || form.city.trim().length < 2) {
      errors.city = 'Veuillez indiquer votre ville ou commune.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateOrderId(randomValue = Math.random()): string {
  const num = Math.floor(1000 + Math.max(0, Math.min(0.999999, randomValue)) * 9000);
  return `#FRV-${num}`;
}
