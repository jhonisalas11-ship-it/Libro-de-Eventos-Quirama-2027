/**
 * Datos base, catálogo oficial de 11 salones con aforos por acomodación,
 * definición exacta de los 23 campos obligatorios, calendario 2027 (Semanas 1-53)
 * y reservas de ejemplo para Recinto Quirama.
 */
(function (global) {
  'use strict';

  const MONTHS_ES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];

  const MONTHS_SHORT_ES = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
  ];

  const WEEKDAYS_ES = [
    'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'
  ];

  const ACCOMMODATION_TYPES = [
    'Tipo Teatro',
    'Tipo Aula',
    'Tipo U',
    'Montaje Especial'
  ];

  const EVENT_TYPES = [
    'EMPRESARIAL',
    'SOCIAL',
    'INSTITUCIONAL',
    'ACADÉMICO',
    'MIXTO'
  ];

  const YES_NO_OPTIONS = ['SÍ', 'NO'];

  const GESTORES_LIST = [
    'Diego Franco',
    'Nini Joha Diaz'
  ];

  const DEPOSIT_STATUS_OPTIONS = [
    'PAGADO 100%',
    'ABONO 50%',
    'ABONO PARCIAL',
    'PENDIENTE',
    'EXENTO / CONVENIO'
  ];

  /**
   * Catálogo oficial de los 11 salones del Recinto Quirama en orden exacto.
   * null en capacities[tipo] significa que esa acomodación no está habilitada para el salón
   * (a menos que el administrador la configure en Ajustes).
   */
  const DEFAULT_SALONS = [
    {
      id: 'salon-auditorio',
      order: 1,
      name: 'AUDITORIO',
      officialName: 'Auditorio Jorge Rodríguez Arbeláez',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 400,
        'Tipo Aula': 150,
        'Tipo U': 60,
        'Montaje Especial': 400
      },
      capacityNote: 'Teatro: 400 (sin mesas) | Aula: 150 | U: 60'
    },
    {
      id: 'salon-manuel-mejia',
      order: 2,
      name: 'MANUEL MEJÍA',
      officialName: 'Auditorio Manuel Mejía Vallejo',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 100,
        'Tipo Aula': 60,
        'Tipo U': 35,
        'Montaje Especial': 100
      },
      capacityNote: 'Teatro: 100 | Aula: 60 | U: 35'
    },
    {
      id: 'salon-sala-1',
      order: 3,
      name: 'SALA 1',
      officialName: 'Sala 1',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 50,
        'Tipo Aula': 25,
        'Tipo U': 25,
        'Montaje Especial': 50
      },
      capacityNote: 'Teatro: 50 | Aula: 25 | U: 25'
    },
    {
      id: 'salon-sala-2',
      order: 4,
      name: 'SALA 2',
      officialName: 'Sala 2',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 30,
        'Tipo Aula': 20,
        'Tipo U': 20,
        'Montaje Especial': 30
      },
      capacityNote: 'Teatro: 30 | Aula: 20 | U: 20'
    },
    {
      id: 'salon-sala-3',
      order: 5,
      name: 'SALA 3',
      officialName: 'Sala 3',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 70,
        'Tipo Aula': 40,
        'Tipo U': 30,
        'Montaje Especial': 70
      },
      capacityNote: 'Teatro: 70 | Aula: 40 | U: 30'
    },
    {
      id: 'salon-sala-4',
      order: 6,
      name: 'SALA 4',
      officialName: 'Sala 4',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 20,
        'Tipo Aula': null,
        'Tipo U': null,
        'Montaje Especial': 20
      },
      capacityNote: 'Teatro: 20'
    },
    {
      id: 'salon-carpa',
      order: 7,
      name: 'CARPA',
      officialName: 'Carpa Eventos',
      configurable: true,
      active: true,
      capacities: {
        'Tipo Teatro': 200,
        'Tipo Aula': 100,
        'Tipo U': 50,
        'Montaje Especial': 250
      },
      capacityNote: 'Aforo configurable (actual: Esp. 250 / Teatro 200)'
    },
    {
      id: 'salon-sala-colombia',
      order: 8,
      name: 'SALA COLOMBIA',
      officialName: 'Sala Colombia',
      configurable: false,
      active: true,
      capacities: {
        'Tipo Teatro': 20,
        'Tipo Aula': null,
        'Tipo U': null,
        'Montaje Especial': 20
      },
      capacityNote: 'Teatro: 20'
    },
    {
      id: 'salon-sala-venezuela',
      order: 9,
      name: 'SALA VENEZUELA',
      officialName: 'Sala Venezuela',
      configurable: true,
      active: true,
      capacities: {
        'Tipo Teatro': 20,
        'Tipo Aula': 15,
        'Tipo U': 15,
        'Montaje Especial': 20
      },
      capacityNote: 'Aforo configurable (actual: Teatro 20)'
    },
    {
      id: 'salon-comedor-principal',
      order: 10,
      name: 'COMEDOR PRINCIPAL',
      officialName: 'Comedor Principal Quirama',
      configurable: true,
      active: true,
      capacities: {
        'Tipo Teatro': null,
        'Tipo Aula': null,
        'Tipo U': null,
        'Montaje Especial': 150
      },
      capacityNote: 'Aforo configurable (actual: Montaje Especial 150)'
    },
    {
      id: 'salon-capilla',
      order: 11,
      name: 'CAPILLA',
      officialName: 'Capilla Recinto Quirama',
      configurable: true,
      active: true,
      capacities: {
        'Tipo Teatro': 80,
        'Tipo Aula': null,
        'Tipo U': null,
        'Montaje Especial': 80
      },
      capacityNote: 'Aforo configurable (actual: Teatro 80)'
    }
  ];

  function getSalonAllowedAccommodations(salon) {
    if (!salon || !salon.capacities) return [];
    return ACCOMMODATION_TYPES.filter((type) => {
      const val = salon.capacities[type];
      return typeof val === 'number' && val > 0;
    });
  }

  function getSalonMaxCapacity(salon, accommodation) {
    if (!salon || !salon.capacities) return 0;
    if (accommodation && salon.capacities[accommodation]) {
      return Number(salon.capacities[accommodation]) || 0;
    }
    const vals = Object.values(salon.capacities).filter((v) => typeof v === 'number' && v > 0);
    return vals.length ? Math.max(...vals) : 0;
  }

  function formatSalonCapacitiesSummary(salon) {
    if (!salon || !salon.capacities) return 'Sin aforo definido';
    const parts = [];
    if (salon.capacities['Tipo Teatro']) parts.push(`Teatro: ${salon.capacities['Tipo Teatro']}`);
    if (salon.capacities['Tipo Aula']) parts.push(`Aula: ${salon.capacities['Tipo Aula']}`);
    if (salon.capacities['Tipo U']) parts.push(`U: ${salon.capacities['Tipo U']}`);
    if (salon.capacities['Montaje Especial'] && parts.length === 0) {
      parts.push(`Esp.: ${salon.capacities['Montaje Especial']}`);
    }
    return parts.join(' · ') || 'Configurable en ajustes';
  }

  /**
   * Definición exacta de los 23 campos obligatorios por reserva:
   * Columna 1 (7), Columna 2 (8), Columna 3 (7), Sección Inferior (1).
   */
  const BOOK_COLUMNS = [
    {
      id: 'col1',
      title: 'Columna 1 – Cliente y Gestión Comercial',
      fields: [
        { key: 'empresa', label: 'EMPRESA', type: 'text', required: true, placeholder: 'Ej. Grupo Bancolombia S.A.' },
        { key: 'nitCc', label: 'NIT/CC', type: 'numeric-id', required: true, placeholder: 'Solo números sin espacios (ej. 890903938)' },
        { key: 'contacto', label: 'CONTACTO', type: 'text', required: false, placeholder: 'Opcional: nombre completo del cliente' },
        { key: 'tel', label: 'TEL', type: 'phone-7-10', required: false, placeholder: 'Opcional: 7 a 10 dígitos' },
        { key: 'ejecutivo', label: 'EJECUTIVO', type: 'text', required: true, placeholder: 'Nombre del ejecutivo comercial' },
        { key: 'telEjecutivo', label: 'TEL EJECUTIVO', type: 'phone-10', required: true, placeholder: '10 dígitos exactos (ej. 3114567890)' },
        { key: 'gestor', label: 'GESTOR', type: 'select', options: GESTORES_LIST, required: true }
      ]
    },
    {
      id: 'col2',
      title: 'Columna 2 – Operación, Montaje y Sistemas',
      fields: [
        { key: 'ofertaNo', label: 'OFERTA N°', type: 'text', required: false, placeholder: 'Opcional (ej. OF-2027-0142)' },
        { key: 'herculesTicket', label: 'HERCULES TICKET', type: 'numeric', required: false, placeholder: 'Opcional: solo números' },
        { key: 'reservaZeus', label: 'RESERVA ZEUS', type: 'text', required: false, placeholder: 'Opcional (ej. Z-98412)' },
        { key: 'cantidadPax', label: 'CANTIDAD PAX', type: 'pax', required: true, placeholder: 'Entero positivo (ej. 80)' },
        { key: 'acomodacion', label: 'ACOMODACIÓN', type: 'accommodation', options: ACCOMMODATION_TYPES, required: true },
        { key: 'tipoEvento', label: 'TIPO DE EVENTO', type: 'select', options: EVENT_TYPES, required: true },
        { key: 'videoBeamSonido', label: 'VIDEO BEAM/SONIDO', type: 'yes-no', options: YES_NO_OPTIONS, required: true },
        { key: 'deposito', label: 'DEPÓSITO', type: 'deposit', required: true, placeholder: 'Monto numérico o estado del depósito' }
      ]
    },
    {
      id: 'col3',
      title: 'Columna 3 – Alimentación y Alojamiento',
      fields: [
        { key: 'desayuno', label: 'DESAYUNO', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'refrigerioAm', label: 'REFRIGERIO AM', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'almuerzo', label: 'ALMUERZO', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'refrigerioPm', label: 'REFRIGERIO PM', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'cena', label: 'CENA', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'estacionCafe', label: 'ESTACIÓN DE CAFÉ', type: 'yes-no', options: YES_NO_OPTIONS },
        { key: 'alojamiento', label: 'ALOJAMIENTO', type: 'yes-no', options: YES_NO_OPTIONS }
      ]
    }
  ];

  const OBSERVATIONS_FIELD = {
    key: 'observaciones',
    label: 'OBSERVACIONES',
    type: 'textarea',
    placeholder: 'Requerimientos de montaje, picadas, bebidas o logística. Si no hay notas, escriba "SIN OBSERVACIONES".'
  };

  const ALL_FIELDS = [
    ...BOOK_COLUMNS[0].fields,
    ...BOOK_COLUMNS[1].fields,
    ...BOOK_COLUMNS[2].fields,
    OBSERVATIONS_FIELD
  ];

  /* =========================================================================
   * UTILIDADES DE FECHAS Y SEMANAS DEL AÑO 2027
   * ========================================================================= */
  function parseISODate(dateStr) {
    const parts = String(dateStr).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(dateStr, delta) {
    const dt = parseISODate(dateStr);
    dt.setDate(dt.getDate() + delta);
    return toISODate(dt);
  }

  function clampDate2027(dateStr) {
    if (!dateStr || dateStr < '2027-01-01') return '2027-01-01';
    if (dateStr > '2027-12-31') return '2027-12-31';
    return dateStr;
  }

  function formatFullDateSpanish(dateStr) {
    const dt = parseISODate(dateStr);
    const weekday = WEEKDAYS_ES[dt.getDay()];
    const day = dt.getDate();
    const month = MONTHS_ES[dt.getMonth()];
    const year = dt.getFullYear();
    return `${weekday}, ${day} de ${month} de ${year}`;
  }

  function formatShortDateSpanish(dateStr) {
    const dt = parseISODate(dateStr);
    const wd = WEEKDAYS_ES[dt.getDay()].slice(0, 3);
    const day = String(dt.getDate()).padStart(2, '0');
    const mo = MONTHS_SHORT_ES[dt.getMonth()];
    return `${wd} ${day} ${mo}`;
  }

  function getWeekDates2027(anchorDateStr) {
    const anchor = parseISODate(clampDate2027(anchorDateStr));
    const dayOfWeek = anchor.getDay() === 0 ? 7 : anchor.getDay();
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - (dayOfWeek - 1));

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = toISODate(d);
      if (iso >= '2027-01-01' && iso <= '2027-12-31') {
        days.push(iso);
      }
    }
    return days;
  }

  /**
   * Construye la lista completa de semanas de 2027 (de lunes a domingo,
   * cubriendo del 1 de enero al 31 de diciembre de 2027).
   */
  function getWeeks2027() {
    const weeks = [];
    let cursor = '2027-01-01';
    let weekNum = 1;

    while (cursor <= '2027-12-31') {
      const dates = getWeekDates2027(cursor);
      const start = dates[0];
      const end = dates[dates.length - 1];
      weeks.push({
        weekNumber: weekNum,
        start,
        end,
        dates,
        label: `Semana ${weekNum} (${formatShortDateSpanish(start)} – ${formatShortDateSpanish(end)})`
      });
      cursor = addDaysISO(end, 1);
      weekNum += 1;
    }
    return weeks;
  }

  function getWeekNumberForDate(dateStr) {
    const clamped = clampDate2027(dateStr);
    const weeks = getWeeks2027();
    const found = weeks.find((w) => w.dates.includes(clamped));
    return found ? found.weekNumber : 1;
  }

  function getMonthDates2027(monthIndex) {
    const m = Math.max(0, Math.min(11, Number(monthIndex)));
    const daysInMonth = new Date(2027, m + 1, 0).getDate();
    const list = [];
    for (let day = 1; day <= daysInMonth; day++) {
      list.push(`2027-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
    return list;
  }

  function formatTimestampSpanish(isoString) {
    if (!isoString) return '';
    try {
      const dt = new Date(isoString);
      return dt.toLocaleString('es-CO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (_) {
      return isoString;
    }
  }

  /**
   * 5 reservas de ejemplo distribuidas en la primera semana de enero de 2027
   * para probar el libro diario, validaciones y Resumen Semanal Condensado.
   */
  function createSeedReservations() {
    const nowIso = '2026-12-10T10:30:00.000Z';
    return [
      {
        id: 'res-seed-20270101-auditorio',
        date: '2027-01-01',
        salonId: 'salon-auditorio',
        empresa: 'Grupo Argos S.A.',
        nitCc: '890900266',
        contacto: 'María Alejandra Restrepo',
        tel: '3145678901',
        ejecutivo: 'Carlos Andrés Gómez',
        telEjecutivo: '3004567890',
        gestor: 'Diego Franco',
        ofertaNo: 'OF-2027-0012',
        herculesTicket: '784512',
        reservaZeus: 'Z-2027-1045',
        cantidadPax: 140,
        acomodacion: 'Tipo Aula',
        tipoEvento: 'EMPRESARIAL',
        videoBeamSonido: 'SÍ',
        deposito: 'PAGADO 100% ($12.500.000)',
        desayuno: 'SÍ',
        refrigerioAm: 'SÍ',
        almuerzo: 'SÍ',
        refrigerioPm: 'SÍ',
        cena: 'NO',
        estacionCafe: 'SÍ',
        alojamiento: 'NO',
        observaciones: 'Montaje Tipo Aula para 140 asistentes con mesa principal para 6 directivos, 2 micrófonos de solapa y estación de café desde 7:30 a.m.',
        status: 'CONFIRMADA',
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: 'Coordinación Eventos Quirama',
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: 'Coordinación Eventos Quirama' }]
      },
      {
        id: 'res-seed-20270101-sala-2',
        date: '2027-01-01',
        salonId: 'salon-sala-2',
        empresa: 'Comfenalco Antioquia - Dirección Salud',
        nitCc: '890900842',
        contacto: 'Dr. Santiago Bedoya',
        tel: '6044447110',
        ejecutivo: 'Natalia Ospina Mejía',
        telEjecutivo: '3128901234',
        gestor: 'Diego Franco',
        ofertaNo: 'OF-2027-0015',
        herculesTicket: '784550',
        reservaZeus: 'Z-2027-1051',
        cantidadPax: 18,
        acomodacion: 'Tipo U',
        tipoEvento: 'INSTITUCIONAL',
        videoBeamSonido: 'SÍ',
        deposito: 'EXENTO / CONVENIO',
        desayuno: 'SÍ',
        refrigerioAm: 'SÍ',
        almuerzo: 'SÍ',
        refrigerioPm: 'NO',
        cena: 'NO',
        estacionCafe: 'SÍ',
        alojamiento: 'NO',
        observaciones: 'Comité directivo en Tipo U con pantalla 75", tablero acrílico y marcadores. Desayuno tipo buffet en Comedor Principal.',
        status: 'CONFIRMADA',
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: 'Coordinación Eventos Quirama',
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: 'Coordinación Eventos Quirama' }]
      },
      {
        id: 'res-seed-20270102-manuel-mejia',
        date: '2027-01-02',
        salonId: 'salon-manuel-mejia',
        empresa: 'Universidad de Antioquia - Ingeniería',
        nitCc: '890980040',
        contacto: 'Dr. Julián Darío Montoya',
        tel: '6042195500',
        ejecutivo: 'Natalia Ospina Mejía',
        telEjecutivo: '3128901234',
        gestor: 'Nini Joha Diaz',
        ofertaNo: 'OF-2027-0019',
        herculesTicket: '784690',
        reservaZeus: 'Z-2027-1088',
        cantidadPax: 55,
        acomodacion: 'Tipo Aula',
        tipoEvento: 'ACADÉMICO',
        videoBeamSonido: 'SÍ',
        deposito: 'ABONO 50% ($4.200.000)',
        desayuno: 'NO',
        refrigerioAm: 'SÍ',
        almuerzo: 'SÍ',
        refrigerioPm: 'SÍ',
        cena: 'SÍ',
        estacionCafe: 'SÍ',
        alojamiento: 'SÍ',
        observaciones: 'Seminario docente en Tipo Aula (55 pax). Conexión HDMI de respaldo, señalización en recepción y 28 habitaciones confirmadas en Zeus.',
        status: 'CONFIRMADA',
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: 'Coordinación Eventos Quirama',
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: 'Coordinación Eventos Quirama' }]
      },
      {
        id: 'res-seed-20270102-sala-1',
        date: '2027-01-02',
        salonId: 'salon-sala-1',
        empresa: 'Familia Londoño Arango',
        nitCc: '43567890',
        contacto: 'Catalina Londoño Arango',
        tel: '3187654321',
        ejecutivo: 'Carlos Andrés Gómez',
        telEjecutivo: '3004567890',
        gestor: 'Diego Franco',
        ofertaNo: 'OF-2027-0024',
        herculesTicket: '785003',
        reservaZeus: 'Z-2027-1102',
        cantidadPax: 24,
        acomodacion: 'Tipo U',
        tipoEvento: 'SOCIAL',
        videoBeamSonido: 'NO',
        deposito: '$3.800.000',
        desayuno: 'NO',
        refrigerioAm: 'NO',
        almuerzo: 'SÍ',
        refrigerioPm: 'SÍ',
        cena: 'NO',
        estacionCafe: 'SÍ',
        alojamiento: 'NO',
        observaciones: 'Encuentro familiar con mantel blanco, centros de mesa florales bajos y menú infantil para 4 niños. Refrigerio PM con torta.',
        status: 'CONFIRMADA',
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: 'Coordinación Eventos Quirama',
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: 'Coordinación Eventos Quirama' }]
      },
      {
        id: 'res-seed-20270103-carpa',
        date: '2027-01-03',
        salonId: 'salon-carpa',
        empresa: 'Cooperativa Financiera JFK',
        nitCc: '890907412',
        contacto: 'Manuela Echeverri',
        tel: '3154321098',
        ejecutivo: 'Carlos Andrés Gómez',
        telEjecutivo: '3004567890',
        gestor: 'Nini Joha Diaz',
        ofertaNo: 'OF-2027-0031',
        herculesTicket: '785140',
        reservaZeus: 'Z-2027-1129',
        cantidadPax: 180,
        acomodacion: 'Montaje Especial',
        tipoEvento: 'MIXTO',
        videoBeamSonido: 'SÍ',
        deposito: 'PAGADO 100% ($18.900.000)',
        desayuno: 'SÍ',
        refrigerioAm: 'SÍ',
        almuerzo: 'SÍ',
        refrigerioPm: 'SÍ',
        cena: 'SÍ',
        estacionCafe: 'SÍ',
        alojamiento: 'SÍ',
        observaciones: 'Jornada de integración y premiación anual en Carpa con tarima, sonido amplificado, 18 mesas redondas x 10 pax y picada típica antioqueña en la tarde.',
        status: 'CONFIRMADA',
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: 'Coordinación Eventos Quirama',
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: 'Coordinación Eventos Quirama' }]
      }
    ];
  }

  global.QuiramaData = {
    MONTHS_ES,
    MONTHS_SHORT_ES,
    WEEKDAYS_ES,
    ACCOMMODATION_TYPES,
    EVENT_TYPES,
    YES_NO_OPTIONS,
    GESTORES_LIST,
    DEPOSIT_STATUS_OPTIONS,
    DEFAULT_SALONS,
    BOOK_COLUMNS,
    OBSERVATIONS_FIELD,
    ALL_FIELDS,
    getSalonAllowedAccommodations,
    getSalonMaxCapacity,
    formatSalonCapacitiesSummary,
    parseISODate,
    toISODate,
    addDaysISO,
    clampDate2027,
    formatFullDateSpanish,
    formatShortDateSpanish,
    getWeekDates2027,
    getWeeks2027,
    getWeekNumberForDate,
    getMonthDates2027,
    formatTimestampSpanish,
    createSeedReservations
  };
})(window);
