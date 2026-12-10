/**
 * Capa de persistencia híbrida (LocalStorage + Firebase Cloud Firestore).
 * Sincroniza los 11 salones oficiales y las reservas en la nube sin bucles de recarga.
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    RESERVATIONS: 'quirama_libro_2027_reservations_v2',
    SALONS: 'quirama_libro_2027_salons_v2',
    ACTIVE_USER: 'quirama_libro_2027_active_user_v2',
    LAST_SYNC: 'quirama_libro_2027_last_sync_v2'
  };

  const DEFAULT_USER = 'Coordinación Eventos Quirama';

  // --- Configuración de Firebase (Libro de Evento QUIRAMA 2027) ---
  const firebaseConfig = {
    apiKey: "AIzaSyBPMYzkW1PsOhVMt4oAmXRe33YVXxHkfYQ",
    authDomain: "libro-de-evento-quirama-2027.firebaseapp.com",
    projectId: "libro-de-evento-quirama-2027",
    storageBucket: "libro-de-evento-quirama-2027.firebasestorage.app",
    messagingSenderId: "248344240114",
    appId: "1:248344240114:web:a0f86a37a4990367e4556b",
    measurementId: "G-6FFPKE2RZX"
  };

  let db = null;
  let docRef = null;

  if (global.firebase && typeof global.firebase.initializeApp === 'function') {
    try {
      if (!global.firebase.apps.length) {
        global.firebase.initializeApp(firebaseConfig);
      }
      db = global.firebase.firestore();
      docRef = db.collection('libro_eventos_2027').doc('estado_actual');
      iniciarSincronizacionNube();
    } catch (err) {
      console.error('Error inicializando Firebase:', err);
    }
  }

  function iniciarSincronizacionNube() {
    if (!docRef) return;

    docRef.onSnapshot(
      (doc) => {
        if (!doc.exists) {
          const salons = loadSalons();
          const reservations = loadReservations();
          guardarEnNube({ salons, reservations });
          return;
        }

        const remote = doc.data();
        const remoteUpdatedAt = remote.updatedAt || '';
        const localUpdatedAt = localStorage.getItem(STORAGE_KEYS.LAST_SYNC) || '';

        // Si ya tenemos esta misma versión, detenemos el proceso para evitar recargas
        if (remoteUpdatedAt && remoteUpdatedAt === localUpdatedAt) {
          return;
        }

        if (Array.isArray(remote.salons) && remote.salons.length > 0) {
          localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(remote.salons));
        }

        if (Array.isArray(remote.reservations)) {
          localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(remote.reservations));
        }

        if (remoteUpdatedAt) {
          localStorage.setItem(STORAGE_KEYS.LAST_SYNC, remoteUpdatedAt);
        }

        global.location.reload();
      },
      (err) => {
        console.warn('Error escuchando cambios en Firestore:', err);
      }
    );
  }

  function guardarEnNube(parcial) {
    if (!docRef) return;
    const now = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
    docRef
      .set(
        {
          ...parcial,
          updatedAt: now
        },
        { merge: true }
      )
      .catch((err) => console.error('Error guardando en Firestore:', err));
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadSalons() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SALONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.sort((a, b) => (a.order || 999) - (b.order || 999));
        }
      }
    } catch (err) {
      console.warn('Error leyendo salones de LocalStorage:', err);
    }
    const defaults = clone(global.QuiramaData.DEFAULT_SALONS);
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(defaults));
    return defaults;
  }

  function saveSalons(salons) {
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
    guardarEnNube({ salons });
  }

  function loadReservations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RESERVATIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          let changed = false;
          const migrated = parsed.map((r) => {
            if (r.gestor === 'Laura Cristina Vélez') {
              changed = true;
              return { ...r, gestor: 'Diego Franco' };
            }
            if (r.gestor === 'Andrés Felipe Palacio') {
              changed = true;
              return { ...r, gestor: 'Nini Joha Diaz' };
            }
            return r;
          });
          if (changed) saveReservations(migrated);
          return migrated;
        }
      }
    } catch (err) {
      console.warn('Error leyendo reservas de LocalStorage:', err);
    }
    const seed = global.QuiramaData.createSeedReservations();
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(seed));
    return seed;
  }

  function saveReservations(reservations) {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
    guardarEnNube({ reservations });
  }

  function loadActiveUser() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER);
      if (saved && saved.trim()) return saved.trim();
    } catch (_) {
      // ignorar
    }
    return DEFAULT_USER;
  }

  function saveActiveUser(name) {
    const clean = (name || '').trim() || DEFAULT_USER;
    localStorage.setItem(STORAGE_KEYS.ACTIVE_USER, clean);
    return clean;
  }

  function buildBackupPayload(salons, reservations, activeUser) {
    return {
      app: 'Libro Digital de Eventos 2027 – Comfenalco Antioquia | Recinto Quirama',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      exportedBy: activeUser,
      salons,
      reservations
    };
  }

  function validateImportedPayload(payload) {
    if (!payload || typeof payload !== 'object') {
      return { valid: false, error: 'El archivo JSON no tiene un formato válido.' };
    }
    if (!Array.isArray(payload.reservations)) {
      return { valid: false, error: 'El respaldo JSON no contiene el arreglo "reservations".' };
    }
    if (payload.salons && !Array.isArray(payload.salons)) {
      return { valid: false, error: 'El arreglo "salons" del respaldo JSON es inválido.' };
    }

    for (const r of payload.reservations) {
      if (!r || !r.id || !r.date || !r.salonId) {
        return { valid: false, error: 'Una o más reservas del respaldo carecen de id, date o salonId.' };
      }
      if (r.date < '2027-01-01' || r.date > '2027-12-31') {
        return { valid: false, error: `La reserva ${r.id} tiene una fecha fuera del año 2027 (${r.date}).` };
      }
    }

    return { valid: true };
  }

  function resetToSeedData() {
    const salons = clone(global.QuiramaData.DEFAULT_SALONS);
    const reservations = global.QuiramaData.createSeedReservations();
    saveSalons(salons);
    saveReservations(reservations);
    return { salons, reservations };
  }

  global.QuiramaStorage = {
    STORAGE_KEYS,
    DEFAULT_USER,
    loadSalons,
    saveSalons,
    loadReservations,
    saveReservations,
    loadActiveUser,
    saveActiveUser,
    buildBackupPayload,
    validateImportedPayload,
    resetToSeedData
  };
})(window);
