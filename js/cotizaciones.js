const form = document.getElementById('formCotizacionPublica');
const btnEnviar = document.getElementById('btnEnviar');
const feedback = document.getElementById('formFeedback');
const selectServicio = document.getElementById('servicio');

// Pre-seleccionar servicio si viene en la URL (?servicio=Desarrollo+Web)
const params = new URLSearchParams(window.location.search);
const servicioURL = params.get('servicio');
if (selectServicio && servicioURL && [...selectServicio.options].some((o) => o.value === servicioURL)) {
  selectServicio.value = servicioURL;
}

function mostrarMensaje(tipo, texto) {
  if (!feedback) return;
  feedback.className = `col-12 quote-alert quote-alert-${tipo}`;
  feedback.textContent = texto;
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const nombres = document.getElementById('nombres').value.trim();
    const apellidos = document.getElementById('apellidos').value.trim();
    const inputNombreProyecto = document.getElementById('nombreProyecto');
    const nombreProyecto = inputNombreProyecto ? inputNombreProyecto.value.trim() : '';
    const descBase = document.getElementById('descripcion').value.trim();

    const nuevaCotizacion = {
      cliente: `${nombres} ${apellidos}`.trim(),
      telefono: document.getElementById('telefono').value.trim(),
      correo: document.getElementById('correo').value.trim(),
      proyecto: selectServicio.value,
      descripcion: nombreProyecto ? `[${nombreProyecto}] ${descBase}` : descBase,
      estado: 'Pendiente'
    };

    btnEnviar.disabled = true;
    btnEnviar.innerHTML = 'Enviando...';

    try {
      const { error } = await window.sb.from('cotizaciones').insert([nuevaCotizacion]);
      if (error) throw error;

      mostrarMensaje('success', '¡Solicitud recibida! Revisaremos tu proyecto y te contactaremos pronto.');
      form.reset();
    } catch (error) {
      console.error('Error al guardar cotización:', error);
      mostrarMensaje('error', 'No se pudo enviar tu solicitud en este momento. Intenta de nuevo.');
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.innerHTML = 'Enviar solicitud <i class="bi bi-arrow-right ms-1"></i>';
    }
  });
}