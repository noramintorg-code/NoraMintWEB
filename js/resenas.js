// =========================================
// MÓDULO: RESEÑAS (PANEL ADMIN) — SUPABASE
// =========================================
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
          <i class="bi bi-star fs-3 d-block mb-2" style="color: var(--accent-purple);"></i>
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
      const iniciales = (r.cliente || 'C')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      return `
        <div class="col-md-6 col-xl-4">
          <article class="n-card h-100 d-flex flex-column justify-content-between gap-3">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="profile-avatar">${iniciales}</div>
                  <div>
                    <div class="fw-semibold small">${escaparResenaHTML(r.cliente)}</div>
                    <div class="text-turtle" style="font-size:0.75rem;">${escaparResenaHTML(r.empresa || '')}</div>
                  </div>
                </div>
                <span class="status-pill ${r.publicada ? 'status-Aceptada' : 'status-Pendiente'}">
                  ${r.publicada ? 'Publicada' : 'Pendiente'}
                </span>
              </div>

              <p class="small text-turtle mb-0" style="overflow-wrap:anywhere;">“${escaparResenaHTML(r.comentario)}”</p>
            </div>

            <div class="d-flex justify-content-between align-items-center pt-2 border-top border-secondary border-opacity-25">
              <span class="small text-turtle">${formatearFecha(r.created_at)}</span>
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

window.togglePublicarResena = async function (id) {
  const r = (state.resenas || []).find((item) => item.id === id);
  if (!r) return;

  try {
    const { error } = await window.sb
      .from('resenas')
      .update({ publicada: !r.publicada })
      .eq('id', id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al actualizar reseña:', err);
  }
};

window.eliminarResena = async function (id) {
  if (!confirm('¿Seguro que quieres eliminar esta reseña?')) return;

  try {
    const { error } = await window.sb.from('resenas').delete().eq('id', id);
    if (error) throw error;
    await cargarDatos();
  } catch (err) {
    console.error('Error al eliminar reseña:', err);
  }
};

document.getElementById('btnCopiarLinkResena')?.addEventListener('click', async () => {
  const url = new URL('resena.html', window.location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    alert(`Link copiado:\n${url}`);
  } catch {
    prompt('Copia este link para enviarlo a tu cliente:', url);
  }
});