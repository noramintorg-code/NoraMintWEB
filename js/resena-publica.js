// =========================================
// FORMULARIO PÚBLICO DE RESEÑAS (resena.html) — SUPABASE
// =========================================
const MAX_CARACTERES = 200;

const form = document.getElementById('formResenaPublica');
const inputNombre = document.getElementById('resenaNombre');
const inputProyecto = document.getElementById('resenaProyecto');
const inputTexto = document.getElementById('resenaTexto');
const inputCalificacion = document.getElementById('resenaCalificacion');
const charCounter = document.getElementById('charCounter');
const feedback = document.getElementById('resenaFeedback');
const btnEnviar = document.getElementById('btnEnviarResena');

const params = new URLSearchParams(window.location.search);
const proyectoURL = params.get('proyecto');
if (proyectoURL && inputProyecto) inputProyecto.value = proyectoURL;

function mostrarAlerta(tipo, mensaje) {
  if (!feedback) return;
  feedback.className = `col-12 quote-alert quote-alert-${tipo}`;
  feedback.textContent = mensaje;
}

inputTexto?.addEventListener('input', () => {
  if (inputTexto.value.length > MAX_CARACTERES) {
    inputTexto.value = inputTexto.value.slice(0, MAX_CARACTERES);
  }
  const len = inputTexto.value.length;
  if (charCounter) {
    charCounter.textContent = `${len} / ${MAX_CARACTERES}`;
    charCounter.classList.toggle('limit-reached', len >= MAX_CARACTERES);
  }
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const cliente = inputNombre?.value.trim() || '';
  const empresa = inputProyecto?.value.trim() || '';
  const comentario = inputTexto?.value.trim() || '';
  const calificacion = Number(inputCalificacion?.value) || 5;

  if (cliente.length < 2) {
    mostrarAlerta('error', 'Por favor escribe tu nombre.');
    inputNombre?.focus();
    return;
  }

  if (comentario.length < 5 || comentario.length > MAX_CARACTERES) {
    mostrarAlerta('error', `La reseña debe tener entre 5 y ${MAX_CARACTERES} caracteres.`);
    inputTexto?.focus();
    return;
  }

  btnEnviar.disabled = true;
  btnEnviar.innerHTML = 'Enviando...';

  try {
    const { error } = await window.sb.from('resenas').insert([
      { cliente, empresa, calificacion, comentario, publicada: false }
    ]);
    if (error) throw error;

    mostrarAlerta('success', '¡Muchas gracias por tu reseña! Ha sido enviada correctamente.');
    form.reset();
    if (charCounter) {
      charCounter.textContent = `0 / ${MAX_CARACTERES}`;
      charCounter.classList.remove('limit-reached');
    }
  } catch (err) {
    console.error('Error al enviar reseña:', err);
    mostrarAlerta('error', 'Ocurrió un error al enviar tu reseña. Intenta de nuevo.');
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.innerHTML = 'Enviar reseña <i class="bi bi-send ms-1"></i>';
  }
});