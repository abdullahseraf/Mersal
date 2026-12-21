import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/lib/password';
import { normalizePhone } from '../src/lib/phone';
import { lettersOnlyName } from '../src/lib/validation';
import { canTransition, isTerminal } from '../src/services/orderStateMachine';

describe('unit: phone normalization', () => {
  it('normalizes valid Syrian numbers to +9639XXXXXXXX', () => {
    expect(normalizePhone('0944123456')).toBe('+963944123456');
    expect(normalizePhone('944123456')).toBe('+963944123456');
    expect(normalizePhone('+963 0944 123 456')).toBe('+963944123456');
    expect(normalizePhone('00963944123456')).toBe('+963944123456');
  });

  it('rejects non-Syrian or invalid numbers', () => {
    expect(normalizePhone('+201001234567')).toBeNull();
    expect(normalizePhone('0944123')).toBeNull();
    expect(normalizePhone('0112233445')).toBeNull();
  });
});

describe('unit: password hashing', () => {
  it('verifies matching password and rejects wrong password', () => {
    const hash = hashPassword('correct-horse-battery');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('correct-horse-battery', hash)).toBe(true);
    expect(verifyPassword('wrong-password', hash)).toBe(false);
  });
});

describe('unit: order state machine', () => {
  it('enforces valid order transitions', () => {
    expect(canTransition('searching', 'accepted')).toBe(true);
    expect(canTransition('searching', 'cancelled')).toBe(true);
    expect(canTransition('searching', 'delivered')).toBe(false);
    expect(canTransition('accepted', 'picked_up')).toBe(true);
    expect(canTransition('accepted', 'in_transit')).toBe(false);
    expect(canTransition('in_transit', 'delivered')).toBe(true);
    expect(isTerminal('delivered')).toBe(true);
    expect(isTerminal('cancelled')).toBe(true);
    expect(isTerminal('failed')).toBe(true);
    expect(isTerminal('in_transit')).toBe(false);
  });
});

describe('unit: letters-only name', () => {
  it.each(['أحمد علي', 'مُحَمَّد', 'Ahmad Ali'])('accepts %s', (name) => {
    expect(lettersOnlyName.safeParse(name).success).toBe(true);
  });

  it.each(['أحمد ١٢٣', 'Ahmad1', 'أحمد ،', 'أحمد ؟', 'أحمد ٪', 'أحمد_علي', 'علي-أحمد'])(
    'rejects %s',
    (name) => {
      expect(lettersOnlyName.safeParse(name).success).toBe(false);
    }
  );
});
