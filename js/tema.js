// =========================================
// APLICADOR GLOBAL DE CONFIGURACIÓN — NORAMINT
// =========================================
const TEMAS_NORAMINT = {
  oficial:   { acento: '#7357A6', hover: '#8568BC' },
  navidad:   { acento: '#B93838', hover: '#D14A4A' },
  halloween: { acento: '#D96B27', hover: '#EB7F3B' },
  anonuevo:  { acento: '#B89348', hover: '#CFA95C' }
};

function aplicarTema(nombreTema) {
  const paleta = TEMAS_NORAMINT[nombreTema] || TEMAS_NORAMINT.oficial;
  document.documentElement.style.setProperty('--accent-purple', paleta.acento);
  document.documentElement.style.setProperty('--accent-purple-hover', paleta.hover);
}

function aplicarConfigPublica() {
  let cfg;
  try {
    cfg = JSON.parse(localStorage.getItem('noramint_config'));
  } catch {
    return;
  }
  if (!cfg) return;

  // 1. Tema estacional (aplica en todas las páginas, incluido el panel admin)
  aplicarTema(cfg.tema);

  // Evita mostrar banner público o pantalla de mantenimiento dentro del panel admin
  const esAdmin = !!document.getElementById('adminSidebar');
  if (esAdmin) return;

  // 2. Banner festivo opcional (solo sitio público)
  const bannerPrevio = document.getElementById('noramintBannerFestivo');
  if (bannerPrevio) bannerPrevio.remove();

  if (cfg.bannerActivo && cfg.bannerTexto) {
    const banner = document.createElement('div');
    banner.id = 'noramintBannerFestivo';
    banner.style.cssText =
      'position:fixed;bottom:16px;right:16px;z-index:1080;background:#101114;color:#F2EFE9;border:1px solid var(--accent-purple);padding:10px 16px;border-radius:999px;font-size:0.82rem;box-shadow:0 8px 24px rgba(0,0,0,0.45);';
    banner.textContent = cfg.bannerTexto;
    document.body.appendChild(banner);
  }

  // 3. Modo mantenimiento (solo en index.html)
  const esIndex = !!document.getElementById('inicio');
  const overlayPrevio = document.getElementById('noramintMantenimiento');
  if (overlayPrevio) overlayPrevio.remove();

  if (esIndex && cfg.mantenimiento) {
    const overlay = document.createElement('div');
    overlay.id = 'noramintMantenimiento';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2000;background:#08090B;color:#BDB9A7;display:grid;place-items:center;padding:2rem;text-align:center;';

    const caja = document.createElement('div');
    caja.style.maxWidth = '440px';
    caja.innerHTML = `
      <div style="font-size:0.78rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--accent-purple);font-weight:600;margin-bottom:0.75rem;">NORAMINT</div>
      <h1 style="font-size:1.8rem;font-weight:700;color:#F2EFE9;margin-bottom:0.75rem;">Estamos mejorando el sitio</h1>
      <p style="font-size:0.95rem;color:#85887C;margin-bottom:0;">
        Volvemos en breve. Escríbenos a <strong id="mantCorreo" style="color:#BDB9A7;"></strong>.
      </p>`;
    caja.querySelector('#mantCorreo').textContent = cfg.empresa?.correo || 'contacto@noramint.com';

    overlay.appendChild(caja);
    document.body.appendChild(overlay);
  }

  // 4. Datos de la empresa en el footer (index.html)
  if (cfg.empresa) {
    const elCorreo = document.getElementById('footerCorreo');
    const elTel = document.getElementById('footerTelefono');
    const elUbi = document.getElementById('footerUbicacion');
    const elRed = document.getElementById('footerRedSocial');

    if (elCorreo && cfg.empresa.correo) {
      elCorreo.textContent = cfg.empresa.correo;
      if (elCorreo.tagName === 'A') elCorreo.href = `mailto:${cfg.empresa.correo}`;
    }
    if (elTel && cfg.empresa.telefono) {
      elTel.textContent = cfg.empresa.telefono;
      if (elTel.tagName === 'A') elTel.href = `tel:${cfg.empresa.telefono.replace(/\s+/g, '')}`;
    }
    if (elUbi && cfg.empresa.ubicacion) elUbi.textContent = cfg.empresa.ubicacion;
    if (elRed && cfg.empresa.redSocial) elRed.href = cfg.empresa.redSocial;
  }

  // 5. Pausa y disclaimer en cotizaciones.html
  const formCot = document.getElementById('formCotizacionPublica');
  if (formCot) {
    const disclaimerP = document.querySelector('.quote-disclaimer p');
    if (disclaimerP && cfg.disclaimer) {
      disclaimerP.textContent = '';
      const strong = document.createElement('strong');
      strong.textContent = 'Nota sobre precios: ';
      disclaimerP.appendChild(strong);
      disclaimerP.appendChild(document.createTextNode(cfg.disclaimer));
    }

    const avisoPrevio = document.getElementById('avisoCotizacionesPausadas');
    if (cfg.pausarCotizaciones) {
      formCot.classList.add('d-none');
      if (!avisoPrevio) {
        const aviso = document.createElement('div');
        aviso.id = 'avisoCotizacionesPausadas';
        aviso.className = 'text-center py-5';
        aviso.innerHTML = `
          <i class="bi bi-pause-circle fs-2 d-block mb-2" style="color: var(--accent-purple);"></i>
          <h3 class="h6 fw-semibold mb-2">Cotizaciones pausadas temporalmente</h3>
          <p class="small mb-0" style="color: var(--text-turtle);">
            Por el momento tenemos agenda llena. Intenta de nuevo pronto o escríbenos a <span id="pausaCorreo"></span>.
          </p>`;
        aviso.querySelector('#pausaCorreo').textContent = cfg.empresa?.correo || 'contacto@noramint.com';
        formCot.parentNode.appendChild(aviso);
      }
    } else {
      formCot.classList.remove('d-none');
      if (avisoPrevio) avisoPrevio.remove();
    }
  }
}

document.addEventListener('DOMContentLoaded', aplicarConfigPublica);

// Si guardas un cambio en administrador.html con otra pestaña abierta, actualiza en vivo
window.addEventListener('storage', (e) => {
  if (e.key === 'noramint_config') aplicarConfigPublica();
});