// Partículas doradas y destellos suaves sobre un <canvas>.
// Se detienen cuando el canvas no está a la vista o la pestaña está oculta,
// y quedan quietas si el celular pide "reducir movimiento".

const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORES = ['216,185,127', '232,210,166', '255,243,214', '227,184,182'];

export function iniciarParticulas(canvas, { densidad = 1 } = {}) {
  const ctx = canvas.getContext('2d');
  let ancho = 0, alto = 0, dpr = 1, puntos = [], activo = true, rafId = 0, visible = true;

  function crearPunto(enCualquierAltura) {
    const destello = Math.random() < 0.18;
    return {
      x: Math.random() * ancho,
      y: enCualquierAltura ? Math.random() * alto : alto + 10,
      r: destello ? 1.4 + Math.random() * 1.8 : 0.6 + Math.random() * 1.6,
      vy: 0.12 + Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.18,
      fase: Math.random() * Math.PI * 2,
      vel: 0.01 + Math.random() * 0.025,
      color: COLORES[(Math.random() * COLORES.length) | 0],
      destello
    };
  }

  function medir() {
    const caja = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = caja.width; alto = caja.height;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (ancho * alto) / 9000) * densidad);
    puntos = Array.from({ length: n }, () => crearPunto(true));
  }

  function dibujarPunto(p) {
    const brillo = 0.35 + 0.65 * Math.abs(Math.sin(p.fase));
    ctx.fillStyle = `rgba(${p.color},${(0.25 + 0.6 * brillo).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    if (p.destello && brillo > 0.8) {            // pequeña cruz de luz
      const l = p.r * 4 * brillo;
      ctx.strokeStyle = `rgba(255,243,214,${(brillo - 0.6).toFixed(3)})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(p.x - l, p.y); ctx.lineTo(p.x + l, p.y);
      ctx.moveTo(p.x, p.y - l); ctx.lineTo(p.x, p.y + l);
      ctx.stroke();
    }
  }

  function cuadro() {
    ctx.clearRect(0, 0, ancho, alto);
    for (const p of puntos) {
      p.y -= p.vy; p.x += p.vx + Math.sin(p.fase) * 0.12; p.fase += p.vel;
      if (p.y < -10 || p.x < -10 || p.x > ancho + 10) Object.assign(p, crearPunto(false));
      dibujarPunto(p);
    }
    rafId = requestAnimationFrame(cuadro);
  }

  function arrancar() { if (!rafId && activo && visible && !reducido) rafId = requestAnimationFrame(cuadro); }
  function parar() { cancelAnimationFrame(rafId); rafId = 0; }

  medir();
  if (reducido) { puntos.forEach(dibujarPunto); }
  arrancar();

  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { medir(); if (reducido) puntos.forEach(dibujarPunto); }, 200); });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; visible ? arrancar() : parar(); });
  new IntersectionObserver(([e]) => { activo = e.isIntersecting; activo ? arrancar() : parar(); }).observe(canvas);

  return { detener() { activo = false; parar(); } };
}
