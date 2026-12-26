// =========================================
// MÓDULO: PORTAFOLIO (PANEL ADMIN) — SUPABASE
// =========================================
let archivoImagenSeleccionado = null;
let imagenActualEnEdicion = '';

function escaparPortHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

function actualizarMetricasPortafolio() {
  const lista = state.portafolio || [];
  const publicados = lista.filter((p) => p.publicado).length;
  const ocultos = lista.length - publicados;
  const categoriasUnicas = new Set(lista.map((p) => p.servicio)).size;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('portCountTotal', lista.length);
  setTxt('portCountPublicados', publicados);
  setTxt('portCountOcultos', ocultos);
  setTxt('portCountCategorias', categoriasUnicas);
}

function renderizarPortafolioAdmin() {
  actualizarMetricasPortafolio();

  const grid = document.getElementById('gridPortafolioAdmin');
  if (!grid) return;

  const texto = (document.getElementById('buscadorPortafolio')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('filtroCatPortafolio')?.value || 'Todas';
  const est = document.getElementById('filtroEstadoPortafolio')?.value || 'Todos';
  const orden = document.getElementById('ordenPortafolio')?.value || 'reciente';

  let lista = [...(state.portafolio || [])];

  if (cat !== 'Todas') lista = lista.filter((p) => p.servicio === cat);
  if (est !== 'Todos') lista = lista.filter((p) => (est === 'Publicado' ? p.publicado : !p.publicado));

  if (texto) {
    lista = lista.filter(
      (p) =>
        (p.titulo || '').toLowerCase().includes(texto) ||
        (p.descripcion || '').toLowerCase().includes(texto) ||
        (p.tecnologias || []).some((t) => t.toLowerCase().includes(texto))
    );
  }

  lista.sort((a, b) => {
    const fA = new Date(a.created_at).getTime() || 0;
    const fB = new Date(b.created_at).getTime() || 0;
    return orden === 'reciente' ? fB - fA : fA - fB;
  });

  if (lista.length === 0) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="n-card text-center py-5">
          <i class="bi bi-images fs-3 d-block mb-2" style="color: var(--accent-purple);"></i>
          <p class="mb-1 fw-medium">No hay proyectos en el portafolio</p>
          <p class="small text-turtle mb-0">
            Haz clic en <strong>+ Agregar al portafolio</strong> para publicar tu primer proyecto.
          </p>
        </div>
      </div>`;
    return;
  }

  grid.innerHTML = lista
    .map(
      (p) => `
      <div class="col-md-6 col-xl-4">
        <article class="port-admin-card h-100 d-flex flex-column">
          <div class="port-admin-thumb">
            <img src="${p.imagen_url}" alt="${escaparPortHTML(p.titulo)}" loading="lazy" />
          </div>

          <div class="port-admin-body flex-grow-1 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
              <span class="port-cat-pill">${escaparPortHTML(p.servicio)}</span>
              <span class="status-pill ${p.publicado ? 'status-Aceptada' : 'status-Pendiente'}">
                ${p.publicado ? '● Publicado' : '● Oculto'}
              </span>
            </div>

            <h3 class="h6 fw-semibold mb-1">${escaparPortHTML(p.titulo)}</h3>
            <p class="port-desc-clamp mb-3">${escaparPortHTML(p.descripcion)}</p>

            <div class="d-flex flex-wrap gap-1 mt-auto">
              ${(p.tecnologias || []).map((t) => `<span class="port-tech-tag">${escaparPortHTML(t)}</span>`).join('')}
            </div>
          </div>

          <div class="port-admin-footer d-flex justify-content-between align-items-center">
            <div class="d-flex gap-1">
              <button class="btn btn-sm btn-noramint-outline py-0 px-2" onclick="editarPortafolio(${p.id})" title="Editar">
                <i class="bi bi-pencil"></i>
              </button>
              <button class="btn btn-sm btn-noramint-outline py-0 px-2" onclick="toggleVisiblePortafolio(${p.id})" title="${p.publicado ? 'Ocultar del sitio' : 'Publicar en el sitio'}">
                <i class="bi ${p.publicado ? 'bi-eye-slash' : 'bi-eye'}"></i>
              </button>
              <button class="btn btn-sm btn-rechazar-soft py-0 px-2" onclick="eliminarPortafolio(${p.id})" title="Eliminar">
                <i class="bi bi-trash"></i>
              </button>
            </div>

            ${
              p.url_demo
                ? `<a href="${escaparPortHTML(p.url_demo)}" target="_blank" rel="noopener" class="text-turtle small text-decoration-none" title="Ver sitio en vivo">
                    <i class="bi bi-box-arrow-up-right"></i>
                  </a>`
                : `<span class="small text-turtle">${formatearFecha(p.created_at)}</span>`
            }
          </div>
        </article>
      </div>`
    )
    .join('');
}

function mostrarPreviewPortafolio(src) {
  const wrap = document.getElementById('portPreviewWrap');
  const img = document.getElementById('portPreviewImg');
  if (!wrap || !img) return;

  if (src) {
    img.src = src;
    wrap.classList.remove('d-none');
  } else {
    img.src = '';
    wrap.classList.add('d-none');
  }
}

function abrirModalNuevoPortafolio() {
  document.getElementById('formPortafolio').reset();
  document.getElementById('portEditId').value = '';
  document.getElementById('modalPortafolioTitulo').textContent = 'Agregar al portafolio';
  document.getElementById('portPublicado').checked = true;
  archivoImagenSeleccionado = null;
  imagenActualEnEdicion = '';
  mostrarPreviewPortafolio('');

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPortafolio')).show();
}

window.editarPortafolio = function (id) {
  const p = (state.portafolio || []).find((item) => item.id === id);
  if (!p) return;

  document.getElementById('portEditId').value = p.id;
  document.getElementById('modalPortafolioTitulo').textContent = 'Editar proyecto';
  document.getElementById('portTitulo').value = p.titulo;
  document.getElementById('portServicio').value = p.servicio;
  document.getElementById('portDescripcion').value = p.descripcion || '';
  document.getElementById('portTecnologias').value = (p.tecnologias || []).join(', ');
  document.getElementById('portUrlDemo').value = p.url_demo || '';
  document.getElementById('portPublicado').checked = !!p.publicado;
  document.getElementById('portImagenFile').value = '';
  document.getElementById('portImagenUrl').value = p.imagen_url || '';

  archivoImagenSeleccionado = null;
  imagenActualEnEdicion = p.imagen_url || '';
  mostrarPreviewPortafolio(p.imagen_url);

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPortafolio')).show();
};

window.toggleVisiblePortafolio = async function (id) {
  const p = (state.portafolio || []).find((item) => item.id === id);
  if (!p) return;

  try {
    const { error } = await window.sb
      .from('portafolio')
      .update({ publicado: !p.publicado })
      .eq('id', id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al cambiar visibilidad:', err);
  }
};

window.eliminarPortafolio = async function (id) {
  if (!confirm('¿Seguro que quieres eliminar este proyecto del portafolio?')) return;

  try {
    const { error } = await window.sb.from('portafolio').delete().eq('id', id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al eliminar proyecto del portafolio:', err);
  }
};

async function subirImagenPortafolio(file) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const nombreArchivo = `proyecto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error } = await window.sb.storage
    .from('portafolio')
    .upload(nombreArchivo, file, { cacheControl: '3600', upsert: false });

  if (error) throw error;

  const { data } = window.sb.storage.from('portafolio').getPublicUrl(nombreArchivo);
  return data.publicUrl;
}

document.getElementById('btnNuevoPortafolio')?.addEventListener('click', abrirModalNuevoPortafolio);

document.getElementById('portImagenFile')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  archivoImagenSeleccionado = file;
  document.getElementById('portImagenUrl').value = '';
  mostrarPreviewPortafolio(URL.createObjectURL(file));
});

document.getElementById('portImagenUrl')?.addEventListener('input', (e) => {
  const url = e.target.value.trim();
  if (url) {
    archivoImagenSeleccionado = null;
    mostrarPreviewPortafolio(url);
  }
});

document.getElementById('formPortafolio')?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const editId = Number(document.getElementById('portEditId').value);
  const urlManual = document.getElementById('portImagenUrl').value.trim();
  const btnSubmit = e.target.querySelector('button[type="submit"]');

  if (!archivoImagenSeleccionado && !urlManual && !imagenActualEnEdicion) {
    alert('Sube una imagen o escribe la ruta/URL de la imagen.');
    return;
  }

  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Guardando...';
  }

  try {
    let imagenFinal = urlManual || imagenActualEnEdicion;
    if (archivoImagenSeleccionado) {
      imagenFinal = await subirImagenPortafolio(archivoImagenSeleccionado);
    }

    const tecnologias = document
      .getElementById('portTecnologias')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      titulo: document.getElementById('portTitulo').value.trim(),
      servicio: document.getElementById('portServicio').value,
      imagen_url: imagenFinal,
      descripcion: document.getElementById('portDescripcion').value.trim(),
      tecnologias,
      url_demo: document.getElementById('portUrlDemo').value.trim() || null,
      publicado: document.getElementById('portPublicado').checked
    };

    if (editId) {
      const { error } = await window.sb.from('portafolio').update(payload).eq('id', editId);
      if (error) throw error;
    } else {
      const { error } = await window.sb.from('portafolio').insert([payload]);
      if (error) throw error;
    }

    await cargarDatos();
    bootstrap.Modal.getInstance(document.getElementById('modalPortafolio'))?.hide();
  } catch (err) {
    console.error('Error al guardar en portafolio:', err);
    alert('No se pudo guardar el proyecto en Supabase.');
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Guardar proyecto';
    }
  }
});

document.getElementById('buscadorPortafolio')?.addEventListener('input', renderizarPortafolioAdmin);
document.getElementById('filtroCatPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);
document.getElementById('filtroEstadoPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);
document.getElementById('ordenPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);