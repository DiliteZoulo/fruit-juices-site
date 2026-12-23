import { Clock, ExternalLink, MapPin, Phone, Truck, X } from 'lucide-react';
import { STORE_INFO, type FlavourSpec } from '../data/flavours';

interface StoreDrawerProps {
  isOpen: boolean;
  currentFlavour: FlavourSpec;
  onClose: () => void;
  onOrderCurrentFlavour: () => void;
}

export function StoreDrawer({
  isOpen,
  currentFlavour,
  onClose,
  onOrderCurrentFlavour,
}: StoreDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fruvia-drawer-root"
      role="dialog"
      aria-modal="true"
      aria-label="Boutique Fruvia"
    >
      <div
        className="fruvia-drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fruvia-drawer">
        <div className="flex items-center justify-between border-b border-[#2B2335]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-[#2B2335]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#2B2335]">
              {STORE_INFO.name}
            </h2>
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

        <div className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
          <div className="space-y-3 rounded-2xl border border-[#2B2335]/10 bg-[#FAF8FC] p-4 text-sm text-[#2B2335]">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2B2335]/75" aria-hidden="true" />
              <div>
                <p className="font-semibold">{STORE_INFO.name}</p>
                <p className="text-[#2B2335]/75">{STORE_INFO.address}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 shrink-0 text-[#2B2335]/75" aria-hidden="true" />
              <p className="text-[#2B2335]/80">{STORE_INFO.hours}</p>
            </div>

            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-[#2B2335]/75" aria-hidden="true" />
              <p className="text-[#2B2335]/80">{STORE_INFO.phone}</p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#B4D58A]/25 px-3.5 py-3 text-xs font-medium text-[#2B2335]">
            <Truck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{STORE_INFO.deliveryNote}</p>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-[#2B2335]/12 bg-[#FAF8FC]">
            <iframe
              title="Carte Boutique Fruvia Tizi Ouzou"
              src={STORE_INFO.osmEmbedUrl}
              className="h-64 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <a
              href={STORE_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B2335]/20 bg-white px-5 py-3 text-sm font-semibold text-[#2B2335] transition hover:bg-[#2B2335]/5"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Ouvrir dans Google Maps
            </a>
            <button
              type="button"
              onClick={onOrderCurrentFlavour}
              className="w-full rounded-xl bg-[#2B2335] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3F344D]"
            >
              Commander maintenant ({currentFlavour.word})
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
