import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createConfigurationSchema, vehicleRowSchema } from '../src/lib/validators.ts';

const VALID_UUID = '11111111-1111-4111-8111-111111111100';
const VALID_OPT_UUID = '22222222-2222-4222-8222-222222220101';

const VALID_SELECTIONS = {
  paint: VALID_OPT_UUID,
  finish: VALID_OPT_UUID,
  trim: VALID_OPT_UUID,
  tint: VALID_OPT_UUID,
  wheel: VALID_OPT_UUID,
  caliper: VALID_OPT_UUID,
  interior_seat: VALID_OPT_UUID,
  interior_trim: VALID_OPT_UUID,
  studio: VALID_OPT_UUID,
};

describe('Zod validators & URL hardening', () => {
  it('accepts valid HTTPS Supabase vehicle records', () => {
    const parsed = vehicleRowSchema.safeParse({
      id: VALID_UUID,
      slug: 'bmw-f31-touring',
      brand: 'BMW',
      name: 'BMW 3 Series Touring (F31)',
      year: 2019,
      base_price: '895000000',
      model_url: 'https://example.supabase.co/storage/v1/object/public/models/bmw-f31.glb',
      specs: {
        horsepower: 320,
        acceleration: '4.6 s',
        drivetrain: 'xDrive AWD',
      },
      is_active: true,
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.base_price, 895_000_000);
    }
  });

  it('rejects javascript:, data:, and non-localhost http:// model_url values', () => {
    const unsafeUrls = [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'http://evil.example.com/car.glb',
    ];
    for (const badUrl of unsafeUrls) {
      const parsed = vehicleRowSchema.safeParse({
        id: VALID_UUID,
        slug: 'bad-car',
        brand: 'Test',
        name: 'Bad Car',
        year: 2024,
        base_price: 100,
        model_url: badUrl,
        specs: { horsepower: 100, acceleration: '5.0 s', drivetrain: 'RWD' },
      });
      assert.equal(parsed.success, false, `Expected rejection for ${badUrl}`);
    }
  });

  it('accepts localhost http:// model_url during local development', () => {
    const parsed = vehicleRowSchema.safeParse({
      id: VALID_UUID,
      slug: 'local-car',
      brand: 'Test',
      name: 'Local Car',
      year: 2024,
      base_price: 100,
      model_url: 'http://localhost:3000/models/car.glb',
      specs: { horsepower: 100, acceleration: '5.0 s', drivetrain: 'RWD' },
    });
    assert.equal(parsed.success, true);
  });

  it('validates createConfigurationSchema and rejects unsafe thumbnail_url', () => {
    const ok = createConfigurationSchema.safeParse({
      vehicle_id: VALID_UUID,
      title: '  BMW Putih Spec  ',
      selected_options: VALID_SELECTIONS,
      thumbnail_url: 'https://example.supabase.co/storage/v1/object/public/thumbnails/u/1.png',
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.title, 'BMW Putih Spec');
    }

    const badThumb = createConfigurationSchema.safeParse({
      vehicle_id: VALID_UUID,
      title: 'Bad Thumb',
      selected_options: VALID_SELECTIONS,
      thumbnail_url: 'javascript:alert(1)',
    });
    assert.equal(badThumb.success, false);

    const badHttpThumb = createConfigurationSchema.safeParse({
      vehicle_id: VALID_UUID,
      title: 'HTTP Thumb',
      selected_options: VALID_SELECTIONS,
      thumbnail_url: 'http://insecure.example.com/thumb.png',
    });
    assert.equal(badHttpThumb.success, false);
  });
});
