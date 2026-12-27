import { calculatePluckingPay } from './pay-rules';

describe('calculatePluckingPay', () => {
  it('pays nothing at or below the free kg threshold', () => {
    expect(
      calculatePluckingPay({ kgTenths: 100, freeKgTenths: 160, ratePerKg: 13 }),
    ).toBe(0);
    expect(
      calculatePluckingPay({ kgTenths: 160, freeKgTenths: 160, ratePerKg: 13 }),
    ).toBe(0);
  });

  it('pays the rate per kg above the free threshold for a solo salaried worker (16kg free)', () => {
    // 20kg picked, 16kg free, 13 KES/kg -> 4kg excess -> 52 KES
    expect(
      calculatePluckingPay({ kgTenths: 200, freeKgTenths: 160, ratePerKg: 13 }),
    ).toBe(52);
  });

  it('pays the rate per kg above the free threshold for a couple (32kg free)', () => {
    // 42kg picked, 32kg free, 13 KES/kg -> 10kg excess -> 130 KES
    expect(
      calculatePluckingPay({ kgTenths: 420, freeKgTenths: 320, ratePerKg: 13 }),
    ).toBe(130);
  });

  it('pays the full amount for a day worker (no free kg)', () => {
    // 15.5kg picked, 0kg free, 13 KES/kg -> 201.5 KES -> rounds to 202
    expect(
      calculatePluckingPay({ kgTenths: 155, freeKgTenths: 0, ratePerKg: 13 }),
    ).toBe(202);
  });

  it('rounds to the nearest whole shilling', () => {
    // 18.5kg picked, 16kg free, 13 KES/kg -> 2.5kg excess -> 32.5 KES -> 33
    expect(
      calculatePluckingPay({ kgTenths: 185, freeKgTenths: 160, ratePerKg: 13 }),
    ).toBe(33);
  });
});
