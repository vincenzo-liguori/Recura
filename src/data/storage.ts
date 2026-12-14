export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !('storage' in navigator)) {
      return false;
    }

    const storage = navigator.storage;
    if (
      !storage ||
      typeof storage.persisted !== 'function' ||
      typeof storage.persist !== 'function'
    ) {
      return false;
    }

    const alreadyPersisted = await storage.persisted();
    if (alreadyPersisted) {
      return true;
    }

    return await storage.persist();
  } catch {
    return false;
  }
}
