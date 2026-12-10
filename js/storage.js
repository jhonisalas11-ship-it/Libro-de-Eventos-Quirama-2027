/**
 * Capa de persistencia local (LocalStorage) preparada para futura conexión a BD/API.
 * Gestiona los 11 salones oficiales con aforos por acomodación, reservas de 23 campos,
 * usuario activo y copias de seguridad JSON.
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    RESERVATIONS: 'quirama_libro_2027_reservations_v2',
    SALONS: 'quirama_libro_2027_salons_v2',
    ACTIVE_USER: 'quirama_libro_2027_active_user_v2'
  };

  const DEFAULT_USER = 'Coordinación Eventos Quirama';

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
    saveSalons(defaults);
    return defaults;
  }

  function saveSalons(salons) {
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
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
    saveReservations(seed);
    return seed;
  }

  function saveReservations(reservations) {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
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
