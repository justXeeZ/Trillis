import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

// Node 26 exposes globalThis.localStorage/sessionStorage getters that return undefined without
// --localstorage-file and override jsdom's Storage in Vitest. Provide a Storage.prototype-backed
// polyfill only when jsdom's window.localStorage or window.sessionStorage is missing.
if (typeof window !== 'undefined' && typeof Storage !== 'undefined' && !window.localStorage) {
  const storageMaps = new WeakMap<object, Map<string, string>>();
  const getMap = (instance: object): Map<string, string> => {
    let map = storageMaps.get(instance);
    if (!map) {
      map = new Map<string, string>();
      storageMaps.set(instance, map);
    }
    return map;
  };

  Object.defineProperties(Storage.prototype, {
    length: {
      configurable: true,
      get(this: object) {
        return getMap(this).size;
      },
    },
    clear: {
      configurable: true,
      writable: true,
      value(this: object) {
        getMap(this).clear();
      },
    },
    getItem: {
      configurable: true,
      writable: true,
      value(this: object, key: string) {
        const value = getMap(this).get(String(key));
        return value === undefined ? null : value;
      },
    },
    key: {
      configurable: true,
      writable: true,
      value(this: object, index: number) {
        return Array.from(getMap(this).keys())[index] ?? null;
      },
    },
    removeItem: {
      configurable: true,
      writable: true,
      value(this: object, key: string) {
        getMap(this).delete(String(key));
      },
    },
    setItem: {
      configurable: true,
      writable: true,
      value(this: object, key: string, value: string) {
        getMap(this).set(String(key), String(value));
      },
    },
  });

  const localStoragePolyfill = Object.create(Storage.prototype) as Storage;
  const sessionStoragePolyfill = Object.create(Storage.prototype) as Storage;

  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'localStorage', {
      configurable: true,
      writable: true,
      value: localStoragePolyfill,
    });
    Object.defineProperty(target, 'sessionStorage', {
      configurable: true,
      writable: true,
      value: sessionStoragePolyfill,
    });
  }

  const NativeStorageEvent = window.StorageEvent;
  if (typeof NativeStorageEvent === 'function') {
    class PatchedStorageEvent extends NativeStorageEvent {
      constructor(type: string, eventInitDict?: StorageEventInit) {
        if (
          eventInitDict &&
          (eventInitDict.storageArea === localStoragePolyfill ||
            eventInitDict.storageArea === sessionStoragePolyfill)
        ) {
          const { storageArea, ...rest } = eventInitDict;
          super(type, rest);
          Object.defineProperty(this, 'storageArea', { configurable: true, value: storageArea });
        } else {
          super(type, eventInitDict);
        }
      }
    }
    window.StorageEvent = PatchedStorageEvent;
    globalThis.StorageEvent = PatchedStorageEvent;
  }
}

// jsdom's Blob lacks .arrayBuffer(); polyfill via FileReader for @zip.js/zip.js BlobReader/TextReader in tests
if (typeof Blob !== 'undefined' && typeof Blob.prototype.arrayBuffer !== 'function') {
  Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob as ArrayBuffer'));
      reader.readAsArrayBuffer(this);
    });
  };
}

// Node's global Response.prototype.blob() returns a Node Blob rather than jsdom's Blob.
// When @zip.js/zip.js wraps it via `new Blob([blob], { type })`, jsdom stringifies foreign Blobs
// to "[object Blob]". Convert foreign Response blobs into the active jsdom Blob realm when needed.
if (
  typeof Response !== 'undefined' &&
  typeof Response.prototype.blob === 'function'
) {
  const responseProto = Response.prototype as Response & {
    __trillisJsdomBlobPatched?: boolean;
  };
  if (!responseProto.__trillisJsdomBlobPatched) {
    const nativeResponseBlob = Response.prototype.blob;
    Response.prototype.blob = async function blob(this: Response): Promise<Blob> {
      const result = await nativeResponseBlob.call(this);
      const blobLike: {
        arrayBuffer: () => Promise<ArrayBuffer>;
        type: string;
      } = result;
      if (typeof Blob !== 'undefined' && !(result instanceof Blob)) {
        const buffer = await blobLike.arrayBuffer();
        return new Blob([buffer], { type: blobLike.type });
      }
      return result;
    };
    responseProto.__trillisJsdomBlobPatched = true;
  }
}

// jsdom omits URL.createObjectURL/revokeObjectURL; define stubs when missing so vi.spyOn works
if (typeof URL !== 'undefined' && typeof URL.createObjectURL !== 'function') {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: () => 'blob:mock-url',
  });
}
if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL !== 'function') {
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: () => undefined,
  });
}
