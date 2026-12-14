import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestPersistentStorage } from './storage';

const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

function setMockNavigator(value: unknown): void {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value,
  });
}

afterEach(() => {
  if (originalNavigator) {
    Object.defineProperty(globalThis, 'navigator', originalNavigator);
  } else {
    Reflect.deleteProperty(globalThis, 'navigator');
  }
});

describe('requestPersistentStorage', () => {
  it('returns false when navigator.storage is not available', async () => {
    setMockNavigator({});
    expect(await requestPersistentStorage()).toBe(false);
  });

  it('returns true without calling persist when already persisted', async () => {
    const persisted = vi.fn().mockResolvedValue(true);
    const persist = vi.fn().mockResolvedValue(true);
    setMockNavigator({ storage: { persisted, persist } });

    expect(await requestPersistentStorage()).toBe(true);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).not.toHaveBeenCalled();
  });

  it('calls persist when not already persisted and returns its result', async () => {
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(true);
    setMockNavigator({ storage: { persisted, persist } });

    expect(await requestPersistentStorage()).toBe(true);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('returns false without throwing when storage API rejects', async () => {
    const persisted = vi.fn().mockRejectedValue(new Error('Not allowed'));
    const persist = vi.fn();
    setMockNavigator({ storage: { persisted, persist } });

    expect(await requestPersistentStorage()).toBe(false);
    expect(persist).not.toHaveBeenCalled();
  });
});
