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

// 4. Efecto Text Scramble (letras que se transforman en el texto original)
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#*+=-';

function animarTextoScramble(el, duracion = 900) {
  if (!el || el.dataset.scrambling === 'true') return;

  const textoOriginal = el.dataset.originalText || el.textContent.replace(/\s+/g, ' ').trim();
  el.dataset.originalText = textoOriginal;
  el.setAttribute('aria-label', textoOriginal);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = textoOriginal;
    return;
  }

  el.dataset.scrambling = 'true';
  const longitud = textoOriginal.length;
  const inicio = performance.now();
  let ultimoFrame = 0;

  function actualizar(ahora) {
    const progreso = Math.min((ahora - inicio) / duracion, 1);

    if (progreso < 1 && ahora - ultimoFrame < 35) {
      requestAnimationFrame(actualizar);
      return;
    }
    ultimoFrame = ahora;

    const reveladas = Math.floor(progreso * longitud);
    let html = '';

    for (let i = 0; i < longitud; i++) {
      const char = textoOriginal[i];

      if (char === ' ') {
        html += ' ';
      } else if (i < reveladas) {
        const safeChar = char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : char;
        html += safeChar;
      } else {
        const randomChar = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        const clase = i < reveladas + 6 ? 'scramble-char' : 'scramble-dim';
        html += `<span class="${clase}">${randomChar}</span>`;
      }
    }

    el.innerHTML = html;

    if (progreso < 1) {
      requestAnimationFrame(actualizar);
    } else {
      el.textContent = textoOriginal;
      el.dataset.scrambling = 'false';
    }
  }

  requestAnimationFrame(actualizar);
}

function iniciarTextosScramble() {
  const elementos = document.querySelectorAll('[data-scramble]');
  if (elementos.length) {
    const scrambleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animarTextoScramble(entry.target);
            scrambleObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    elementos.forEach((el) => scrambleObserver.observe(el));
  }

  document.querySelectorAll('[data-scramble-hover]').forEach((el) => {
    el.addEventListener('mouseenter', () => animarTextoScramble(el, 550));
  });
}

function iniciarPalabraHero() {
  const el = document.getElementById('heroDynamicWord');
  if (!el) return;

  const palabras = [
    'tecnología.',
    'confianza.',
    'compromiso.',
    'honestidad.',
    'innovación.',
    'calidad.'
  ];

  let indice = 0;

  // Efecto inicial al cargar
  el.dataset.originalText = palabras[0];
  animarTextoScramble(el, 700);

  // Cambia de palabra cada 3 segundos
  setInterval(() => {
    indice = (indice + 1) % palabras.length;
    el.dataset.originalText = palabras[indice];
    animarTextoScramble(el, 650);
  }, 3000);
}

// 5. Portafolio desde Supabase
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

// 6. Banda de confianza y reseñas desde Supabase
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
  iniciarTextosScramble();
  iniciarPalabraHero();
  cargarPortafolio();
  cargarBandaConfianza();
});