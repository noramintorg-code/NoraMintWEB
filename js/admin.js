// =========================================
// CONFIGURACIÓN Y ESTADO GLOBAL DEL PANEL
// =========================================
const API_BASE_URL = ''; // Ej. 'http://localhost:3000/api'
const STORAGE_KEY = 'noramint_cotizaciones';
const STORAGE_KEY_PROYECTOS = 'noramint_proyectos';
const STORAGE_KEY_PORTAFOLIO = 'noramint_portafolio';
const STORAGE_KEY_RESENAS = 'noramint_resenas';

const state = {
  usuario: null,
  cotizaciones: [],
  proyectos: [],
  portafolio: [],
  resenas: [],
  tickets: []
};

let tabActiva = 'estatus';
let solicitudesChart = null;
let serviciosChart = null;

// =========================================
// NAVEGACIÓN ENTRE VISTAS (SIDEBAR)
// =========================================
const titulos = {
  dashboard: 'Dashboard',
  cotizaciones: 'Cotizaciones',
  proyectos: 'Proyectos',
  portafolio: 'Portafolio',
  resenas: 'Reseñas',
  soporte: 'Soporte técnico',
  configuracion: 'Configuración'
};

function cambiarVista(vistaId) {
  const vistaDestino = document.getElementById(`view-${vistaId}`);
  if (!vistaDestino) return;

  document.querySelectorAll('.admin-view').forEach((v) => v.classList.remove('active'));
  vistaDestino.classList.add('active');

  document.querySelectorAll('.sidebar-link[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === vistaId);
  });

  const titleEl = document.getElementById('viewTitle');
  if (titleEl) titleEl.textContent = titulos[vistaId] || 'Panel Admin';

  const sidebarEl = document.getElementById('adminSidebar');
  if (sidebarEl && window.bootstrap) {
    const offcanvas = bootstrap.Offcanvas.getInstance(sidebarEl);
    if (offcanvas) offcanvas.hide();
  }
}

document.querySelectorAll('[data-view]').forEach((el) => {
  el.addEventListener('click', () => cambiarVista(el.dataset.view));
});

// =========================================
// LECTURA, GUARDADO Y UTILIDADES COMPARTIDAS
// =========================================
function cargarCotizacionesLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function guardarCotizacionesLocal(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
}

function cargarProyectosLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_PROYECTOS)) || [];
  } catch {
    return [];
  }
}

function guardarProyectosLocal(lista) {
  localStorage.setItem(STORAGE_KEY_PROYECTOS, JSON.stringify(lista));
}

function cargarPortafolioLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_PORTAFOLIO)) || [];
  } catch {
    return [];
  }
}

function guardarPortafolioLocal(lista) {
  localStorage.setItem(STORAGE_KEY_PORTAFOLIO, JSON.stringify(lista));
}

function cargarResenasLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_RESENAS)) || [];
  } catch {
    return [];
  }
}

function guardarResenasLocal(lista) {
  localStorage.setItem(STORAGE_KEY_RESENAS, JSON.stringify(lista));
}

function formatearFecha(fechaISO) {
  if (!fechaISO) return '—';
  const fecha = new Date(fechaISO);
  if (isNaN(fecha)) return fechaISO;
  return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

function claseEstado(estado) {
  return `status-${(estado || 'Pendiente').replace(/\s+/g, '-')}`;
}

async function cargarDatos() {
  const statusEl = document.getElementById('dbStatusText');
  const endpointEl = document.getElementById('apiEndpointLabel');

  if (!API_BASE_URL) {
    if (statusEl) statusEl.textContent = 'Modo local activo';
    if (endpointEl) endpointEl.textContent = 'localStorage (sin BD aún)';
    state.cotizaciones = cargarCotizacionesLocal();
    state.proyectos = cargarProyectosLocal();
    state.portafolio = cargarPortafolioLocal();
    state.resenas = cargarResenasLocal();

    // Sincroniza automáticamente cualquier cotización que ya estuviera Aceptada
    if (typeof crearProyectoDesdeCotizacion === 'function') {
      state.cotizaciones
        .filter((c) => c.estado === 'Aceptada')
        .forEach((c) => crearProyectoDesdeCotizacion(c));
    }

    renderizarTodo();
    return;
  }

  if (endpointEl) endpointEl.textContent = API_BASE_URL;

  try {
    const res = await fetch(`${API_BASE_URL}/dashboard`, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    state.usuario = data.usuario || null;
    state.cotizaciones = data.cotizaciones || [];
    state.proyectos = data.proyectos || [];
    state.portafolio = data.portafolio || [];
    state.resenas = data.resenas || [];
    state.tickets = data.tickets || [];
    if (statusEl) statusEl.textContent = 'Conectada';
  } catch (error) {
    console.error('Error al conectar con la API:', error);
    if (statusEl) statusEl.textContent = 'Error de conexión';
  }

  renderizarTodo();
}

// =========================================
// DASHBOARD (KPIs, BARRA SEGMENTADA Y GRÁFICAS)
// =========================================
function renderizarKPIs() {
  const lista = state.cotizaciones;
  const total = lista.length;
  const pendientes = lista.filter((c) => c.estado === 'Pendiente').length;
  const aceptadas = lista.filter((c) => c.estado === 'Aceptada').length;
  const tasa = total > 0 ? Math.round((aceptadas / total) * 100) : 0;
  const enCurso = state.proyectos.filter((p) => p.estado === 'En curso').length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('kpiTotal', total);
  setTxt('kpiConversion', `${tasa}%`);
  setTxt('kpiProyectos', enCurso);
  setTxt('badgeNuevas', pendientes);
  setTxt('chartTotalSolicitudes', total);
  setTxt('barHeroValue', state.proyectos.length);
}

function renderizarGestionSegmentada() {
  const bar = document.getElementById('segmentedBar');
  const container = document.getElementById('leadsBreakdown');
  if (!bar || !container) return;

  const lista = state.cotizaciones;
  const paleta = ['#E8C57B', '#7357A6', '#6EDB9F', '#E57A7A'];

  const grupos =
    tabActiva === 'estatus'
      ? [
          { label: 'Pendientes', count: lista.filter((c) => c.estado === 'Pendiente').length },
          { label: 'En proceso', count: lista.filter((c) => c.estado === 'En proceso').length },
          { label: 'Aceptadas', count: lista.filter((c) => c.estado === 'Aceptada').length },
          { label: 'Rechazadas', count: lista.filter((c) => c.estado === 'Rechazada').length }
        ]
      : [
          { label: 'Desarrollo Web', count: lista.filter((c) => c.proyecto === 'Desarrollo Web').length },
          { label: 'Sistemas ERP', count: lista.filter((c) => c.proyecto === 'Sistemas Empresariales').length },
          { label: 'Automatización', count: lista.filter((c) => c.proyecto === 'Automatización Digital').length },
          { label: 'Soporte / Nube', count: lista.filter((c) => c.proyecto === 'Servicios Tecnológicos').length }
        ];

  const hayDatos = grupos.some((g) => g.count > 0);
  bar.innerHTML = hayDatos
    ? grupos
        .map((g, i) => `<span style="flex-grow: ${Math.max(g.count, 0.25)}; background-color: ${paleta[i]};"></span>`)
        .join('')
    : `<span style="flex-grow: 1; background-color: rgba(67, 67, 65, 0.35);"></span>`;

  container.innerHTML = grupos
    .map(
      (g, i) => `
      <div class="col-6">
        <div class="mini-stat-card">
          <div class="mini-stat-indicator" style="background-color: ${paleta[i]};"></div>
          <div class="mini-stat-label">${g.label}</div>
          <div class="mini-stat-value">${g.count} <span class="mini-stat-unit">solicitudes</span></div>
        </div>
      </div>`
    )
    .join('');
}

document.querySelectorAll('.n-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.n-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    tabActiva = tab.dataset.tab;
    renderizarGestionSegmentada();
  });
});

function inicializarGraficas() {
  if (typeof Chart === 'undefined') return;

  const solCanvas = document.getElementById('solicitudesChart');
  if (solCanvas) {
    const ctxSol = solCanvas.getContext('2d');
    const gradient = ctxSol.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, 'rgba(115, 87, 166, 0.28)');
    gradient.addColorStop(1, 'rgba(115, 87, 166, 0.0)');

    solicitudesChart = new Chart(ctxSol, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Solicitudes',
            data: [],
            borderColor: '#BDB9A7',
            borderWidth: 1.8,
            backgroundColor: gradient,
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#85887C', font: { size: 11 } } },
          y: { beginAtZero: true, border: { display: false }, grid: { color: 'rgba(67, 67, 65, 0.22)' }, ticks: { color: '#85887C', precision: 0 } }
        }
      }
    });
  }

  const servCanvas = document.getElementById('serviciosChart');
  if (servCanvas) {
    serviciosChart = new Chart(servCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Web', data: [], backgroundColor: '#BDB9A7', borderRadius: 3 },
          { label: 'Sistemas', data: [], backgroundColor: '#7357A6', borderRadius: 3 },
          { label: 'Automatización', data: [], backgroundColor: 'rgba(133, 136, 124, 0.35)', borderRadius: 3 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#85887C', font: { size: 11 } } },
          y: { display: false, beginAtZero: true }
        }
      }
    });
  }
}

// =========================================
// COORDINADOR GENERAL Y ARRANQUE
// =========================================
function renderizarTodo() {
  renderizarKPIs();
  renderizarGestionSegmentada();

  if (typeof actualizarCardsCotizaciones === 'function') actualizarCardsCotizaciones();
  if (typeof renderizarTablaCotizaciones === 'function') renderizarTablaCotizaciones();
  if (typeof renderizarProyectos === 'function') renderizarProyectos();
  if (typeof renderizarPortafolioAdmin === 'function') renderizarPortafolioAdmin();
  if (typeof renderizarResenasAdmin === 'function') renderizarResenasAdmin();
  if (typeof renderizarSoporte === 'function') renderizarSoporte();
}

window.addEventListener('storage', (e) => {
  if (
    e.key === STORAGE_KEY ||
    e.key === STORAGE_KEY_PROYECTOS ||
    e.key === STORAGE_KEY_PORTAFOLIO ||
    e.key === STORAGE_KEY_RESENAS
  ) {
    state.cotizaciones = cargarCotizacionesLocal();
    state.proyectos = cargarProyectosLocal();
    state.portafolio = cargarPortafolioLocal();
    state.resenas = cargarResenasLocal();
    renderizarTodo();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  inicializarGraficas();
  cargarDatos();
});