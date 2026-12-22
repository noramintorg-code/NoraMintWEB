// =========================================
// MÓDULO DE CONFIGURACIÓN — NORAMINT
// =========================================
const CFG_STORAGE_KEY = 'noramint_config';
const BACKUP_KEYS = [
  'noramint_cotizaciones',
  'noramint_proyectos',
  'noramint_portafolio',
  'noramint_resenas',
  'noramint_config'
];

const CONFIG_DEFAULT = {
  // Perfil
  perfil: {
    nombre: 'Noramint Admin',
    rol: 'Administrador',
    correo: 'admin@noramint.com',
    foto: ''
  },
  // Apariencia
  tema: 'oficial',
  bannerActivo: false,
  bannerTexto: '',
  // Empresa
  empresa: {
    correo: 'contacto@noramint.com',
    telefono: '',
    ubicacion: 'Veracruz, México',
    redSocial: '',
    plantillaWA: 'Hola {cliente}, te contactamos de Noramint respecto a tu solicitud de cotización para {proyecto}.'
  },
  // Métricas (compatibles con js/script.js)
  proyectosAuto: true,
  proyectosTexto: '',
  satisfaccion: '',
  soporte: '',
  // Control del sitio
  mantenimiento: false,
  pausarCotizaciones: false,
  disclaimer: 'Cada proyecto es único. El costo y el tiempo de entrega varían según el alcance, diseño y funcionalidades que requieras.'
};

function obtenerConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(CFG_STORAGE_KEY)) || {};
    return {
      ...CONFIG_DEFAULT,
      ...raw,
      perfil: { ...CONFIG_DEFAULT.perfil, ...(raw.perfil || {}) },
      empresa: { ...CONFIG_DEFAULT.empresa, ...(raw.empresa || {}) }
    };
  } catch {
    return structuredClone(CONFIG_DEFAULT);
  }
}

function guardarConfig(nuevaCfg) {
  localStorage.setItem(CFG_STORAGE_KEY, JSON.stringify(nuevaCfg));
  actualizarMedidorStorage();
}

function mostrarFeedback(id, texto = null, esError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (texto) el.textContent = texto;
  el.classList.remove('d-none', 'text-success', 'text-danger');
  el.classList.add(esError ? 'text-danger' : 'text-success');
  setTimeout(() => el.classList.add('d-none'), 2800);
}

// =========================================
// 1. PESTAÑAS INTERNAS DE CONFIGURACIÓN
// =========================================
function initConfigTabs() {
  document.querySelectorAll('#configTabs [data-cfg-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#configTabs [data-cfg-tab]').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.cfg-pane').forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`cfg-pane-${btn.dataset.cfgTab}`)?.classList.add('active');

      if (btn.dataset.cfgTab === 'sistema') actualizarMedidorStorage();
    });
  });
}

// =========================================
// 2. CUENTA Y PERFIL (CON COMPRESIÓN CANVAS)
// =========================================
function comprimirAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function pintarPerfilEnUI(perfil) {
  const inicial = (perfil.nombre || 'N').trim().charAt(0).toUpperCase();
  const avatarHTML = perfil.foto ? `<img src="${perfil.foto}" alt="Avatar" />` : inicial;

  const sidebarAvatar = document.getElementById('userAvatar');
  const sidebarName = document.getElementById('userName');
  const sidebarRole = document.getElementById('userRole');
  const preview = document.getElementById('cfgAvatarPreview');

  if (sidebarAvatar) sidebarAvatar.innerHTML = avatarHTML;
  if (sidebarName) sidebarName.textContent = perfil.nombre || 'Noramint Admin';
  if (sidebarRole) sidebarRole.textContent = perfil.rol || 'Administrador';
  if (preview) preview.innerHTML = avatarHTML;
}

function initPerfil() {
  const cfg = obtenerConfig();
  let fotoTemporal = cfg.perfil.foto || '';

  const inpNombre = document.getElementById('cfgUserName');
  const inpRol = document.getElementById('cfgUserRole');
  const inpCorreo = document.getElementById('cfgUserEmail');
  const inpFoto = document.getElementById('cfgFotoInput');

  if (inpNombre) inpNombre.value = cfg.perfil.nombre;
  if (inpRol) inpRol.value = cfg.perfil.rol;
  if (inpCorreo) inpCorreo.value = cfg.perfil.correo;
  pintarPerfilEnUI(cfg.perfil);

  inpFoto?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      fotoTemporal = await comprimirAvatar(file);
      pintarPerfilEnUI({ ...cfg.perfil, nombre: inpNombre.value, foto: fotoTemporal });
    } catch {
      alert('No se pudo procesar la imagen.');
    }
  });

  document.getElementById('formCfgPerfil')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const actual = obtenerConfig();
    actual.perfil = {
      nombre: inpNombre.value.trim() || 'Noramint Admin',
      rol: inpRol.value.trim() || 'Administrador',
      correo: inpCorreo.value.trim(),
      foto: fotoTemporal
    };
    guardarConfig(actual);
    pintarPerfilEnUI(actual.perfil);
    mostrarFeedback('msgPerfilOk');
  });

  // Cambio de contraseña (preparado para futuro endpoint)
  document.getElementById('formCfgPassword')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nueva = document.getElementById('cfgPassNueva').value;
    const confirmar = document.getElementById('cfgPassConfirmar').value;

    if (nueva !== confirmar) {
      mostrarFeedback('msgPassFeedback', 'Las contraseñas no coinciden.', true);
      return;
    }

    e.target.reset();
    mostrarFeedback('msgPassFeedback', 'Contraseña validada (se aplicará al conectar tu BD).');
  });

  document.getElementById('btnCerrarSesion')?.addEventListener('click', () => {
    if (confirm('¿Deseas cerrar la sesión actual?')) {
      window.location.href = 'index.html';
    }
  });
}

// =========================================
// 3. APARIENCIA Y TEMAS ESTACIONALES
// =========================================
function aplicarTemaEnDocumento(tema) {
  if (!tema || tema === 'oficial') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', tema);
  }
}

function initApariencia() {
  const cfg = obtenerConfig();
  let temaSeleccionado = cfg.tema || 'oficial';

  aplicarTemaEnDocumento(temaSeleccionado);

  const cards = document.querySelectorAll('#themeSelectorGrid .theme-option-card');
  const marcarCard = (val) => {
    cards.forEach((c) => c.classList.toggle('active', c.dataset.themeValue === val));
  };
  marcarCard(temaSeleccionado);

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      temaSeleccionado = card.dataset.themeValue;
      marcarCard(temaSeleccionado);
      aplicarTemaEnDocumento(temaSeleccionado);
    });
  });

  const chkBanner = document.getElementById('cfgBannerActivo');
  const inpBanner = document.getElementById('cfgBannerTexto');
  if (chkBanner) chkBanner.checked = !!cfg.bannerActivo;
  if (inpBanner) inpBanner.value = cfg.bannerTexto || '';

  document.getElementById('btnGuardarApariencia')?.addEventListener('click', () => {
    const actual = obtenerConfig();
    actual.tema = temaSeleccionado;
    actual.bannerActivo = chkBanner?.checked || false;
    actual.bannerTexto = inpBanner?.value.trim() || '';
    guardarConfig(actual);
    mostrarFeedback('msgAparienciaOk');
  });
}

// =========================================
// 4. DATOS DE LA EMPRESA Y WHATSAPP
// =========================================
function initEmpresa() {
  const cfg = obtenerConfig();
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };

  setVal('cfgEmpCorreo', cfg.empresa.correo);
  setVal('cfgEmpTelefono', cfg.empresa.telefono);
  setVal('cfgEmpUbicacion', cfg.empresa.ubicacion);
  setVal('cfgEmpRedSocial', cfg.empresa.redSocial);
  setVal('cfgPlantillaWA', cfg.empresa.plantillaWA);

  document.getElementById('formCfgEmpresa')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const actual = obtenerConfig();
    actual.empresa = {
      correo: document.getElementById('cfgEmpCorreo').value.trim(),
      telefono: document.getElementById('cfgEmpTelefono').value.trim(),
      ubicacion: document.getElementById('cfgEmpUbicacion').value.trim(),
      redSocial: document.getElementById('cfgEmpRedSocial').value.trim(),
      plantillaWA: document.getElementById('cfgPlantillaWA').value.trim()
    };
    guardarConfig(actual);
    mostrarFeedback('msgEmpresaOk');
  });
}

// =========================================
// 5. CONTROL DEL SITIO PÚBLICO Y MÉTRICAS
// =========================================
function initSitioPublico() {
  const cfg = obtenerConfig();

  // Métricas
  const chkAuto = document.getElementById('cfgProyectosAuto');
  const inpProy = document.getElementById('cfgProyectos');
  const inpSat = document.getElementById('cfgSatisfaccion');
  const inpSop = document.getElementById('cfgSoporte');

  if (chkAuto && inpProy) {
    chkAuto.checked = cfg.proyectosAuto !== false;
    inpProy.value = cfg.proyectosTexto || '';
    inpProy.disabled = chkAuto.checked;
    if (inpSat) inpSat.value = cfg.satisfaccion || '';
    if (inpSop) inpSop.value = cfg.soporte || '';

    chkAuto.addEventListener('change', () => {
      inpProy.disabled = chkAuto.checked;
      if (!chkAuto.checked) inpProy.focus();
    });

    document.getElementById('formMetricasPublicas')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const actual = obtenerConfig();
      actual.proyectosAuto = chkAuto.checked;
      actual.proyectosTexto = inpProy.value.trim();
      actual.satisfaccion = inpSat.value.trim();
      actual.soporte = inpSop.value.trim();
      guardarConfig(actual);
      mostrarFeedback('cfgGuardadoMsg');
    });
  }

  // Disponibilidad y Disclaimer
  const chkMant = document.getElementById('cfgMantenimiento');
  const chkPausa = document.getElementById('cfgPausarCotizaciones');
  const inpDisc = document.getElementById('cfgDisclaimer');

  if (chkMant) chkMant.checked = !!cfg.mantenimiento;
  if (chkPausa) chkPausa.checked = !!cfg.pausarCotizaciones;
  if (inpDisc) inpDisc.value = cfg.disclaimer || '';

  document.getElementById('formCfgSitio')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const actual = obtenerConfig();
    actual.mantenimiento = chkMant?.checked || false;
    actual.pausarCotizaciones = chkPausa?.checked || false;
    actual.disclaimer = inpDisc?.value.trim() || '';
    guardarConfig(actual);
    mostrarFeedback('msgSitioOk');
  });
}

// =========================================
// 6. SISTEMA: MEDIDOR Y RESPALDO JSON
// =========================================
function actualizarMedidorStorage() {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
  }
  const kb = Math.round(bytes / 1024);
  const maxKB = 5120; // ~5 MB
  const pct = Math.min(100, Math.round((kb / maxKB) * 100));

  const txt = document.getElementById('cfgStorageText');
  const bar = document.getElementById('cfgStorageBar');
  if (txt) txt.textContent = `${kb} KB / 5 MB (${pct}%)`;
  if (bar) bar.style.width = `${pct}%`;
}

function initSistema() {
  actualizarMedidorStorage();

  // Exportar JSON
  document.getElementById('btnExportarJSON')?.addEventListener('click', () => {
    const respaldo = {};
    BACKUP_KEYS.forEach((key) => {
      try {
        respaldo[key] = JSON.parse(localStorage.getItem(key));
      } catch {
        respaldo[key] = null;
      }
    });

    const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noramint-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarFeedback('msgSistemaFeedback', 'Respaldo descargado correctamente.');
  });

  // Importar JSON
  document.getElementById('inputImportarJSON')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        BACKUP_KEYS.forEach((key) => {
          if (data[key] !== undefined && data[key] !== null) {
            localStorage.setItem(key, JSON.stringify(data[key]));
          }
        });
        mostrarFeedback('msgSistemaFeedback', 'Respaldo restaurado. Recargando panel...');
        setTimeout(() => location.reload(), 1000);
      } catch {
        mostrarFeedback('msgSistemaFeedback', 'Archivo JSON inválido.', true);
      }
    };
    reader.readAsText(file);
  });
}

// =========================================
// ARRANQUE DEL MÓDULO
// =========================================
document.addEventListener('DOMContentLoaded', () => {
  initConfigTabs();
  initPerfil();
  initApariencia();
  initEmpresa();
  initSitioPublico();
  initSistema();
});