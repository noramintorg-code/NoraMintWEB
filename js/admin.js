const state = {
  usuario: null,
  perfil: null,
  cotizaciones: [],
  proyectos: [],
  portafolio: [],
  resenas: [],
  tickets: []
};

let tabActiva = 'estatus';
let solicitudesChart = null;
let serviciosChart = null;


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


function formatearFecha(fechaISO) {
  if (!fechaISO) return '—';
  const fecha = new Date(fechaISO);
  if (isNaN(fecha)) return fechaISO;
  return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

function claseEstado(estado) {
  return `status-${(estado || 'Pendiente').replace(/\s+/g, '-')}`;
}

function mostrarLoginAdmin() {
  if (document.getElementById('noramintLoginOverlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'noramintLoginOverlay';
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:3000;background:#08090B;display:grid;place-items:center;padding:1.5rem;';

  overlay.innerHTML = `
    <div style="width:100%;max-width:380px;background:#101114;border:1px solid rgba(67,67,65,0.55);border-radius:14px;padding:2rem;">
      <div style="font-size:0.75rem;letter-spacing:0.14em;text-transform:uppercase;color:var(--accent-purple);font-weight:600;margin-bottom:0.4rem;">NORAMINT ADMIN</div>
      <h2 style="font-size:1.35rem;font-weight:700;color:#F2EFE9;margin-bottom:0.35rem;">Iniciar sesión</h2>
      <p style="font-size:0.85rem;color:#85887C;margin-bottom:1.5rem;">Usa tu cuenta de administrador registrada en Supabase.</p>

      <form id="formLoginAdmin" class="d-flex flex-column gap-3">
        <div>
          <label class="form-label small" style="color:#BDB9A7;">Correo electrónico</label>
          <input type="email" id="loginEmail" class="form-control n-input" placeholder="admin@noramint.com" required />
        </div>
        <div>
          <label class="form-label small" style="color:#BDB9A7;">Contraseña</label>
          <input type="password" id="loginPassword" class="form-control n-input" placeholder="••••••••" required />
        </div>
        <div id="loginError" class="small d-none" style="color:#E57A7A;"></div>
        <button type="submit" id="btnLoginSubmit" class="btn btn-noramint rounded-pill py-2 mt-1">
          Entrar al panel
        </button>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('formLoginAdmin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errBox = document.getElementById('loginError');
    const btn = document.getElementById('btnLoginSubmit');

    errBox.classList.add('d-none');
    btn.disabled = true;
    btn.textContent = 'Verificando...';

    const { data, error } = await window.sb.auth.signInWithPassword({ email, password });

    if (error) {
      errBox.textContent = 'Correo o contraseña incorrectos.';
      errBox.classList.remove('d-none');
      btn.disabled = false;
      btn.textContent = 'Entrar al panel';
      return;
    }

    state.usuario = data.user;
    overlay.remove();
    await cargarDatos();
  });
}

async function verificarSesion() {
  if (!window.sb) return;
  const { data: { session } } = await window.sb.auth.getSession();

  if (!session) {
    mostrarLoginAdmin();
    return;
  }

  state.usuario = session.user;
  await cargarDatos();
}


async function cargarDatos() {
  const statusEl = document.getElementById('dbStatusText');
  const endpointEl = document.getElementById('apiEndpointLabel');

  if (endpointEl && typeof SUPABASE_URL !== 'undefined') {
    endpointEl.textContent = SUPABASE_URL;
  }

  try {
    const [resCot, resProy, resPort, resRes, resTick, resPerf] = await Promise.all([
      window.sb.from('cotizaciones').select('*').order('created_at', { ascending: false }),
      window.sb.from('proyectos').select('*, proyecto_comentarios(*)').order('fecha_inicio', { ascending: false }),
      window.sb.from('portafolio').select('*').order('created_at', { ascending: false }),
      window.sb.from('resenas').select('*').order('created_at', { ascending: false }),
      window.sb.from('tickets').select('*, ticket_mensajes(*)').order('created_at', { ascending: false }),
      state.usuario
        ? window.sb.from('perfiles').select('*').eq('id', state.usuario.id).maybeSingle()
        : Promise.resolve({ data: null })
    ]);

    if (resCot.error) console.error('Error en cotizaciones:', resCot.error);
    if (resProy.error) console.error('Error en proyectos:', resProy.error);
    if (resPort.error) console.error('Error en portafolio:', resPort.error);
    if (resRes.error) console.error('Error en resenas:', resRes.error);
    if (resTick.error) console.error('Error en tickets:', resTick.error);

    state.cotizaciones = resCot.data || [];
    state.proyectos = (resProy.data || []).map((p) => ({
      ...p,
      proyecto_comentarios: (p.proyecto_comentarios || []).sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      )
    }));
    state.portafolio = resPort.data || [];
    state.resenas = resRes.data || [];
    state.tickets = (resTick.data || []).map((t) => ({
    ...t,
    ticket_mensajes: (t.ticket_mensajes || []).sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  )
}));
    state.perfil = resPerf.data || null;

    console.log('Cotizaciones cargadas desde Supabase:', state.cotizaciones);

    if (statusEl) {
      statusEl.textContent = resCot.error ? 'Error en cotizaciones' : 'Conectada (Supabase)';
    }
  } catch (error) {
    console.error('Error general al cargar datos de Supabase:', error);
    if (statusEl) statusEl.textContent = 'Error de conexión';
  }

  renderizarTodo();
}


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
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent-purple').trim() || '#7357A6';
  const paleta = ['#E8C57B', accent, '#6EDB9F', '#E57A7A'];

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
            pointRadius: 2,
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

function actualizarGraficas() {
  const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const hoy = new Date();
  const ultimos6 = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    ultimos6.push({ year: d.getFullYear(), month: d.getMonth(), label: mesesNombres[d.getMonth()] });
  }

  if (solicitudesChart) {
    solicitudesChart.data.labels = ultimos6.map((m) => m.label);
    solicitudesChart.data.datasets[0].data = ultimos6.map((m) =>
      state.cotizaciones.filter((c) => {
        const f = new Date(c.created_at);
        return f.getFullYear() === m.year && f.getMonth() === m.month;
      }).length
    );
    solicitudesChart.update();
  }

  if (serviciosChart) {
    serviciosChart.data.labels = ultimos6.map((m) => m.label);
    const contarServicio = (m, serv) =>
      state.cotizaciones.filter((c) => {
        const f = new Date(c.created_at);
        return f.getFullYear() === m.year && f.getMonth() === m.month && c.proyecto === serv;
      }).length;

    serviciosChart.data.datasets[0].data = ultimos6.map((m) => contarServicio(m, 'Desarrollo Web'));
    serviciosChart.data.datasets[1].data = ultimos6.map((m) => contarServicio(m, 'Sistemas Empresariales'));
    serviciosChart.data.datasets[2].data = ultimos6.map((m) => contarServicio(m, 'Automatización Digital'));
    serviciosChart.update();
  }
}


function renderizarTodo() {
  renderizarKPIs();
  renderizarGestionSegmentada();
  actualizarGraficas();

  if (typeof actualizarCardsCotizaciones === 'function') actualizarCardsCotizaciones();
  if (typeof renderizarTablaCotizaciones === 'function') renderizarTablaCotizaciones();
  if (typeof renderizarProyectos === 'function') renderizarProyectos();
  if (typeof renderizarPortafolioAdmin === 'function') renderizarPortafolioAdmin();
  if (typeof renderizarResenasAdmin === 'function') renderizarResenasAdmin();
  if (typeof renderizarSoporte === 'function') renderizarSoporte();
  if (typeof cargarFormularioConfiguracion === 'function') cargarFormularioConfiguracion();
}

document.addEventListener('DOMContentLoaded', () => {
  inicializarGraficas();
  verificarSesion();
});