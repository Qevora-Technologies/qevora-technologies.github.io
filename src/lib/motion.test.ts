import { describe, expect, it } from 'vitest';
import { motion } from './motion';

describe('motion tokens', () => {
  it('exposes the shared duration scale', () => {
    expect(motion.dur).toEqual({ fast: 0.4, base: 0.8, slow: 1.2 });
  });
  it('exposes the shared easings', () => {
    expect(motion.ease.out).toBe('power3.out');
    expect(motion.ease.inOut).toBe('power3.inOut');
    expect(motion.ease.expo).toBe('expo.out');
  });
});
