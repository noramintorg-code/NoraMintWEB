function escaparResenaHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

function renderizarResenasAdmin() {
  const grid = document.getElementById('gridResenasAdmin');
  if (!grid) return;

  const lista = state.resenas || [];

  if (lista.length === 0) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="n-card text-center py-5">
          <i class="bi bi-star fs-3 d-block mb-2" style="color: #7357A6;"></i>
          <p class="mb-1 fw-medium">Aún no hay reseñas recibidas</p>
          <p class="small text-turtle mb-0">
            Copia el link de arriba y compártelo con tus clientes al entregar un proyecto.
          </p>
        </div>
      </div>`;
    return;
  }

  grid.innerHTML = lista
    .map((r) => {
      const iniciales = (r.nombre || 'C')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const estrellas = Array.from({ length: 5 }, (_, i) =>
        `<i class="bi bi-star-fill ${i < (r.calificacion || 5) ? 'text-warning' : 'text-secondary opacity-25'}"></i>`
      ).join('');

      return `
        <div class="col-md-6 col-xl-4">
          <article class="n-card h-100 d-flex flex-column justify-content-between gap-3">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                <div class="d-flex align-items-center gap-2">
                  ${
                    r.foto
                      ? `<img src="${r.foto}" alt="${escaparResenaHTML(r.nombre)}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;" />`
                      : `<div class="profile-avatar">${iniciales}</div>`
                  }
                  <div>
                    <div class="fw-semibold small">${escaparResenaHTML(r.nombre)}</div>
                    <div class="text-turtle" style="font-size:0.75rem;">${escaparResenaHTML(r.proyecto)}</div>
                  </div>
                </div>
                <span class="status-pill ${r.publicada ? 'status-Aceptada' : 'status-Pendiente'}">
                  ${r.publicada ? 'Publicada' : 'Pendiente'}
                </span>
              </div>

              <div class="small mb-2">${estrellas}</div>
              <p class="small text-turtle mb-0" style="overflow-wrap:anywhere;">“${escaparResenaHTML(r.resena)}”</p>
            </div>

            <div class="d-flex justify-content-between align-items-center pt-2 border-top border-secondary border-opacity-25">
              <span class="small text-turtle">${formatearFecha(r.fecha)}</span>
              <div class="d-flex gap-1">
                <button class="btn btn-sm ${r.publicada ? 'btn-noramint-outline' : 'btn-aceptar-soft'} py-0 px-2" onclick="togglePublicarResena(${r.id})" title="${r.publicada ? 'Ocultar' : 'Publicar'}">
                  <i class="bi ${r.publicada ? 'bi-eye-slash' : 'bi-check-lg'}"></i>
                </button>
                <button class="btn btn-sm btn-rechazar-soft py-0 px-2" onclick="eliminarResena(${r.id})" title="Eliminar">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </article>
        </div>`;
    })
    .join('');
}

window.togglePublicarResena = function (id) {
  const r = (state.resenas || []).find((item) => item.id === id);
  if (!r) return;
  r.publicada = !r.publicada;
  if (!API_BASE_URL) guardarResenasLocal(state.resenas);
  renderizarResenasAdmin();
};

window.eliminarResena = function (id) {
  if (!confirm('¿Seguro que quieres eliminar esta reseña?')) return;
  state.resenas = (state.resenas || []).filter((item) => item.id !== id);
  if (!API_BASE_URL) guardarResenasLocal(state.resenas);
  renderizarResenasAdmin();
};

// Botón rápido para copiar el enlace de resena.html
document.getElementById('btnCopiarLinkResena')?.addEventListener('click', async () => {
  const url = new URL('resena.html', window.location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    alert(`Link copiado:\n${url}`);
  } catch {
    prompt('Copia este link para enviarlo a tu cliente:', url);
  }
});