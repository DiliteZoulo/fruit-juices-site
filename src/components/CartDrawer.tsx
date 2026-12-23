import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  STORE_INFO,
  type FlavourId,
  type FlavourSpec,
} from '../data/flavours';
import {
  PICKUP_TIME_OPTIONS,
  computeCartTotals,
  formatDa,
  generateOrderId,
  getCartCount,
  validateCheckoutForm,
  type CartItem,
  type CheckoutFormData,
  type CheckoutValidationErrors,
  type FulfillmentMethod,
  type PickupTimeOption,
} from '../utils/cartMath';
import { computeCrop } from '../utils/sliderMath';

export type CartDrawerStep = 'cart' | 'checkout' | 'confirmation';

interface ConfirmedOrder {
  orderId: string;
  items: CartItem[];
  fulfillment: FulfillmentMethod;
  form: CheckoutFormData;
  subtotal: number;
  delivery: number;
  total: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  step: CartDrawerStep;
  items: readonly CartItem[];
  flavours: readonly FlavourSpec[];
  currentFlavour: FlavourSpec;
  onClose: () => void;
  onStepChange: (step: CartDrawerStep) => void;
  onAddFlavour: (flavourId: FlavourId) => void;
  onUpdateQty: (flavourId: FlavourId, delta: number) => void;
  onRemoveItem: (flavourId: FlavourId) => void;
  onOpenStore: () => void;
  onCompleteOrderAndReset: () => void;
}

function BottleThumb({ flavour }: { flavour: FlavourSpec }) {
  const crop = computeCrop(flavour.items[0], 40);
  return (
    <div
      className="flex h-16 w-14 shrink-0 items-center justify-center rounded-xl"
      style={{ backgroundColor: flavour.bg }}
      aria-hidden="true"
    >
      <div
        style={{
          width: `${crop.w}px`,
          height: `${crop.h}px`,
          backgroundImage: `url("${flavour.sheetUrl}")`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${crop.bgW}px ${crop.bgH}px`,
          backgroundPosition: `${crop.bgX}px ${crop.bgY}px`,
        }}
      />
    </div>
  );
}

const INITIAL_FORM: CheckoutFormData = {
  fullName: '',
  phone: '',
  address: '',
  city: 'Tizi Ouzou',
  instructions: '',
  pickupTime: 'Dès que possible',
  paymentMethod: 'cash',
};

export function CartDrawer({
  isOpen,
  step,
  items,
  flavours,
  currentFlavour,
  onClose,
  onStepChange,
  onAddFlavour,
  onUpdateQty,
  onRemoveItem,
  onOpenStore,
  onCompleteOrderAndReset,
}: CartDrawerProps) {
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('delivery');
  const [form, setForm] = useState<CheckoutFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);

  const flavourMap = new Map<FlavourId, FlavourSpec>(flavours.map((f) => [f.id, f]));
  const totalCount = getCartCount(items);
  const totals = computeCartTotals(items, flavours, fulfillment);

  const handleFieldChange = <K extends keyof CheckoutFormData>(
    key: K,
    value: CheckoutFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmitOrder = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = validateCheckoutForm(form, fulfillment);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setConfirmedOrder({
      orderId: generateOrderId(),
      items: [...items],
      fulfillment,
      form: { ...form },
      subtotal: totals.subtotal,
      delivery: totals.delivery,
      total: totals.total,
    });
    setErrors({});
    onStepChange('confirmation');
  };

  const handleFinish = () => {
    setConfirmedOrder(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setFulfillment('delivery');
    onCompleteOrderAndReset();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fruvia-drawer-root"
      role="dialog"
      aria-modal="true"
      aria-label={
        step === 'cart'
          ? 'Panier Fruvia'
          : step === 'checkout'
            ? 'Validation de la commande'
            : 'Commande confirmée'
      }
    >
      <div
        className="fruvia-drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fruvia-drawer">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2B2335]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' ? (
              <button
                type="button"
                onClick={() => onStepChange('cart')}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-[#2B2335]/80 transition hover:bg-[#2B2335]/5 hover:text-[#2B2335]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Retour au panier
              </button>
            ) : (
              <>
                <ShoppingBag className="h-5 w-5 text-[#2B2335]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[#2B2335]">
                  {step === 'cart'
                    ? `Panier (${totalCount})`
                    : 'Commande confirmée'}
                </h2>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#2B2335]/70 transition hover:bg-[#2B2335]/8 hover:text-[#2B2335]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* STEP 1: CART */}
        {step === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Quick-add flavour chips */}
              <div className="mb-5">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#2B2335]/60">
                  Ajouter une saveur
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {flavours.map((flavour) => (
                    <button
                      key={flavour.id}
                      type="button"
                      onClick={() => onAddFlavour(flavour.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#2B2335]/12 bg-[#FAF8FC] px-2.5 py-1 text-xs font-medium text-[#2B2335] transition hover:border-[#2B2335]/30 hover:bg-[#2B2335]/5"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: flavour.bg }}
                        aria-hidden="true"
                      />
                      <span>+ {flavour.word}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Empty state */}
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#2B2335]/15 bg-[#FAF8FC] px-6 py-12 text-center">
                  <div
                    className="mb-4 flex h-14 w-14 items-center justify-center rounded-full"
                    style={{ backgroundColor: currentFlavour.bg }}
                    aria-hidden="true"
                  >
                    <ShoppingBag className="h-6 w-6 text-white" />
                  </div>
                  <p className="text-base font-semibold text-[#2B2335]">
                    Votre panier est vide
                  </p>
                  <p className="mt-1 text-sm text-[#2B2335]/65">
                    Ajoutez un smoothie frais pour commencer votre commande.
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddFlavour(currentFlavour.id)}
                    className="mt-5 rounded-xl bg-[#2B2335] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F344D]"
                  >
                    Ajouter {currentFlavour.word} — {formatDa(currentFlavour.priceDa)}
                  </button>
                </div>
              ) : (
                <ul className="space-y-3" aria-label="Articles du panier">
                  {items.map((item) => {
                    const flavour = flavourMap.get(item.flavourId);
                    if (!flavour) return null;
                    return (
                      <li
                        key={item.flavourId}
                        className="flex gap-3.5 rounded-2xl border border-[#2B2335]/10 bg-white p-3"
                      >
                        <BottleThumb flavour={flavour} />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-[#2B2335]">
                                Fruvia {flavour.word}
                              </h3>
                              <p className="truncate text-xs text-[#2B2335]/60">
                                {flavour.subtitle}
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-semibold text-[#2B2335]">
                              {formatDa(flavour.priceDa)}
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-lg border border-[#2B2335]/15 bg-[#FAF8FC]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.flavourId, -1)}
                                aria-label={`Diminuer la quantité de ${flavour.word}`}
                                className="flex h-7 w-7 items-center justify-center text-[#2B2335] transition hover:bg-[#2B2335]/8"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span
                                className="min-w-7 text-center text-sm font-semibold text-[#2B2335]"
                                data-testid={`qty-${item.flavourId}`}
                              >
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.flavourId, 1)}
                                aria-label={`Augmenter la quantité de ${flavour.word}`}
                                className="flex h-7 w-7 items-center justify-center text-[#2B2335] transition hover:bg-[#2B2335]/8"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.flavourId)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#9B3B54] transition hover:bg-[#F2AFC0]/25"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Supprimer
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Summary footer */}
            {items.length > 0 && (
              <div className="border-t border-[#2B2335]/10 bg-[#FAF8FC] px-6 py-5">
                {totals.remainingForFreeDelivery > 0 && (
                  <p className="mb-3 rounded-lg bg-[#B4D58A]/25 px-3 py-2 text-xs font-medium text-[#2B2335]">
                    Plus que <strong>{formatDa(totals.remainingForFreeDelivery)}</strong> pour
                    la livraison gratuite (dès {formatDa(totals.freeDeliveryThreshold)}).
                  </p>
                )}
                <dl className="space-y-1.5 text-sm text-[#2B2335]/80">
                  <div className="flex justify-between">
                    <dt>Sous-total</dt>
                    <dd className="font-medium text-[#2B2335]">
                      {formatDa(totals.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Livraison</dt>
                    <dd className="font-medium text-[#2B2335]">
                      {totals.delivery === 0 ? 'Gratuite' : formatDa(totals.delivery)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#2B2335]/10 pt-2 text-base font-bold text-[#2B2335]">
                    <dt>Total TTC</dt>
                    <dd>{formatDa(totals.total)}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => onStepChange('checkout')}
                  className="mt-4 w-full rounded-xl bg-[#2B2335] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3F344D]"
                >
                  Passer la commande
                </button>
              </div>
            )}
          </>
        )}

        {/* STEP 2: CHECKOUT */}
        {step === 'checkout' && (
          <form
            noValidate
            onSubmit={handleSubmitOrder}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Fulfillment cards */}
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#2B2335]/60">
                  Mode de réception
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillment('delivery');
                      setErrors((prev) => ({ ...prev, address: undefined, city: undefined }));
                    }}
                    aria-pressed={fulfillment === 'delivery'}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      fulfillment === 'delivery'
                        ? 'border-[#2B2335] bg-[#2B2335]/5 ring-1 ring-[#2B2335]'
                        : 'border-[#2B2335]/15 bg-white hover:border-[#2B2335]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2335]">
                      <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Livraison à domicile
                    </div>
                    <p className="mt-1 text-xs text-[#2B2335]/70">
                      300&nbsp;DA (gratuit dès 2&nbsp;500&nbsp;DA)
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#2B2335]/55">
                      Est. 30 à 45 min
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillment('pickup');
                      setErrors((prev) => ({ ...prev, address: undefined, city: undefined }));
                    }}
                    aria-pressed={fulfillment === 'pickup'}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      fulfillment === 'pickup'
                        ? 'border-[#2B2335] bg-[#2B2335]/5 ring-1 ring-[#2B2335]'
                        : 'border-[#2B2335]/15 bg-white hover:border-[#2B2335]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2335]">
                      <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Retrait en magasin
                    </div>
                    <p className="mt-1 text-xs text-[#2B2335]/70">Gratuit</p>
                    <p className="mt-0.5 text-xs font-medium text-[#2B2335]/55">
                      Prêt en 15 min
                    </p>
                  </button>
                </div>
              </div>

              {/* Contact info */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="fruvia-fullname"
                    className="mb-1 block text-xs font-semibold text-[#2B2335]"
                  >
                    Nom complet *
                  </label>
                  <input
                    id="fruvia-fullname"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    placeholder="Ex. Amine Benali"
                    className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2.5 text-sm text-[#2B2335] placeholder:text-[#2B2335]/35 focus:border-[#2B2335] focus:outline-none"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs font-medium text-[#B3261E]" role="alert">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="fruvia-phone"
                    className="mb-1 block text-xs font-semibold text-[#2B2335]"
                  >
                    Téléphone *
                  </label>
                  <input
                    id="fruvia-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    placeholder="Ex. 0550 12 34 56"
                    className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2.5 text-sm text-[#2B2335] placeholder:text-[#2B2335]/35 focus:border-[#2B2335] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#B3261E]" role="alert">
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              {/* Delivery fields OR Pickup info */}
              {fulfillment === 'delivery' ? (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="fruvia-address"
                      className="mb-1 block text-xs font-semibold text-[#2B2335]"
                    >
                      Adresse complète de livraison *
                    </label>
                    <input
                      id="fruvia-address"
                      type="text"
                      value={form.address}
                      onChange={(e) => handleFieldChange('address', e.target.value)}
                      placeholder="Rue, bâtiment, étage..."
                      className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2.5 text-sm text-[#2B2335] placeholder:text-[#2B2335]/35 focus:border-[#2B2335] focus:outline-none"
                    />
                    {errors.address && (
                      <p className="mt-1 text-xs font-medium text-[#B3261E]" role="alert">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="fruvia-city"
                      className="mb-1 block text-xs font-semibold text-[#2B2335]"
                    >
                      Ville / Commune *
                    </label>
                    <input
                      id="fruvia-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => handleFieldChange('city', e.target.value)}
                      placeholder="Ex. Tizi Ouzou"
                      className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2.5 text-sm text-[#2B2335] placeholder:text-[#2B2335]/35 focus:border-[#2B2335] focus:outline-none"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs font-medium text-[#B3261E]" role="alert">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="fruvia-instructions"
                      className="mb-1 block text-xs font-semibold text-[#2B2335]"
                    >
                      Instructions pour le livreur{' '}
                      <span className="font-normal text-[#2B2335]/50">(optionnel)</span>
                    </label>
                    <textarea
                      id="fruvia-instructions"
                      rows={2}
                      value={form.instructions}
                      onChange={(e) => handleFieldChange('instructions', e.target.value)}
                      placeholder="Code d'accès, repère, appel à l'arrivée..."
                      className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2 text-sm text-[#2B2335] placeholder:text-[#2B2335]/35 focus:border-[#2B2335] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl border border-[#2B2335]/12 bg-[#FAF8FC] p-4">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2B2335]" aria-hidden="true" />
                    <div className="text-xs text-[#2B2335]/80">
                      <p className="font-semibold text-[#2B2335]">{STORE_INFO.name}</p>
                      <p className="mt-0.5">{STORE_INFO.address}</p>
                      <p className="mt-0.5 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {STORE_INFO.hours}
                      </p>
                      <button
                        type="button"
                        onClick={onOpenStore}
                        className="mt-2 font-semibold text-[#2B2335] underline underline-offset-2 hover:opacity-75"
                      >
                        Voir sur la carte
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="fruvia-pickup-time"
                      className="mb-1 block text-xs font-semibold text-[#2B2335]"
                    >
                      Créneau de retrait
                    </label>
                    <select
                      id="fruvia-pickup-time"
                      value={form.pickupTime}
                      onChange={(e) =>
                        handleFieldChange('pickupTime', e.target.value as PickupTimeOption)
                      }
                      className="w-full rounded-xl border border-[#2B2335]/20 bg-white px-3.5 py-2.5 text-sm text-[#2B2335] focus:border-[#2B2335] focus:outline-none"
                    >
                      {PICKUP_TIME_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Payment selector */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#2B2335]/60">
                  Moyen de paiement
                </p>
                <div className="space-y-2">
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                      form.paymentMethod === 'cash'
                        ? 'border-[#2B2335] bg-[#2B2335]/5'
                        : 'border-[#2B2335]/15 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash"
                      checked={form.paymentMethod === 'cash'}
                      onChange={() => handleFieldChange('paymentMethod', 'cash')}
                      className="accent-[#2B2335]"
                    />
                    <span className="text-[#2B2335]">
                      Paiement à la livraison / au retrait (espèces)
                    </span>
                  </label>
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                      form.paymentMethod === 'card'
                        ? 'border-[#2B2335] bg-[#2B2335]/5'
                        : 'border-[#2B2335]/15 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="card"
                      checked={form.paymentMethod === 'card'}
                      onChange={() => handleFieldChange('paymentMethod', 'card')}
                      className="accent-[#2B2335]"
                    />
                    <span className="inline-flex items-center gap-1.5 text-[#2B2335]">
                      <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Carte bancaire (CIB / Edahabia)
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="border-t border-[#2B2335]/10 bg-[#FAF8FC] px-6 py-4">
              <button
                type="submit"
                className="w-full rounded-xl bg-[#2B2335] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3F344D]"
              >
                Valider ma commande — {formatDa(totals.total)}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: CONFIRMATION */}
        {step === 'confirmation' && confirmedOrder && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-6">
            <div>
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#B4D58A]/35 text-[#3F6321]">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2B2335]/60">
                  Commande enregistrée
                </p>
                <h3 className="mt-1 text-2xl font-bold text-[#2B2335]">
                  {confirmedOrder.orderId}
                </h3>
                <p className="mt-1.5 text-sm text-[#2B2335]/70">
                  Merci {confirmedOrder.form.fullName}, vos smoothies sont en cours de
                  préparation.
                </p>
              </div>

              <div className="mt-6 space-y-4 rounded-2xl border border-[#2B2335]/10 bg-[#FAF8FC] p-4 text-sm text-[#2B2335]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2B2335]/55">
                    Récapitulatif
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {confirmedOrder.items.map((item) => {
                      const flavour = flavourMap.get(item.flavourId);
                      if (!flavour) return null;
                      return (
                        <li key={item.flavourId} className="flex justify-between">
                          <span>
                            {item.qty} × Fruvia {flavour.word}
                          </span>
                          <span className="font-medium">
                            {formatDa(flavour.priceDa * item.qty)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-[#2B2335]/10 pt-2 font-bold">
                    <span>Total TTC</span>
                    <span>{formatDa(confirmedOrder.total)}</span>
                  </div>
                </div>

                <div className="border-t border-[#2B2335]/10 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2B2335]/55">
                    {confirmedOrder.fulfillment === 'delivery'
                      ? 'Livraison à domicile'
                      : 'Retrait en magasin'}
                  </p>
                  {confirmedOrder.fulfillment === 'delivery' ? (
                    <p className="mt-1 text-[#2B2335]/80">
                      {confirmedOrder.form.address}, {confirmedOrder.form.city}
                      <br />
                      Tél. : {confirmedOrder.form.phone}
                      {confirmedOrder.form.instructions && (
                        <>
                          <br />
                          Note : {confirmedOrder.form.instructions}
                        </>
                      )}
                    </p>
                  ) : (
                    <p className="mt-1 text-[#2B2335]/80">
                      {STORE_INFO.address}
                      <br />
                      Créneau : {confirmedOrder.form.pickupTime}
                      <br />
                      Tél. : {confirmedOrder.form.phone}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#2B2335]/10 pt-3 text-xs text-[#2B2335]/70">
                  Paiement :{' '}
                  {confirmedOrder.form.paymentMethod === 'cash'
                    ? 'À la livraison / au retrait (espèces)'
                    : 'Carte bancaire (CIB / Edahabia) — simulé'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="mt-6 w-full rounded-xl bg-[#2B2335] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3F344D]"
            >
              Continuer mes achats
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
