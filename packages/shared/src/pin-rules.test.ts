import { isWeakPin } from './pin-rules';

describe('isWeakPin', () => {
  it('rejects all-same-digit PINs', () => {
    expect(isWeakPin('0000')).toBe(true);
    expect(isWeakPin('1111')).toBe(true);
    expect(isWeakPin('9999')).toBe(true);
  });

  it('rejects ascending sequences', () => {
    expect(isWeakPin('0123')).toBe(true);
    expect(isWeakPin('1234')).toBe(true);
    expect(isWeakPin('6789')).toBe(true);
  });

  it('rejects descending sequences', () => {
    expect(isWeakPin('9876')).toBe(true);
    expect(isWeakPin('4321')).toBe(true);
  });

  it('rejects anything that is not a 4-digit numeric string', () => {
    expect(isWeakPin('123')).toBe(true);
    expect(isWeakPin('12a4')).toBe(true);
    expect(isWeakPin('')).toBe(true);
  });

  it('accepts a PIN that is neither repeated nor sequential', () => {
    expect(isWeakPin('2580')).toBe(false);
    expect(isWeakPin('1357')).toBe(false);
    expect(isWeakPin('7042')).toBe(false);
  });
});
