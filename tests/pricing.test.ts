import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  OPTION_CATEGORIES,
  calculatePriceBreakdown,
  formatCurrency,
  formatDelta,
  getDefaultSelectionsForOptions,
} from '../src/lib/pricing.ts';

const SAMPLE_VEHICLE_ID = '11111111-1111-4111-8111-111111111100';

const SAMPLE_OPTIONS = [
  {
    id: '22222222-2222-4222-8222-222222220101',
    vehicle_id: null,
    category: 'paint' as const,
    name: 'Hitam Lurik',
    code: 'hitam-lurik',
    price: 0,
    metadata: { hex: '#14171d' },
  },
  {
    id: '22222222-2222-4222-8222-222222220102',
    vehicle_id: null,
    category: 'paint' as const,
    name: 'Putih Kapur',
    code: 'putih-kapur',
    price: 14_000_000,
    metadata: { hex: '#ebe8e1' },
  },
  {
    id: '22222222-2222-4222-8222-222222220201',
    vehicle_id: null,
    category: 'finish' as const,
    name: 'Solid',
    code: 'solid',
    price: 0,
    metadata: {},
  },
  {
    id: '22222222-2222-4222-8222-222222220202',
    vehicle_id: null,
    category: 'finish' as const,
    name: 'Metallic',
    code: 'metallic',
    price: 18_000_000,
    metadata: {},
  },
  {
    id: '22222222-2222-4222-8222-222222220301',
    vehicle_id: null,
    category: 'wheel' as const,
    name: 'Strada 5-Spoke',
    code: 'five-spoke',
    price: 0,
    metadata: {},
  },
  {
    id: '22222222-2222-4222-8222-222222220302',
    vehicle_id: null,
    category: 'wheel' as const,
    name: 'Turbine Aero',
    code: 'turbine',
    price: 42_000_000,
    metadata: {},
  },
  {
    id: '22222222-2222-4222-8222-222222220501',
    vehicle_id: null,
    category: 'studio' as const,
    name: 'Malam Andesit',
    code: 'dark-studio',
    price: 0,
    metadata: { theme: 'dark' as const },
  },
  {
    id: '22222222-2222-4222-8222-222222220502',
    vehicle_id: null,
    category: 'studio' as const,
    name: 'Pagi Umbul',
    code: 'daylight-gallery',
    price: 0,
    metadata: { theme: 'light' as const },
  },
];

describe('pricing utilities', () => {
  it('picks Putih Kapur, Solid, and Malam Andesit as default showroom selections', () => {
    const defaults = getDefaultSelectionsForOptions(SAMPLE_OPTIONS, SAMPLE_VEHICLE_ID);
    assert.equal(defaults.paint, '22222222-2222-4222-8222-222222220102');
    assert.equal(defaults.finish, '22222222-2222-4222-8222-222222220201');
    assert.equal(defaults.studio, '22222222-2222-4222-8222-222222220501');
    assert.equal(defaults.wheel, '22222222-2222-4222-8222-222222220301');
  });

  it('recalculates total price strictly from vehicle base_price and selected option prices', () => {
    const breakdown = calculatePriceBreakdown(
      { base_price: 895_000_000 },
      {
        paint: '22222222-2222-4222-8222-222222220102', // +14 jt
        finish: '22222222-2222-4222-8222-222222220202', // +18 jt
        trim: '',
        tint: '',
        wheel: '22222222-2222-4222-8222-222222220302', // +42 jt
        caliper: '',
        interior_seat: '',
        interior_trim: '',
        studio: '22222222-2222-4222-8222-222222220501', // 0
      },
      SAMPLE_OPTIONS
    );

    assert.equal(breakdown.basePrice, 895_000_000);
    assert.equal(breakdown.optionsTotal, 74_000_000);
    assert.equal(breakdown.totalPrice, 969_000_000);
    assert.equal(breakdown.items.length, OPTION_CATEGORIES.length);
  });

  it('formats Indonesian Rupiah and delta labels cleanly', () => {
    const formatted = formatCurrency(895_000_000);
    assert.match(formatted, /Rp\s?895\.000\.000/);

    const positiveDelta = formatCurrency(14_000_000, true);
    assert.match(positiveDelta, /^\+Rp\s?14\.000\.000$/);

    const negativeDelta = formatCurrency(-5_000_000);
    assert.match(negativeDelta, /^-Rp\s?5\.000\.000$/);

    assert.equal(formatDelta(0), 'Termasuk');
    assert.match(formatDelta(18_000_000), /^\+Rp\s?18\.000\.000$/);
  });
});
