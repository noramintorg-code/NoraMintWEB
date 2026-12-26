// =========================================
// SOPORTE PÚBLICO — NORAMINT
// =========================================
const STORAGE_KEY_TICKETS = 'noramint_tickets';
const API_BASE_URL = '';

let folioActivo = null;
let correoActivo = '';
let intentosFallidos = 0;
let bloqueoHasta = 0;

function cargarTicketsLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_TICKETS)) || [];
  } catch {
    return [];
  }
}

function guardarTicketsLocal(lista) {
  localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(lista));
}

// Folio seguro: NRM-XXXX-XXXX-XXXX (sin 0/O ni 1/I)
function generarFolioUnico(listaActual) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bloque = (len) => {
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  };

  let folio = '';
  do {
    folio = `NRM-${bloque(4)}-${bloque(4)}-${bloque(4)}`;
  } while (listaActual.some((t) => t.folio === folio));
  return folio;
}

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

function formatearFechaHora(iso) {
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

function claseEstado(estado) {
  return `status-${(estado || 'Abierto').replace(/\s+/g, '-')}`;
}

function activarTab(nombre) {
  document.querySelectorAll('.support-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === nombre);
  });
  document.querySelectorAll('.support-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `pane-${nombre}`);
  });
}

document.querySelectorAll('.support-tab').forEach((btn) => {
  btn.addEventListener('click', () => activarTab(btn.dataset.tab));
});

// =========================================
// 1. CREAR NUEVO TICKET
// =========================================
const formNuevo = document.getElementById('formNuevoTicket');
const boxConfirmacion = document.getElementById('ticketConfirmacion');
const formError = document.getElementById('ticketFormError');

formNuevo?.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.classList.add('d-none');

  if (!formNuevo.checkValidity()) {
    formNuevo.reportValidity();
    return;
  }

  const actuales = cargarTicketsLocal();
  const folio = generarFolioUnico(actuales);
  const correoCliente = document.getElementById('ticketCorreo').value.trim();
  const ahora = new Date().toISOString();

  const nuevoTicket = {
    id: Date.now(),
    folio,
    cliente: document.getElementById('ticketNombre').value.trim(),
    correo: correoCliente,
    telefono: document.getElementById('ticketTelefono').value.trim(),
    servicio: document.getElementById('ticketServicio').value,
    prioridad: document.getElementById('ticketPrioridad').value,
    asunto: document.getElementById('ticketAsunto').value.trim(),
    estado: 'Abierto',
    fecha: ahora,
    mensajes: [
      {
        autor: 'cliente',
        texto: document.getElementById('ticketDescripcion').value.trim(),
        fecha: ahora
      }
    ]
  };

  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoTicket)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } else {
      actuales.unshift(nuevoTicket);
      guardarTicketsLocal(actuales);
    }

    folioActivo = folio;
    correoActivo = correoCliente;
    document.getElementById('folioGenerado').textContent = folio;
    formNuevo.reset();
    formNuevo.classList.add('d-none');
    boxConfirmacion.classList.remove('d-none');
  } catch (err) {
    console.error('Error al crear ticket:', err);
    formError.className = 'col-12 support-alert support-alert-error';
    formError.textContent = 'No se pudo enviar tu ticket en este momento. Intenta de nuevo.';
  }
});

document.getElementById('btnCopiarFolio')?.addEventListener('click', async () => {
  const folio = document.getElementById('folioGenerado').textContent;
  const btn = document.getElementById('btnCopiarFolio');
  try {
    await navigator.clipboard.writeText(folio);
    btn.innerHTML = '<i class="bi bi-check2 me-1"></i> Copiado';
    setTimeout(() => {
      btn.innerHTML = '<i class="bi bi-clipboard me-1"></i> Copiar';
    }, 2000);
  } catch {
    alert(`Tu folio es: ${folio}`);
  }
});

document.getElementById('btnVerTicketCreado')?.addEventListener('click', () => {
  if (!folioActivo || !correoActivo) return;
  activarTab('consultar');
  document.getElementById('buscarFolio').value = folioActivo;
  document.getElementById('buscarCorreo').value = correoActivo;
  buscarYMostrarTicket(folioActivo, correoActivo);
});

document.getElementById('btnNuevoOtroTicket')?.addEventListener('click', () => {
  boxConfirmacion.classList.add('d-none');
  formNuevo.classList.remove('d-none');
});

// =========================================
// 2. CONSULTAR TICKET (FOLIO + CORREO OBLIGATORIOS)
// =========================================
const formBuscar = document.getElementById('formBuscarTicket');
const buscarFeedback = document.getElementById('buscarFeedback');
const cardResultado = document.getElementById('resultadoTicket');

function buscarYMostrarTicket(folioInput, correoInput) {
  const ahora = Date.now();
  if (ahora < bloqueoHasta) {
    const segs = Math.ceil((bloqueoHasta - ahora) / 1000);
    buscarFeedback.className = 'mt-3 support-alert support-alert-error';
    buscarFeedback.textContent = `Demasiados intentos fallidos. Espera ${segs} segundos e intenta de nuevo.`;
    return;
  }

  const folioLimpio = (folioInput || '').trim().toUpperCase();
  const correoLimpio = (correoInput || '').trim().toLowerCase();

  buscarFeedback.classList.add('d-none');

  if (!folioLimpio || !correoLimpio) {
    cardResultado.classList.add('d-none');
    buscarFeedback.className = 'mt-3 support-alert support-alert-error';
    buscarFeedback.textContent = 'Ingresa tu folio y el correo electrónico con el que abriste el ticket.';
    return;
  }

  const lista = cargarTicketsLocal();
  const ticket = lista.find(
    (t) =>
      (t.folio || '').toUpperCase() === folioLimpio &&
      (t.correo || '').toLowerCase() === correoLimpio
  );

  if (!ticket) {
    intentosFallidos++;
    cardResultado.classList.add('d-none');
    buscarFeedback.className = 'mt-3 support-alert support-alert-error';

    if (intentosFallidos >= 5) {
      bloqueoHasta = Date.now() + 15000;
      intentosFallidos = 0;
      buscarFeedback.textContent = 'Demasiados intentos fallidos. Espera 15 segundos antes de volver a intentar.';
    } else {
      buscarFeedback.textContent = 'No encontramos ningún ticket con esos datos. Verifica tu folio y correo.';
    }

    folioActivo = null;
    correoActivo = '';
    return;
  }

  intentosFallidos = 0;
  folioActivo = ticket.folio;
  correoActivo = ticket.correo;
  pintarDetalleTicket(ticket);
}

function pintarDetalleTicket(ticket) {
  document.getElementById('resFolio').textContent = ticket.folio;
  document.getElementById('resServicio').textContent = ticket.servicio;
  document.getElementById('resAsunto').textContent = ticket.asunto;
  document.getElementById('resMeta').textContent = `Creado por ${ticket.cliente} • ${formatearFechaHora(ticket.fecha)}`;

  const badgePrioridad = document.getElementById('resPrioridad');
  badgePrioridad.textContent = `Prioridad ${ticket.prioridad}`;
  badgePrioridad.className = `priority-pill priority-${ticket.prioridad}`;

  const badgeEstado = document.getElementById('resEstado');
  badgeEstado.textContent = ticket.estado;
  badgeEstado.className = `status-pill ${claseEstado(ticket.estado)}`;

  const hilo = document.getElementById('resMensajes');
  hilo.innerHTML = (ticket.mensajes || [])
    .map(
      (m) => `
      <div class="chat-bubble autor-${m.autor} text-break">
        <div class="chat-meta">
          <strong>${m.autor === 'admin' ? 'Soporte Noramint' : escaparHTML(ticket.cliente)}</strong>
          <span>${formatearFechaHora(m.fecha)}</span>
        </div>
        <p class="chat-text text-break">${escaparHTML(m.texto)}</p>
      </div>`
    )
    .join('');

  hilo.scrollTop = hilo.scrollHeight;

  const estaCerrado = ticket.estado === 'Cerrado';
  document.getElementById('formReplicaCliente').classList.toggle('d-none', estaCerrado);
  document.getElementById('avisoTicketCerrado').classList.toggle('d-none', !estaCerrado);

  cardResultado.classList.remove('d-none');
}

formBuscar?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!formBuscar.checkValidity()) {
    formBuscar.reportValidity();
    return;
  }
  buscarYMostrarTicket(
    document.getElementById('buscarFolio').value,
    document.getElementById('buscarCorreo').value
  );
});

// Enviar réplica del cliente en el hilo
document.getElementById('formReplicaCliente')?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!folioActivo || !correoActivo) return;

  const inputTexto = document.getElementById('textoReplica');
  const texto = inputTexto.value.trim();
  if (!texto) return;

  const lista = cargarTicketsLocal();
  const ticket = lista.find(
    (t) =>
      t.folio === folioActivo &&
      (t.correo || '').toLowerCase() === correoActivo.toLowerCase()
  );
  if (!ticket || ticket.estado === 'Cerrado') return;

  ticket.mensajes.push({
    autor: 'cliente',
    texto,
    fecha: new Date().toISOString()
  });

  if (ticket.estado === 'Respondido') {
    ticket.estado = 'Abierto';
  }

  guardarTicketsLocal(lista);
  inputTexto.value = '';
  pintarDetalleTicket(ticket);
});

// Actualización en vivo si el admin responde desde otra pestaña
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY_TICKETS && folioActivo && correoActivo) {
    const lista = cargarTicketsLocal();
    const ticket = lista.find(
      (t) =>
        t.folio === folioActivo &&
        (t.correo || '').toLowerCase() === correoActivo.toLowerCase()
    );
    if (ticket) pintarDetalleTicket(ticket);
  }
});

// Si viene ?folio=... en la URL, pre-llena el folio pero exige confirmar el correo
const params = new URLSearchParams(window.location.search);
const folioURL = params.get('folio');
if (folioURL) {
  activarTab('consultar');
  document.getElementById('buscarFolio').value = folioURL;
  document.getElementById('buscarCorreo').focus();
}