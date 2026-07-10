import { describe, it, expect } from 'vitest';
import { calculateCommission } from './commission.service';

// Test seed del scaffold: confirma que el runner corre y fija el
// comportamiento de comisión (10%, 15%, redondeo). Ver coding-standards.md.
describe('calculateCommission', () => {
  it('calcula 10%', () => {
    expect(calculateCommission(1000, 0.1)).toBe(100);
  });

  it('calcula 15%', () => {
    expect(calculateCommission(1000, 0.15)).toBe(150);
  });

  it('redondea a 2 decimales', () => {
    expect(calculateCommission(999.99, 0.15)).toBe(150);
  });

  it('rechaza precio negativo', () => {
    expect(() => calculateCommission(-1, 0.1)).toThrow();
  });

  it('rechaza rate fuera de rango', () => {
    expect(() => calculateCommission(1000, 1.5)).toThrow();
  });
});
