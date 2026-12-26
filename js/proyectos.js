// =========================================
// MÓDULO: PROYECTOS Y BITÁCORA (TO-DO LIST) — SUPABASE
// =========================================
let filtroProyectoActivo = 'Todos';
let proyectoActualId = null;
let comentarioEditandoId = null;

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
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
        <td class="text-turtle">${escaparHTML(p.telefono || 'Sin número')}</td>
        <td class="text-turtle">${escaparHTML(p.categoria)}</td>
        <td>
          <div class="desc-truncate text-turtle">${escaparHTML(p.descripcion || 'Sin descripción')}</div>
        </td>
        <td>
          <span class="status-pill ${claseEstado(p.estado)}">${p.estado}</span>
        </td>
      </tr>`
    )
    .join('');
}

window.abrirModalProyecto = function (id) {
  const proyecto = state.proyectos.find((p) => p.id === id);
  if (!proyecto) return;

  proyectoActualId = id;
  comentarioEditandoId = null;

  document.getElementById('proyModalCategoria').textContent = proyecto.categoria;
  document.getElementById('proyModalCliente').textContent = proyecto.cliente;
  const elNombre = document.getElementById('proyModalNombre');
  if (elNombre) elNombre.textContent = proyecto.nombre_proyecto || proyecto.categoria;
  document.getElementById('proyModalTelefono').textContent = proyecto.telefono || 'Sin número';
  document.getElementById('proyModalFecha').textContent = formatearFecha(proyecto.fecha_inicio);
  document.getElementById('proyModalDescripcion').textContent = proyecto.descripcion || 'Sin descripción.';
  document.getElementById('proyModalEstado').value = proyecto.estado;

  renderizarComentariosProyecto(proyecto);

  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetalleProyecto'));
  modal.show();
};

function renderizarComentariosProyecto(proyecto) {
  const contenedor = document.getElementById('listaComentariosProyecto');
  const contador = document.getElementById('proyContadorTareas');
  if (!contenedor) return;

  const comentarios = proyecto.proyecto_comentarios || [];
  const completados = comentarios.filter((c) => c.completado).length;
  if (contador) contador.textContent = `${completados}/${comentarios.length} completados`;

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
              <input type="text" class="form-control form-control-sm n-input" id="inputEditarComentario-${c.id}" value="${escaparHTML(c.texto)}" />
              <div class="d-flex justify-content-end gap-2">
                <button class="btn btn-sm btn-noramint-outline" onclick="cancelarEdicionComentario()">Cancelar</button>
                <button class="btn btn-sm btn-noramint" onclick="guardarEdicionComentario(${c.id})">Guardar cambio</button>
              </div>
            </div>
          </div>`;
      }

      return `
        <div class="todo-item d-flex align-items-start gap-2 ${c.completado ? 'is-done' : ''}">
          <input type="checkbox" class="todo-check" ${c.completado ? 'checked' : ''} onchange="toggleComentario(${c.id})" title="Marcar como listo" />
          <div class="flex-grow-1">
            <div class="todo-text">${escaparHTML(c.texto)}</div>
            <div class="todo-meta mt-1">${formatearFecha(c.created_at)}${c.editado ? ' · actualizado' : ''}</div>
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

async function refrescarProyectoEnModal() {
  await cargarDatos();
  const proyecto = obtenerProyectoActual();
  if (proyecto) renderizarComentariosProyecto(proyecto);
}

document.getElementById('formNuevoComentario')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const proyecto = obtenerProyectoActual();
  const input = document.getElementById('inputNuevoComentario');
  const texto = input.value.trim();
  if (!proyecto || !texto) return;

  try {
    const { error } = await window.sb.from('proyecto_comentarios').insert([
      { proyecto_id: proyecto.id, texto }
    ]);
    if (error) throw error;
    input.value = '';
    await refrescarProyectoEnModal();
  } catch (err) {
    console.error('Error al agregar comentario:', err);
  }
});

window.toggleComentario = async function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  const com = proyecto?.proyecto_comentarios?.find((c) => c.id === comentarioId);
  if (!com) return;

  try {
    const { error } = await window.sb
      .from('proyecto_comentarios')
      .update({ completado: !com.completado })
      .eq('id', comentarioId);
    if (error) throw error;
    await refrescarProyectoEnModal();
  } catch (err) {
    console.error('Error al actualizar comentario:', err);
  }
};

window.iniciarEdicionComentario = function (comentarioId) {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;
  comentarioEditandoId = comentarioId;
  renderizarComentariosProyecto(proyecto);
  document.getElementById(`inputEditarComentario-${comentarioId}`)?.focus();
};

window.cancelarEdicionComentario = function () {
  const proyecto = obtenerProyectoActual();
  comentarioEditandoId = null;
  if (proyecto) renderizarComentariosProyecto(proyecto);
};

window.guardarEdicionComentario = async function (comentarioId) {
  const inputEdit = document.getElementById(`inputEditarComentario-${comentarioId}`);
  const nuevoTexto = inputEdit?.value.trim();
  if (!nuevoTexto) return;

  try {
    const { error } = await window.sb
      .from('proyecto_comentarios')
      .update({ texto: nuevoTexto, editado: true })
      .eq('id', comentarioId);
    if (error) throw error;
    comentarioEditandoId = null;
    await refrescarProyectoEnModal();
  } catch (err) {
    console.error('Error al editar comentario:', err);
  }
};

window.eliminarComentario = async function (comentarioId) {
  try {
    const { error } = await window.sb.from('proyecto_comentarios').delete().eq('id', comentarioId);
    if (error) throw error;
    await refrescarProyectoEnModal();
  } catch (err) {
    console.error('Error al eliminar comentario:', err);
  }
};

document.getElementById('proyModalEstado')?.addEventListener('change', async (e) => {
  const proyecto = obtenerProyectoActual();
  if (!proyecto) return;

  try {
    const { error } = await window.sb
      .from('proyectos')
      .update({ estado: e.target.value })
      .eq('id', proyecto.id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al cambiar estado del proyecto:', err);
  }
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
    btnLimpiarProy?.classList.toggle('d-none', filtroProyectoActivo === 'Todos');
    renderizarProyectos();
  });
});

btnLimpiarProy?.addEventListener('click', () => {
  filtroProyectoActivo = 'Todos';
  proyFilterCards.forEach((c) => c.classList.remove('active-filter'));
  btnLimpiarProy.classList.add('d-none');
  renderizarProyectos();
});