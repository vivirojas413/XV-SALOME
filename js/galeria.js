// Galería: carrusel con deslizamiento táctil nativo (scroll-snap) y visor ampliado.
const RUTA = 'fotos/';

export function iniciarGaleria(fotos) {
  const pista = document.querySelector('[data-pista]');
  const seccion = document.getElementById('galeria');
  if (!pista) return;
  if (!fotos?.length) { seccion.hidden = true; return; }

  const total = fotos.length;
  const alt = (i) => `Recuerdo de Salomé, foto ${i + 1} de ${total}`;
  seccion.querySelector('[data-total]').textContent = total;

  // Diapositivas
  const diapositivas = fotos.map((nombre, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'foto';
    b.setAttribute('aria-label', `${alt(i)}. Ampliar`);
    const fondo = new Image(); fondo.className = 'foto__fondo'; fondo.alt = ''; fondo.loading = 'lazy'; fondo.decoding = 'async';
    const img = new Image(); img.className = 'foto__img'; img.alt = alt(i); img.loading = i < 2 ? 'eager' : 'lazy'; img.decoding = 'async';
    img.addEventListener('load', () => img.classList.add('cargada'));
    fondo.src = img.src = `${RUTA}${nombre}-md.webp`;
    b.append(fondo, img);
    b.addEventListener('click', () => (b.classList.contains('activa') ? abrirVisor(i) : irA(i)));
    pista.append(b);
    return b;
  });

  // Foto activa = la más cercana al centro de la pista
  let actual = 0;
  let objetivo = null;   // destino pendiente mientras el carrusel se desplaza
  function marcarActiva() {
    const centro = pista.scrollLeft + pista.clientWidth / 2;
    let mejor = 0, dist = Infinity;
    diapositivas.forEach((d, i) => {
      const c = d.offsetLeft + d.offsetWidth / 2;
      const dd = Math.abs(c - centro);
      if (dd < dist) { dist = dd; mejor = i; }
    });
    if (mejor !== actual || !diapositivas[mejor].classList.contains('activa')) {
      diapositivas[actual]?.classList.remove('activa');
      actual = mejor;
      diapositivas[actual].classList.add('activa');
      if (actual === objetivo) objetivo = null;
      seccion.querySelector('[data-actual]').textContent = actual + 1;
      seccion.querySelector('[data-progreso]').style.width = `${((actual + 1) / total) * 100}%`;
    }
  }
  let raf = 0;
  pista.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(marcarActiva); }, { passive: true });
  window.addEventListener('resize', marcarActiva);
  pista.addEventListener('touchstart', () => { objetivo = null; }, { passive: true });
  pista.addEventListener('scrollend', () => { objetivo = null; marcarActiva(); });

  function irA(i) {
    const idx = (i + total) % total;
    objetivo = idx;
    const d = diapositivas[idx];
    pista.scrollTo({ left: d.offsetLeft - (pista.clientWidth - d.offsetWidth) / 2 });
  }
  seccion.querySelector('[data-anterior]').addEventListener('click', () => irA((objetivo ?? actual) - 1));
  seccion.querySelector('[data-siguiente]').addEventListener('click', () => irA((objetivo ?? actual) + 1));
  pista.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); irA(actual - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); irA(actual + 1); }
    if (e.key === 'Enter') abrirVisor(actual);
  });

  // ---------- Visor ----------
  const visor = document.getElementById('visor');
  const vImg = visor.querySelector('[data-visor-img]');
  const vPie = visor.querySelector('[data-visor-pie]');
  let vIdx = 0;

  function mostrarEnVisor(i) {
    vIdx = (i + total) % total;
    vImg.style.animation = 'none'; void vImg.offsetWidth; vImg.style.animation = '';
    vImg.src = `${RUTA}${fotos[vIdx]}-lg.webp`;
    vImg.alt = alt(vIdx);
    vPie.textContent = `${vIdx + 1} / ${total}`;
    // Precarga la siguiente
    const sig = new Image(); sig.src = `${RUTA}${fotos[(vIdx + 1) % total]}-lg.webp`;
  }
  function abrirVisor(i) {
    mostrarEnVisor(i);
    if (typeof visor.showModal === 'function') visor.showModal(); else visor.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }
  function cerrarVisor() {
    if (visor.open) visor.close();
  }
  visor.addEventListener('close', () => { document.body.style.overflow = ''; irA(vIdx); });
  visor.querySelector('[data-cerrar]').addEventListener('click', cerrarVisor);
  visor.querySelector('[data-visor-ant]').addEventListener('click', () => mostrarEnVisor(vIdx - 1));
  visor.querySelector('[data-visor-sig]').addEventListener('click', () => mostrarEnVisor(vIdx + 1));
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__figura')) cerrarVisor(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrarEnVisor(vIdx - 1);
    if (e.key === 'ArrowRight') mostrarEnVisor(vIdx + 1);
  });
  // Deslizar con el dedo dentro del visor
  let x0 = null;
  visor.addEventListener('touchstart', (e) => { if (e.touches.length === 1) x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) mostrarEnVisor(vIdx + (dx < 0 ? 1 : -1));
  });

  requestAnimationFrame(marcarActiva);
}
