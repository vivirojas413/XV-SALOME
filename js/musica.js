// Música ambiental opcional.
// Por defecto genera en el navegador una pieza ORIGINAL compuesta para esta
// invitación ("Vals de los deseos", Re mayor): cuerdas suaves, arpa y celesta,
// con una entrada mágica sincronizada con la apertura del sobre (brillo del
// sello, arpa que sube, campanas en el destello). No usa grabaciones ni
// canciones con derechos de autor. Si config.musicaArchivo trae un MP3 propio
// con licencia, se usa ese archivo en su lugar.

const BPM = 92;                       // negras por minuto
const NEGRA = 60 / BPM;

// Melodía: [nota MIDI o null (silencio), duración en negras]. 16 compases de 3/4.
const MELODIA = [
  [78,1],[81,1],[86,1],  [85,2],[83,1],  [83,1],[79,1],[83,1],  [81,3],
  [78,1],[81,1],[78,1],  [76,1],[78,1],[81,1],  [79,1],[78,1],[76,1],  [76,2],[73,1],
  [74,1],[78,1],[81,1],  [86,2],[85,1],  [83,1],[86,1],[83,1],  [79,2],[76,1],
  [78,1],[81,1],[86,1],  [85,1],[83,1],[81,1],  [83,1],[81,1],[85,1],  [86,3]
];
// Acorde por compás: [bajo, nota 2, nota 3]
const ACORDES = [
  [50,57,62],[47,54,59],[43,50,55],[45,52,57],
  [50,57,62],[42,49,54],[43,50,55],[45,52,57],
  [50,57,62],[47,54,59],[43,50,55],[40,47,52],
  [50,57,62],[45,52,57],[43,50,55],[50,57,62]
];
const COMPASES = ACORDES.length;
const COMPAS = 3 * NEGRA;
const DURACION_CICLO = COMPASES * COMPAS;

// Momentos de la apertura (segundos desde el clic); coinciden con css/estilos.css
export const ENTRADA = { sello: 0.9, rompe: 1.8, bruma: 2.2, destello: 3.0, vals: 3.9 };

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function crearOrquesta() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ac = new Ctx();

  // Cadena: instrumentos → (seco + reverberación) → maestro → compresor → salida
  const maestro = ac.createGain();
  maestro.gain.value = 0;
  const compresor = ac.createDynamicsCompressor();
  compresor.threshold.value = -18; compresor.ratio.value = 3;
  maestro.connect(compresor); compresor.connect(ac.destination);

  const sala = ac.createConvolver();
  sala.buffer = impulsoSala(ac, 3.2);
  const envioSala = ac.createGain(); envioSala.gain.value = 0.55;
  sala.connect(envioSala); envioSala.connect(maestro);

  const bus = ac.createGain();               // todo instrumento entra aquí
  bus.connect(maestro); bus.connect(sala);

  /* ---------- Instrumentos ---------- */
  function celesta(midi, t, vol, dur = 2.4) {
    const f = hz(midi);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 3.98;
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(vol * 0.35, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o1.connect(env); o2.connect(g2); g2.connect(env); env.connect(bus);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + 0.4);
  }

  function arpa(midi, t, vol, dur = 1.6) {
    const f = hz(midi);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o1 = ac.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = ac.createGain(); g2.gain.value = 0.3;
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(5000, t); filtro.frequency.exponentialRampToValueAtTime(900, t + dur);
    o1.connect(filtro); o2.connect(g2); g2.connect(filtro); filtro.connect(env); env.connect(bus);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  function cuerdas(notas, t, dur, vol, ataque = 0.9) {
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + ataque);
    env.gain.setValueAtTime(vol, t + Math.max(ataque, dur - 0.4));
    env.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 1400; filtro.Q.value = 0.4;
    filtro.connect(env); env.connect(bus);
    for (const m of notas) {
      for (const desafino of [-7, 6]) {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = hz(m); o.detune.value = desafino;
        o.connect(filtro); o.start(t); o.stop(t + dur + 1.3);
      }
    }
  }

  function bajo(midi, t, dur, vol) {
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = hz(midi);
    o.connect(env); env.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  function soplo(t, dur, vol) {                 // ráfaga de aire mágico (ruido filtrado que sube)
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(5200, t + dur);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + dur * 0.45);
    env.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(env); env.connect(bus); src.start(t); src.stop(t + dur);
  }

  /* ---------- Entrada mágica (solo al abrir con música) ---------- */
  function programarEntrada(t0) {
    const E = ENTRADA;
    // El sello brilla: destellos agudos que suben (pentatónica de Re)
    [86, 88, 90, 93, 95, 98].forEach((m, i) => celesta(m, t0 + E.sello + i * 0.11, 0.05, 1.6));
    // Fondo de cuerdas que crece mientras se abre el sobre
    cuerdas([62, 66, 69], t0 + E.sello, E.vals - E.sello, 0.018, 1.6);
    // El sello se rompe: campanas + aire
    [74, 78, 81, 86].forEach((m) => celesta(m, t0 + E.rompe, 0.08, 3));
    soplo(t0 + E.rompe, 1.5, 0.09);
    // La bruma sale: arpa que sube en Re mayor
    const escala = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86, 88, 90, 91, 93];
    escala.forEach((m, i) => arpa(m, t0 + E.bruma + i * 0.045, 0.05, 1.8));
    // Destello: acorde amplio de campanas
    [62, 69, 74, 78, 81, 86, 90].forEach((m, i) => celesta(m, t0 + E.destello + i * 0.02, 0.07, 3.5));
    bajo(38, t0 + E.destello, 3, 0.12);
  }

  /* ---------- Vals ---------- */
  function programarCiclo(t0) {
    let t = t0;
    for (const [m, d] of MELODIA) { if (m) celesta(m, t, 0.15); t += d * NEGRA; }
    ACORDES.forEach(([b, n2, n3], i) => {
      const tc = t0 + i * COMPAS;
      bajo(b - 12, tc, COMPAS * 0.95, 0.09);
      cuerdas([n2, n3, b + 12], tc, COMPAS, 0.012, 0.5);
      const patron = [b + 12, n2 + 12, n3 + 12, b + 24, n3 + 12, n2 + 12];
      patron.forEach((m, k) => arpa(m, tc + k * NEGRA / 2, k === 0 ? 0.045 : 0.032, 1.4));
    });
  }

  let proximoCiclo = 0, temporizador = 0, sonando = false;
  function planificador() {
    while (proximoCiclo < ac.currentTime + 2) {
      programarCiclo(proximoCiclo);
      proximoCiclo += DURACION_CICLO;
    }
    temporizador = setTimeout(planificador, 500);
  }

  return {
    async play({ entrada = false } = {}) {
      if (sonando) return;
      await ac.resume();
      sonando = true;
      const ahora = ac.currentTime;
      maestro.gain.cancelScheduledValues(ahora);
      maestro.gain.setValueAtTime(maestro.gain.value, ahora);
      if (entrada) {
        programarEntrada(ahora + 0.05);
        maestro.gain.linearRampToValueAtTime(0.75, ahora + 0.4);
        proximoCiclo = ahora + 0.05 + ENTRADA.vals;
      } else {
        maestro.gain.linearRampToValueAtTime(0.75, ahora + 2.5);
        proximoCiclo = Math.max(proximoCiclo, ahora + 0.1);
      }
      planificador();
    },
    pause() {
      if (!sonando) return;
      sonando = false;
      clearTimeout(temporizador);
      maestro.gain.cancelScheduledValues(ac.currentTime);
      maestro.gain.setValueAtTime(maestro.gain.value, ac.currentTime);
      maestro.gain.linearRampToValueAtTime(0, ac.currentTime + 0.6);
      setTimeout(() => { if (!sonando) { ac.suspend(); proximoCiclo = 0; } }, 700);
    },
    get sonando() { return sonando; }
  };
}

// Respuesta de una sala: ruido estéreo que se apaga en `seg` segundos.
function impulsoSala(ac, seg) {
  const n = Math.ceil(ac.sampleRate * seg);
  const buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
  }
  return buf;
}

function crearReproductorArchivo(src) {
  const audio = new Audio(src);
  audio.loop = true; audio.preload = 'none'; audio.volume = 0.6;
  return {
    async play() { await audio.play(); },
    pause() { audio.pause(); },
    get sonando() { return !audio.paused; }
  };
}

export function crearMusica(archivo) {
  return archivo ? crearReproductorArchivo(archivo) : crearOrquesta();
}
