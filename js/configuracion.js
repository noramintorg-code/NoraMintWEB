// =========================================
// MÓDULO DE CONFIGURACIÓN — SUPABASE
// =========================================
let temaSeleccionado = 'oficial';
let archivoAvatarPendiente = null;

function mostrarFeedback(id, texto = null, esError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (texto) el.textContent = texto;
  el.classList.remove('d-none', 'text-success', 'text-danger');
  el.classList.add(esError ? 'text-danger' : 'text-success');
  setTimeout(() => el.classList.add('d-none'), 2800);
}

function pintarPerfilEnUI(perfil) {
  const nombre = perfil?.nombre || 'Noramint Admin';
  const rol = perfil?.rol || 'Administrador';
  const inicial = nombre.trim().charAt(0).toUpperCase();
  const avatarHTML = perfil?.foto_url ? `<img src="${perfil.foto_url}" alt="Avatar" />` : inicial;

  const sidebarAvatar = document.getElementById('userAvatar');
  const sidebarName = document.getElementById('userName');
  const sidebarRole = document.getElementById('userRole');
  const preview = document.getElementById('cfgAvatarPreview');

  if (sidebarAvatar) sidebarAvatar.innerHTML = avatarHTML;
  if (sidebarName) sidebarName.textContent = nombre;
  if (sidebarRole) sidebarRole.textContent = rol;
  if (preview) preview.innerHTML = avatarHTML;
}

// =========================================
// CARGAR DATOS ACTUALES DE SUPABASE EN LOS FORMULARIOS
// =========================================
window.cargarFormularioConfiguracion = async function () {
  if (!window.sb) return;

  // 1. Perfil
  const perfil = state.perfil || {
    nombre: 'Noramint Admin',
    rol: 'Administrador',
    correo: state.usuario?.email || '',
    foto_url: ''
  };
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };

  setVal('cfgUserName', perfil.nombre);
  setVal('cfgUserRole', perfil.rol);
  setVal('cfgUserEmail', perfil.correo || state.usuario?.email || '');
  pintarPerfilEnUI(perfil);

  // 2. Configuración global (id = 1)
  const { data: cfg } = await window.sb.from('configuracion').select('*').eq('id', 1).single();
  if (!cfg) return;
  window.noramintConfig = cfg;

  // Apariencia
  temaSeleccionado = cfg.tema || 'oficial';
  document.querySelectorAll('#themeSelectorGrid .theme-option-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.themeValue === temaSeleccionado);
  });
  const chkBanner = document.getElementById('cfgBannerActivo');
  if (chkBanner) chkBanner.checked = !!cfg.banner_activo;
  setVal('cfgBannerTexto', cfg.banner_texto);

  // Empresa
  setVal('cfgEmpCorreo', cfg.empresa_correo);
  setVal('cfgEmpTelefono', cfg.empresa_telefono);
  setVal('cfgEmpUbicacion', cfg.empresa_ubicacion);
  setVal('cfgEmpRedSocial', cfg.empresa_red_social);
  setVal('cfgPlantillaWA', cfg.plantilla_wa);

  // Métricas públicas
  const chkAuto = document.getElementById('cfgProyectosAuto');
  const inpProy = document.getElementById('cfgProyectos');
  if (chkAuto && inpProy) {
    chkAuto.checked = cfg.proyectos_auto !== false;
    inpProy.value = cfg.proyectos_texto || '';
    inpProy.disabled = chkAuto.checked;
  }
  setVal('cfgSatisfaccion', cfg.satisfaccion);
  setVal('cfgSoporte', cfg.soporte);

  // Control del sitio
  const chkMant = document.getElementById('cfgMantenimiento');
  const chkPausa = document.getElementById('cfgPausarCotizaciones');
  if (chkMant) chkMant.checked = !!cfg.mantenimiento;
  if (chkPausa) chkPausa.checked = !!cfg.pausar_cotizaciones;
  setVal('cfgDisclaimer', cfg.disclaimer);

  // Medidor visual (ya en la nube)
  const txt = document.getElementById('cfgStorageText');
  const bar = document.getElementById('cfgStorageBar');
  if (txt) txt.textContent = 'Conectado a Supabase (nube)';
  if (bar) bar.style.width = '100%';
};

async function actualizarConfigDB(cambios) {
  const { data, error } = await window.sb
    .from('configuracion')
    .update({ ...cambios, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select()
    .single();
  if (error) throw error;
  window.noramintConfig = data;
  return data;
}

// =========================================
// EVENTOS DE PESTAÑAS Y FORMULARIOS
// =========================================
document.addEventListener('DOMContentLoaded', () => {
  // Pestañas internas de configuración
  document.querySelectorAll('#configTabs [data-cfg-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#configTabs [data-cfg-tab]').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.cfg-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`cfg-pane-${btn.dataset.cfgTab}`)?.classList.add('active');
    });
  });

  // Foto de perfil (preview inmediato)
  document.getElementById('cfgFotoInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    archivoAvatarPendiente = file;
    pintarPerfilEnUI({
      nombre: document.getElementById('cfgUserName')?.value,
      rol: document.getElementById('cfgUserRole')?.value,
      foto_url: URL.createObjectURL(file)
    });
  });

  // Guardar Perfil
  document.getElementById('formCfgPerfil')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.usuario) return;

    try {
      let fotoUrl = state.perfil?.foto_url || null;
      if (archivoAvatarPendiente) {
        const ext = (archivoAvatarPendiente.name.split('.').pop() || 'jpg').toLowerCase();
        const ruta = `avatar-${state.usuario.id}-${Date.now()}.${ext}`;
        const { error: upErr } = await window.sb.storage
          .from('avatares')
          .upload(ruta, archivoAvatarPendiente, { upsert: true });
        if (upErr) throw upErr;
        fotoUrl = window.sb.storage.from('avatares').getPublicUrl(ruta).data.publicUrl;
        archivoAvatarPendiente = null;
      }

      const payload = {
        id: state.usuario.id,
        nombre: document.getElementById('cfgUserName').value.trim() || 'Noramint Admin',
        rol: document.getElementById('cfgUserRole').value.trim() || 'Administrador',
        correo: document.getElementById('cfgUserEmail').value.trim(),
        foto_url: fotoUrl,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await window.sb.from('perfiles').upsert(payload).select().single();
      if (error) throw error;

      state.perfil = data;
      pintarPerfilEnUI(data);
      mostrarFeedback('msgPerfilOk');
    } catch (err) {
      console.error('Error al guardar perfil:', err);
      mostrarFeedback('msgPerfilOk', 'Error al guardar el perfil.', true);
    }
  });

  // Cambiar contraseña real en Supabase Auth
  document.getElementById('formCfgPassword')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nueva = document.getElementById('cfgPassNueva').value;
    const confirmar = document.getElementById('cfgPassConfirmar').value;

    if (nueva.length < 6) {
      mostrarFeedback('msgPassFeedback', 'La contraseña debe tener al menos 6 caracteres.', true);
      return;
    }
    if (nueva !== confirmar) {
      mostrarFeedback('msgPassFeedback', 'Las contraseñas no coinciden.', true);
      return;
    }

    const { error } = await window.sb.auth.updateUser({ password: nueva });
    if (error) {
      mostrarFeedback('msgPassFeedback', 'No se pudo actualizar la contraseña.', true);
      return;
    }

    e.target.reset();
    mostrarFeedback('msgPassFeedback', 'Contraseña actualizada correctamente.');
  });

  // Cerrar sesión real
  document.getElementById('btnCerrarSesion')?.addEventListener('click', async () => {
    if (!confirm('¿Deseas cerrar la sesión actual?')) return;
    await window.sb.auth.signOut();
    location.reload();
  });

  // Selector de temas
  const cards = document.querySelectorAll('#themeSelectorGrid .theme-option-card');
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      temaSeleccionado = card.dataset.themeValue;
      cards.forEach((c) => c.classList.toggle('active', c.dataset.themeValue === temaSeleccionado));
      if (typeof aplicarTema === 'function') aplicarTema(temaSeleccionado);
    });
  });

  document.getElementById('btnGuardarApariencia')?.addEventListener('click', async () => {
    try {
      await actualizarConfigDB({
        tema: temaSeleccionado,
        banner_activo: document.getElementById('cfgBannerActivo')?.checked || false,
        banner_texto: document.getElementById('cfgBannerTexto')?.value.trim() || ''
      });
      mostrarFeedback('msgAparienciaOk');
    } catch (err) {
      console.error('Error al guardar apariencia:', err);
    }
  });

  // Guardar Empresa
  document.getElementById('formCfgEmpresa')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await actualizarConfigDB({
        empresa_correo: document.getElementById('cfgEmpCorreo').value.trim(),
        empresa_telefono: document.getElementById('cfgEmpTelefono').value.trim(),
        empresa_ubicacion: document.getElementById('cfgEmpUbicacion').value.trim(),
        empresa_red_social: document.getElementById('cfgEmpRedSocial').value.trim(),
        plantilla_wa: document.getElementById('cfgPlantillaWA').value.trim()
      });
      mostrarFeedback('msgEmpresaOk');
    } catch (err) {
      console.error('Error al guardar datos de empresa:', err);
    }
  });

  // Métricas públicas
  const chkAuto = document.getElementById('cfgProyectosAuto');
  const inpProy = document.getElementById('cfgProyectos');
  chkAuto?.addEventListener('change', () => {
    if (inpProy) {
      inpProy.disabled = chkAuto.checked;
      if (!chkAuto.checked) inpProy.focus();
    }
  });

  document.getElementById('formMetricasPublicas')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await actualizarConfigDB({
        proyectos_auto: chkAuto?.checked !== false,
        proyectos_texto: inpProy?.value.trim() || '',
        satisfaccion: document.getElementById('cfgSatisfaccion')?.value.trim() || '',
        soporte: document.getElementById('cfgSoporte')?.value.trim() || ''
      });
      mostrarFeedback('cfgGuardadoMsg');
    } catch (err) {
      console.error('Error al guardar métricas:', err);
    }
  });

  // Control del sitio
  document.getElementById('formCfgSitio')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await actualizarConfigDB({
        mantenimiento: document.getElementById('cfgMantenimiento')?.checked || false,
        pausar_cotizaciones: document.getElementById('cfgPausarCotizaciones')?.checked || false,
        disclaimer: document.getElementById('cfgDisclaimer')?.value.trim() || ''
      });
      mostrarFeedback('msgSitioOk');
    } catch (err) {
      console.error('Error al guardar control del sitio:', err);
    }
  });

  // Exportar respaldo JSON desde los datos reales de Supabase
  document.getElementById('btnExportarJSON')?.addEventListener('click', () => {
    const respaldo = {
      exportado_en: new Date().toISOString(),
      cotizaciones: state.cotizaciones,
      proyectos: state.proyectos,
      portafolio: state.portafolio,
      resenas: state.resenas,
      tickets: state.tickets,
      configuracion: window.noramintConfig || null
    };

    const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noramint-respaldo-supabase-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarFeedback('msgSistemaFeedback', 'Respaldo descargado correctamente.');
  });
});