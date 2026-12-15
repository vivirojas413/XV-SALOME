// Música ambiental opcional.
// Por defecto genera en el navegador una melodía ORIGINAL de caja musical
// (vals en Re mayor compuesto para esta invitación): no usa grabaciones ni
// canciones con derechos de autor. Si config.musicaArchivo trae un MP3 propio
// con licencia libre, se usa ese archivo.

const BPM = 100;                      // negras por minuto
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
const DURACION_CICLO = COMPASES * 3 * NEGRA;

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function crearCajaMusical() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ac = new Ctx();
  const maestro = ac.createGain();
  maestro.gain.value = 0;

  // Eco suave para dar sensación de sala
  const eco = ac.createDelay(1);
  eco.delayTime.value = 0.32;
  const retro = ac.createGain(); retro.gain.value = 0.28;
  const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600;
  eco.connect(filtro); filtro.connect(retro); retro.connect(eco);
  const mezclaEco = ac.createGain(); mezclaEco.gain.value = 0.35;
  filtro.connect(mezclaEco); mezclaEco.connect(maestro);
  maestro.connect(ac.destination);

  function nota(midi, t, vol, dur) {
    const f = hz(midi);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // Timbre de lámina metálica: fundamental + parcial brillante que se apaga rápido
    const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 3.98;
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(vol * 0.35, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o1.connect(env); o2.connect(g2); g2.connect(env);
    env.connect(maestro); env.connect(eco);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + 0.4);
  }

  let proximoCiclo = 0, temporizador = 0, sonando = false;

  function programarCiclo(t0) {
    let t = t0;
    for (const [m, d] of MELODIA) { if (m) nota(m, t, 0.22, 2.4); t += d * NEGRA; }
    ACORDES.forEach((ac3, i) => {
      const tc = t0 + i * 3 * NEGRA;
      nota(ac3[0], tc, 0.12, 2.2);
      nota(ac3[1], tc + NEGRA, 0.06, 1.4);
      nota(ac3[2], tc + 2 * NEGRA, 0.06, 1.4);
    });
  }

  function planificador() {
    // Programa el siguiente ciclo con 2 s de anticipación
    while (proximoCiclo < ac.currentTime + 2) {
      programarCiclo(proximoCiclo);
      proximoCiclo += DURACION_CICLO;
    }
    temporizador = setTimeout(planificador, 500);
  }

  return {
    async play() {
      if (sonando) return;
      await ac.resume();
      sonando = true;
      proximoCiclo = Math.max(proximoCiclo, ac.currentTime + 0.1);
      maestro.gain.cancelScheduledValues(ac.currentTime);
      maestro.gain.setValueAtTime(maestro.gain.value, ac.currentTime);
      maestro.gain.linearRampToValueAtTime(0.5, ac.currentTime + 2.5);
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
  return archivo ? crearReproductorArchivo(archivo) : crearCajaMusical();
}
