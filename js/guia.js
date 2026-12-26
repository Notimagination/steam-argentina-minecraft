const visor = document.getElementById('visor');
const visorImg = document.getElementById('visor-img');

function cerrarVisor() {
  visor.classList.remove('abierto');
  setTimeout(() => visor.close(), 250); // espera a q termine la animacion
}

document.querySelectorAll('.captura').forEach(c => {
  c.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // con ctrl sigue abriendo en otra pestaña, para el que quiera, obivo
    e.preventDefault();
    visorImg.src = c.href;
    visorImg.alt = c.querySelector('img').alt;
    visor.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => visor.classList.add('abierto')));
  });
});

document.getElementById('visor-cerrar').addEventListener('click', cerrarVisor);
visor.addEventListener('click', e => { if (e.target !== visorImg) cerrarVisor(); }); // tocar afuera cierra
visor.addEventListener('cancel', e => { e.preventDefault(); cerrarVisor(); }); // tecla escape
