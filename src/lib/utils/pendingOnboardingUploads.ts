const DB_NAME = "sevamitra_onboarding_uploads";
const STORE_NAME = "pending_files";
const DB_VERSION = 1;

export type PendingOnboardingFiles = {
  userId: string;
  shopPhotos: File[];
  proofFile: File | null;
  createdAt: number;
};

function openUploadDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "userId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB error"));
  });
}

export async function savePendingOnboardingFiles(
  record: PendingOnboardingFiles
): Promise<void> {
  try {
    const db = await openUploadDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Write failed"));
    });
    db.close();
  } catch {
    // Ignore cleanly if browser storage is restricted
  }
}

export async function readPendingOnboardingFiles(
  userId: string
): Promise<PendingOnboardingFiles | null> {
  try {
    const db = await openUploadDb();
    const record = await new Promise<PendingOnboardingFiles | null>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(userId);
        req.onsuccess = () =>
          resolve((req.result as PendingOnboardingFiles | undefined) ?? null);
        req.onerror = () => reject(req.error ?? new Error("Read failed"));
      }
    );
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function clearPendingOnboardingFiles(userId: string): Promise<void> {
  try {
    const db = await openUploadDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(userId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Delete failed"));
    });
    db.close();
  } catch {
    // Ignore cleanly
  }
}
