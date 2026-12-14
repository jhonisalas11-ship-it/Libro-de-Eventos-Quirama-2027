/**
 * Controlador principal del Libro Digital de Eventos 2027 – Comfenalco Antioquia | Recinto Quirama
 * Incluye: Libro Diario (11 salones, 23 campos, validación estricta) y Módulo de Resumen Semanal Condensado.
 */
(function (global) {
  'use strict';

  const Data = global.QuiramaData;
  const Storage = global.QuiramaStorage;
  const OneDrive = global.QuiramaOneDrive;
  const Validation = global.QuiramaValidation;
  const Exporter = global.QuiramaExport;

  const state = {
    salons: [],
    reservations: [],
    weeks2027: [],
    activeUser: '',
    activeModule: 'book', // 'book' | 'weekly'
    selectedDate: '2027-01-01',
    selectedWeekNumber: 1,
    viewMode: 'week', // 'week' | 'day'
    weeklyViewMode: 'matrix', // 'matrix' | 'list'
    filters: {
      search: '',
      salonId: 'ALL',
      eventType: 'ALL',
      status: 'ALL'
    },
    weeklyFilters: {
      salonId: 'ALL',
      gestor: 'ALL',
      eventType: 'ALL'
    },
    oneDrive: {
      status: 'disconnected', // 'disconnected' | 'reconnect' | 'connected' | 'error'
      handle: null,
      savedHandle: null,
      fileName: '',
      lastModified: 0,
      lastSyncAt: null,
      deletedIds: {}
    },
    editingId: null,
    hasAttemptedSubmit: false
  };

  /* =========================================================================
   * UTILIDADES GENERALES E ICONOS SVG DE ACOMODACIÓN
   * ========================================================================= */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function getAccommodationSvg(type) {
    if (type === 'Tipo Teatro') {
      return `<svg viewBox="0 0 40 40" aria-hidden="true">
        <rect x="14" y="3" width="12" height="6" rx="1" fill="#0f2942"/>
        <rect x="8" y="13" width="10" height="3" fill="#0f2942"/><rect x="22" y="13" width="10" height="3" fill="#0f2942"/>
        <rect x="8" y="18" width="10" height="3" fill="#0f2942"/><rect x="22" y="18" width="10" height="3" fill="#0f2942"/>
        <rect x="8" y="23" width="10" height="3" fill="#0f2942"/><rect x="22" y="23" width="10" height="3" fill="#0f2942"/>
        <rect x="8" y="28" width="10" height="3" fill="#0f2942"/><rect x="22" y="28" width="10" height="3" fill="#0f2942"/>
      </svg>`;
    }
    if (type === 'Tipo Aula') {
      return `<svg viewBox="0 0 40 40" aria-hidden="true">
        <rect x="13" y="4" width="14" height="5" rx="1" fill="#0f2942"/>
        <rect x="5" y="13" width="13" height="4" fill="#0f2942"/><rect x="22" y="13" width="13" height="4" fill="#0f2942"/>
        <rect x="5" y="21" width="13" height="4" fill="#0f2942"/><rect x="22" y="21" width="13" height="4" fill="#0f2942"/>
        <rect x="5" y="29" width="13" height="4" fill="#0f2942"/><rect x="22" y="29" width="13" height="4" fill="#0f2942"/>
      </svg>`;
    }
    if (type === 'Tipo U') {
      return `<svg viewBox="0 0 40 40" aria-hidden="true">
        <rect x="9" y="5" width="22" height="4" fill="#006847"/>
        <path d="M9 13 H14 V28 H26 V13 H31 V33 H9 Z" fill="#006847"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="13" cy="13" r="5" fill="#006847"/>
      <circle cx="27" cy="13" r="5" fill="#006847"/>
      <circle cx="20" cy="26" r="5" fill="#006847"/>
    </svg>`;
  }

  function getActiveSalons() {
    return state.salons
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }

  function buildReservationsMap() {
    const map = new Map();
    for (const r of state.reservations) {
      map.set(`${r.date}__${r.salonId}`, r);
    }
    return map;
  }

  function reservationMatchesSearch(res, query) {
    if (!query) return true;
    const q = query.trim().toLowerCase();
    const fields = [
      res.empresa,
      res.nitCc,
      res.herculesTicket,
      res.reservaZeus,
      res.ejecutivo,
      res.gestor,
      res.contacto,
      res.ofertaNo
    ];
    return fields.some((f) => String(f || '').toLowerCase().includes(q));
  }

  function getVisibleDates(scopeOverride = null) {
    const mode = scopeOverride || state.viewMode;
    if (mode === 'day') return [state.selectedDate];
    if (mode === 'month') {
      const monthIdx = Data.parseISODate(state.selectedDate).getMonth();
      return Data.getMonthDates2027(monthIdx);
    }
    return Data.getWeekDates2027(state.selectedDate);
  }

  function getFilteredSalons() {
    const activeSalons = getActiveSalons();
    if (state.filters.salonId === 'ALL') return activeSalons;
    return activeSalons.filter((s) => s.id === state.filters.salonId);
  }

  function getFilteredReservationsMap(applyFilters = true) {
    const map = new Map();
    for (const r of state.reservations) {
      if (applyFilters) {
        if (state.filters.search && !reservationMatchesSearch(r, state.filters.search)) continue;
        if (state.filters.eventType !== 'ALL' && r.tipoEvento !== state.filters.eventType) continue;
      }
      map.set(`${r.date}__${r.salonId}`, r);
    }
    return map;
  }

  /* =========================================================================
   * CAMBIO DE MÓDULO PRINCIPAL (LIBRO DIARIO VS RESUMEN SEMANAL)
   * ========================================================================= */
  function switchModule(moduleName) {
    state.activeModule = moduleName;
    document.querySelectorAll('.module-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.getAttribute('data-module') === moduleName);
    });
    document.getElementById('moduleBookView').classList.toggle('hidden', moduleName !== 'book');
    document.getElementById('moduleWeeklyView').classList.toggle('hidden', moduleName !== 'weekly');

    if (moduleName === 'weekly') {
      state.selectedWeekNumber = Data.getWeekNumberForDate(state.selectedDate);
      renderWeeklyModule();
    } else {
      renderBook();
    }
  }

  /* =========================================================================
   * MÓDULO 1: LIBRO DIARIO (11 SALONES Y 23 CAMPOS)
   * ========================================================================= */
  function renderMonthsStrip() {
    const strip = document.getElementById('monthsStrip');
    const selectedMonth = Data.parseISODate(state.selectedDate).getMonth();
    const monthCounts = new Array(12).fill(0);
    for (const r of state.reservations) {
      const m = Number(r.date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) monthCounts[m] += 1;
    }

    strip.innerHTML = Data.MONTHS_SHORT_ES.map((label, idx) => {
      const active = idx === selectedMonth ? 'active' : '';
      return `
        <button type="button" class="month-pill ${active}" data-month="${idx}">
          <span>${label} 2027</span>
          <span class="month-count">${monthCounts[idx]}</span>
        </button>
      `;
    }).join('');
  }

  function renderFilterSelects() {
    const activeSalons = getActiveSalons();

    // Filtros Libro Diario
    const salonSelect = document.getElementById('filterSalon');
    const prevSalon = state.filters.salonId;
    salonSelect.innerHTML = `<option value="ALL">Todos los salones (${activeSalons.length})</option>` +
      activeSalons.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
    salonSelect.value = activeSalons.some((s) => s.id === prevSalon) ? prevSalon : 'ALL';
    state.filters.salonId = salonSelect.value;

    const typeSelect = document.getElementById('filterEventType');
    const prevType = state.filters.eventType;
    typeSelect.innerHTML = `<option value="ALL">Todos los tipos</option>` +
      Data.EVENT_TYPES.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    typeSelect.value = Data.EVENT_TYPES.includes(prevType) ? prevType : 'ALL';

    // Filtros Resumen Semanal
    const wkSalonSelect = document.getElementById('wkFilterSalon');
    wkSalonSelect.innerHTML = `<option value="ALL">Todos los salones (${activeSalons.length})</option>` +
      activeSalons.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
    wkSalonSelect.value = activeSalons.some((s) => s.id === state.weeklyFilters.salonId) ? state.weeklyFilters.salonId : 'ALL';

    const wkTypeSelect = document.getElementById('wkFilterType');
    wkTypeSelect.innerHTML = `<option value="ALL">Todos los tipos</option>` +
      Data.EVENT_TYPES.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    wkTypeSelect.value = Data.EVENT_TYPES.includes(state.weeklyFilters.eventType) ? state.weeklyFilters.eventType : 'ALL';

    const wkGestorSelect = document.getElementById('wkFilterGestor');
    const gestores = Array.from(new Set([...Data.GESTORES_LIST, ...state.reservations.map((r) => r.gestor).filter(Boolean)]));
    wkGestorSelect.innerHTML = `<option value="ALL">Todos los gestores</option>` +
      gestores.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
    wkGestorSelect.value = gestores.includes(state.weeklyFilters.gestor) ? state.weeklyFilters.gestor : 'ALL';
  }

  function renderGlobalSearchMatches() {
    const bar = document.getElementById('globalSearchMatchesBar');
    const q = state.filters.search.trim();
    if (!q) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    const matches = state.reservations
      .filter((r) => reservationMatchesSearch(r, q))
      .sort((a, b) => a.date.localeCompare(b.date));

    if (matches.length === 0) {
      bar.classList.remove('hidden');
      bar.innerHTML = `<span>No se encontraron reservas en todo 2027 para "<strong>${escapeHtml(q)}</strong>".</span>`;
      return;
    }

    const chips = matches.slice(0, 12).map((r) => {
      const salon = state.salons.find((s) => s.id === r.salonId);
      const salonName = salon ? salon.name : r.salonId;
      return `<button type="button" class="match-jump-chip" data-jump-date="${r.date}">
        ${r.date} · ${escapeHtml(salonName)} — ${escapeHtml(r.empresa)} (Zeus: ${escapeHtml(r.reservaZeus)})
      </button>`;
    }).join('');

    const extra = matches.length > 12 ? `<span>(+${matches.length - 12} más)</span>` : '';
    bar.classList.remove('hidden');
    bar.innerHTML = `<strong>${matches.length} coincidencia(s) en 2027:</strong> ${chips} ${extra}`;
  }

  function renderKpiStrip(visibleDates, filteredSalons, allReservationsMap) {
    const strip = document.getElementById('kpiStrip');
    let reservedSlots = 0;
    let totalPax = 0;
    const totalSlots = visibleDates.length * filteredSalons.length;

    for (const d of visibleDates) {
      for (const s of filteredSalons) {
        const res = allReservationsMap.get(`${d}__${s.id}`);
        if (res) {
          reservedSlots += 1;
          totalPax += Number(res.cantidadPax) || 0;
        }
      }
    }

    const availableSlots = Math.max(0, totalSlots - reservedSlots);
    const occupancyPct = totalSlots > 0 ? Math.round((reservedSlots / totalSlots) * 100) : 0;

    strip.innerHTML = `
      <div class="kpi-card">
        <span class="kpi-value">${visibleDates.length}</span>
        <span class="kpi-label">${visibleDates.length === 1 ? 'Día visible' : 'Días visibles'}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${reservedSlots}</span>
        <span class="kpi-label">Confirmados en período</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${availableSlots}</span>
        <span class="kpi-label">Bloques disponibles</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${totalPax.toLocaleString('es-CO')}</span>
        <span class="kpi-label">PAX programados</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${occupancyPct}%</span>
        <span class="kpi-label">Ocupación del período</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${state.reservations.length}</span>
        <span class="kpi-label">Total confirmados 2027</span>
      </div>
    `;
  }

  function formatYesNoCell(val) {
    if (val === 'SÍ') return '<span class="yn-pill-si">SÍ</span>';
    if (val === 'NO') return '<span class="yn-pill-no">NO</span>';
    return '<span class="empty-cell-dash">—</span>';
  }

  function renderSalonBlock(dateStr, salon, reservation) {
    const isReserved = Boolean(reservation);
    const maxGridRows = Math.max(
      Data.BOOK_COLUMNS[0].fields.length,
      Data.BOOK_COLUMNS[1].fields.length,
      Data.BOOK_COLUMNS[2].fields.length
    ); // 8 filas

    const rowsHtml = Array.from({ length: maxGridRows }, (_, idx) => {
      const f1 = Data.BOOK_COLUMNS[0].fields[idx] || null;
      const f2 = Data.BOOK_COLUMNS[1].fields[idx] || null;
      const f3 = Data.BOOK_COLUMNS[2].fields[idx] || null;

      const lbl1 = f1 ? f1.label : (idx === 7 ? 'ESTADO' : '');
      const val1 = f1
        ? (reservation ? escapeHtml(reservation[f1.key]) : '<span class="empty-cell-dash">—</span>')
        : (idx === 7 ? (isReserved ? '<strong style="color:#166534;">CONFIRMADA</strong>' : '<span class="empty-cell-dash">DISPONIBLE</span>') : '');

      const lbl2 = f2 ? f2.label : '';
      const val2 = f2 && reservation
        ? (f2.type === 'yes-no' ? formatYesNoCell(reservation[f2.key]) : escapeHtml(reservation[f2.key]))
        : '<span class="empty-cell-dash">—</span>';

      const lbl3 = f3 ? f3.label : '';
      const val3 = f3 && reservation ? formatYesNoCell(reservation[f3.key]) : '<span class="empty-cell-dash">—</span>';

      return `
        <tr>
          <td class="lbl-cell">${escapeHtml(lbl1)}</td>
          <td class="val-cell">${val1}</td>
          <td class="lbl-cell">${escapeHtml(lbl2)}</td>
          <td class="val-cell">${val2}</td>
          <td class="lbl-cell lbl-col3">${escapeHtml(lbl3)}</td>
          <td class="val-cell val-yn">${val3}</td>
        </tr>
      `;
    }).join('');

    const obsHtml = reservation
      ? `
        <div class="obs-box">
          <div>${escapeHtml(reservation.observaciones)}</div>
          <div class="card-trace-footer">
            <span><strong>Guardado por:</strong> ${escapeHtml(reservation.savedBy)}</span>
            <span><strong>Confirmada / Modificada:</strong> ${escapeHtml(Data.formatTimestampSpanish(reservation.updatedAt))}</span>
          </div>
        </div>
      `
      : `
        <div class="obs-box is-empty" data-action="reserve" data-date="${dateStr}" data-salon="${escapeHtml(salon.id)}">
          <span>Salón disponible en esta fecha. Haga clic para programar una nueva reserva...</span>
          <strong>+ Reservar</strong>
        </div>
      `;

    const actionButtons = isReserved
      ? `<button type="button" class="block-action-btn" data-action="edit" data-id="${escapeHtml(reservation.id)}">Editar / Ver</button>`
      : `<button type="button" class="block-action-btn reserve-cta" data-action="reserve" data-date="${dateStr}" data-salon="${escapeHtml(salon.id)}">+ Reservar</button>`;

    const capSummary = Data.formatSalonCapacitiesSummary(salon);

    return `
      <article class="salon-block ${isReserved ? 'is-reserved' : 'is-available'}">
        <div class="salon-block-header">
          <div class="salon-header-left">
            <span class="salon-capacity-tag" title="${escapeHtml(salon.officialName || salon.name)}">${escapeHtml(capSummary)}</span>
          </div>
          <div class="salon-header-center">
            ${escapeHtml(salon.name)}
          </div>
          <div class="salon-header-right">
            <span class="status-badge ${isReserved ? 'reserved' : 'available'}">
              ${isReserved ? 'CONFIRMADA' : 'DISPONIBLE'}
            </span>
            ${actionButtons}
          </div>
        </div>

        <table class="book-grid-table">
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="obs-banner">OBSERVACIONES</div>
        ${obsHtml}
      </article>
    `;
  }

  function renderBook() {
    const viewport = document.getElementById('bookViewport');
    const visibleDates = getVisibleDates();
    const filteredSalons = getFilteredSalons();
    const allResMap = buildReservationsMap();
    const hasSearchOrTypeFilter = Boolean(state.filters.search.trim()) || state.filters.eventType !== 'ALL';

    viewport.className = `book-viewport view-${state.viewMode}`;

    renderMonthsStrip();
    renderGlobalSearchMatches();
    renderKpiStrip(visibleDates, filteredSalons, allResMap);

    let renderedDaysCount = 0;
    const daysHtml = visibleDates.map((dateStr) => {
      let dayReservedCount = 0;
      const visibleSalonBlocks = [];

      for (const salon of filteredSalons) {
        const rawRes = allResMap.get(`${dateStr}__${salon.id}`) || null;
        if (rawRes) dayReservedCount += 1;

        if (state.filters.status === 'RESERVED' && !rawRes) continue;
        if (state.filters.status === 'AVAILABLE' && rawRes) continue;

        if (hasSearchOrTypeFilter) {
          if (!rawRes) continue;
          if (state.filters.search.trim() && !reservationMatchesSearch(rawRes, state.filters.search)) continue;
          if (state.filters.eventType !== 'ALL' && rawRes.tipoEvento !== state.filters.eventType) continue;
        }

        visibleSalonBlocks.push(renderSalonBlock(dateStr, salon, rawRes));
      }

      if (visibleSalonBlocks.length === 0) return '';

      renderedDaysCount += 1;
      return `
        <section class="day-column" data-date="${dateStr}">
          <header class="day-header">
            <h3 class="day-header-title">${escapeHtml(Data.formatFullDateSpanish(dateStr))}</h3>
            <span class="day-occupancy-pill">${dayReservedCount}/${filteredSalons.length} confirmados</span>
          </header>
          <div class="day-salons-stack">${visibleSalonBlocks.join('')}</div>
        </section>
      `;
    }).join('');

    if (renderedDaysCount === 0) {
      viewport.innerHTML = `
        <div class="empty-filter-state">
          <h3>No hay bloques que coincidan con los filtros actuales</h3>
          <p>Limpie el buscador o cambie el filtro de estado para visualizar los 11 salones.</p>
          <button type="button" id="btnResetFiltersInline" class="btn btn-outline">Limpiar filtros</button>
        </div>
      `;
      const btnReset = document.getElementById('btnResetFiltersInline');
      if (btnReset) btnReset.addEventListener('click', resetBookFilters);
      return;
    }

    viewport.innerHTML = daysHtml;
  }

  function resetBookFilters() {
    state.filters = { search: '', salonId: 'ALL', eventType: 'ALL', status: 'ALL' };
    document.getElementById('globalSearchInput').value = '';
    document.getElementById('btnClearSearch').classList.add('hidden');
    document.getElementById('filterSalon').value = 'ALL';
    document.getElementById('filterEventType').value = 'ALL';
    document.getElementById('filterStatus').value = 'ALL';
    renderBook();
  }

  /* =========================================================================
   * MÓDULO 2: RESUMEN SEMANAL CONDENSADO (SEMANAS 1 A 52/53 DE 2027)
   * ========================================================================= */
  function populateWeeklySelect() {
    const sel = document.getElementById('weeklyWeekSelect');
    sel.innerHTML = state.weeks2027.map((w) =>
      `<option value="${w.weekNumber}">${escapeHtml(w.label)}</option>`
    ).join('');
    sel.value = String(state.selectedWeekNumber);
  }

  function computeWeeklyData() {
    const weekInfo = state.weeks2027.find((w) => w.weekNumber === state.selectedWeekNumber) || state.weeks2027[0];
    const activeSalons = getActiveSalons();
    const dateSet = new Set(weekInfo.dates);

    const events = state.reservations
      .filter((r) => {
        if (!dateSet.has(r.date)) return false;
        if (state.weeklyFilters.salonId !== 'ALL' && r.salonId !== state.weeklyFilters.salonId) return false;
        if (state.weeklyFilters.gestor !== 'ALL' && r.gestor !== state.weeklyFilters.gestor) return false;
        if (state.weeklyFilters.eventType !== 'ALL' && r.tipoEvento !== state.weeklyFilters.eventType) return false;
        return true;
      })
      .sort((a, b) => {
        const dCmp = a.date.localeCompare(b.date);
        if (dCmp !== 0) return dCmp;
        const sA = state.salons.find((s) => s.id === a.salonId);
        const sB = state.salons.find((s) => s.id === b.salonId);
        return ((sA && sA.order) || 99) - ((sB && sB.order) || 99);
      });

    const serviceKeys = [
      'desayuno', 'refrigerioAm', 'almuerzo', 'refrigerioPm',
      'cena', 'estacionCafe', 'alojamiento'
    ];
    const services = {};
    serviceKeys.forEach((k) => { services[k] = { events: 0, pax: 0 }; });

    let totalPax = 0;
    events.forEach((ev) => {
      const pax = Number(ev.cantidadPax) || 0;
      totalPax += pax;
      serviceKeys.forEach((k) => {
        if (ev[k] === 'SÍ') {
          services[k].events += 1;
          services[k].pax += pax;
        }
      });
    });

    const totalPossibleSlots = weekInfo.dates.length * activeSalons.length;
    const occupancyPct = totalPossibleSlots > 0 ? Math.round((events.length / totalPossibleSlots) * 100) : 0;

    return {
      weekInfo,
      events,
      kpis: {
        totalEvents: events.length,
        totalPax,
        occupancyPct,
        totalPossibleSlots,
        services
      }
    };
  }

  function renderWeeklyModule() {
    populateWeeklySelect();
    const { weekInfo, events, kpis } = computeWeeklyData();

    document.getElementById('weeklyTableTitle').textContent = `Programación Condensada — ${weekInfo.label}`;
    document.getElementById('weeklyTableSubtitle').textContent =
      `${kpis.totalEvents} evento(s) confirmado(s) · ${kpis.totalPax.toLocaleString('es-CO')} PAX acumulados · Haga clic en cualquier fila para ver o editar.`;

    // KPIs y Consolidado A&B
    const abItems = [
      { key: 'desayuno', label: 'Desayunos' },
      { key: 'refrigerioAm', label: 'Refrigerios AM' },
      { key: 'almuerzo', label: 'Almuerzos' },
      { key: 'refrigerioPm', label: 'Refrigerios PM' },
      { key: 'cena', label: 'Cenas' },
      { key: 'estacionCafe', label: 'Estaciones de Café' },
      { key: 'alojamiento', label: 'Alojamiento' }
    ];

    document.getElementById('weeklyKpisSection').innerHTML = `
      <div class="weekly-kpi-grid">
        <div class="wk-kpi-card">
          <div class="wk-kpi-title">Eventos Confirmados (Semana ${weekInfo.weekNumber})</div>
          <div class="wk-kpi-num">${kpis.totalEvents}</div>
          <div class="wk-kpi-sub">${weekInfo.dates.length} días (${weekInfo.start} al ${weekInfo.end})</div>
        </div>
        <div class="wk-kpi-card accent-lime">
          <div class="wk-kpi-title">Total PAX Acumulados</div>
          <div class="wk-kpi-num">${kpis.totalPax.toLocaleString('es-CO')}</div>
          <div class="wk-kpi-sub">Asistentes programados en la semana</div>
        </div>
        <div class="wk-kpi-card">
          <div class="wk-kpi-title">Ocupación 11 Salones</div>
          <div class="wk-kpi-num">${kpis.occupancyPct}%</div>
          <div class="wk-kpi-sub">${kpis.totalEvents} de ${kpis.totalPossibleSlots} bloques salón-día</div>
        </div>
        <div class="wk-kpi-card accent-lime">
          <div class="wk-kpi-title">Eventos con Alojamiento</div>
          <div class="wk-kpi-num">${kpis.services.alojamiento.events}</div>
          <div class="wk-kpi-sub">${kpis.services.alojamiento.pax.toLocaleString('es-CO')} PAX asociados a hospedaje</div>
        </div>
      </div>

      <div class="weekly-ab-panel">
        <div class="weekly-ab-title">Consolidado Semanal de Alimentos, Bebidas y Alojamiento (Eventos y PAX)</div>
        <div class="weekly-ab-grid">
          ${abItems.map((item) => {
            const st = kpis.services[item.key];
            return `
              <div class="ab-stat-box">
                <div class="ab-stat-label">${item.label}</div>
                <div class="ab-stat-val">${st.events} ev. · ${st.pax.toLocaleString('es-CO')} pax</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    // Vista Matriz (Espacios × Días) estilo cuadrante operativo
    const matrixWrap = document.getElementById('weeklyMatrixWrap');
    const listWrap = document.getElementById('weeklyListWrap');
    matrixWrap.classList.toggle('hidden', state.weeklyViewMode !== 'matrix');
    listWrap.classList.toggle('hidden', state.weeklyViewMode !== 'list');

    const activeSalons = getActiveSalons();
    const visibleSalonsForMatrix = state.weeklyFilters.salonId === 'ALL'
      ? activeSalons
      : activeSalons.filter((s) => s.id === state.weeklyFilters.salonId);

    const eventsMap = new Map();
    const dayPaxTotals = new Map();
    weekInfo.dates.forEach((d) => dayPaxTotals.set(d, 0));
    events.forEach((ev) => {
      eventsMap.set(`${ev.date}__${ev.salonId}`, ev);
      dayPaxTotals.set(ev.date, (dayPaxTotals.get(ev.date) || 0) + (Number(ev.cantidadPax) || 0));
    });

    const bannerTitle = Exporter.formatWeekBannerTitle(weekInfo);
    const dayHeadersHtml = weekInfo.dates
      .map((d) => `<th class="mtx-day-th">${escapeHtml(Data.formatFullDateSpanish(d))}</th>`)
      .join('');

    const matrixRowsHtml = visibleSalonsForMatrix.map((salon) => {
      const cellsHtml = weekInfo.dates.map((d) => {
        const ev = eventsMap.get(`${d}__${salon.id}`);
        if (!ev) {
          return `<td class="mtx-empty-cell" data-action="reserve" data-date="${d}" data-salon="${escapeHtml(salon.id)}" title="Disponible — clic para reservar"></td>`;
        }
        return `
          <td class="mtx-event-cell" data-edit-id="${escapeHtml(ev.id)}" title="${escapeHtml(ev.empresa)} · Gestor: ${escapeHtml(ev.gestor)} · Clic para ver o editar">
            <div class="mtx-top-row">
              <span class="mtx-emp">${escapeHtml(String(ev.empresa || '').toUpperCase())}</span>
              <span class="mtx-pax">${ev.cantidadPax}</span>
            </div>
            <div class="mtx-srv-line">${escapeHtml(Exporter.getMatrixServiceLine(ev))}</div>
          </td>
        `;
      }).join('');

      return `
        <tr>
          <td class="mtx-space-td">${escapeHtml(salon.name)}</td>
          ${cellsHtml}
        </tr>
      `;
    }).join('');

    const matrixTotalsHtml = weekInfo.dates
      .map((d) => `<td class="mtx-total-val">${dayPaxTotals.get(d) || 0}</td>`)
      .join('');

    matrixWrap.innerHTML = `
      <table class="weekly-matrix-table">
        <thead>
          <tr>
            <th class="mtx-corner-th"></th>
            <th colspan="${weekInfo.dates.length}" class="mtx-banner-th">${escapeHtml(bannerTitle)}</th>
          </tr>
          <tr>
            <th class="mtx-space-th">ESPACIOS</th>
            ${dayHeadersHtml}
          </tr>
        </thead>
        <tbody>
          ${matrixRowsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td class="mtx-total-lbl">TOTAL PAX</td>
            ${matrixTotalsHtml}
          </tr>
        </tfoot>
      </table>
    `;

    // Tabla lista detallada agrupada por día (lunes a domingo)
    const tbody = document.getElementById('weeklyTableBody');
    if (events.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="10" style="text-align:center; padding: 28px; color: #64748b;">
            No hay eventos confirmados en la ${escapeHtml(weekInfo.label)} con los filtros seleccionados.
          </td>
        </tr>
      `;
      return;
    }

    let html = '';
    let lastDate = '';

    events.forEach((ev) => {
      if (ev.date !== lastDate) {
        lastDate = ev.date;
        html += `
          <tr class="weekly-day-group-row">
            <td colspan="10">${escapeHtml(Data.formatFullDateSpanish(ev.date).toUpperCase())}</td>
          </tr>
        `;
      }

      const salon = state.salons.find((s) => s.id === ev.salonId);
      const srvTags = Exporter.getCompactServicesList(ev).map((tag) => {
        const cls = tag === 'VB/SON' ? 'av' : tag === 'ALOJ' ? 'lodging' : '';
        return `<span class="srv-tag ${cls}">${escapeHtml(tag)}</span>`;
      }).join('');

      html += `
        <tr class="weekly-event-row" data-edit-id="${escapeHtml(ev.id)}" title="Clic para ver o editar reserva">
          <td><strong>${escapeHtml(Data.formatShortDateSpanish(ev.date))}</strong><br/><span style="color:#64748b;font-size:0.7rem;">${ev.date}</span></td>
          <td><strong>${escapeHtml(salon ? salon.name : ev.salonId)}</strong></td>
          <td><strong>${escapeHtml(ev.empresa)}</strong><br/><span style="color:#64748b;font-size:0.7rem;">NIT: ${escapeHtml(ev.nitCc)}</span></td>
          <td style="text-align:center;"><strong>${ev.cantidadPax}</strong></td>
          <td>${escapeHtml(ev.acomodacion)}</td>
          <td>${escapeHtml(ev.tipoEvento)}</td>
          <td><div class="srv-tags-wrap">${srvTags || '<span style="color:#94a3b8;">Ninguno</span>'}</div></td>
          <td><strong>H:</strong> ${escapeHtml(ev.herculesTicket)}<br/><strong>Z:</strong> ${escapeHtml(ev.reservaZeus)}</td>
          <td>${escapeHtml(ev.gestor)}</td>
          <td>${escapeHtml(ev.observaciones)}</td>
        </tr>
      `;
    });

    tbody.innerHTML = html;
  }

  function getWeeklyFilterSummaryText() {
    const salonName = state.weeklyFilters.salonId === 'ALL'
      ? 'Todos'
      : (state.salons.find((s) => s.id === state.weeklyFilters.salonId) || {}).name || state.weeklyFilters.salonId;
    return `Salón=${salonName}, Gestor=${state.weeklyFilters.gestor}, Tipo=${state.weeklyFilters.eventType}`;
  }

  function copyWeeklySummaryToClipboard() {
    const { weekInfo, events, kpis } = computeWeeklyData();
    const text = Exporter.buildWeeklySummaryText({
      weekInfo,
      salons: state.salons,
      events,
      kpis
    });

    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Resumen semanal copiado al portapapeles (listo para WhatsApp o correo).');
      } catch (_) {
        showToast('No se pudo copiar automáticamente.', 'error');
      }
      document.body.removeChild(ta);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('Resumen semanal copiado al portapapeles (listo para WhatsApp o correo).'))
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /* =========================================================================
   * MODAL DE RESERVA (23 CAMPOS + ACOMODACIÓN FILTRADA POR SALÓN + VALIDACIÓN)
   * ========================================================================= */
  function buildModalThreeColumnsHtml() {
    const container = document.getElementById('dynamicThreeColsContainer');
    container.innerHTML = Data.BOOK_COLUMNS.map((col) => {
      const fieldsHtml = col.fields.map((f) => {
        const isReq = f.required !== false;
        const reqAttr = isReq ? 'required' : '';
        const reqBadge = isReq ? '<span class="req">*</span>' : '<span class="opt-tag">(Opcional)</span>';
        let inputHtml = '';

        if (f.type === 'yes-no') {
          inputHtml = `
            <select id="field_${f.key}" name="${f.key}" ${reqAttr}>
              <option value="">-- Seleccionar SÍ / NO --</option>
              <option value="SÍ">SÍ</option>
              <option value="NO">NO</option>
            </select>
          `;
        } else if (f.type === 'accommodation') {
          inputHtml = `
            <select id="field_${f.key}" name="${f.key}" ${reqAttr}>
              <option value="">-- Seleccionar acomodación --</option>
            </select>
            <div class="field-hint" id="accommodationCapHint"></div>
          `;
        } else if (f.type === 'select') {
          const emptyLbl = f.key === 'gestor' ? '-- Seleccionar gestor --' : '-- Seleccionar opción --';
          inputHtml = `
            <select id="field_${f.key}" name="${f.key}" ${reqAttr}>
              <option value="">${emptyLbl}</option>
              ${f.options.map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
            </select>
          `;
        } else if (f.type === 'deposit') {
          const chips = Data.DEPOSIT_STATUS_OPTIONS.map(
            (st) => `<button type="button" class="deposit-chip" data-deposit-preset="${escapeHtml(st)}">${escapeHtml(st)}</button>`
          ).join('');
          inputHtml = `
            <input type="text" id="field_${f.key}" name="${f.key}" placeholder="${escapeHtml(f.placeholder)}" ${reqAttr} />
            <div class="deposit-chips">${chips}</div>
          `;
        } else if (f.type === 'pax') {
          inputHtml = `<input type="number" id="field_${f.key}" name="${f.key}" min="1" step="1" placeholder="${escapeHtml(f.placeholder)}" ${reqAttr} />`;
        } else {
          const inputMode = (f.type.startsWith('phone') || f.type.startsWith('numeric')) ? 'numeric' : 'text';
          inputHtml = `<input type="text" id="field_${f.key}" name="${f.key}" inputmode="${inputMode}" placeholder="${escapeHtml(f.placeholder || '')}" ${reqAttr} />`;
        }

        return `
          <div class="form-field" data-field-wrapper="${f.key}">
            <label for="field_${f.key}">${escapeHtml(f.label)} ${reqBadge}</label>
            ${inputHtml}
            <div class="field-error" id="error_${f.key}"></div>
          </div>
        `;
      }).join('');

      return `
        <div class="form-col-card">
          <div class="form-col-header">${escapeHtml(col.title)}</div>
          <div class="form-col-fields">${fieldsHtml}</div>
        </div>
      `;
    }).join('');
  }

  function populateModalSalonSelect(selectedSalonId) {
    const select = document.getElementById('field_salonId');
    const availableSalons = state.salons
      .filter((s) => s.active !== false || s.id === selectedSalonId)
      .sort((a, b) => (a.order || 999) - (b.order || 999));

    select.innerHTML = availableSalons.map((s) => {
      const capText = Data.formatSalonCapacitiesSummary(s);
      return `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(capText)})${s.active === false ? ' [Inactivo]' : ''}</option>`;
    }).join('');

    if (selectedSalonId && availableSalons.some((s) => s.id === selectedSalonId)) {
      select.value = selectedSalonId;
    } else if (availableSalons.length > 0) {
      select.value = availableSalons[0].id;
    }
  }

  function populateModalAccommodationSelect(preserveValue = null) {
    const salonId = document.getElementById('field_salonId').value;
    const salon = state.salons.find((s) => s.id === salonId);
    const accSelect = document.getElementById('field_acomodacion');
    const currentVal = preserveValue !== null ? preserveValue : accSelect.value;

    const allowed = Data.getSalonAllowedAccommodations(salon);
    accSelect.innerHTML = `<option value="">-- Seleccionar acomodación --</option>` +
      allowed.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join('');

    accSelect.value = allowed.includes(currentVal) ? currentVal : '';
    updateAccommodationPreview();
  }

  function updateAccommodationPreview() {
    const salonId = document.getElementById('field_salonId').value;
    const salon = state.salons.find((s) => s.id === salonId);
    const accVal = document.getElementById('field_acomodacion').value;
    const hintEl = document.getElementById('accommodationCapHint');
    const previewEl = document.getElementById('accommodationVisualPreview');

    if (!salon || !accVal) {
      hintEl.textContent = '';
      previewEl.classList.add('hidden');
      previewEl.innerHTML = '';
      return;
    }

    hintEl.textContent = '';
    previewEl.classList.remove('hidden');
    previewEl.innerHTML = `
      ${getAccommodationSvg(accVal)}
      <div>
        <strong>${escapeHtml(salon.officialName || salon.name)}</strong><br/>
        <span>${escapeHtml(accVal)}</span>
      </div>
    `;
  }

  function updateModalSlotIndicators() {
    const dateVal = document.getElementById('field_date').value;
    const salonId = document.getElementById('field_salonId').value;
    const salon = state.salons.find((s) => s.id === salonId);

    const dateHint = document.getElementById('dateHumanLabel');
    dateHint.textContent = (dateVal >= '2027-01-01' && dateVal <= '2027-12-31')
      ? Data.formatFullDateSpanish(dateVal)
      : 'Fecha fuera del rango 2027';

    const capHint = document.getElementById('salonCapacityHint');
    capHint.textContent = salon
      ? `${salon.officialName || salon.name} — ${Data.formatSalonCapacitiesSummary(salon)}`
      : '';

    const badge = document.getElementById('modalSlotStatusBadge');
    const conflict = state.reservations.find(
      (r) => r.date === dateVal && r.salonId === salonId && r.id !== state.editingId
    );
    if (conflict) {
      badge.className = 'slot-status-badge conflict';
      badge.textContent = `CRUCE: Ocupado por ${conflict.empresa}`;
    } else {
      badge.className = 'slot-status-badge ok';
      badge.textContent = state.editingId ? 'Editando reserva CONFIRMADA' : 'Salón disponible para reserva';
    }
  }

  function clearValidationUI() {
    document.getElementById('validationSummaryBanner').classList.add('hidden');
    document.getElementById('validationErrorList').innerHTML = '';
    document.querySelectorAll('#reservationForm .form-field').forEach((w) => w.classList.remove('field-invalid'));
    document.querySelectorAll('#reservationForm .field-error').forEach((el) => { el.textContent = ''; });
  }

  function applyValidationUI(result) {
    clearValidationUI();
    if (result.valid) return;

    const banner = document.getElementById('validationSummaryBanner');
    const list = document.getElementById('validationErrorList');
    const heading = document.getElementById('validationBannerHeading');

    heading.textContent = `Guardado bloqueado: ${result.pendingLabels.length} campo(s) pendiente(s) o con error:`;
    list.innerHTML = result.pendingLabels.map((item) => `
      <li>
        <button type="button" data-focus-field="${escapeHtml(item.key)}">
          <strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.message)}
        </button>
      </li>
    `).join('');
    banner.classList.remove('hidden');

    Object.entries(result.errors).forEach(([key, msg]) => {
      const wrapper = document.querySelector(`#reservationForm [data-field-wrapper="${key}"]`);
      const errEl = document.getElementById(`error_${key}`);
      if (wrapper) wrapper.classList.add('field-invalid');
      if (errEl) errEl.textContent = msg;
    });
  }

  function collectFormData() {
    const data = {
      date: document.getElementById('field_date').value,
      salonId: document.getElementById('field_salonId').value
    };
    for (const field of Data.ALL_FIELDS) {
      const el = document.getElementById(`field_${field.key}`);
      data[field.key] = el ? el.value : '';
    }
    return data;
  }

  function openReservationModal({ mode, dateStr, salonId, reservationId = null }) {
    state.editingId = reservationId;
    state.hasAttemptedSubmit = false;
    clearValidationUI();

    const modal = document.getElementById('reservationModal');
    const titleEl = document.getElementById('resModalTitle');
    const deleteBtn = document.getElementById('btnDeleteReservation');
    const tracePanel = document.getElementById('traceabilityPanel');
    const traceContent = document.getElementById('traceabilityContent');

    const existing = reservationId ? state.reservations.find((r) => r.id === reservationId) : null;
    const targetDate = existing ? existing.date : Data.clampDate2027(dateStr || state.selectedDate);
    const targetSalon = existing ? existing.salonId : (salonId || (getActiveSalons()[0] && getActiveSalons()[0].id));

    document.getElementById('field_date').value = targetDate;
    populateModalSalonSelect(targetSalon);
    populateModalAccommodationSelect(existing ? existing.acomodacion : '');

    for (const field of Data.ALL_FIELDS) {
      if (field.key === 'acomodacion') continue;
      const el = document.getElementById(`field_${field.key}`);
      if (el) {
        el.value = existing && existing[field.key] !== undefined ? existing[field.key] : '';
      }
    }

    if (mode === 'edit' && existing) {
      titleEl.textContent = `Editar Reserva CONFIRMADA – ${existing.empresa}`;
      deleteBtn.classList.remove('hidden');
      tracePanel.classList.remove('hidden');
      const historyItems = (existing.history || []).slice().reverse().map((h) => `
        <li><strong>${escapeHtml(h.action)}</strong> el ${escapeHtml(Data.formatTimestampSpanish(h.at))} por <em>${escapeHtml(h.by)}</em></li>
      `).join('');
      traceContent.innerHTML = `
        <div><strong>Estado:</strong> CONFIRMADA · <strong>Creada:</strong> ${escapeHtml(Data.formatTimestampSpanish(existing.createdAt))} · <strong>Último guardado por:</strong> ${escapeHtml(existing.savedBy)}</div>
        <ul>${historyItems}</ul>
      `;
    } else {
      titleEl.textContent = 'Nueva Reserva – Libro de Eventos 2027';
      deleteBtn.classList.add('hidden');
      tracePanel.classList.add('hidden');
      traceContent.innerHTML = '';
    }

    updateModalSlotIndicators();
    updateAccommodationPreview();
    modal.classList.remove('hidden');
    modal.querySelector('.modal-body').scrollTop = 0;
  }

  function handleReservationSubmit(e) {
    e.preventDefault();
    state.hasAttemptedSubmit = true;

    const formData = collectFormData();
    const result = Validation.validateReservation(formData, state.salons, state.reservations, state.editingId);

    if (!result.valid) {
      applyValidationUI(result);
      document.querySelector('#reservationModal .modal-body').scrollTop = 0;
      showToast('Guardado bloqueado: revise los campos resaltados en rojo.', 'error');
      return;
    }

    const nowIso = new Date().toISOString();
    const normalizedData = {
      date: formData.date,
      salonId: formData.salonId,
      status: 'CONFIRMADA'
    };
    for (const field of Data.ALL_FIELDS) {
      const raw = String(formData[field.key]).trim();
      normalizedData[field.key] = field.key === 'cantidadPax' ? Number(raw) : raw;
    }

    if (state.editingId) {
      const idx = state.reservations.findIndex((r) => r.id === state.editingId);
      if (idx !== -1) {
        const prev = state.reservations[idx];
        const history = Array.isArray(prev.history) ? [...prev.history] : [];
        history.push({ action: 'CONFIRMADA (MODIFICADA)', at: nowIso, by: state.activeUser });
        state.reservations[idx] = {
          ...prev,
          ...normalizedData,
          updatedAt: nowIso,
          savedBy: state.activeUser,
          history
        };
      }
      showToast(`Reserva CONFIRMADA y actualizada (${state.activeUser}).`);
    } else {
      const newRes = {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...normalizedData,
        createdAt: nowIso,
        updatedAt: nowIso,
        savedBy: state.activeUser,
        history: [{ action: 'CONFIRMADA (CREADA)', at: nowIso, by: state.activeUser }]
      };
      state.reservations.push(newRes);
      showToast(`Reserva CONFIRMADA para ${normalizedData.empresa}.`);
    }

    Storage.saveReservations(state.reservations);
    const savedId = state.editingId || (state.reservations[state.reservations.length - 1] && state.reservations[state.reservations.length - 1].id);
    if (savedId && state.oneDrive.deletedIds[savedId]) {
      delete state.oneDrive.deletedIds[savedId];
    }
    state.selectedDate = normalizedData.date;
    state.selectedWeekNumber = Data.getWeekNumberForDate(normalizedData.date);
    document.getElementById('exactDateInput').value = state.selectedDate;
    closeModal('reservationModal');
    refreshCurrentView();
    syncPushToOneDrive(true);
  }

  function handleDeleteReservation() {
    if (!state.editingId) return;
    const existing = state.reservations.find((r) => r.id === state.editingId);
    if (!existing) return;

    if (!global.confirm(`¿Confirma eliminar la reserva de "${existing.empresa}" del ${existing.date}?`)) {
      return;
    }

    state.oneDrive.deletedIds[existing.id] = new Date().toISOString();
    state.reservations = state.reservations.filter((r) => r.id !== state.editingId);
    Storage.saveReservations(state.reservations);
    closeModal('reservationModal');
    refreshCurrentView();
    showToast(`Reserva de ${existing.empresa} eliminada.`);
    syncPushToOneDrive(true);
  }

  function refreshCurrentView() {
    renderFilterSelects();
    if (state.activeModule === 'weekly') {
      renderWeeklyModule();
    } else {
      renderBook();
    }
  }

  /* =========================================================================
   * SINCRONIZACIÓN AUTOMÁTICA CON ONEDRIVE (FILE SYSTEM ACCESS API)
   * ========================================================================= */
  function updateOneDriveUI() {
    const pill = document.getElementById('btnOneDriveSync');
    const pillText = document.getElementById('oneDrivePillText');
    const quickPull = document.getElementById('btnOneDriveQuickPull');
    const noticeBox = document.getElementById('oneDriveSupportNotice');
    const statusText = document.getElementById('odModalStatusText');
    const fileNameEl = document.getElementById('odModalFileName');
    const lastSyncEl = document.getElementById('odModalLastSync');
    const reconnectBox = document.getElementById('odReconnectBox');
    const savedLabel = document.getElementById('odSavedFileLabel');
    const connectedActions = document.getElementById('odConnectedActions');
    const btnCreate = document.getElementById('btnOdCreateFile');
    const btnLink = document.getElementById('btnOdLinkFile');

    if (!OneDrive) return;
    const support = OneDrive.isSupported();

    pill.className = `onedrive-pill state-${state.oneDrive.status}`;
    if (state.oneDrive.status === 'connected') {
      pillText.textContent = `OneDrive: ${state.oneDrive.fileName || 'Conectado'}`;
      quickPull.classList.remove('hidden');
      statusText.textContent = 'Conectado y sincronizando automáticamente';
      fileNameEl.textContent = state.oneDrive.fileName || 'Archivo vinculado';
      lastSyncEl.textContent = state.oneDrive.lastSyncAt ? Data.formatTimestampSpanish(state.oneDrive.lastSyncAt) : 'Reciente';
      reconnectBox.classList.add('hidden');
      connectedActions.classList.remove('hidden');
    } else if (state.oneDrive.status === 'reconnect') {
      pillText.textContent = 'OneDrive: Reconectar';
      quickPull.classList.add('hidden');
      statusText.textContent = 'Esperando autorización para reconectar';
      fileNameEl.textContent = (state.oneDrive.savedHandle && state.oneDrive.savedHandle.name) || 'Archivo recordado';
      lastSyncEl.textContent = 'Pendiente de autorización';
      savedLabel.textContent = fileNameEl.textContent;
      reconnectBox.classList.remove('hidden');
      connectedActions.classList.add('hidden');
    } else if (state.oneDrive.status === 'error') {
      pillText.textContent = 'OneDrive: Revisar';
      quickPull.classList.add('hidden');
      statusText.textContent = 'Error de acceso al archivo (reintente vincular)';
      fileNameEl.textContent = state.oneDrive.fileName || 'Ninguno';
      lastSyncEl.textContent = state.oneDrive.lastSyncAt ? Data.formatTimestampSpanish(state.oneDrive.lastSyncAt) : '—';
      reconnectBox.classList.add('hidden');
      connectedActions.classList.add('hidden');
    } else {
      pillText.textContent = 'OneDrive: Sin conectar';
      quickPull.classList.add('hidden');
      statusText.textContent = 'Sin conectar (usando solo almacenamiento local del navegador)';
      fileNameEl.textContent = 'Ninguno';
      lastSyncEl.textContent = '—';
      reconnectBox.classList.add('hidden');
      connectedActions.classList.add('hidden');
    }

    if (!support.supported) {
      noticeBox.classList.remove('hidden');
      noticeBox.innerHTML = `
        <strong>⚠️ Contexto requerido para OneDrive automático:</strong><br/>
        ${escapeHtml(support.message)}<br/>
        <span>Abra la aplicación desde <strong>https://jhonisalas11-ship-it.github.io/Libro-de-Eventos-Quirama-2027/</strong> (GitHub Pages) en Edge o Chrome para vincular su carpeta de OneDrive.</span>
      `;
      btnCreate.disabled = true;
      btnLink.disabled = true;
    } else if (global.location.protocol === 'file:') {
      noticeBox.classList.remove('hidden');
      noticeBox.innerHTML = `
        <strong>💡 Recomendación para sincronización entre equipos:</strong><br/>
        Para evitar bloqueos de seguridad del navegador en <code>file://</code> y recordar automáticamente el archivo entre sesiones, abra la app desde GitHub Pages:<br/>
        <a href="https://jhonisalas11-ship-it.github.io/Libro-de-Eventos-Quirama-2027/" target="_blank" rel="noopener"><strong>https://jhonisalas11-ship-it.github.io/Libro-de-Eventos-Quirama-2027/</strong></a>
      `;
      btnCreate.disabled = false;
      btnLink.disabled = false;
    } else {
      noticeBox.classList.add('hidden');
      noticeBox.innerHTML = '';
      btnCreate.disabled = false;
      btnLink.disabled = false;
    }
  }

  function buildSyncPayload() {
    const payload = Storage.buildBackupPayload(state.salons, state.reservations, state.activeUser);
    payload.deletedIds = state.oneDrive.deletedIds || {};
    return payload;
  }

  async function syncPullFromOneDrive(silent = false) {
    if (!state.oneDrive.handle || !OneDrive) return false;
    try {
      const ok = await OneDrive.ensurePermission(state.oneDrive.handle, 'readwrite');
      if (!ok) {
        state.oneDrive.status = 'reconnect';
        state.oneDrive.savedHandle = state.oneDrive.handle;
        updateOneDriveUI();
        if (!silent) showToast('Autorice el acceso al archivo de OneDrive para sincronizar.', 'error');
        return false;
      }

      const res = await OneDrive.readFilePayload(state.oneDrive.handle);
      if (res.empty) {
        await syncPushToOneDrive(true);
        return true;
      }

      const remote = res.payload;
      const mergedDeleted = { ...state.oneDrive.deletedIds, ...(remote.deletedIds || {}) };
      state.oneDrive.deletedIds = mergedDeleted;

      if (Array.isArray(remote.salons) && remote.salons.length > 0) {
        state.salons = remote.salons;
        Storage.saveSalons(state.salons);
      }

      state.reservations = OneDrive.mergeReservations(
        state.reservations,
        remote.reservations,
        mergedDeleted
      );
      Storage.saveReservations(state.reservations);

      state.oneDrive.status = 'connected';
      state.oneDrive.fileName = res.fileName;
      state.oneDrive.lastModified = res.lastModified;
      state.oneDrive.lastSyncAt = new Date().toISOString();
      updateOneDriveUI();
      refreshCurrentView();

      if (!silent) {
        showToast(`Sincronizado desde OneDrive (${state.reservations.length} reservas).`);
      }
      return true;
    } catch (err) {
      console.error('Error leyendo archivo OneDrive:', err);
      state.oneDrive.status = 'error';
      updateOneDriveUI();
      if (!silent) showToast(`Error al leer OneDrive: ${err.message}`, 'error');
      return false;
    }
  }

  async function syncPushToOneDrive(silent = false) {
    if (!state.oneDrive.handle || state.oneDrive.status !== 'connected' || !OneDrive) return false;
    try {
      const ok = await OneDrive.ensurePermission(state.oneDrive.handle, 'readwrite');
      if (!ok) {
        state.oneDrive.status = 'reconnect';
        state.oneDrive.savedHandle = state.oneDrive.handle;
        updateOneDriveUI();
        return false;
      }

      // Verificar si otro coordinador modificó el archivo en OneDrive antes de escribir
      const currentFile = await state.oneDrive.handle.getFile();
      if (state.oneDrive.lastModified && currentFile.lastModified > state.oneDrive.lastModified) {
        const remoteRes = await OneDrive.readFilePayload(state.oneDrive.handle);
        if (!remoteRes.empty && remoteRes.payload) {
          const mergedDeleted = { ...state.oneDrive.deletedIds, ...(remoteRes.payload.deletedIds || {}) };
          state.oneDrive.deletedIds = mergedDeleted;
          state.reservations = OneDrive.mergeReservations(
            state.reservations,
            remoteRes.payload.reservations,
            mergedDeleted
          );
          Storage.saveReservations(state.reservations);
          refreshCurrentView();
        }
      }

      const writeRes = await OneDrive.writePayload(state.oneDrive.handle, buildSyncPayload());
      state.oneDrive.lastModified = writeRes.lastModified;
      state.oneDrive.fileName = writeRes.fileName;
      state.oneDrive.lastSyncAt = new Date().toISOString();
      state.oneDrive.status = 'connected';
      updateOneDriveUI();

      if (!silent) {
        showToast(`Cambios guardados en OneDrive (${writeRes.fileName}).`);
      }
      return true;
    } catch (err) {
      console.error('Error escribiendo archivo OneDrive:', err);
      state.oneDrive.status = 'error';
      updateOneDriveUI();
      if (!silent) showToast(`Error al guardar en OneDrive: ${err.message}`, 'error');
      return false;
    }
  }

  async function connectOneDriveHandle(handle, pushLocalFirst = false) {
    const granted = await OneDrive.ensurePermission(handle, 'readwrite');
    if (!granted) {
      showToast('No se concedió permiso de lectura/escritura sobre el archivo.', 'error');
      return;
    }
    await OneDrive.saveHandle(handle);
    state.oneDrive.handle = handle;
    state.oneDrive.savedHandle = handle;
    state.oneDrive.fileName = handle.name;
    state.oneDrive.status = 'connected';

    if (pushLocalFirst) {
      state.oneDrive.lastModified = 0;
      await syncPushToOneDrive(false);
    } else {
      await syncPullFromOneDrive(false);
    }
    updateOneDriveUI();
  }

  async function initOneDriveSync() {
    if (!OneDrive) return;
    const support = OneDrive.isSupported();
    if (!support.supported) {
      state.oneDrive.status = 'disconnected';
      updateOneDriveUI();
      return;
    }

    const saved = await OneDrive.getSavedHandle();
    if (saved) {
      state.oneDrive.savedHandle = saved;
      const perm = await OneDrive.queryPermission(saved, 'readwrite');
      if (perm === 'granted') {
        state.oneDrive.handle = saved;
        state.oneDrive.fileName = saved.name;
        state.oneDrive.status = 'connected';
        await syncPullFromOneDrive(true);
      } else {
        state.oneDrive.status = 'reconnect';
        state.oneDrive.fileName = saved.name;
      }
    }
    updateOneDriveUI();

    // Revisión periódica cada 20s por cambios hechos desde otro PC en OneDrive
    global.setInterval(async () => {
      if (state.oneDrive.status !== 'connected' || !state.oneDrive.handle) return;
      const modalOpen = !document.getElementById('reservationModal').classList.contains('hidden');
      if (modalOpen) return;
      try {
        const f = await state.oneDrive.handle.getFile();
        if (f.lastModified > state.oneDrive.lastModified) {
          await syncPullFromOneDrive(true);
          showToast('Nuevos cambios sincronizados automáticamente desde OneDrive.');
        }
      } catch (_) {
        // Ignorar temporalmente si OneDrive está bloqueando el archivo durante sincronización
      }
    }, 20000);
  }

  /* =========================================================================
   * CONFIGURACIÓN DE LOS 11 SALONES Y AFOROS POR ACOMODACIÓN
   * ========================================================================= */
  function renderSalonsConfigTable() {
    const tbody = document.getElementById('salonsTableBody');
    const sorted = [...state.salons].sort((a, b) => (a.order || 999) - (b.order || 999));

    tbody.innerHTML = sorted.map((s) => {
      const caps = s.capacities || {};
      const usageCount = state.reservations.filter((r) => r.salonId === s.id).length;
      const cfgBadge = s.configurable ? '<span class="salon-cfg-badge">Configurable</span>' : '';
      return `
        <tr data-salon-row="${escapeHtml(s.id)}">
          <td><strong>${s.order}</strong></td>
          <td>
            <input type="text" class="cfg-salon-name" value="${escapeHtml(s.name)}" />
            <div class="salon-official-sub">${escapeHtml(s.officialName || s.name)} ${cfgBadge}</div>
          </td>
          <td><input type="number" class="cfg-cap-teatro" min="0" value="${caps['Tipo Teatro'] || ''}" placeholder="N/A" /></td>
          <td><input type="number" class="cfg-cap-aula" min="0" value="${caps['Tipo Aula'] || ''}" placeholder="N/A" /></td>
          <td><input type="number" class="cfg-cap-u" min="0" value="${caps['Tipo U'] || ''}" placeholder="N/A" /></td>
          <td><input type="number" class="cfg-cap-esp" min="0" value="${caps['Montaje Especial'] || ''}" placeholder="N/A" /></td>
          <td>
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" class="cfg-salon-active" ${s.active !== false ? 'checked' : ''} />
              <span>${s.active !== false ? 'Sí' : 'No'}</span>
            </label>
          </td>
          <td style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-primary cfg-save-salon">Guardar</button>
            <button type="button" class="btn btn-xs btn-danger cfg-del-salon" ${usageCount > 0 ? 'disabled title="Tiene reservas asociadas"' : ''}>
              Eliminar (${usageCount})
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  /* =========================================================================
   * EXPORTACIÓN LIBRO DIARIO
   * ========================================================================= */
  function updateExportPreviewInfo() {
    const scope = document.getElementById('exportScopeSelect').value;
    const applyFilters = document.getElementById('exportApplyActiveFilters').checked;
    const dates = getVisibleDates(scope);
    const salons = applyFilters ? getFilteredSalons() : getActiveSalons();
    const map = getFilteredReservationsMap(applyFilters);

    let count = 0;
    for (const d of dates) {
      for (const s of salons) {
        if (map.has(`${d}__${s.id}`)) count += 1;
      }
    }

    const scopeLabel = scope === 'day' ? 'Día' : scope === 'month' ? 'Mes' : 'Semana';
    document.getElementById('exportPreviewInfo').innerHTML = `
      <strong>Resumen de exportación (${scopeLabel}):</strong><br />
      • Fechas incluidas: <strong>${dates.length} día(s)</strong> (${dates[0]} a ${dates[dates.length - 1]})<br />
      • Salones incluidos: <strong>${salons.length}</strong><br />
      • Reservas confirmadas: <strong>${count}</strong>
    `;
  }

  function runBookExport(format) {
    const scope = document.getElementById('exportScopeSelect').value;
    const applyFilters = document.getElementById('exportApplyActiveFilters').checked;
    const dates = getVisibleDates(scope);
    const salons = applyFilters ? getFilteredSalons() : getActiveSalons();
    const reservationsMap = getFilteredReservationsMap(applyFilters);

    const monthName = Data.MONTHS_ES[Data.parseISODate(state.selectedDate).getMonth()];
    const scopeLabel = scope === 'day'
      ? `Dia_${state.selectedDate}`
      : scope === 'month'
        ? `Mes_${monthName}_2027`
        : `Semana_${dates[0]}_al_${dates[dates.length - 1]}`;

    const filterSummary = applyFilters
      ? `Búsqueda="${state.filters.search || 'Ninguna'}", Salón=${state.filters.salonId}, Tipo=${state.filters.eventType}`
      : 'Sin filtros';

    const payload = { dates, salons, reservationsMap, scopeLabel, filterSummary };

    if (format === 'xlsx') {
      Exporter.exportBookToXlsx(payload);
      showToast('Archivo Excel (.xlsx) del libro diario descargado.');
    } else {
      closeModal('exportModal');
      Exporter.exportBookToPdf(payload);
    }
  }

  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

  /* =========================================================================
   * EVENT LISTENERS
   * ========================================================================= */
  function bindEvents() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    // Pestañas principales: Libro Diario vs Resumen Semanal
    document.querySelectorAll('.module-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchModule(tab.getAttribute('data-module')));
    });

    // Botones header
    document.getElementById('btnNewReservation').addEventListener('click', () => {
      openReservationModal({ mode: 'create', dateStr: state.selectedDate });
    });

    document.getElementById('btnSalonsConfig').addEventListener('click', () => {
      renderSalonsConfigTable();
      openModal('salonsModal');
    });

    document.getElementById('btnOpenExport').addEventListener('click', () => {
      document.getElementById('exportScopeSelect').value = state.viewMode;
      updateExportPreviewInfo();
      openModal('exportModal');
    });

    document.getElementById('btnOpenBackup').addEventListener('click', () => openModal('backupModal'));

    document.getElementById('btnUserModal').addEventListener('click', () => {
      document.getElementById('activeUserInput').value = state.activeUser;
      openModal('userModal');
    });

    document.getElementById('userForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.activeUser = Storage.saveActiveUser(document.getElementById('activeUserInput').value);
      document.getElementById('activeUserDisplay').textContent = state.activeUser;
      closeModal('userModal');
      showToast(`Operador activo: ${state.activeUser}`);
    });

    // Navegación Libro Diario
    document.getElementById('monthsStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-month]');
      if (!btn) return;
      const monthIdx = Number(btn.getAttribute('data-month'));
      state.selectedDate = `2027-${String(monthIdx + 1).padStart(2, '0')}-01`;
      document.getElementById('exactDateInput').value = state.selectedDate;
      renderBook();
    });

    document.getElementById('btnPrevWeek').addEventListener('click', () => {
      const delta = state.viewMode === 'day' ? -1 : -7;
      state.selectedDate = Data.clampDate2027(Data.addDaysISO(state.selectedDate, delta));
      document.getElementById('exactDateInput').value = state.selectedDate;
      renderBook();
    });

    document.getElementById('btnNextWeek').addEventListener('click', () => {
      const delta = state.viewMode === 'day' ? 1 : 7;
      state.selectedDate = Data.clampDate2027(Data.addDaysISO(state.selectedDate, delta));
      document.getElementById('exactDateInput').value = state.selectedDate;
      renderBook();
    });

    document.getElementById('exactDateInput').addEventListener('change', (e) => {
      state.selectedDate = Data.clampDate2027(e.target.value);
      e.target.value = state.selectedDate;
      renderBook();
    });

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.viewMode = btn.getAttribute('data-view');
        renderBook();
      });
    });

    // Buscador global y filtros Libro Diario
    const searchInput = document.getElementById('globalSearchInput');
    const clearSearchBtn = document.getElementById('btnClearSearch');
    searchInput.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      clearSearchBtn.classList.toggle('hidden', !e.target.value);
      renderBook();
    });

    clearSearchBtn.addEventListener('click', () => {
      state.filters.search = '';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      renderBook();
    });

    document.getElementById('globalSearchMatchesBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-jump-date]');
      if (!chip) return;
      state.selectedDate = chip.getAttribute('data-jump-date');
      document.getElementById('exactDateInput').value = state.selectedDate;
      renderBook();
    });

    document.getElementById('filterSalon').addEventListener('change', (e) => {
      state.filters.salonId = e.target.value;
      renderBook();
    });

    document.getElementById('filterEventType').addEventListener('change', (e) => {
      state.filters.eventType = e.target.value;
      renderBook();
    });

    document.getElementById('filterStatus').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderBook();
    });

    document.getElementById('bookViewport').addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.getAttribute('data-action');
      if (action === 'reserve') {
        openReservationModal({
          mode: 'create',
          dateStr: target.getAttribute('data-date'),
          salonId: target.getAttribute('data-salon')
        });
      } else if (action === 'edit') {
        openReservationModal({ mode: 'edit', reservationId: target.getAttribute('data-id') });
      }
    });

    // Controles Resumen Semanal Condensado
    document.getElementById('weeklyWeekSelect').addEventListener('change', (e) => {
      state.selectedWeekNumber = Number(e.target.value);
      renderWeeklyModule();
    });

    document.getElementById('btnWkPrev').addEventListener('click', () => {
      state.selectedWeekNumber = Math.max(1, state.selectedWeekNumber - 1);
      renderWeeklyModule();
    });

    document.getElementById('btnWkNext').addEventListener('click', () => {
      state.selectedWeekNumber = Math.min(state.weeks2027.length, state.selectedWeekNumber + 1);
      renderWeeklyModule();
    });

    document.getElementById('wkFilterSalon').addEventListener('change', (e) => {
      state.weeklyFilters.salonId = e.target.value;
      renderWeeklyModule();
    });

    document.getElementById('wkFilterGestor').addEventListener('change', (e) => {
      state.weeklyFilters.gestor = e.target.value;
      renderWeeklyModule();
    });

    document.getElementById('wkFilterType').addEventListener('change', (e) => {
      state.weeklyFilters.eventType = e.target.value;
      renderWeeklyModule();
    });

    document.getElementById('btnWkResetFilters').addEventListener('click', () => {
      state.weeklyFilters = { salonId: 'ALL', gestor: 'ALL', eventType: 'ALL' };
      document.getElementById('wkFilterSalon').value = 'ALL';
      document.getElementById('wkFilterGestor').value = 'ALL';
      document.getElementById('wkFilterType').value = 'ALL';
      renderWeeklyModule();
    });

    document.querySelectorAll('.wk-view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.wk-view-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.weeklyViewMode = btn.getAttribute('data-wk-view');
        renderWeeklyModule();
      });
    });

    document.getElementById('weeklyMatrixWrap').addEventListener('click', (e) => {
      const editCell = e.target.closest('[data-edit-id]');
      if (editCell) {
        openReservationModal({ mode: 'edit', reservationId: editCell.getAttribute('data-edit-id') });
        return;
      }
      const resCell = e.target.closest('[data-action="reserve"]');
      if (resCell) {
        openReservationModal({
          mode: 'create',
          dateStr: resCell.getAttribute('data-date'),
          salonId: resCell.getAttribute('data-salon')
        });
      }
    });

    document.getElementById('weeklyTableBody').addEventListener('click', (e) => {
      const row = e.target.closest('[data-edit-id]');
      if (!row) return;
      openReservationModal({ mode: 'edit', reservationId: row.getAttribute('data-edit-id') });
    });

    document.getElementById('btnWkExportPdf').addEventListener('click', () => {
      const { weekInfo, events, kpis } = computeWeeklyData();
      Exporter.exportWeeklySummaryToPdf({
        weekInfo,
        salons: state.salons,
        events,
        kpis,
        filterSummary: getWeeklyFilterSummaryText()
      });
    });

    document.getElementById('btnWkExportXlsx').addEventListener('click', () => {
      const { weekInfo, events, kpis } = computeWeeklyData();
      Exporter.exportWeeklySummaryToXlsx({
        weekInfo,
        salons: state.salons,
        events,
        kpis,
        filterSummary: getWeeklyFilterSummaryText()
      });
      showToast(`Resumen Semanal (Semana ${weekInfo.weekNumber}) exportado a Excel (.xlsx).`);
    });

    document.getElementById('btnWkCopyText').addEventListener('click', copyWeeklySummaryToClipboard);

    // Formulario de Reserva (Modal)
    document.getElementById('reservationForm').addEventListener('submit', handleReservationSubmit);
    document.getElementById('btnDeleteReservation').addEventListener('click', handleDeleteReservation);

    document.getElementById('btnFillNoObs').addEventListener('click', () => {
      const obsEl = document.getElementById('field_observaciones');
      obsEl.value = 'SIN OBSERVACIONES';
      obsEl.dispatchEvent(new Event('input', { bubbles: true }));
    });

    document.getElementById('field_date').addEventListener('change', () => {
      updateModalSlotIndicators();
      if (state.hasAttemptedSubmit) {
        applyValidationUI(Validation.validateReservation(collectFormData(), state.salons, state.reservations, state.editingId));
      }
    });

    document.getElementById('field_salonId').addEventListener('change', () => {
      populateModalAccommodationSelect();
      updateModalSlotIndicators();
      if (state.hasAttemptedSubmit) {
        applyValidationUI(Validation.validateReservation(collectFormData(), state.salons, state.reservations, state.editingId));
      }
    });

    document.getElementById('field_acomodacion').addEventListener('change', () => {
      updateAccommodationPreview();
      if (state.hasAttemptedSubmit) {
        applyValidationUI(Validation.validateReservation(collectFormData(), state.salons, state.reservations, state.editingId));
      }
    });

    document.getElementById('reservationForm').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-deposit-preset]');
      if (chip) {
        const depInput = document.getElementById('field_deposito');
        depInput.value = chip.getAttribute('data-deposit-preset');
        depInput.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }

      const focusBtn = e.target.closest('[data-focus-field]');
      if (focusBtn) {
        const key = focusBtn.getAttribute('data-focus-field');
        const targetEl = document.getElementById(`field_${key}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetEl.focus();
        }
      }
    });

    const liveValidateHandler = () => {
      if (!state.hasAttemptedSubmit) return;
      applyValidationUI(Validation.validateReservation(collectFormData(), state.salons, state.reservations, state.editingId));
    };
    document.getElementById('reservationForm').addEventListener('input', liveValidateHandler);
    document.getElementById('reservationForm').addEventListener('change', liveValidateHandler);

    // Configuración de Salones
    document.getElementById('addSalonForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newSalonName').value.trim().toUpperCase();
      const tCap = Number(document.getElementById('newSalonTeatro').value) || null;
      const aCap = Number(document.getElementById('newSalonAula').value) || null;
      const uCap = Number(document.getElementById('newSalonU').value) || null;
      const eCap = Number(document.getElementById('newSalonEspecial').value) || null;

      if (!name || (!tCap && !aCap && !uCap && !eCap)) {
        showToast('Ingrese el nombre del salón y al menos un aforo mayor a 0.', 'error');
        return;
      }

      const maxOrder = state.salons.reduce((m, s) => Math.max(m, s.order || 0), 0);
      state.salons.push({
        id: `salon-${Date.now()}`,
        order: maxOrder + 1,
        name,
        officialName: name,
        configurable: true,
        active: true,
        capacities: {
          'Tipo Teatro': tCap,
          'Tipo Aula': aCap,
          'Tipo U': uCap,
          'Montaje Especial': eCap
        }
      });
      Storage.saveSalons(state.salons);
      e.target.reset();
      renderSalonsConfigTable();
      renderFilterSelects();
      renderBook();
      showToast(`Salón "${name}" agregado al catálogo.`);
      syncPushToOneDrive(true);
    });

    document.getElementById('salonsTableBody').addEventListener('click', (e) => {
      const row = e.target.closest('[data-salon-row]');
      if (!row) return;
      const salonId = row.getAttribute('data-salon-row');
      const salon = state.salons.find((s) => s.id === salonId);
      if (!salon) return;

      if (e.target.closest('.cfg-save-salon')) {
        const newName = row.querySelector('.cfg-salon-name').value.trim().toUpperCase();
        const tCap = Number(row.querySelector('.cfg-cap-teatro').value) || null;
        const aCap = Number(row.querySelector('.cfg-cap-aula').value) || null;
        const uCap = Number(row.querySelector('.cfg-cap-u').value) || null;
        const eCap = Number(row.querySelector('.cfg-cap-esp').value) || null;
        const newActive = row.querySelector('.cfg-salon-active').checked;

        if (!newName || (!tCap && !aCap && !uCap && !eCap)) {
          showToast('El salón debe tener nombre y al menos un aforo mayor a 0.', 'error');
          return;
        }

        salon.name = newName;
        salon.active = newActive;
        salon.capacities = {
          'Tipo Teatro': tCap,
          'Tipo Aula': aCap,
          'Tipo U': uCap,
          'Montaje Especial': eCap
        };
        Storage.saveSalons(state.salons);
        renderSalonsConfigTable();
        renderFilterSelects();
        if (state.activeModule === 'weekly') renderWeeklyModule(); else renderBook();
        showToast(`Aforos de "${newName}" actualizados.`);
        syncPushToOneDrive(true);
      } else if (e.target.closest('.cfg-del-salon')) {
        if (state.reservations.some((r) => r.salonId === salonId)) {
          showToast('No se puede eliminar un salón con reservas confirmadas.', 'error');
          return;
        }
        state.salons = state.salons.filter((s) => s.id !== salonId);
        Storage.saveSalons(state.salons);
        renderSalonsConfigTable();
        renderFilterSelects();
        renderBook();
        showToast(`Salón "${salon.name}" eliminado.`);
        syncPushToOneDrive(true);
      }
    });

    document.getElementById('btnRestoreDefaultSalons').addEventListener('click', () => {
      if (!global.confirm('¿Restaurar los 11 salones oficiales de Recinto Quirama con sus aforos predeterminados?')) return;
      state.salons = JSON.parse(JSON.stringify(Data.DEFAULT_SALONS));
      Storage.saveSalons(state.salons);
      renderSalonsConfigTable();
      renderFilterSelects();
      if (state.activeModule === 'weekly') renderWeeklyModule(); else renderBook();
      showToast('11 salones oficiales restaurados.');
      syncPushToOneDrive(true);
    });

    // Exportación Libro Diario
    document.getElementById('exportScopeSelect').addEventListener('change', updateExportPreviewInfo);
    document.getElementById('exportApplyActiveFilters').addEventListener('change', updateExportPreviewInfo);
    document.getElementById('btnExportXlsx').addEventListener('click', () => runBookExport('xlsx'));
    document.getElementById('btnExportPdf').addEventListener('click', () => runBookExport('pdf'));

    // Respaldo JSON
    document.getElementById('btnDownloadJson').addEventListener('click', () => {
      const payload = Storage.buildBackupPayload(state.salons, state.reservations, state.activeUser);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      Exporter.downloadBlob(blob, `Respaldo-Libro-Eventos-2027-Quirama-${new Date().toISOString().slice(0, 10)}.json`);
      showToast('Respaldo JSON descargado.');
    });

    document.getElementById('jsonFileInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const check = Storage.validateImportedPayload(parsed);
          if (!check.valid) {
            showToast(check.error, 'error');
            return;
          }
          if (Array.isArray(parsed.salons) && parsed.salons.length > 0) {
            state.salons = parsed.salons;
            Storage.saveSalons(state.salons);
          }
          state.reservations = parsed.reservations;
          Storage.saveReservations(state.reservations);
          refreshCurrentView();
          closeModal('backupModal');
          showToast(`Respaldo importado: ${state.reservations.length} reservas cargadas.`);
          syncPushToOneDrive(true);
        } catch (_) {
          showToast('Archivo JSON inválido.', 'error');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    });

    document.getElementById('btnResetSeed').addEventListener('click', () => {
      if (!global.confirm('¿Restaurar los 11 salones oficiales y las 5 reservas de ejemplo de enero 2027?')) return;
      const restored = Storage.resetToSeedData();
      state.salons = restored.salons;
      state.reservations = restored.reservations;
      state.selectedDate = '2027-01-01';
      state.selectedWeekNumber = 1;
      document.getElementById('exactDateInput').value = state.selectedDate;
      refreshCurrentView();
      closeModal('backupModal');
      showToast('Datos de ejemplo restaurados.');
      syncPushToOneDrive(true);
    });

    // Eventos Sincronización OneDrive
    document.getElementById('btnOneDriveSync').addEventListener('click', () => {
      updateOneDriveUI();
      openModal('oneDriveModal');
    });

    document.getElementById('btnOneDriveQuickPull').addEventListener('click', () => {
      syncPullFromOneDrive(false);
    });

    document.getElementById('btnOdCreateFile').addEventListener('click', async () => {
      try {
        const handle = await OneDrive.pickNewFile();
        await connectOneDriveHandle(handle, true);
        closeModal('oneDriveModal');
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          const msg = err.name === 'SecurityError'
            ? 'El navegador bloqueó el acceso directo desde file://. Abra la app desde GitHub Pages (HTTPS).'
            : `No se pudo crear el archivo en OneDrive: ${err.message}`;
          showToast(msg, 'error');
        }
      }
    });

    document.getElementById('btnOdLinkFile').addEventListener('click', async () => {
      try {
        const handle = await OneDrive.pickExistingFile();
        await connectOneDriveHandle(handle, false);
        closeModal('oneDriveModal');
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          const msg = err.name === 'SecurityError'
            ? 'El navegador bloqueó el acceso directo desde file://. Abra la app desde GitHub Pages (HTTPS).'
            : `No se pudo vincular el archivo de OneDrive: ${err.message}`;
          showToast(msg, 'error');
        }
      }
    });

    document.getElementById('btnOdReconnect').addEventListener('click', async () => {
      if (!state.oneDrive.savedHandle) return;
      await connectOneDriveHandle(state.oneDrive.savedHandle, false);
      closeModal('oneDriveModal');
    });

    document.getElementById('btnOdPullNow').addEventListener('click', () => syncPullFromOneDrive(false));
    document.getElementById('btnOdPushNow').addEventListener('click', () => syncPushToOneDrive(false));
    document.getElementById('btnOdDisconnect').addEventListener('click', async () => {
      await OneDrive.clearHandle();
      state.oneDrive = {
        status: 'disconnected',
        handle: null,
        savedHandle: null,
        fileName: '',
        lastModified: 0,
        lastSyncAt: null,
        deletedIds: {}
      };
      updateOneDriveUI();
      showToast('Archivo de OneDrive desvinculado. Los datos siguen guardados localmente.');
    });
  }

  function init() {
    state.salons = Storage.loadSalons();
    state.reservations = Storage.loadReservations();
    state.activeUser = Storage.loadActiveUser();
    state.weeks2027 = Data.getWeeks2027();
    state.selectedWeekNumber = Data.getWeekNumberForDate(state.selectedDate);

    document.getElementById('activeUserDisplay').textContent = state.activeUser;
    document.getElementById('exactDateInput').value = state.selectedDate;

    buildModalThreeColumnsHtml();
    renderFilterSelects();
    bindEvents();
    initOneDriveSync();
    const urlTab = new URLSearchParams(global.location.search).get('tab');
    if (urlTab === 'weekly') {
      switchModule('weekly');
    } else {
      renderBook();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
