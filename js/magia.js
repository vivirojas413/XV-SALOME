// Bruma mágica de la apertura: nubes rosadas y champaña que salen del sobre,
// con una lluvia de destellos dorados. Se dibuja en un <canvas> y se apaga sola.

const COLORES_BRUMA = ['240,160,188', '214,128,172', '250,204,218', '255,226,204', '228,146,186'];
const COLORES_CHISPA = ['255,236,190', '232,210,166', '255,250,235', '216,185,127'];

// Nubes pre-dibujadas (varios lóbulos con luz arriba y sombra abajo, como humo
// con volumen) para no recalcular degradados en cada cuadro.
function crearNubes() {
  return COLORES_BRUMA.map((c) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 192;
    const g = lienzo.getContext('2d');
    const lobulo = (x, y, r, color, a) => {
      const rad = g.createRadialGradient(x, y, 0, x, y, r);
      rad.addColorStop(0, `rgba(${color},${a})`);
      rad.addColorStop(0.55, `rgba(${color},${a * 0.6})`);
      rad.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = rad;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    };
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + Math.random();
      const d = 18 + Math.random() * 22;
      lobulo(96 + Math.cos(ang) * d, 96 + Math.sin(ang) * d, 40 + Math.random() * 22, c, 0.75);
    }
    lobulo(96, 96, 60, c, 0.9);
    lobulo(84, 78, 34, '255,240,246', 0.45);          // brillo
    return lienzo;
  });
}

export function lanzarBruma(canvas, origen, { duracion = 1400 } = {}) {
  const ctx = canvas.getContext('2d');
  const caja = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ancho = caja.width, alto = caja.height;
  canvas.width = Math.round(ancho * dpr);
  canvas.height = Math.round(alto * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const nubes = crearNubes();
  const escala = Math.max(ancho, alto) / 800;
  const vivas = [];
  const chispas = [];
  let inicio = 0, anterior = 0, raf = 0, emitidas = 0;
  const TOTAL_NUBES = 70;

  function nuevaNube() {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const vel = (90 + Math.random() * 220) * escala;
    return {
      x: origen.x + (Math.random() - 0.5) * 60 * escala,
      y: origen.y + (Math.random() - 0.5) * 20,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel,
      r0: 30 * escala, r1: (220 + Math.random() * 260) * escala,
      vida: 0, dur: 2.2 + Math.random() * 1.3,
      img: nubes[(Math.random() * nubes.length) | 0],
      giro: Math.random() * Math.PI
    };
  }
  function nuevaChispa() {
    const ang = Math.random() * Math.PI * 2;
    const vel = (60 + Math.random() * 360) * escala;
    return {
      x: origen.x, y: origen.y,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 120 * escala,
      r: 0.8 + Math.random() * 2.2, vida: 0, dur: 1.2 + Math.random() * 1.6,
      color: COLORES_CHISPA[(Math.random() * COLORES_CHISPA.length) | 0],
      fase: Math.random() * 6
    };
  }

  function cuadro(ahora) {
    if (!inicio) { inicio = anterior = ahora; }
    const dt = Math.min(0.05, (ahora - anterior) / 1000);
    anterior = ahora;
    const t = ahora - inicio;

    // Emisión: muchas nubes al principio y luego menos
    const objetivo = Math.min(TOTAL_NUBES, Math.round(TOTAL_NUBES * Math.sqrt(Math.min(1, t / duracion))));
    while (emitidas < objetivo) {
      vivas.push(nuevaNube());
      for (let k = 0; k < 3; k++) chispas.push(nuevaChispa());
      emitidas++;
    }

    ctx.clearRect(0, 0, ancho, alto);
    for (let i = vivas.length - 1; i >= 0; i--) {
      const n = vivas[i];
      n.vida += dt;
      const p = n.vida / n.dur;
      if (p >= 1) { vivas.splice(i, 1); continue; }
      n.x += n.vx * dt; n.y += n.vy * dt;
      n.vx *= 0.985; n.vy *= 0.985;
      const r = n.r0 + (n.r1 - n.r0) * (1 - Math.pow(1 - p, 2.2));
      const alfa = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
      ctx.globalAlpha = 0.72 * alfa;
      ctx.save();
      ctx.translate(n.x, n.y); ctx.rotate(n.giro + p * 0.6);
      ctx.drawImage(n.img, -r, -r, r * 2, r * 2);
      ctx.restore();
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const c = chispas[i];
      c.vida += dt;
      const p = c.vida / c.dur;
      if (p >= 1) { chispas.splice(i, 1); continue; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.vx *= 0.97; c.vy = c.vy * 0.97 + 40 * dt;
      c.fase += dt * 12;
      ctx.globalAlpha = (1 - p) * (0.55 + 0.45 * Math.abs(Math.sin(c.fase)));
      ctx.fillStyle = `rgb(${c.color})`;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (emitidas < TOTAL_NUBES || vivas.length || chispas.length) raf = requestAnimationFrame(cuadro);
  }

  raf = requestAnimationFrame(cuadro);
  return { detener() { cancelAnimationFrame(raf); ctx.clearRect(0, 0, ancho, alto); } };
}
