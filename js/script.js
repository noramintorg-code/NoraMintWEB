const PUBLIC_API_URL = '';

const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 24);
  });
}

let revealObserver = null;
let intervaloResenas = null;

function observarElementosReveal(contenedor = document) {
  const elementos = contenedor.querySelectorAll('.reveal:not(.visible)');
  if (!elementos.length) return;

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
  }

  requestAnimationFrame(() => {
    elementos.forEach((el) => revealObserver.observe(el));
  });
}

function escaparPublicHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto || '';
  return div.innerHTML;
}

// =========================================
// RESEÑAS Y BANDA DE CONFIANZA
// =========================================
function pintarTestimonio(r, animar = false) {
  const textoEl = document.getElementById('testimonioTexto');
  const autorEl = document.getElementById('testimonioAutor');
  const cardEl = document.querySelector('.testimonial-card');
  if (!textoEl || !autorEl) return;

  const aplicarContenido = () => {
    if (!r) {
      textoEl.textContent = 'Sin testimonio cargado.';
      autorEl.textContent = '—';
      return;
    }

    textoEl.textContent = r.resena || r.texto || '';

    const nombre = escaparPublicHTML(r.nombre || r.autor || 'Cliente');
    const proyecto = escaparPublicHTML(r.proyecto || r.cargo || '');
    const fotoHTML = r.foto
      ? `<img src="${r.foto}" alt="${nombre}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;margin-right:0.5rem;border:1px solid rgba(115,87,166,0.5);" />`
      : '';

    autorEl.innerHTML = `
      <span class="d-inline-flex align-items-center">
        ${fotoHTML}
        <span>— ${nombre}${proyecto ? `, ${proyecto}` : ''}</span>
      </span>`;
  };

  if (!animar || !cardEl) {
    aplicarContenido();
    return;
  }

  cardEl.classList.add('is-fading');
  setTimeout(() => {
    aplicarContenido();
    cardEl.classList.remove('is-fading');
  }, 350);
}

async function cargarBandaConfianza() {
  if (intervaloResenas) {
    clearInterval(intervaloResenas);
    intervaloResenas = null;
  }

  if (!PUBLIC_API_URL) {
    // 1. Actualizar las 3 métricas (Proyectos entregados, Satisfacción y Soporte)
    let cfg = { proyectosAuto: true, proyectosTexto: '', satisfaccion: '', soporte: '' };
    try {
      cfg = { ...cfg, ...(JSON.parse(localStorage.getItem('noramint_config')) || {}) };
    } catch {}

    let textoProyectos = cfg.proyectosTexto || '—';
    if (cfg.proyectosAuto) {
      try {
        const proyectos = JSON.parse(localStorage.getItem('noramint_proyectos')) || [];
        const entregados = proyectos.filter((p) => p.estado === 'Entregado').length;
        textoProyectos = entregados > 0 ? `+${entregados}` : '0';
      } catch {
        textoProyectos = '0';
      }
    }

    const elProy = document.getElementById('statProyectos');
    const elSat = document.getElementById('statSatisfaccion');
    const elSop = document.getElementById('statSoporte');

    if (elProy) elProy.textContent = textoProyectos;
    if (elSat) elSat.textContent = cfg.satisfaccion || '—';
    if (elSop) elSop.textContent = cfg.soporte || '—';

    // 2. Leer reseñas aprobadas desde el panel admin
    let resenasPublicadas = [];
    try {
      const guardadas = JSON.parse(localStorage.getItem('noramint_resenas')) || [];
      resenasPublicadas = guardadas.filter((r) => r.publicada);
    } catch {
      resenasPublicadas = [];
    }

    if (resenasPublicadas.length === 0) {
      pintarTestimonio(null);
      return;
    }

    let indice = 0;
    pintarTestimonio(resenasPublicadas[indice]);

    // Si hay más de una reseña publicada, rotan con animación cada 6 segundos
    if (resenasPublicadas.length > 1) {
      intervaloResenas = setInterval(() => {
        indice = (indice + 1) % resenasPublicadas.length;
        pintarTestimonio(resenasPublicadas[indice], true);
      }, 6000);
    }
    return;
  }

  try {
    const res = await fetch(`${PUBLIC_API_URL}/confianza`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data.proyectos) document.getElementById('statProyectos').textContent = data.proyectos;
    if (data.satisfaccion) document.getElementById('statSatisfaccion').textContent = data.satisfaccion;
    if (data.soporte) document.getElementById('statSoporte').textContent = data.soporte;

    if (data.testimonio) {
      pintarTestimonio(data.testimonio);
    }
  } catch (error) {
    console.error('Error al cargar banda de confianza:', error);
  }
}

// =========================================
// PORTAFOLIO
// =========================================
async function cargarPortafolio() {
  const grid = document.getElementById('portfolioGrid');
  if (!grid) return;

  let proyectos = [];

  if (!PUBLIC_API_URL) {
    try {
      const guardados = JSON.parse(localStorage.getItem('noramint_portafolio')) || [];
      proyectos = guardados.filter((p) => p.publicado);
    } catch {
      proyectos = [];
    }
  } else {
    try {
      const res = await fetch(`${PUBLIC_API_URL}/proyectos`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      proyectos = await res.json();
    } catch (error) {
      console.error('Error al cargar portafolio:', error);
    }
  }

  if (!Array.isArray(proyectos) || proyectos.length === 0) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="portfolio-empty text-center">
          <i class="bi bi-images portfolio-empty-icon"></i>
          <p class="portfolio-empty-title mb-1">Aún no hay proyectos publicados</p>
        </div>
      </div>`;
    return;
  }

  grid.innerHTML = proyectos
    .map(
      (p, index) => `
      <div class="col-md-6 col-lg-4 reveal">
        <article class="portfolio-card h-100" data-index="${index}">
          <div class="portfolio-thumb">
            <img src="${p.imagen_url}" alt="${escaparPublicHTML(p.titulo)}" loading="lazy" />
          </div>
          <div class="portfolio-info">
            <span class="portfolio-cat">${escaparPublicHTML(p.servicio)}</span>
            <h3 class="portfolio-title">${escaparPublicHTML(p.titulo)}</h3>
          </div>
        </article>
      </div>`
    )
    .join('');

  observarElementosReveal(grid);

  const modalEl = document.getElementById('proyectoModal');
  if (!modalEl) return;
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

  grid.querySelectorAll('.portfolio-card').forEach((card) => {
    card.addEventListener('click', () => {
      const p = proyectos[card.dataset.index];

      document.getElementById('modalProyectoCategoria').textContent = p.servicio;
      document.getElementById('modalProyectoTitulo').textContent = p.titulo;
      document.getElementById('modalProyectoImg').src = p.imagen_url;
      document.getElementById('modalProyectoImg').alt = p.titulo;
      document.getElementById('modalProyectoDesc').textContent = p.descripcion || '';

      const tagsBox = document.getElementById('modalProyectoTags');
      tagsBox.innerHTML = (p.tecnologias || [])
        .map((t) => `<span class="portfolio-tag">${escaparPublicHTML(t)}</span>`)
        .join('');

      const btnUrl = document.getElementById('modalProyectoUrl');
      if (p.url_demo) {
        btnUrl.href = p.url_demo;
        btnUrl.classList.remove('d-none');
      } else {
        btnUrl.classList.add('d-none');
      }

      document.getElementById('modalProyectoCotizar').href =
        `cotizaciones.html?servicio=${encodeURIComponent(p.servicio)}`;

      modal.show();
    });
  });
}

// Sincronización en vivo con el Panel Admin
window.addEventListener('storage', (e) => {
  if (e.key === 'noramint_portafolio') {
    cargarPortafolio();
  }
  if (
    e.key === 'noramint_resenas' ||
    e.key === 'noramint_config' ||
    e.key === 'noramint_proyectos'
  ) {
    cargarBandaConfianza();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  observarElementosReveal();
  cargarBandaConfianza();
  cargarPortafolio();
});