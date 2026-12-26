// =========================================
// MÓDULO: SOPORTE / TICKETS (PANEL ADMIN) — SUPABASE + REALTIME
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

function renderizarSoporte() {
  actualizarCardsSoporte();

  const tbody = document.getElementById('tablaSoporte');
  if (!tbody) return;

  const texto = (document.getElementById('buscadorSoporte')?.value || '').trim().toLowerCase();
  const prioridad = document.getElementById('filtroPrioridadSoporte')?.value || 'Todas';

  let lista = [...(state.tickets || [])];

  if (filtroTicketEstado !== 'Todos') lista = lista.filter((t) => t.estado === filtroTicketEstado);
  if (prioridad !== 'Todas') lista = lista.filter((t) => t.prioridad === prioridad);

  if (texto) {
    lista = lista.filter(
      (t) =>
        (t.folio || '').toLowerCase().includes(texto) ||
        (t.cliente || '').toLowerCase().includes(texto) ||
        (t.asunto || '').toLowerCase().includes(texto) ||
        (t.correo || '').toLowerCase().includes(texto)
    );
  }

  lista.sort((a, b) => (new Date(b.created_at).getTime() || 0) - (new Date(a.created_at).getTime() || 0));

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
          <div class="small text-turtle">${formatearFecha(t.created_at)}</div>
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

document.getElementById('modalDetalleTicket')?.addEventListener('hidden.bs.modal', () => {
  ticketActualId = null;
});

function pintarHiloAdmin(ticket) {
  const contenedor = document.getElementById('tickModalMensajes');
  if (!contenedor) return;

  const mensajes = [...(ticket.ticket_mensajes || [])].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  contenedor.innerHTML = mensajes
    .map(
      (m) => `
      <div class="admin-chat-bubble autor-${m.autor}">
        <div class="admin-chat-meta">
          <strong>${m.autor === 'admin' ? 'Soporte Noramint (Tú)' : escaparSopHTML(ticket.cliente)}</strong>
          <span>${formatearFechaHoraSoporte(m.created_at)}</span>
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

async function refrescarTicketEnModal() {
  await cargarDatos();
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  if (ticket) {
    const selectEstado = document.getElementById('tickModalEstado');
    if (selectEstado) selectEstado.value = ticket.estado;
    pintarHiloAdmin(ticket);
    actualizarVistaCierreModal(ticket);
  }
}

document.getElementById('formRespuestaTicket')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  const textarea = document.getElementById('inputRespuestaTicket');
  const texto = textarea?.value.trim();

  if (!ticket || !texto) return;

  try {
    const { error: errMsg } = await window.sb.from('ticket_mensajes').insert([
      { ticket_id: ticket.id, autor: 'admin', texto }
    ]);
    if (errMsg) throw errMsg;

    if (ticket.estado === 'Abierto' || ticket.estado === 'En revisión') {
      await window.sb.from('tickets').update({ estado: 'Respondido' }).eq('id', ticket.id);
    }

    textarea.value = '';
    await refrescarTicketEnModal();
  } catch (err) {
    console.error('Error al responder ticket:', err);
  }
});

document.getElementById('tickModalEstado')?.addEventListener('change', async (e) => {
  if (!ticketActualId) return;
  try {
    const { error } = await window.sb
      .from('tickets')
      .update({ estado: e.target.value })
      .eq('id', ticketActualId);
    if (error) throw error;
    await refrescarTicketEnModal();
  } catch (err) {
    console.error('Error al actualizar estado del ticket:', err);
  }
});

document.getElementById('btnFinalizarTicket')?.addEventListener('click', async () => {
  const ticket = (state.tickets || []).find((t) => t.id === ticketActualId);
  if (!ticket) return;

  if (!confirm(`¿Seguro que deseas finalizar el ticket ${ticket.folio}? El cliente ya no podrá enviar más mensajes.`)) {
    return;
  }

  try {
    const { error } = await window.sb
      .from('tickets')
      .update({ estado: 'Cerrado' })
      .eq('id', ticket.id);
    if (error) throw error;
    await refrescarTicketEnModal();
  } catch (err) {
    console.error('Error al cerrar ticket:', err);
  }
});

window.eliminarTicket = async function (id) {
  if (!confirm('¿Seguro que quieres eliminar este ticket de soporte?')) return;

  try {
    const { error } = await window.sb.from('tickets').delete().eq('id', id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al eliminar ticket:', err);
  }
};

const ticketFilterCards = document.querySelectorAll('.ticket-filter-card');
const btnLimpiarSop = document.getElementById('btnLimpiarFiltroSoporte');

ticketFilterCards.forEach((card) => {
  card.addEventListener('click', () => {
    const estadoClickeado = card.dataset.ticketFilter;
    filtroTicketEstado = filtroTicketEstado === estadoClickeado ? 'Todos' : estadoClickeado;

    ticketFilterCards.forEach((c) =>
      c.classList.toggle('active-filter', c.dataset.ticketFilter === filtroTicketEstado)
    );
    btnLimpiarSop?.classList.toggle('d-none', filtroTicketEstado === 'Todos');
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

// =========================================
// CHAT EN TIEMPO REAL (SUPABASE REALTIME)
// =========================================
function iniciarRealtimeSoporte() {
  if (!window.sb) return;

  window.sb
    .channel('noramint-soporte-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'ticket_mensajes' },
      async () => {
        if (ticketActualId) {
          await refrescarTicketEnModal();
        } else {
          await cargarDatos();
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'tickets' },
      async () => {
        if (ticketActualId) {
          await refrescarTicketEnModal();
        } else {
          await cargarDatos();
        }
      }
    )
    .subscribe();
}

document.addEventListener('DOMContentLoaded', iniciarRealtimeSoporte);