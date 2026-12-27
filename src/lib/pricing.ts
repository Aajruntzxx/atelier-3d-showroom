import type {
  OptionCategory,
  SelectedOptionsMap,
  Vehicle,
  VehicleOption,
} from '@/types/configurator';

export interface PriceLineItem {
  category: OptionCategory;
  label: string;
  optionName: string;
  amount: number;
}

export interface PriceBreakdown {
  basePrice: number;
  optionsTotal: number;
  totalPrice: number;
  items: PriceLineItem[];
}

export const OPTION_CATEGORIES: OptionCategory[] = [
  'paint',
  'finish',
  'trim',
  'tint',
  'wheel',
  'caliper',
  'interior_seat',
  'interior_trim',
  'studio',
];

const CATEGORY_LABELS: Record<OptionCategory, string> = {
  paint: 'Cat Bodi',
  finish: 'Finishing',
  trim: 'Chrome Delete',
  tint: 'Kaca Film',
  wheel: 'Velg',
  caliper: 'Kaliper Rem',
  interior_seat: 'Jok Interior',
  interior_trim: 'Trim Dasbor',
  studio: 'Suasana Studio',
};

export function getDefaultSelectionsForOptions(
  options: VehicleOption[],
  vehicleId?: string
): SelectedOptionsMap {
  const pick = (category: OptionCategory, preferredCodes?: string[]): string => {
    const applicable = options.filter(
      (opt) => opt.category === category && (opt.vehicle_id === null || opt.vehicle_id === vehicleId)
    );
    if (preferredCodes?.length) {
      for (const code of preferredCodes) {
        const match = applicable.find((opt) => opt.code === code);
        if (match) return match.id;
      }
    }
    const included = applicable.find((opt) => opt.price === 0);
    return included?.id ?? applicable[0]?.id ?? '';
  };

  return {
    paint: pick('paint', ['putih-kapur']),
    finish: pick('finish', ['solid']),
    trim: pick('trim'),
    tint: pick('tint'),
    wheel: pick('wheel'),
    caliper: pick('caliper'),
    interior_seat: pick('interior_seat'),
    interior_trim: pick('interior_trim'),
    studio: pick('studio', ['dark-studio']),
  };
}

export function calculatePriceBreakdown(
  vehicle: Pick<Vehicle, 'base_price'>,
  selectedOptions: SelectedOptionsMap,
  allOptions: VehicleOption[]
): PriceBreakdown {
  const optionById = new Map(allOptions.map((opt) => [opt.id, opt]));

  let optionsTotal = 0;
  const items: PriceLineItem[] = [];

  for (const category of OPTION_CATEGORIES) {
    const optionId = selectedOptions[category];
    const option = optionById.get(optionId);
    const amount = option ? Number(option.price) || 0 : 0;
    optionsTotal += amount;
    items.push({
      category,
      label: CATEGORY_LABELS[category],
      optionName: option?.name ?? 'Standar',
      amount,
    });
  }

  const basePrice = Number(vehicle.base_price) || 0;

  return {
    basePrice,
    optionsTotal,
    totalPrice: basePrice + optionsTotal,
    items,
  };
}

export function formatCurrency(amount: number, showSign = false): string {
  const numeric = Number(amount) || 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.abs(numeric));

  if (numeric < 0) return `-${formatted}`;
  if (showSign && numeric > 0) return `+${formatted}`;
  return formatted;
}

export function formatDelta(amount: number): string {
  const numeric = Number(amount) || 0;
  if (numeric === 0) return 'Termasuk';
  return formatCurrency(numeric, true);
}
