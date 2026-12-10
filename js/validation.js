/**
 * Motor estricto de validación de reservas (23 campos obligatorios),
 * validación inteligente de aforo por salón + acomodación y control anti-overbooking.
 */
(function (global) {
  'use strict';

  const {
    ALL_FIELDS,
    EVENT_TYPES,
    YES_NO_OPTIONS,
    GESTORES_LIST,
    DEPOSIT_STATUS_OPTIONS,
    getSalonAllowedAccommodations,
    getSalonMaxCapacity
  } = global.QuiramaData;

  function isNumericOnly(str) {
    return /^\d+$/.test(str);
  }

  function isPositiveInteger(str) {
    return /^[1-9]\d*$/.test(str);
  }

  function isValidDepositValue(raw) {
    const val = String(raw || '').trim();
    if (!val) return false;

    for (const status of DEPOSIT_STATUS_OPTIONS) {
      if (val === status) return true;
      if (val.startsWith(status + ' (')) {
        const inner = val.slice(status.length + 2, -1).replace(/[$.\s,]/g, '');
        if (val.endsWith(')') && /^\d+$/.test(inner)) return true;
      }
    }

    const numericClean = val.replace(/[$\s.,]/g, '');
    if (/^\d+$/.test(numericClean) && numericClean.length > 0) {
      return true;
    }

    return false;
  }

  function buildCapacitySuggestion(pax, selectedSalon, selectedAccom, salons) {
    const allowedInSameSalon = getSalonAllowedAccommodations(selectedSalon)
      .filter((acc) => acc !== selectedAccom && getSalonMaxCapacity(selectedSalon, acc) >= pax)
      .map((acc) => `${acc} (máx. ${getSalonMaxCapacity(selectedSalon, acc)} pax)`);

    const altSalons = salons
      .filter((s) => s.active !== false && s.id !== selectedSalon.id && getSalonMaxCapacity(s, selectedAccom) >= pax)
      .map((s) => `${s.name} (máx. ${getSalonMaxCapacity(s, selectedAccom)} pax en ${selectedAccom})`);

    const hints = [];
    if (allowedInSameSalon.length > 0) {
      hints.push(`en ${selectedSalon.name} cambie a: ${allowedInSameSalon.join(' o ')}`);
    }
    if (altSalons.length > 0) {
      hints.push(`o seleccione otro salón: ${altSalons.slice(0, 3).join(', ')}`);
    }
    if (hints.length === 0) {
      hints.push('reduzca la cantidad de PAX o ajuste el aforo del salón en Configuración');
    }
    return `Sugerencia: ${hints.join('; ')}.`;
  }

  /**
   * Valida un formulario completo de reserva (fecha, salón y 23 campos obligatorios).
   */
  function validateReservation(formData, salons, reservations, editingId) {
    const errors = {};
    const pendingLabels = [];
    let conflict = null;
    let capacityError = null;

    const addError = (key, label, message) => {
      errors[key] = message;
      pendingLabels.push({ key, label, message });
    };

    // 1. Validar fecha 2027
    const dateVal = String(formData.date || '').trim();
    if (!dateVal || !/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      addError('date', 'FECHA DEL EVENTO', 'Seleccione una fecha válida.');
    } else if (dateVal < '2027-01-01' || dateVal > '2027-12-31') {
      addError('date', 'FECHA DEL EVENTO', 'La fecha debe estar dentro del año 2027 (01/01/2027 - 31/12/2027).');
    }

    // 2. Validar salón
    const salonId = String(formData.salonId || '').trim();
    const selectedSalon = salons.find((s) => s.id === salonId);
    if (!selectedSalon) {
      addError('salonId', 'SALÓN', 'Seleccione un salón válido de Recinto Quirama.');
    }

    // 3. Control de cruces (anti-overbooking)
    if (dateVal && selectedSalon) {
      const existing = reservations.find(
        (r) => r.date === dateVal && r.salonId === salonId && r.id !== editingId
      );
      if (existing) {
        conflict = existing;
        addError(
          'salonId',
          'CRUCE DE RESERVA (ANTI-OVERBOOKING)',
          `El salón ${selectedSalon.name} ya tiene un evento confirmado el ${dateVal} (${existing.empresa} - Zeus: ${existing.reservaZeus}).`
        );
      }
    }

    // 4. Validar los 23 campos obligatorios
    const acomodacionVal = String(formData.acomodacion || '').trim();

    for (const field of ALL_FIELDS) {
      const rawVal = formData[field.key];
      const val = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();

      if (!val) {
        if (field.required === false) {
          continue;
        }
        if (field.type === 'yes-no') {
          addError(field.key, field.label, 'Seleccione SÍ o NO');
        } else if (field.type === 'select' || field.type === 'accommodation') {
          addError(field.key, field.label, 'Seleccione una opción');
        } else if (field.key === 'observaciones') {
          addError(field.key, field.label, 'Campo obligatorio (si no hay notas, escriba "SIN OBSERVACIONES")');
        } else {
          addError(field.key, field.label, 'Campo obligatorio');
        }
        continue;
      }

      switch (field.key) {
        case 'nitCc':
          if (/\s/.test(val)) {
            addError(field.key, field.label, 'No debe contener espacios vacíos');
          } else if (!isNumericOnly(val)) {
            addError(field.key, field.label, 'Ingrese solo dígitos numéricos sin espacios');
          }
          break;

        case 'tel':
          if (!isNumericOnly(val) || val.length < 7 || val.length > 10) {
            addError(field.key, field.label, 'Ingrese un teléfono válido de 7 a 10 dígitos numéricos');
          }
          break;

        case 'telEjecutivo':
          if (!isNumericOnly(val) || val.length !== 10) {
            addError(field.key, field.label, 'Ingrese un teléfono válido de 10 dígitos exactos');
          }
          break;

        case 'herculesTicket':
          if (!isNumericOnly(val)) {
            addError(field.key, field.label, 'Ingrese solo dígitos numéricos');
          }
          break;

        case 'acomodacion':
          if (selectedSalon) {
            const allowed = getSalonAllowedAccommodations(selectedSalon);
            if (!allowed.includes(val)) {
              addError(
                field.key,
                field.label,
                `Acomodación no disponible para ${selectedSalon.name}. Permitidas: ${allowed.join(', ') || 'Configure aforo en Ajustes'}.`
              );
            }
          }
          break;

        case 'cantidadPax':
          if (!isPositiveInteger(val)) {
            addError(field.key, field.label, 'Debe ser un número entero mayor a 0');
          } else if (selectedSalon && acomodacionVal) {
            const allowed = getSalonAllowedAccommodations(selectedSalon);
            if (allowed.includes(acomodacionVal)) {
              const maxCap = getSalonMaxCapacity(selectedSalon, acomodacionVal);
              const paxNum = Number(val);
              if (paxNum > maxCap) {
                const suggestion = buildCapacitySuggestion(paxNum, selectedSalon, acomodacionVal, salons);
                capacityError = `${paxNum} PAX supera el aforo máximo de ${selectedSalon.name} en ${acomodacionVal} (${maxCap} PAX). ${suggestion}`;
                addError(field.key, field.label, capacityError);
              }
            }
          }
          break;

        case 'gestor':
          if (!GESTORES_LIST.includes(val)) {
            addError(field.key, field.label, 'Seleccione un gestor válido (Diego Franco o Nini Joha Diaz)');
          }
          break;

        case 'tipoEvento':
          if (!EVENT_TYPES.includes(val)) {
            addError(field.key, field.label, 'Seleccione un tipo de evento válido');
          }
          break;

        case 'deposito':
          if (!isValidDepositValue(val)) {
            addError(field.key, field.label, 'Ingrese un monto numérico válido o seleccione un estado del depósito');
          }
          break;

        default:
          if (field.type === 'yes-no' && !YES_NO_OPTIONS.includes(val)) {
            addError(field.key, field.label, 'Seleccione SÍ o NO');
          }
          break;
      }
    }

    return {
      valid: pendingLabels.length === 0,
      errors,
      pendingLabels,
      conflict,
      capacityError
    };
  }

  global.QuiramaValidation = {
    validateReservation,
    isValidDepositValue,
    buildCapacitySuggestion
  };
})(window);
