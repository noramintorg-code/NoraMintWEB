

// 1. Navbar flotante
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 24);
  });
}

// 2. Menú móvil responsive
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// 3. Animación suave al hacer scroll
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

function observarElementosReveal(contenedor = document) {
  contenedor.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
}
observarElementosReveal();


async function cargarPortafolio() {
  const grid = document.getElementById('portfolioGrid');
  if (!grid || !window.sb) return;

  try {
    const { data: proyectos, error } = await window.sb
      .from('portafolio')
      .select('*')
      .eq('publicado', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    grid.setAttribute('aria-busy', 'false');

    if (!proyectos || proyectos.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="portfolio-empty text-center">
            <i class="bi bi-images portfolio-empty-icon"></i>
            <p class="portfolio-empty-title mb-1">Aún no hay proyectos publicados</p>
            <p class="portfolio-empty-desc mb-0">Próximamente mostraremos nuestros proyectos más recientes.</p>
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
              <img src="${p.imagen_url}" alt="${p.titulo}" loading="lazy" />
            </div>
            <div class="portfolio-info">
              <span class="portfolio-cat">${p.servicio}</span>
              <h3 class="portfolio-title">${p.titulo}</h3>
            </div>
          </article>
        </div>`
      )
      .join('');

    observarElementosReveal(grid);

    const modalEl = document.getElementById('proyectoModal');
    const modal = modalEl ? bootstrap.Modal.getOrCreateInstance(modalEl) : null;

    grid.querySelectorAll('.portfolio-card').forEach((card) => {
      card.addEventListener('click', () => {
        const p = proyectos[card.dataset.index];
        if (!p || !modal) return;

        document.getElementById('modalProyectoCategoria').textContent = p.servicio;
        document.getElementById('modalProyectoTitulo').textContent = p.titulo;
        document.getElementById('modalProyectoImg').src = p.imagen_url;
        document.getElementById('modalProyectoImg').alt = p.titulo;
        document.getElementById('modalProyectoDesc').textContent = p.descripcion || '';

        const tagsBox = document.getElementById('modalProyectoTags');
        tagsBox.innerHTML = (p.tecnologias || [])
          .map((t) => `<span class="portfolio-tag">${t}</span>`)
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
  } catch (error) {
    console.error('Error al cargar portafolio:', error);
  }
}


let intervaloResenas = null;

function pintarTestimonio(resena) {
  const txt = document.getElementById('testimonioTexto');
  const autor = document.getElementById('testimonioAutor');
  if (!txt || !autor) return;

  if (!resena) {
    txt.textContent = 'Pronto compartiremos las opiniones de nuestros clientes.';
    autor.textContent = '— Equipo Noramint';
    return;
  }

  txt.textContent = resena.comentario;
  autor.textContent = resena.empresa ? `— ${resena.cliente}, ${resena.empresa}` : `— ${resena.cliente}`;
}

async function cargarBandaConfianza() {
  if (!window.sb) return;

  if (intervaloResenas) {
    clearInterval(intervaloResenas);
    intervaloResenas = null;
  }

  try {
    const [{ data: cfg }, { data: resenas }, { count: totalPortafolio }] = await Promise.all([
      window.sb.from('configuracion').select('*').eq('id', 1).single(),
      window.sb.from('resenas').select('*').eq('publicada', true).order('created_at', { ascending: false }),
      window.sb.from('portafolio').select('*', { count: 'exact', head: true }).eq('publicado', true)
    ]);

    const elProy = document.getElementById('statProyectos');
    const elSat = document.getElementById('statSatisfaccion');
    const elSop = document.getElementById('statSoporte');

    if (cfg) {
      const textoProyectos = cfg.proyectos_auto
        ? (totalPortafolio > 0 ? `+${totalPortafolio}` : '0')
        : (cfg.proyectos_texto || '—');

      if (elProy) elProy.textContent = textoProyectos;
      if (elSat) elSat.textContent = cfg.satisfaccion || '—';
      if (elSop) elSop.textContent = cfg.soporte || '—';
    }

    document.getElementById('resenas')?.setAttribute('aria-busy', 'false');

    if (!resenas || resenas.length === 0) {
      pintarTestimonio(null);
      return;
    }

    let indice = 0;
    pintarTestimonio(resenas[indice]);

    if (resenas.length > 1) {
      intervaloResenas = setInterval(() => {
        indice = (indice + 1) % resenas.length;
        pintarTestimonio(resenas[indice]);
      }, 6000);
    }
  } catch (error) {
    console.error('Error al cargar banda de confianza:', error);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  cargarPortafolio();
  cargarBandaConfianza();
});