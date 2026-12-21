// =========================================
// MÓDULO: COTIZACIONES (PANEL ADMIN)
// =========================================
let filtroEstadoActivo = 'Todas';
let cotizacionActualId = null;

function actualizarCardsCotizaciones() {
  const lista = state.cotizaciones;
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('countPendientes', lista.filter((c) => c.estado === 'Pendiente').length);
  setTxt('countProceso', lista.filter((c) => c.estado === 'En proceso').length);
  setTxt('countAceptadas', lista.filter((c) => c.estado === 'Aceptada').length);
  setTxt('countRechazadas', lista.filter((c) => c.estado === 'Rechazada').length);
}

function renderizarTablaCotizaciones() {
  const tbody = document.getElementById('tablaCotizaciones');
  if (!tbody) return;

  const inputBuscador = document.getElementById('buscadorCotizaciones');
  const selectFecha = document.getElementById('filtroFecha');
  const selectOrden = document.getElementById('ordenFecha');

  const texto = inputBuscador ? inputBuscador.value.trim().toLowerCase() : '';
  const filtroFecha = selectFecha ? selectFecha.value : 'todas';
  const orden = selectOrden ? selectOrden.value : 'reciente';

  const ahora = new Date();
  let lista = [...state.cotizaciones];

  if (filtroEstadoActivo !== 'Todas') {
    lista = lista.filter((c) => c.estado === filtroEstadoActivo);
  }

  if (texto) {
    lista = lista.filter(
      (c) =>
        (c.cliente || '').toLowerCase().includes(texto) ||
        (c.proyecto || '').toLowerCase().includes(texto) ||
        (c.nombreProyecto || '').toLowerCase().includes(texto) ||
        (c.telefono || '').toLowerCase().includes(texto)
    );
  }

  if (filtroFecha !== 'todas') {
    lista = lista.filter((c) => {
      const f = new Date(c.fecha);
      if (isNaN(f)) return false;
      const diffDias = (ahora - f) / (1000 * 60 * 60 * 24);
      if (filtroFecha === 'hoy') return f.toDateString() === ahora.toDateString();
      if (filtroFecha === '7dias') return diffDias <= 7;
      if (filtroFecha === 'mes') return f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear();
      return true;
    });
  }

  lista.sort((a, b) => {
    const fechaA = new Date(a.fecha).getTime() || 0;
    const fechaB = new Date(b.fecha).getTime() || 0;
    return orden === 'reciente' ? fechaB - fechaA : fechaA - fechaB;
  });

  if (lista.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-turtle py-5">
          No hay cotizaciones que coincidan con este filtro.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map(
      (c) => `
      <tr>
        <td class="fw-medium">${c.cliente}</td>
        <td class="text-turtle">${c.proyecto}</td>
        <td class="text-turtle">${formatearFecha(c.fecha)}</td>
        <td><span class="status-pill ${claseEstado(c.estado)}">${c.estado}</span></td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button class="btn btn-sm btn-noramint-outline" onclick="abrirModalCotizacion(${c.id})" title="Ver detalle">
              <i class="bi bi-eye"></i> Ver
            </button>
            <button class="btn btn-sm btn-aceptar-soft" onclick="cambiarEstadoCotizacion(${c.id}, 'Aceptada')" title="Aceptar">
              <i class="bi bi-check-lg"></i>
            </button>
            <button class="btn btn-sm btn-rechazar-soft" onclick="cambiarEstadoCotizacion(${c.id}, 'Rechazada')" title="Rechazar">
              <i class="bi bi-x-lg"></i>
            </button>
            <button class="btn btn-sm btn-noramint-outline" onclick="eliminarCotizacion(${c.id})" title="Eliminar">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>`
    )
    .join('');
}

window.cambiarEstadoCotizacion = function (id, nuevoEstado) {
  const item = state.cotizaciones.find((c) => c.id === id);
  if (!item) return;

  item.estado = nuevoEstado;
  if (!API_BASE_URL) guardarCotizacionesLocal(state.cotizaciones);

  if (nuevoEstado === 'Aceptada' && typeof crearProyectoDesdeCotizacion === 'function') {
    crearProyectoDesdeCotizacion(item);
  }

  renderizarTodo();

  if (cotizacionActualId === id) {
    actualizarBotonesModal(item);
  }
};

window.eliminarCotizacion = function (id) {
  if (!confirm('¿Seguro que quieres eliminar esta cotización?')) return;

  state.cotizaciones = state.cotizaciones.filter((c) => c.id !== id);
  if (!API_BASE_URL) guardarCotizacionesLocal(state.cotizaciones);

  renderizarTodo();
};

window.abrirModalCotizacion = function (id) {
  const item = state.cotizaciones.find((c) => c.id === id);
  if (!item) return;

  cotizacionActualId = id;

  const setTxt = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = val;
  };

  setTxt('modalTituloCliente', item.cliente);
  setTxt('modalNombre', item.cliente);
  setTxt('modalTelefono', item.telefono || 'Sin teléfono');
  setTxt('modalCorreo', item.correo || 'Sin correo');
  setTxt('modalCategoria', item.proyecto);
  setTxt('modalNombreProyecto', item.nombreProyecto || 'Sin nombre');
  setTxt('modalDescripcion', item.descripcion || 'Sin descripción.');

  const telLimpio = (item.telefono || '').replace(/\D/g, '');
  const mensajeWA = encodeURIComponent(
    `Hola ${item.cliente}, te contactamos de Noramint respecto a tu solicitud de cotización para ${item.nombreProyecto || item.proyecto}.`
  );
  const btnWA = document.getElementById('btnWhatsapp');
  if (btnWA) {
    btnWA.href = telLimpio ? `https://wa.me/${telLimpio}?text=${mensajeWA}` : '#';
    btnWA.classList.toggle('disabled', !telLimpio);
  }

  actualizarBotonesModal(item);

  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetalleCotizacion'));
  modal.show();
};

function actualizarBotonesModal(item) {
  const badge = document.getElementById('modalEstadoBadge');
  if (badge) {
    badge.textContent = item.estado;
    badge.className = `status-pill ${claseEstado(item.estado)}`;
  }

  const contenedor = document.getElementById('modalBotonesEstado');
  if (!contenedor) return;

  if (item.estado === 'En proceso') {
    contenedor.innerHTML = `
      <button class="btn btn-noramint-outline btn-sm rounded-pill px-3" onclick="cambiarEstadoCotizacion(${item.id}, 'Pendiente')">
        <i class="bi bi-arrow-counterclockwise me-1"></i> Regresar a pendiente
      </button>
      <button class="btn btn-aceptar-soft btn-sm rounded-pill px-3" onclick="cambiarEstadoCotizacion(${item.id}, 'Aceptada')">
        <i class="bi bi-check2-circle me-1"></i> Marcar como atendida
      </button>
      <button class="btn btn-rechazar-soft btn-sm rounded-pill px-3" onclick="cambiarEstadoCotizacion(${item.id}, 'Rechazada')">
        <i class="bi bi-x-circle me-1"></i> Rechazar
      </button>
    `;
  } else if (item.estado === 'Pendiente') {
    contenedor.innerHTML = `
      <button class="btn btn-noramint btn-sm rounded-pill px-3" onclick="cambiarEstadoCotizacion(${item.id}, 'En proceso')">
        <i class="bi bi-play-circle me-1"></i> Marcar en proceso
      </button>
    `;
  } else {
    contenedor.innerHTML = `
      <button class="btn btn-noramint-outline btn-sm rounded-pill px-3" onclick="cambiarEstadoCotizacion(${item.id}, 'Pendiente')">
        <i class="bi bi-arrow-counterclockwise me-1"></i> Regresar a pendiente
      </button>
    `;
  }
}

const filterCards = document.querySelectorAll('.stat-filter-card');
const btnLimpiar = document.getElementById('btnLimpiarFiltro');

filterCards.forEach((card) => {
  card.addEventListener('click', () => {
    const estadoClickeado = card.dataset.filter;
    filtroEstadoActivo = filtroEstadoActivo === estadoClickeado ? 'Todas' : estadoClickeado;

    filterCards.forEach((c) => c.classList.toggle('active-filter', c.dataset.filter === filtroEstadoActivo));
    if (btnLimpiar) btnLimpiar.classList.toggle('d-none', filtroEstadoActivo === 'Todas');
    renderizarTablaCotizaciones();
  });
});

if (btnLimpiar) {
  btnLimpiar.addEventListener('click', () => {
    filtroEstadoActivo = 'Todas';
    filterCards.forEach((c) => c.classList.remove('active-filter'));
    btnLimpiar.classList.add('d-none');
    renderizarTablaCotizaciones();
  });
}

document.getElementById('buscadorCotizaciones')?.addEventListener('input', renderizarTablaCotizaciones);
document.getElementById('filtroFecha')?.addEventListener('change', renderizarTablaCotizaciones);
document.getElementById('ordenFecha')?.addEventListener('change', renderizarTablaCotizaciones);