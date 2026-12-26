// =========================================
// MÓDULO: SOPORTE / TICKETS (PANEL ADMIN)
// =========================================
let filtroTicketEstado = 'Todos';
let ticketActualId = null;

function escaparSopHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

function formatearFechaHoraSoporte(iso) {
  if (!iso) return '—';
  const f = new Date(iso);
  if (isNaN(f)) return iso;
  return f.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function claseEstadoTicket(estado) {
  return `ticket-status-${(estado || 'Abierto').replace(/\s+/g, '-')}`;
}

// 1. Actualizar contadores de las 4 cards
function actualizarCardsSoporte() {
  const lista = state.tickets || [];
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('countTickAbiertos', lista.filter((t) => t.estado === 'Abierto').length);
  setTxt('countTickRevision', lista.filter((t) => t.estado === 'En revisión').length);
  setTxt('countTickRespondidos', lista.filter((t) => t.estado === 'Respondido').length);
  setTxt('countTickCerrados', lista.filter((t) => t.estado === 'Cerrado').length);
}

// 2. Renderizar tabla de tickets
function renderizarSoporte() {
  actualizarCardsSoporte();

  const tbody = document.getElementById('tablaSoporte');
  if (!tbody) return;

  const texto = (document.getElementById('buscadorSoporte')?.value || '').trim().toLowerCase();
  const prioridad = document.getElementById('filtroPrioridadSoporte')?.value || 'Todas';

  let lista = [...(state.tickets || [])];

  if (filtroTicketEstado !== 'Todos') {
    lista = lista.filter((t) => t.estado === filtroTicketEstado);
  }

  if (prioridad !== 'Todas') {
    lista = lista.filter((t) => t.prioridad === prioridad);
  }

  if (texto) {
    lista = lista.filter(
      (t) =>
        (t.folio || '').toLowerCase().includes(texto) ||
        (t.cliente || '').toLowerCase().includes(texto) ||
        (t.asunto || '').toLowerCase().includes(texto) ||
        (t.correo || '').toLowerCase().includes(texto)
    );
  }

  lista.sort((a, b) => (new Date(b.fecha).getTime() || 0) - (new Date(a.fecha).getTime() || 0));

  if (lista.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-turtle py-5">
          ${
            (state.tickets || []).length === 0
              ? 'Sin tickets de soporte registrados.'
              : 'No hay tickets que coincidan con este filtro.'
          }
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map(
      (t) => `
      <tr>
        <td><span class="folio-pill-admin">${escaparSopHTML(t.folio)}</span></td>
        <td>
          <div class="fw-medium">${escaparSopHTML(t.cliente)}</div>
          <div class="small text-turtle">${escaparSopHTML(t.servicio)}</div>
        </td>
        <td>
          <div class="desc-truncate">${escaparSopHTML(t.asunto)}</div>
          <div class="small text-turtle">${formatearFecha(t.fecha)}</div>
        </td>
        <td><span class="priority-pill priority-${t.prioridad}">${t.prioridad}</span></td>
        <td><span class="status-pill ${claseEstadoTicket(t.estado)}">${t.estado}</span></td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button class="btn btn-sm btn-noramint-outline" onclick="abrirModalTicket(${t.id})" title="Atender ticket">
              <i class="bi bi-chat-left-text me-1"></i> Atender
            </button>
            <button class="btn btn-sm btn-rechazar-soft" onclick="eliminarTicket(${t.id})" title="Eliminar">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>`
    )
    .join('');
}

// 3. Abrir modal con el hilo de conversación
window.abrirModalTicket = function (id) {
  const ticket = (state.tickets || []).find((t) => t.id === id);
  if (!ticket) return;

  ticketActualId = id;

  const setTxt = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = val;
  };

  setTxt('tickModalFolio', ticket.folio);
  setTxt('tickModalAsunto', ticket.asunto);
  setTxt('tickModalCliente', ticket.cliente);
  setTxt('tickModalCorreo', ticket.correo || 'Sin correo');
  setTxt('tickModalTelefono', ticket.telefono || 'Sin teléfono');
  setTxt('tickModalServicio', ticket.servicio);

  const badgePrio = document.getElementById('tickModalPrioridad');
  if (badgePrio) {
    badgePrio.textContent = `Prioridad ${ticket.prioridad}`;
    badgePrio.className = `priority-pill priority-${ticket.prioridad}`;
  }

  const selectEstado = document.getElementById('tickModalEstado');
  if (selectEstado) selectEstado.value = ticket.estado;

  const telLimpio = (ticket.telefono || '').replace(/\D/g, '');
  const msgWA = encodeURIComponent(
    `Hola ${ticket.cliente}, te escribimos de Soporte Noramint respecto a tu ticket ${ticket.folio} (${ticket.asunto}).`
  );
  const btnWA = document.getElementById('btnTicketWhatsapp');
  if (btnWA) {
    btnWA.href = telLimpio ? `https://wa.me/${telLimpio}?text=${msgWA}` : '#';
    btnWA.classList.toggle('d-none', !telLimpio);
  }

  pintarHiloAdmin(ticket);
  actualizarVistaCierreModal(ticket);

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetalleTicket')).show();
};

function pintarHiloAdmin(ticket) {
  const contenedor = document.getElementById('tickModalMensajes');
  if (!contenedor) return;

  contenedor.innerHTML = (ticket.mensajes || [])
    .map(
      (m) => `
      <div class="admin-chat-bubble autor-${m.autor}">
        <div class="admin-chat-meta">
          <strong>${m.autor === 'admin' ? 'Soporte Noramint (Tú)' : escaparSopHTML(ticket.cliente)}</strong>
          <span>${formatearFechaHoraSoporte(m.fecha)}</span>
        </div>
        <p class="admin-chat-text">${escaparSopHTML(m.texto)}</p>
      </div>`
    )
    .join('');

  contenedor.scrollTop = contenedor.scrollHeight;
}

function actualizarVistaCierreModal(ticket) {
  const estaCerrado = ticket.estado === 'Cerrado';
  document.getElementById('formRespuestaTicket')?.classList.toggle('d-none', estaCerrado);
  document.getElementById('avisoTicketCerradoAdmin')?.classList.toggle('d-none', !estaCerrado);
}

// 4. Responder al ticket
document.getElementById('formRespuestaTicket')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  const textarea = document.getElementById('inputRespuestaTicket');
  const texto = textarea?.value.trim();

  if (!ticket || !texto) return;

  ticket.mensajes = ticket.mensajes || [];
  ticket.mensajes.push({
    autor: 'admin',
    texto,
    fecha: new Date().toISOString()
  });

  if (ticket.estado === 'Abierto' || ticket.estado === 'En revisión') {
    ticket.estado = 'Respondido';
    const selectEstado = document.getElementById('tickModalEstado');
    if (selectEstado) selectEstado.value = 'Respondido';
  }

  if (!API_BASE_URL) guardarTicketsLocal(state.tickets);

  textarea.value = '';
  pintarHiloAdmin(ticket);
  renderizarSoporte();
});

// 5. Cambiar estado desde el selector del modal
document.getElementById('tickModalEstado')?.addEventListener('change', (e) => {
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  if (!ticket) return;

  ticket.estado = e.target.value;
  if (!API_BASE_URL) guardarTicketsLocal(state.tickets);

  actualizarVistaCierreModal(ticket);
  renderizarSoporte();
});

// 6. Finalizar ticket (lo marca como Cerrado)
document.getElementById('btnFinalizarTicket')?.addEventListener('click', () => {
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  if (!ticket) return;

  if (!confirm(`¿Seguro que deseas finalizar el ticket ${ticket.folio}? El cliente ya no podrá enviar más mensajes.`)) {
    return;
  }

  ticket.estado = 'Cerrado';
  const selectEstado = document.getElementById('tickModalEstado');
  if (selectEstado) selectEstado.value = 'Cerrado';

  if (!API_BASE_URL) guardarTicketsLocal(state.tickets);

  actualizarVistaCierreModal(ticket);
  renderizarSoporte();
});

// 7. Eliminar ticket
window.eliminarTicket = function (id) {
  if (!confirm('¿Seguro que quieres eliminar este ticket de soporte?')) return;

  state.tickets = (state.tickets || []).filter((t) => t.id !== id);
  if (!API_BASE_URL) guardarTicketsLocal(state.tickets);
  renderizarSoporte();
};

// 8. Filtros de cards, buscador y prioridad
const ticketFilterCards = document.querySelectorAll('.ticket-filter-card');
const btnLimpiarSop = document.getElementById('btnLimpiarFiltroSoporte');

ticketFilterCards.forEach((card) => {
  card.addEventListener('click', () => {
    const estadoClickeado = card.dataset.ticketFilter;
    filtroTicketEstado = filtroTicketEstado === estadoClickeado ? 'Todos' : estadoClickeado;

    ticketFilterCards.forEach((c) =>
      c.classList.toggle('active-filter', c.dataset.ticketFilter === filtroTicketEstado)
    );
    if (btnLimpiarSop) btnLimpiarSop.classList.toggle('d-none', filtroTicketEstado === 'Todos');
    renderizarSoporte();
  });
});

btnLimpiarSop?.addEventListener('click', () => {
  filtroTicketEstado = 'Todos';
  ticketFilterCards.forEach((c) => c.classList.remove('active-filter'));
  btnLimpiarSop.classList.add('d-none');
  renderizarSoporte();
});

document.getElementById('buscadorSoporte')?.addEventListener('input', renderizarSoporte);
document.getElementById('filtroPrioridadSoporte')?.addEventListener('change', renderizarSoporte);

// Actualiza el modal en vivo si el cliente responde desde otra pestaña
window.addEventListener('storage', (e) => {
  if (e.key === 'noramint_tickets' && ticketActualId) {
    const lista = cargarTicketsLocal();
    const ticket = lista.find((t) => t.id === ticketActualId);
    if (ticket) {
      const selectEstado = document.getElementById('tickModalEstado');
      if (selectEstado) selectEstado.value = ticket.estado;
      pintarHiloAdmin(ticket);
      actualizarVistaCierreModal(ticket);
    }
  }
});