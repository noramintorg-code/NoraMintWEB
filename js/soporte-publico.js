// =========================================
// SOPORTE PÚBLICO (soporte.html) — SUPABASE
// =========================================
let folioActivo = null;
let correoActivo = '';
let intentosFallidos = 0;
let bloqueoHasta = 0;

function generarFolioSeguro() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bloque = (len) => {
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  };
  return `NRM-${bloque(4)}-${bloque(4)}-${bloque(4)}`;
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
// 1. CREAR NUEVO TICKET (VÍA RPC SEGURA)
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

  const folio = generarFolioSeguro();
  const correoCliente = document.getElementById('ticketCorreo').value.trim();
  const descripcionInicial = document.getElementById('ticketDescripcion').value.trim();

  try {
    const { error: errTicket } = await window.sb.rpc('crear_ticket_publico', {
      p_folio: folio,
      p_cliente: document.getElementById('ticketNombre').value.trim(),
      p_correo: correoCliente,
      p_telefono: document.getElementById('ticketTelefono').value.trim(),
      p_servicio: document.getElementById('ticketServicio').value,
      p_prioridad: document.getElementById('ticketPrioridad').value,
      p_asunto: document.getElementById('ticketAsunto').value.trim(),
      p_descripcion: descripcionInicial
    });

    if (errTicket) throw errTicket;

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
// 2. CONSULTAR TICKET (VÍA RPC SEGURA)
// =========================================
const formBuscar = document.getElementById('formBuscarTicket');
const buscarFeedback = document.getElementById('buscarFeedback');
const cardResultado = document.getElementById('resultadoTicket');

async function buscarYMostrarTicket(folioInput, correoInput, silencioso = false) {
  const ahora = Date.now();
  if (!silencioso && ahora < bloqueoHasta) {
    const segs = Math.ceil((bloqueoHasta - ahora) / 1000);
    buscarFeedback.className = 'mt-3 support-alert support-alert-error';
    buscarFeedback.textContent = `Demasiados intentos fallidos. Espera ${segs} segundos e intenta de nuevo.`;
    return;
  }

  const folioLimpio = (folioInput || '').trim().toUpperCase();
  const correoLimpio = (correoInput || '').trim().toLowerCase();
  if (!silencioso) buscarFeedback.classList.add('d-none');

  if (!folioLimpio || !correoLimpio) {
    if (!silencioso) {
      cardResultado.classList.add('d-none');
      buscarFeedback.className = 'mt-3 support-alert support-alert-error';
      buscarFeedback.textContent = 'Ingresa tu folio y el correo electrónico con el que abriste el ticket.';
    }
    return;
  }

  try {
    const { data: ticket, error } = await window.sb.rpc('consultar_ticket_publico', {
      p_folio: folioLimpio,
      p_correo: correoLimpio
    });

    if (error) throw error;

    if (!ticket) {
      if (silencioso) return;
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
  } catch (err) {
    console.error('Error al consultar ticket:', err);
    if (!silencioso) {
      buscarFeedback.className = 'mt-3 support-alert support-alert-error';
      buscarFeedback.textContent = 'Error al consultar el ticket. Intenta de nuevo.';
    }
  }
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
  const mensajes = [...(ticket.mensajes || [])].sort(
    (a, b) => new Date(a.fecha || a.created_at) - new Date(b.fecha || b.created_at)
  );

  hilo.innerHTML = mensajes
    .map(
      (m) => `
      <div class="chat-bubble autor-${m.autor} text-break">
        <div class="chat-meta">
          <strong>${m.autor === 'admin' ? 'Soporte Noramint' : escaparHTML(ticket.cliente)}</strong>
          <span>${formatearFechaHora(m.fecha || m.created_at)}</span>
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

// Enviar réplica del cliente
document.getElementById('formReplicaCliente')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!folioActivo || !correoActivo) return;

  const inputTexto = document.getElementById('textoReplica');
  const texto = inputTexto.value.trim();
  if (!texto) return;

  try {
    const { data: ok, error } = await window.sb.rpc('responder_ticket_publico', {
      p_folio: folioActivo,
      p_correo: correoActivo,
      p_texto: texto
    });
    if (error) throw error;
    if (ok) {
      inputTexto.value = '';
      await buscarYMostrarTicket(folioActivo, correoActivo, true);
    }
  } catch (err) {
    console.error('Error al enviar réplica:', err);
  }
});

// Pre-llenar folio si viene en la URL (?folio=...)
const params = new URLSearchParams(window.location.search);
const folioURL = params.get('folio');
if (folioURL) {
  activarTab('consultar');
  document.getElementById('buscarFolio').value = folioURL;
  document.getElementById('buscarCorreo').focus();
}

// Refresco automático cada 5 segundos mientras el cliente tiene su chat abierto
setInterval(() => {
  const visible = cardResultado && !cardResultado.classList.contains('d-none');
  if (visible && folioActivo && correoActivo) {
    buscarYMostrarTicket(folioActivo, correoActivo, true);
  }
}, 5000);