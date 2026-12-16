// Cielo de noche: farolitos de los deseos que suben despacio y estrellas que titilan.
// Se pausa cuando el inicio no está a la vista o la pestaña está oculta,
// y queda como imagen quieta si el celular pide "reducir movimiento".

const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Farolito pre-dibujado (cuerpo + halo) para dibujarlo escalado en cada cuadro.
function crearFarolito() {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 128;
  const g = c.getContext('2d');
  // Halo cálido
  const halo = g.createRadialGradient(48, 70, 2, 48, 70, 48);
  halo.addColorStop(0, 'rgba(255,214,150,.55)');
  halo.addColorStop(1, 'rgba(255,190,130,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 96, 128);
  // Cuerpo: trapecio redondeado, más luminoso abajo (donde va la llama)
  const cuerpo = g.createLinearGradient(0, 44, 0, 96);
  cuerpo.addColorStop(0, '#e9965a');
  cuerpo.addColorStop(0.55, '#ffc978');
  cuerpo.addColorStop(1, '#fff1c8');
  g.fillStyle = cuerpo;
  g.beginPath();
  g.moveTo(36, 44); g.lineTo(60, 44);
  g.quadraticCurveTo(66, 44, 66, 52);
  g.lineTo(62, 92); g.quadraticCurveTo(61, 96, 56, 96);
  g.lineTo(40, 96); g.quadraticCurveTo(35, 96, 34, 92);
  g.lineTo(30, 52); g.quadraticCurveTo(30, 44, 36, 44);
  g.fill();
  // Llama
  const llama = g.createRadialGradient(48, 90, 0, 48, 90, 9);
  llama.addColorStop(0, 'rgba(255,255,240,1)');
  llama.addColorStop(1, 'rgba(255,230,170,0)');
  g.fillStyle = llama; g.fillRect(36, 78, 24, 24);
  return c;
}

export function iniciarFarolitos(canvas, { densidad = 1 } = {}) {
  const ctx = canvas.getContext('2d');
  const sprite = crearFarolito();
  let ancho = 0, alto = 0, farolitos = [], estrellas = [], raf = 0, activo = true, visible = true, anterior = 0;

  function nuevoFarolito(enCualquierAltura) {
    const prof = Math.random();                    // 0 = lejos, 1 = cerca
    const tam = 7 + prof * prof * 26;
    return {
      x: Math.random() * ancho,
      y: enCualquierAltura ? alto * (0.08 + Math.random() * 0.8) : alto * (0.82 + Math.random() * 0.12),
      tam,
      vy: 6 + prof * 20,                           // px por segundo
      fase: Math.random() * 6.28,
      vaiven: 0.3 + Math.random() * 0.6,
      alfaBase: 0.45 + prof * 0.55,
      brillo: Math.random() * 6.28,
      nace: enCualquierAltura ? 1 : 0
    };
  }

  function medir() {
    const caja = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = caja.width; alto = caja.height;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(46, Math.max(18, (ancho * alto) / 14000)) * densidad);
    farolitos = Array.from({ length: n }, () => nuevoFarolito(true)).sort((a, b) => a.tam - b.tam);
    estrellas = Array.from({ length: Math.round(n * 1.8) }, () => ({
      x: Math.random() * ancho, y: Math.random() * alto * 0.55,
      r: 0.4 + Math.random() * 1.1, fase: Math.random() * 6.28, vel: 0.6 + Math.random() * 1.6
    }));
  }

  function dibujar(dt) {
    ctx.clearRect(0, 0, ancho, alto);
    for (const s of estrellas) {
      s.fase += s.vel * dt;
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(s.fase));
      ctx.fillStyle = '#fff6e6';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    for (const f of farolitos) {
      f.y -= f.vy * dt;
      f.fase += f.vaiven * dt;
      f.brillo += dt * 3;
      f.nace = Math.min(1, f.nace + dt * 0.5);
      if (f.y < -f.tam * 3) Object.assign(f, nuevoFarolito(false));
      const x = f.x + Math.sin(f.fase) * f.tam * 0.6;
      // Se desvanecen al acercarse al cielo alto y nacen suavemente abajo
      const arriba = Math.min(1, Math.max(0, f.y / (alto * 0.25)));
      // Más tenues detrás del nombre y la frase, para que se lean bien
      const dx = (x - ancho / 2) / (ancho * 0.42), dy = (f.y - alto * 0.52) / (alto * 0.2);
      const texto = Math.min(1, 0.3 + 0.7 * Math.sqrt(dx * dx + dy * dy));
      ctx.globalAlpha = f.alfaBase * f.nace * texto * (0.35 + 0.65 * arriba) * (0.88 + 0.12 * Math.sin(f.brillo));
      const w = f.tam * 3, h = w * (128 / 96);
      ctx.drawImage(sprite, x - w / 2, f.y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  function cuadro(ahora) {
    const dt = anterior ? Math.min(0.05, (ahora - anterior) / 1000) : 0;
    anterior = ahora;
    dibujar(dt);
    raf = requestAnimationFrame(cuadro);
  }
  function arrancar() { if (!raf && activo && visible && !reducido) { anterior = 0; raf = requestAnimationFrame(cuadro); } }
  function parar() { cancelAnimationFrame(raf); raf = 0; }

  medir();
  dibujar(0);
  arrancar();

  let t;
  // En celular la barra del navegador cambia el alto al desplazarse: solo se
  // regeneran los farolitos si cambia el ancho (giro de pantalla).
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const previo = ancho;
      if (Math.abs(canvas.getBoundingClientRect().width - previo) > 2) { medir(); dibujar(0); }
    }, 200);
  });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; visible ? arrancar() : parar(); });
  new IntersectionObserver(([e]) => { activo = e.isIntersecting; activo ? arrancar() : parar(); }).observe(canvas);
  return { detener() { activo = false; parar(); } };
}
