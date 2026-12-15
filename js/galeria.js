// Galería tipo video: las fotos pasan solas con fundido y movimiento lento
// (efecto Ken Burns). Tocar la foto la amplía; miniaturas para saltar a cualquiera.
const RUTA = 'fotos/';
const DURACION = 4800;                      // ms que dura cada foto en pantalla
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Recorridos de cámara que se alternan para que cada foto se mueva distinto
const MOVIMIENTOS = [
  { o: '50% 35%', dx0: '0%', dy0: '1%', dx1: '0%', dy1: '-2%' },
  { o: '30% 50%', dx0: '-1.5%', dy0: '0%', dx1: '1.5%', dy1: '-1%' },
  { o: '70% 45%', dx0: '1.5%', dy0: '-1%', dx1: '-1.5%', dy1: '1%' },
  { o: '50% 60%', dx0: '0%', dy0: '-1.5%', dx1: '0%', dy1: '1.5%' }
];

export function iniciarGaleria(fotos) {
  const seccion = document.getElementById('galeria');
  const escena = seccion?.querySelector('[data-escena]');
  if (!escena) return;
  if (!fotos?.length) { seccion.hidden = true; return; }

  const total = fotos.length;
  const pelicula = seccion.querySelector('.pelicula');
  const capas = [...escena.querySelectorAll('[data-capa]')];
  const brillo = escena.querySelector('.pelicula__brillo');
  const barra = seccion.querySelector('[data-progreso]');
  const btnPlay = seccion.querySelector('[data-play]');
  const actualTxt = seccion.querySelector('[data-actual]');
  const alt = (i) => `Recuerdo de Salomé, foto ${i + 1} de ${total}`;
  const src = (i, t = 'md') => `${RUTA}${fotos[i]}-${t}.webp`;
  seccion.querySelector('[data-total]').textContent = total;

  // Cada capa tiene fondo difuminado + foto completa
  capas.forEach((c) => {
    const fondo = new Image(); fondo.className = 'pelicula__fondo'; fondo.alt = ''; fondo.decoding = 'async';
    const img = new Image(); img.className = 'pelicula__img'; img.decoding = 'async';
    c.append(fondo, img);
  });

  // Miniaturas
  const caja = seccion.querySelector('[data-miniaturas]');
  const minis = fotos.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'miniatura'; b.setAttribute('role', 'listitem');
    b.setAttribute('aria-label', `Ver foto ${i + 1}`);
    const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = src(i);
    b.append(im);
    b.addEventListener('click', () => { mostrar(i); reiniciarTemporizador(); });
    caja.append(b);
    return b;
  });

  let actual = -1, capaVisible = 0, reproduciendo = !reducido, enPantalla = false, visorAbierto = false;
  let timer = 0, inicio = 0, restante = DURACION, raf = 0, turno = 0;

  const precargar = (i) => { const im = new Image(); im.src = src((i + total) % total); };

  function mostrar(i) {
    i = (i + total) % total;
    if (i === actual) return;
    const siguiente = capas[1 - capaVisible];
    const [fondo, img] = siguiente.querySelectorAll('img');
    const m = MOVIMIENTOS[i % MOVIMIENTOS.length];
    siguiente.style.setProperty('--origen', m.o);
    for (const k of ['dx0', 'dy0', 'dx1', 'dy1']) siguiente.style.setProperty(`--${k}`, m[k]);
    siguiente.style.setProperty('--dur', `${(DURACION + 1400) / 1000}s`);
    img.alt = alt(i);
    const token = ++turno;
    const cambiar = () => {
      if (token !== turno) return;          // llegó otra foto mientras esta cargaba
      // Reinicia la animación de la nueva capa y hace el fundido cruzado
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      siguiente.classList.add('activa');
      capas[capaVisible].classList.remove('activa');
      capaVisible = 1 - capaVisible;
      if (!reducido) { brillo.classList.remove('cruza'); void brillo.offsetWidth; brillo.classList.add('cruza'); }
    };
    fondo.src = src(i); img.src = src(i);
    if (img.complete) cambiar(); else img.onload = img.onerror = () => { img.onload = img.onerror = null; cambiar(); };
    actual = i;
    actualTxt.textContent = i + 1;
    escena.setAttribute('aria-label', `${alt(i)}. Ampliar`);
    minis.forEach((m2, k) => m2.setAttribute('aria-current', String(k === i)));
    const mini = minis[i];
    caja.scrollTo({ left: mini.offsetLeft - (caja.clientWidth - mini.offsetWidth) / 2, behavior: reducido ? 'auto' : 'smooth' });
    precargar(i + 1);
  }

  /* ---------- reproducción automática ---------- */
  const activo = () => reproduciendo && enPantalla && !visorAbierto && !document.hidden;
  function pintarBarra() {
    const transcurrido = activo() ? DURACION - restante + (performance.now() - inicio) : DURACION - restante;
    barra.style.width = `${Math.min(100, (transcurrido / DURACION) * 100)}%`;
    if (activo()) raf = requestAnimationFrame(pintarBarra);
  }
  function programar() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    pelicula.classList.toggle('pausada', !activo());
    if (!activo()) { pintarBarra(); return; }
    inicio = performance.now();
    timer = setTimeout(() => { restante = DURACION; mostrar(actual + 1); programar(); }, restante);
    raf = requestAnimationFrame(pintarBarra);
  }
  function congelar() {
    if (activo()) restante = Math.max(0, restante - (performance.now() - inicio));
  }
  function reiniciarTemporizador() { restante = DURACION; programar(); }
  function cambiarEstado(fn) { congelar(); fn(); programar(); }

  function pintarPlay() {
    btnPlay.setAttribute('aria-pressed', String(reproduciendo));
    btnPlay.setAttribute('aria-label', reproduciendo ? 'Pausar presentación' : 'Reproducir presentación');
  }
  btnPlay.addEventListener('click', () => { cambiarEstado(() => { reproduciendo = !reproduciendo; }); pintarPlay(); });
  seccion.querySelector('[data-anterior]').addEventListener('click', () => { mostrar(actual - 1); reiniciarTemporizador(); });
  seccion.querySelector('[data-siguiente]').addEventListener('click', () => { mostrar(actual + 1); reiniciarTemporizador(); });

  new IntersectionObserver(([e]) => cambiarEstado(() => { enPantalla = e.isIntersecting; }), { threshold: 0.35 }).observe(escena);
  document.addEventListener('visibilitychange', () => cambiarEstado(() => {}));

  // Deslizar con el dedo sobre la escena
  let x0 = null, deslizo = false;
  escena.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; deslizo = false; }, { passive: true });
  escena.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 45) { deslizo = true; mostrar(actual + (dx < 0 ? 1 : -1)); reiniciarTemporizador(); }
  });
  escena.addEventListener('click', () => { if (!deslizo) abrirVisor(actual); deslizo = false; });

  /* ---------- visor ampliado ---------- */
  const visor = document.getElementById('visor');
  const vImg = visor.querySelector('[data-visor-img]');
  const vPie = visor.querySelector('[data-visor-pie]');
  let vIdx = 0;

  function mostrarEnVisor(i) {
    vIdx = (i + total) % total;
    vImg.style.animation = 'none'; void vImg.offsetWidth; vImg.style.animation = '';
    vImg.src = src(vIdx, 'lg'); vImg.alt = alt(vIdx);
    vPie.textContent = `${vIdx + 1} / ${total}`;
    const sig = new Image(); sig.src = src((vIdx + 1) % total, 'lg');
  }
  function abrirVisor(i) {
    cambiarEstado(() => { visorAbierto = true; });
    mostrarEnVisor(i);
    if (typeof visor.showModal === 'function') visor.showModal(); else visor.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }
  const cerrarVisor = () => { if (visor.open) visor.close(); };
  visor.addEventListener('close', () => {
    document.body.style.overflow = '';
    if (vIdx !== actual) { mostrar(vIdx); restante = DURACION; }
    cambiarEstado(() => { visorAbierto = false; });
  });
  visor.querySelector('[data-cerrar]').addEventListener('click', cerrarVisor);
  visor.querySelector('[data-visor-ant]').addEventListener('click', () => mostrarEnVisor(vIdx - 1));
  visor.querySelector('[data-visor-sig]').addEventListener('click', () => mostrarEnVisor(vIdx + 1));
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__figura')) cerrarVisor(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrarEnVisor(vIdx - 1);
    if (e.key === 'ArrowRight') mostrarEnVisor(vIdx + 1);
  });
  let vx0 = null;
  visor.addEventListener('touchstart', (e) => { if (e.touches.length === 1) vx0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', (e) => {
    if (vx0 === null) return;
    const dx = e.changedTouches[0].clientX - vx0; vx0 = null;
    if (Math.abs(dx) > 50) mostrarEnVisor(vIdx + (dx < 0 ? 1 : -1));
  });

  // Teclado sobre la escena
  escena.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(actual - 1); reiniciarTemporizador(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(actual + 1); reiniciarTemporizador(); }
  });

  pintarPlay();
  mostrar(0);
  programar();
}
