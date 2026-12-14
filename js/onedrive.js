/**
 * Conector de sincronización automática con archivo JSON en carpeta local de OneDrive
 * mediante File System Access API (Edge / Chrome en contexto HTTPS o localhost)
 * + persistencia del FileSystemFileHandle en IndexedDB.
 */
(function (global) {
  'use strict';

  const IDB_NAME = 'quirama_onedrive_sync_db_v1';
  const IDB_STORE = 'handles';
  const HANDLE_KEY = 'primary_onedrive_file';

  function isSupported() {
    if (!global.isSecureContext) {
      return {
        supported: false,
        reason: 'insecure_context',
        message: 'La escritura automática en OneDrive requiere abrir la aplicación desde HTTPS (GitHub Pages) o localhost, no directamente como archivo local (file://).'
      };
    }
    if (typeof global.showOpenFilePicker !== 'function' || typeof global.showSaveFilePicker !== 'function') {
      return {
        supported: false,
        reason: 'unsupported_browser',
        message: 'Este navegador no soporta File System Access API. Utilice Microsoft Edge o Google Chrome actualizado.'
      };
    }
    return { supported: true, reason: '', message: '' };
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB no disponible'));
        return;
      }
      const req = global.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveHandle(handle) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, HANDLE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function getSavedHandle() {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(HANDLE_KEY);
        req.onsuccess = () => { db.close(); resolve(req.result || null); };
        req.onerror = () => { db.close(); reject(tx.error); };
      });
    } catch (_) {
      return null;
    }
  }

  async function clearHandle() {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(HANDLE_KEY);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      });
    } catch (_) {
      return null;
    }
  }

  async function queryPermission(handle, mode = 'readwrite') {
    if (!handle || typeof handle.queryPermission !== 'function') return 'denied';
    return handle.queryPermission({ mode });
  }

  async function ensurePermission(handle, mode = 'readwrite') {
    if (!handle) return false;
    let perm = await queryPermission(handle, mode);
    if (perm === 'granted') return true;
    if (typeof handle.requestPermission === 'function') {
      perm = await handle.requestPermission({ mode });
      return perm === 'granted';
    }
    return false;
  }

  async function pickExistingFile() {
    const [handle] = await global.showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: 'Archivo JSON de Libro de Eventos Quirama',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });
    return handle;
  }

  async function pickNewFile() {
    return global.showSaveFilePicker({
      suggestedName: 'Datos-Libro-Eventos-2027-Quirama.json',
      types: [
        {
          description: 'Archivo JSON de Libro de Eventos Quirama',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });
  }

  async function readFilePayload(handle) {
    const file = await handle.getFile();
    const text = await file.text();
    const trimmed = text.trim();
    if (!trimmed) {
      return { empty: true, payload: null, lastModified: file.lastModified, fileName: file.name };
    }
    const parsed = JSON.parse(trimmed);
    const check = global.QuiramaStorage.validateImportedPayload(parsed);
    if (!check.valid) {
      throw new Error(check.error);
    }
    return {
      empty: false,
      payload: parsed,
      lastModified: file.lastModified,
      fileName: file.name
    };
  }

  /**
   * Fusión inteligente por ID + updatedAt para minimizar pérdida de cambios
   * si dos coordinadores editan distintos salones en OneDrive casi al mismo tiempo.
   */
  function mergeReservations(localReservations, remoteReservations, deletedIdsMap = {}) {
    const mergedMap = new Map();

    for (const r of remoteReservations || []) {
      if (deletedIdsMap[r.id]) continue;
      mergedMap.set(r.id, r);
    }

    for (const r of localReservations || []) {
      if (deletedIdsMap[r.id]) continue;
      const existing = mergedMap.get(r.id);
      if (!existing) {
        mergedMap.set(r.id, r);
      } else {
        const localTime = Date.parse(r.updatedAt || r.createdAt || '') || 0;
        const remoteTime = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
        if (localTime >= remoteTime) {
          mergedMap.set(r.id, r);
        }
      }
    }

    return Array.from(mergedMap.values());
  }

  async function writePayload(handle, payload) {
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(payload, null, 2));
    await writable.close();
    const updatedFile = await handle.getFile();
    return {
      lastModified: updatedFile.lastModified,
      fileName: updatedFile.name
    };
  }

  global.QuiramaOneDrive = {
    isSupported,
    saveHandle,
    getSavedHandle,
    clearHandle,
    queryPermission,
    ensurePermission,
    pickExistingFile,
    pickNewFile,
    readFilePayload,
    mergeReservations,
    writePayload
  };
})(window);
