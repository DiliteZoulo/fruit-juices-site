import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAVOURS } from '../data/flavours';
import {
  DELIVERY_FEE_DA,
  FREE_DELIVERY_THRESHOLD_DA,
  addToCart,
  computeCartTotals,
  formatDa,
  generateOrderId,
  getCartCount,
  parseStoredCart,
  removeFromCart,
  updateCartQty,
  validateCheckoutForm,
} from './cartMath';

test('FLAVOURS use French display words, prices, and subtitles', () => {
  assert.deepEqual(
    FLAVOURS.map((f) => f.word),
    ['Baies', 'Kiwi', 'Banane', 'Fraise'],
  );
  assert.deepEqual(
    FLAVOURS.map((f) => f.priceDa),
    [450, 450, 400, 450],
  );
});

test('addToCart, updateCartQty, removeFromCart, and getCartCount work accurately', () => {
  let cart = addToCart([], 'berry');
  cart = addToCart(cart, 'berry');
  cart = addToCart(cart, 'banana');
  assert.equal(getCartCount(cart), 3);

  cart = updateCartQty(cart, 'berry', -1);
  assert.equal(getCartCount(cart), 2);

  cart = updateCartQty(cart, 'banana', -1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].flavourId, 'berry');

  cart = removeFromCart(cart, 'berry');
  assert.equal(cart.length, 0);
});

test('computeCartTotals handles delivery fee, free delivery threshold, and pickup', () => {
  // Empty cart
  const empty = computeCartTotals([], FLAVOURS, 'delivery');
  assert.equal(empty.subtotal, 0);
  assert.equal(empty.delivery, 0);
  assert.equal(empty.total, 0);

  // Under threshold delivery (2x Baies = 900 DA)
  const under = computeCartTotals([{ flavourId: 'berry', qty: 2 }], FLAVOURS, 'delivery');
  assert.equal(under.subtotal, 900);
  assert.equal(under.delivery, DELIVERY_FEE_DA);
  assert.equal(under.total, 1200);
  assert.equal(under.remainingForFreeDelivery, FREE_DELIVERY_THRESHOLD_DA - 900);

  // At/above threshold delivery (6x Baies = 2700 DA)
  const free = computeCartTotals([{ flavourId: 'berry', qty: 6 }], FLAVOURS, 'delivery');
  assert.equal(free.subtotal, 2700);
  assert.equal(free.delivery, 0);
  assert.equal(free.total, 2700);
  assert.equal(free.remainingForFreeDelivery, 0);

  // Pickup is always free
  const pickup = computeCartTotals([{ flavourId: 'banana', qty: 1 }], FLAVOURS, 'pickup');
  assert.equal(pickup.subtotal, 400);
  assert.equal(pickup.delivery, 0);
  assert.equal(pickup.total, 400);
});

test('formatDa formats Algerian Dinar amounts with French spacing', () => {
  assert.equal(formatDa(450), '450\u00A0DA');
  assert.equal(formatDa(2500), '2\u00A0500\u00A0DA');
});

test('parseStoredCart sanitizes valid and invalid localStorage payloads', () => {
  assert.deepEqual(parseStoredCart(null), []);
  assert.deepEqual(parseStoredCart('not-json'), []);
  assert.deepEqual(
    parseStoredCart(
      JSON.stringify([
        { flavourId: 'berry', qty: 2 },
        { flavourId: 'berry', qty: 1 },
        { flavourId: 'invalid', qty: 3 },
        { flavourId: 'kiwi', qty: -1 },
        { flavourId: 'banana', qty: 1 },
      ]),
    ),
    [
      { flavourId: 'berry', qty: 3 },
      { flavourId: 'banana', qty: 1 },
    ],
  );
});

test('validateCheckoutForm enforces required fields for delivery vs pickup', () => {
  const emptyDelivery = validateCheckoutForm(
    {
      fullName: '',
      phone: '123',
      address: '',
      city: '',
      instructions: '',
      pickupTime: 'Dès que possible',
      paymentMethod: 'cash',
    },
    'delivery',
  );
  assert.equal(emptyDelivery.valid, false);
  assert.ok(emptyDelivery.errors.fullName);
  assert.ok(emptyDelivery.errors.phone);
  assert.ok(emptyDelivery.errors.address);
  assert.ok(emptyDelivery.errors.city);

  const validPickup = validateCheckoutForm(
    {
      fullName: 'Amine Benali',
      phone: '0550 12 34 56',
      address: '',
      city: '',
      instructions: '',
      pickupTime: 'Dans 1 heure',
      paymentMethod: 'card',
    },
    'pickup',
  );
  assert.equal(validPickup.valid, true);
  assert.deepEqual(validPickup.errors, {});
});

test('generateOrderId produces #FRV-XXXX format', () => {
  assert.equal(generateOrderId(0), '#FRV-1000');
  assert.match(generateOrderId(0.4245), /^#FRV-\d{4}$/);
});
