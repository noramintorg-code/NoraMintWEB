// =========================================
// MÓDULO: PORTAFOLIO (PANEL ADMIN)
// =========================================
let imagenComprimidaActual = '';

function escaparPortHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

// Comprime la imagen subida para que no llene localStorage (máx 900px ancho)
function comprimirImagen(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// 1. Actualizar contadores superiores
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

// 2. Renderizar cuadrícula de tarjetas
function renderizarPortafolioAdmin() {
  actualizarMetricasPortafolio();

  const grid = document.getElementById('gridPortafolioAdmin');
  if (!grid) return;

  const texto = (document.getElementById('buscadorPortafolio')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('filtroCatPortafolio')?.value || 'Todas';
  const est = document.getElementById('filtroEstadoPortafolio')?.value || 'Todos';
  const orden = document.getElementById('ordenPortafolio')?.value || 'reciente';

  let lista = [...(state.portafolio || [])];

  if (cat !== 'Todas') {
    lista = lista.filter((p) => p.servicio === cat);
  }

  if (est !== 'Todos') {
    lista = lista.filter((p) => (est === 'Publicado' ? p.publicado : !p.publicado));
  }

  if (texto) {
    lista = lista.filter(
      (p) =>
        (p.titulo || '').toLowerCase().includes(texto) ||
        (p.descripcion || '').toLowerCase().includes(texto) ||
        (p.tecnologias || []).some((t) => t.toLowerCase().includes(texto))
    );
  }

  lista.sort((a, b) => {
    const fA = new Date(a.fecha).getTime() || 0;
    const fB = new Date(b.fecha).getTime() || 0;
    return orden === 'reciente' ? fB - fA : fA - fB;
  });

  if (lista.length === 0) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="n-card text-center py-5">
          <i class="bi bi-images fs-3 d-block mb-2" style="color: #7357A6;"></i>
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
              ${(p.tecnologias || [])
                .map((t) => `<span class="port-tech-tag">${escaparPortHTML(t)}</span>`)
                .join('')}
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
                : `<span class="small text-turtle">${formatearFecha(p.fecha)}</span>`
            }
          </div>
        </article>
      </div>`
    )
    .join('');
}

// 3. Abrir modal vacío (Crear)
function abrirModalNuevoPortafolio() {
  document.getElementById('formPortafolio').reset();
  document.getElementById('portEditId').value = '';
  document.getElementById('modalPortafolioTitulo').textContent = 'Agregar al portafolio';
  document.getElementById('portPublicado').checked = true;
  imagenComprimidaActual = '';
  mostrarPreviewPortafolio('');

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPortafolio')).show();
}

// 4. Abrir modal con datos (Editar)
window.editarPortafolio = function (id) {
  const p = (state.portafolio || []).find((item) => item.id === id);
  if (!p) return;

  document.getElementById('portEditId').value = p.id;
  document.getElementById('modalPortafolioTitulo').textContent = 'Editar proyecto';
  document.getElementById('portTitulo').value = p.titulo;
  document.getElementById('portServicio').value = p.servicio;
  document.getElementById('portDescripcion').value = p.descripcion;
  document.getElementById('portTecnologias').value = (p.tecnologias || []).join(', ');
  document.getElementById('portUrlDemo').value = p.url_demo || '';
  document.getElementById('portPublicado').checked = !!p.publicado;
  document.getElementById('portImagenFile').value = '';

  if ((p.imagen_url || '').startsWith('data:image')) {
    document.getElementById('portImagenUrl').value = '';
    imagenComprimidaActual = p.imagen_url;
  } else {
    document.getElementById('portImagenUrl').value = p.imagen_url || '';
    imagenComprimidaActual = '';
  }

  mostrarPreviewPortafolio(p.imagen_url);
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPortafolio')).show();
};

// 5. Cambiar visibilidad y eliminar
window.toggleVisiblePortafolio = function (id) {
  const p = (state.portafolio || []).find((item) => item.id === id);
  if (!p) return;

  p.publicado = !p.publicado;
  if (!API_BASE_URL) guardarPortafolioLocal(state.portafolio);
  renderizarPortafolioAdmin();
};

window.eliminarPortafolio = function (id) {
  if (!confirm('¿Seguro que quieres eliminar este proyecto del portafolio?')) return;

  state.portafolio = (state.portafolio || []).filter((item) => item.id !== id);
  if (!API_BASE_URL) guardarPortafolioLocal(state.portafolio);
  renderizarPortafolioAdmin();
};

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

// Eventos de imagen y formulario
document.getElementById('btnNuevoPortafolio')?.addEventListener('click', abrirModalNuevoPortafolio);

document.getElementById('portImagenFile')?.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    imagenComprimidaActual = await comprimirImagen(file);
    document.getElementById('portImagenUrl').value = '';
    mostrarPreviewPortafolio(imagenComprimidaActual);
  } catch (err) {
    console.error('Error al procesar imagen:', err);
    alert('No se pudo procesar la imagen seleccionada.');
  }
});

document.getElementById('portImagenUrl')?.addEventListener('input', (e) => {
  const url = e.target.value.trim();
  if (url) {
    imagenComprimidaActual = '';
    mostrarPreviewPortafolio(url);
  }
});

document.getElementById('formPortafolio')?.addEventListener('submit', (e) => {
  e.preventDefault();

  const editId = Number(document.getElementById('portEditId').value);
  const urlManual = document.getElementById('portImagenUrl').value.trim();
  const imagenFinal = imagenComprimidaActual || urlManual;

  if (!imagenFinal) {
    alert('Sube una imagen o escribe la ruta/URL de la imagen.');
    return;
  }

  const tecnologias = document
    .getElementById('portTecnologias')
    .value.split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const datos = {
    titulo: document.getElementById('portTitulo').value.trim(),
    servicio: document.getElementById('portServicio').value,
    imagen_url: imagenFinal,
    descripcion: document.getElementById('portDescripcion').value.trim(),
    tecnologias,
    url_demo: document.getElementById('portUrlDemo').value.trim(),
    publicado: document.getElementById('portPublicado').checked,
    fecha: new Date().toISOString()
  };

  if (editId) {
    const idx = state.portafolio.findIndex((p) => p.id === editId);
    if (idx !== -1) {
      state.portafolio[idx] = { ...state.portafolio[idx], ...datos };
    }
  } else {
    state.portafolio.unshift({ id: Date.now(), ...datos });
  }

  try {
    if (!API_BASE_URL) guardarPortafolioLocal(state.portafolio);
  } catch (err) {
    alert('El almacenamiento local está lleno. Usa una imagen más ligera o pega la ruta desde tu carpeta img/.');
    return;
  }

  renderizarPortafolioAdmin();
  bootstrap.Modal.getInstance(document.getElementById('modalPortafolio'))?.hide();
});

// Filtros en vivo
document.getElementById('buscadorPortafolio')?.addEventListener('input', renderizarPortafolioAdmin);
document.getElementById('filtroCatPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);
document.getElementById('filtroEstadoPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);
document.getElementById('ordenPortafolio')?.addEventListener('change', renderizarPortafolioAdmin);