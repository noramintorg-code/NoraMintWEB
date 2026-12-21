const PUBLIC_API_URL = '';

const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 24);
  });
}

let revealObserver = null;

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

async function cargarBandaConfianza() {
  if (!PUBLIC_API_URL) return;

  try {
    const res = await fetch(`${PUBLIC_API_URL}/confianza`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data.proyectos) document.getElementById('statProyectos').textContent = data.proyectos;
    if (data.satisfaccion) document.getElementById('statSatisfaccion').textContent = data.satisfaccion;
    if (data.soporte) document.getElementById('statSoporte').textContent = data.soporte;

    if (data.testimonio) {
      document.getElementById('testimonioTexto').textContent = data.testimonio.texto;
      document.getElementById('testimonioAutor').textContent =
        `— ${data.testimonio.autor}, ${data.testimonio.cargo}`;
    }
  } catch (error) {
    console.error('Error al cargar banda de confianza:', error);
  }
}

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
}

// Si publicas u ocultas un proyecto desde el panel en otra pestaña, index.html se actualiza solo
window.addEventListener('storage', (e) => {
  if (e.key === 'noramint_portafolio') {
    cargarPortafolio();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  observarElementosReveal();
  cargarBandaConfianza();
  cargarPortafolio();
});
