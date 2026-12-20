function renderizarSoporte() {
  const tbody = document.getElementById('tablaSoporte');
  if (!tbody) return;

  if (state.tickets.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-turtle py-5">Sin tickets de soporte abiertos.</td></tr>`;
  }
}