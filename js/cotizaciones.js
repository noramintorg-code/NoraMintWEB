// =========================================
// FORMULARIO PÚBLICO DE COTIZACIÓN (cotizaciones.html)
// =========================================
const STORAGE_KEY = 'noramint_cotizaciones';
const API_BASE_URL = ''; // Ej. 'http://localhost:3000/api'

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

    const nuevaCotizacion = {
      id: Date.now(),
      cliente: `${nombres} ${apellidos}`.trim(),
      telefono: document.getElementById('telefono').value.trim(),
      correo: document.getElementById('correo').value.trim(),
      proyecto: selectServicio.value,
      nombreProyecto: inputNombreProyecto ? inputNombreProyecto.value.trim() : 'Sin nombre',
      descripcion: document.getElementById('descripcion').value.trim(),
      fecha: new Date().toISOString(),
      estado: 'Pendiente'
    };

    btnEnviar.disabled = true;
    btnEnviar.innerHTML = 'Enviando...';

    try {
      if (API_BASE_URL) {
        const res = await fetch(`${API_BASE_URL}/cotizaciones`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nuevaCotizacion)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } else {
        const actuales = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        actuales.unshift(nuevaCotizacion);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(actuales));
      }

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