// =========================================
// MÓDULO: PROYECTOS Y BITÁCORA (TO-DO LIST)
// =========================================
let filtroProyectoActivo = 'Todos';
let proyectoActualId = null;
let comentarioEditandoId = null;

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

function crearProyectoDesdeCotizacion(cotizacion) {
  const yaExiste = state.proyectos.some((p) => p.cotizacionId === cotizacion.id);
  if (yaExiste) return;

  const nuevoProyecto = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    cotizacionId: cotizacion.id,
    cliente: cotizacion.cliente,
    telefono: cotizacion.telefono || 'Sin número',
    categoria: cotizacion.proyecto,
    nombreProyecto: cotizacion.nombreProyecto || 'Sin nombre',
    descripcion: cotizacion.descripcion || 'Sin descripción',
    estado: 'Pendiente',
    fechaInicio: new Date().toISOString(),
    comentarios: []
  };

  state.proyectos.unshift(nuevoProyecto);
  if (!API_BASE_URL) guardarProyectosLocal(state.proyectos);
}

function actualizarCardsProyectos() {
  const lista = state.proyectos;
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('countProyCurso', lista.filter((p) => p.estado === 'En curso').length);
  setTxt('countProyPendientes', lista.filter((p) => p.estado === 'Pendiente').length);
  setTxt('countProyEntregados', lista.filter((p) => p.estado === 'Entregado').length);
}

function renderizarProyectos() {
  actualizarCardsProyectos();

  const tbody = document.getElementById('tablaProyectos');
  if (!tbody) return;

  let lista = [...state.proyectos];

  if (filtroProyectoActivo !== 'Todos') {
    lista = lista.filter((p) => p.estado === filtroProyectoActivo);
  }

  if (lista.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-turtle py-5">
          ${
            state.proyectos.length === 0
              ? 'Aún no hay proyectos. Acepta una cotización para que aparezca aquí automáticamente.'
              : 'No hay proyectos con este estado.'
          }
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map(
      (p) => `
      <tr class="proyecto-row" onclick="abrirModalProyecto(${p.id})" title="Clic para abrir bitácora de cambios">
        <td class="fw-medium">${escaparHTML(p.cliente)}</td>
        <td class="text-turtle">${escaparHTML(p.telefono)}</td>
        <td class="text-turtle">${escaparHTML(p.categoria)}</td>
        <td>
          <div class="desc-truncate fw-medium">${escaparHTML(p.nombreProyecto || 'Sin nombre')}</div>
        </td>
        <td>
          <div class="d-flex align-items-center justify-content-between gap-2">
            <span class="status-pill ${claseEstado(p.estado)}">${p.estado}</span>
            <button
              class="btn btn-sm btn-noramint-outline py-0 px-2"
              onclick="event.stopPropagation(); eliminarProyecto(${p.id})"
              title="Eliminar proyecto"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>`
    )
    .join('');
}

window.eliminarProyecto = function (id) {
  if (!confirm('¿Seguro que quieres eliminar este proyecto y sus comentarios?')) return;

  state.proyectos = state.proyectos.filter((p) => p.id !== id);
  if (!API_BASE_URL) guardarProyectosLocal(state.proyectos);

  renderizarTodo();
};

window.abrirModalProyecto = function (id) {
  const proyecto = state.proyectos.find((p) => p.id === id);
  if (!proyecto) return;

  proyectoActualId = id;
  comentarioEditandoId = null;

  const setTxt = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = val;
  };

  setTxt('proyModalCategoria', proyecto.categoria);
  setTxt('proyModalCliente', proyecto.cliente);
  setTxt('proyModalNombre', proyecto.nombreProyecto || 'Sin nombre');
  setTxt('proyModalTelefono', proyecto.telefono);
  setTxt('proyModalFecha', formatearFecha(proyecto.fechaInicio));
  setTxt('proyModalDescripcion', proyecto.descripcion);

  const selectEstado = document.getElementById('proyModalEstado');
  if (selectEstado) selectEstado.value = proyecto.estado;

  renderizarComentariosProyecto(proyecto);

  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetalleProyecto'));
  modal.show();
};

function renderizarComentariosProyecto(proyecto) {
  const contenedor = document.getElementById('listaComentariosProyecto');
  const contador = document.getElementById('proyContadorTareas');
  if (!contenedor) return;

  const comentarios = proyecto.comentarios || [];
  const completados = comentarios.filter((c) => c.completado).length;
  if (contador) {
    contador.textContent = `${completados}/${comentarios.length} completados`;
  }

  if (comentarios.length === 0) {
    contenedor.innerHTML = `
      <div class="text-center text-turtle small py-4 border border-secondary border-opacity-25 rounded">
        Sin cambios ni actualizaciones registradas todavía. Agrega el primer comentario arriba.
      </div>`;
    return;
  }

  contenedor.innerHTML = comentarios
    .map((c) => {
      if (comentarioEditandoId === c.id) {
        return `
          <div class="todo-item">
            <div class="d-flex flex-column gap-2">
              <input
                type="text"
                class="form-control form-control-sm n-input"
                id="inputEditarComentario-${c.id}"
                value="${escaparHTML(c.texto)}"
              />
              <div class="d-flex justify-content-end gap-2">
                <button class="btn btn-sm btn-noramint-outline" onclick="cancelarEdicionComentario()">
                  Cancelar
                </button>
                <button class="btn btn-sm btn-noramint" onclick="guardarEdicionComentario(${c.id})">
                  Guardar cambio
                </button>
              </div>
            </div>
          </div>`;
      }

      return `
        <div class="todo-item d-flex align-items-start gap-2 ${c.completado ? 'is-done' : ''}">
          <input
            type="checkbox"
            class="todo-check"
            ${c.completado ? 'checked' : ''}
            onchange="toggleComentario(${c.id})"
            title="Marcar como listo"
          />
          <div class="flex-grow-1">
            <div class="todo-text">${escaparHTML(c.texto)}</div>
            <div class="todo-meta mt-1">
              ${formatearFecha(c.fecha)}${c.editado ? ' · actualizado' : ''}
            </div>
          </div>
          <div class="d-flex gap-1">
            <button class="btn btn-sm btn-noramint-outline py-0 px-2" onclick="iniciarEdicionComentario(${c.id})" title="Actualizar comentario">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-sm btn-rechazar-soft py-0 px-2" onclick="eliminarComentario(${c.id})" title="Eliminar">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>`;
    })
    .join('');
}

function obtenerProyectoActual() {
  return state.proyectos.find((p) => p.id === proyectoActualId);
}

function guardarYRefrescarModal(proyecto) {
  if (!API_BASE_URL) guardarProyectosLocal(state.proyectos);
  renderizarComentariosProyecto(proyecto);
}

document.getElementById('formNuevoComentario')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const proyecto = obtenerProyectoActual();
  const input = document.getElementById('inputNuevoComentario');
  const texto = input.value.trim();

  if (!proyecto || !texto) return;

  proyecto.comentarios.unshift({
    id: Date.now(),
    texto,
    completado: false,
    fecha: new Date().toISOString(),
    editado: false
  });

  input.value = '';
  guardarYRefrescarModal(proyecto);
});

window.toggleComentario = function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;
  const com = proyecto.comentarios.find((c) => c.id === comentarioId);
  if (!com) return;

  com.completado = !com.completado;
  guardarYRefrescarModal(proyecto);
};

window.iniciarEdicionComentario = function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;
  comentarioEditandoId = comentarioId;
  renderizarComentariosProyecto(proyecto);

  const inputEdit = document.getElementById(`inputEditarComentario-${comentarioId}`);
  if (inputEdit) inputEdit.focus();
};

window.cancelarEdicionComentario = function () {
  const proyecto = obtenerProyectoActual();
  comentarioEditandoId = null;
  if (proyecto) renderizarComentariosProyecto(proyecto);
};

window.guardarEdicionComentario = function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  const inputEdit = document.getElementById(`inputEditarComentario-${comentarioId}`);
  if (!proyecto || !inputEdit) return;

  const nuevoTexto = inputEdit.value.trim();
  if (!nuevoTexto) return;

  const com = proyecto.comentarios.find((c) => c.id === comentarioId);
  if (com) {
    com.texto = nuevoTexto;
    com.editado = true;
    com.fecha = new Date().toISOString();
  }

  comentarioEditandoId = null;
  guardarYRefrescarModal(proyecto);
};

window.eliminarComentario = function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;
  proyecto.comentarios = proyecto.comentarios.filter((c) => c.id !== comentarioId);
  guardarYRefrescarModal(proyecto);
};

document.getElementById('proyModalEstado')?.addEventListener('change', (e) => {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;

  proyecto.estado = e.target.value;
  if (!API_BASE_URL) guardarProyectosLocal(state.proyectos);
  renderizarTodo();
});

const proyFilterCards = document.querySelectorAll('.proyecto-filter-card');
const btnLimpiarProy = document.getElementById('btnLimpiarFiltroProy');

proyFilterCards.forEach((card) => {
  card.addEventListener('click', () => {
    const estadoClickeado = card.dataset.proyectoFilter;
    filtroProyectoActivo = filtroProyectoActivo === estadoClickeado ? 'Todos' : estadoClickeado;

    proyFilterCards.forEach((c) =>
      c.classList.toggle('active-filter', c.dataset.proyectoFilter === filtroProyectoActivo)
    );
    if (btnLimpiarProy) btnLimpiarProy.classList.toggle('d-none', filtroProyectoActivo === 'Todos');
    renderizarProyectos();
  });
});

btnLimpiarProy?.addEventListener('click', () => {
  filtroProyectoActivo = 'Todos';
  proyFilterCards.forEach((c) => c.classList.remove('active-filter'));
  btnLimpiarProy.classList.add('d-none');
  renderizarProyectos();
});