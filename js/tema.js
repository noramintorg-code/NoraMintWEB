
const TEMAS_FALLBACK = {
  oficial:   { color_acento: '#7357A6', color_hover: '#8568BC' },
  navidad:   { color_acento: '#B93838', color_hover: '#D14A4A' },
  halloween: { color_acento: '#D96B27', color_hover: '#EB7F3B' },
  anonuevo:  { color_acento: '#B89348', color_hover: '#CFA95C' }
};

function aplicarTema(claveTema, mapaTemas = TEMAS_FALLBACK) {
  const paleta = mapaTemas[claveTema] || TEMAS_FALLBACK[claveTema] || TEMAS_FALLBACK.oficial;
  document.documentElement.style.setProperty('--accent-purple', paleta.color_acento);
  document.documentElement.style.setProperty('--accent-purple-hover', paleta.color_hover);
}

async function aplicarConfigPublica() {
  if (!window.sb) return;

  try {
    const [{ data: cfg }, { data: temas }] = await Promise.all([
      window.sb.from('configuracion').select('*').eq('id', 1).single(),
      window.sb.from('temas').select('*')
    ]);

    if (!cfg) return;

    // Guardar en memoria global por si otro script la necesita
    window.noramintConfig = cfg;

    // Mapa de temas desde Supabase
    const mapaTemas = {};
    (temas || []).forEach((t) => { mapaTemas[t.clave] = t; });

    // 1. Tema estacional (aplica en todas las páginas, incluido el panel admin)
    aplicarTema(cfg.tema, mapaTemas);

    // No mostrar banner ni mantenimiento dentro del panel admin
    if (document.getElementById('adminSidebar')) return;

    // 2. Banner festivo opcional
    document.getElementById('noramintBannerFestivo')?.remove();
    if (cfg.banner_activo && cfg.banner_texto) {
      const banner = document.createElement('div');
      banner.id = 'noramintBannerFestivo';
      banner.style.cssText =
        'position:fixed;bottom:16px;right:16px;z-index:1080;background:#101114;color:#F2EFE9;border:1px solid var(--accent-purple);padding:10px 16px;border-radius:999px;font-size:0.82rem;box-shadow:0 8px 24px rgba(0,0,0,0.45);';
      banner.textContent = cfg.banner_texto;
      document.body.appendChild(banner);
    }

    // 3. Modo mantenimiento (solo en index.html)
    document.getElementById('noramintMantenimiento')?.remove();
    if (document.getElementById('inicio') && cfg.mantenimiento) {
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
      caja.querySelector('#mantCorreo').textContent = cfg.empresa_correo || 'contacto@noramint.com';

      overlay.appendChild(caja);
      document.body.appendChild(overlay);
    }

    // 4. Datos de la empresa en el footer (index.html)
    const elCorreo = document.getElementById('footerCorreo');
    const elTel = document.getElementById('footerTelefono');
    const elUbi = document.getElementById('footerUbicacion');
    const elRed = document.getElementById('footerRedSocial');

    if (elCorreo && cfg.empresa_correo) {
      elCorreo.textContent = cfg.empresa_correo;
      if (elCorreo.tagName === 'A') elCorreo.href = `mailto:${cfg.empresa_correo}`;
    }
    if (elTel && cfg.empresa_telefono) {
      elTel.textContent = cfg.empresa_telefono;
      if (elTel.tagName === 'A') elTel.href = `tel:${cfg.empresa_telefono.replace(/\s+/g, '')}`;
    }
    if (elUbi && cfg.empresa_ubicacion) elUbi.textContent = cfg.empresa_ubicacion;
    if (elRed && cfg.empresa_red_social) elRed.href = cfg.empresa_red_social;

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
      if (cfg.pausar_cotizaciones) {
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
          aviso.querySelector('#pausaCorreo').textContent = cfg.empresa_correo || 'contacto@noramint.com';
          formCot.parentNode.appendChild(aviso);
        }
      } else {
        formCot.classList.remove('d-none');
        if (avisoPrevio) avisoPrevio.remove();
      }
    }
  } catch (err) {
    console.error('Error al cargar configuración:', err);
  }
}

document.addEventListener('DOMContentLoaded', aplicarConfigPublica);