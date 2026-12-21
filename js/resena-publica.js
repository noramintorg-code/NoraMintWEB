// =========================================
// FORMULARIO PÚBLICO DE RESEÑAS (resena.html)
// =========================================
const STORAGE_KEY_RESENAS = 'noramint_resenas';
const API_BASE_URL = ''; // Ej. 'http://localhost:3000/api'
const MAX_CARACTERES = 200;

const form = document.getElementById('formResenaPublica');
const inputNombre = document.getElementById('resenaNombre');
const inputProyecto = document.getElementById('resenaProyecto');
const inputTexto = document.getElementById('resenaTexto');
const inputFoto = document.getElementById('resenaFoto');
const charCounter = document.getElementById('charCounter');
const feedback = document.getElementById('resenaFeedback');
const previewImg = document.getElementById('resenaFotoPreview');
const btnEnviar = document.getElementById('btnEnviarResena');

let fotoBase64 = '';

// Pre-llenar nombre del proyecto si viene en el link (?proyecto=Tienda+Nexa)
const params = new URLSearchParams(window.location.search);
const proyectoURL = params.get('proyecto');
if (proyectoURL && inputProyecto) {
  inputProyecto.value = proyectoURL;
}

function mostrarAlerta(tipo, mensaje) {
  feedback.className = `col-12 quote-alert quote-alert-${tipo}`;
  feedback.textContent = mensaje;
}

// Contador de caracteres en vivo (máx 200)
inputTexto.addEventListener('input', () => {
  if (inputTexto.value.length > MAX_CARACTERES) {
    inputTexto.value = inputTexto.value.slice(0, MAX_CARACTERES);
  }
  const len = inputTexto.value.length;
  charCounter.textContent = `${len} / ${MAX_CARACTERES}`;
  charCounter.classList.toggle('limit-reached', len >= MAX_CARACTERES);
});

// Comprimir avatar opcional (máx 240x240)
function comprimirAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 240;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Validación estricta de foto: solo JPG y PNG
inputFoto.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  fotoBase64 = '';
  previewImg.classList.add('d-none');

  if (!file) return;

  const tiposPermitidos = ['image/jpeg', 'image/png'];
  const extensionValida = /\.(jpe?g|png)$/i.test(file.name);

  if (!tiposPermitidos.includes(file.type) || !extensionValida) {
    inputFoto.value = '';
    mostrarAlerta('error', 'Formato no válido. La foto solo puede ser JPG o PNG.');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    inputFoto.value = '';
    mostrarAlerta('error', 'La imagen es demasiado pesada (máximo 5 MB).');
    return;
  }

  try {
    fotoBase64 = await comprimirAvatar(file);
    previewImg.src = fotoBase64;
    previewImg.classList.remove('d-none');
    feedback.className = 'col-12 d-none';
  } catch {
    inputFoto.value = '';
    mostrarAlerta('error', 'No se pudo procesar la imagen. Intenta con otra.');
  }
});

// Envío y validación completa
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = inputNombre.value.trim();
  const proyecto = inputProyecto.value.trim();
  const resena = inputTexto.value.trim();

  if (nombre.length < 2) {
    mostrarAlerta('error', 'Por favor escribe tu nombre.');
    inputNombre.focus();
    return;
  }

  if (proyecto.length < 2) {
    mostrarAlerta('error', 'Por favor indica el nombre del proyecto.');
    inputProyecto.focus();
    return;
  }

  if (resena.length < 5) {
    mostrarAlerta('error', 'Escribe una reseña breve de al menos 5 caracteres.');
    inputTexto.focus();
    return;
  }

  if (resena.length > MAX_CARACTERES) {
    mostrarAlerta('error', `La reseña no puede superar los ${MAX_CARACTERES} caracteres.`);
    inputTexto.focus();
    return;
  }

  const nuevaResena = {
    id: Date.now(),
    nombre,
    proyecto,
    resena,
    foto: fotoBase64,
    publicada: false,
    fecha: new Date().toISOString()
  };

  btnEnviar.disabled = true;
  btnEnviar.innerHTML = 'Enviando...';

  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/resenas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevaResena)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } else {
      const actuales = JSON.parse(localStorage.getItem(STORAGE_KEY_RESENAS)) || [];
      actuales.unshift(nuevaResena);
      localStorage.setItem(STORAGE_KEY_RESENAS, JSON.stringify(actuales));
    }

    mostrarAlerta('success', '¡Muchas gracias por tu reseña! Ha sido enviada correctamente.');
    form.reset();
    fotoBase64 = '';
    previewImg.classList.add('d-none');
    charCounter.textContent = `0 / ${MAX_CARACTERES}`;
    charCounter.classList.remove('limit-reached');
  } catch (err) {
    console.error(err);
    mostrarAlerta('error', 'Ocurrió un error al enviar tu reseña. Intenta de nuevo.');
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.innerHTML = 'Enviar reseña <i class="bi bi-send ms-1"></i>';
  }
});