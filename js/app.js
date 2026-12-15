// Punto de entrada de la invitación.
import { iniciarParticulas } from './particulas.js';
import { crearMusica } from './musica.js';
import { fechaCorta } from './fecha.js';
import { iniciarGaleria } from './galeria.js';
import { iniciarEvento, iniciarFiesta, ocultarDependencias } from './evento.js';
import { iniciarFormularios } from './formularios.js';
import { iniciarInstagram, iniciarCompartir } from './compartir.js';

const CFG = window.INVITACION;
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Volcar textos de config.js en la página ---------- */
function aplicarConfiguracion() {
  document.querySelectorAll('[data-cfg]').forEach((el) => {
    const valor = CFG[el.dataset.cfg];
    if (typeof valor === 'string' && valor.trim()) el.textContent = valor;
  });
  document.querySelectorAll('[data-fecha-corta]').forEach((el) => { el.textContent = fechaCorta(CFG.evento); });
  document.querySelectorAll('[data-inicial]').forEach((el) => { el.textContent = (CFG.nombre || 'S').trim()[0]; });
  document.title = `${CFG.celebracion} · ${CFG.nombre}`;
}

/* ---------- 2. Música ---------- */
const musica = crearMusica(CFG.musicaArchivo);
const btnMusica = document.getElementById('btn-musica');

function pintarBotonMusica() {
  const on = !!musica?.sonando;
  btnMusica.setAttribute('aria-pressed', String(on));
  btnMusica.setAttribute('aria-label', on ? 'Pausar música' : 'Activar música');
}
async function alternarMusica() {
  if (!musica) return;
  try { musica.sonando ? musica.pause() : await musica.play(); }
  catch (e) { console.warn('No se pudo reproducir la música', e); }
  pintarBotonMusica();
}
btnMusica.addEventListener('click', alternarMusica);

/* ---------- 3. Apertura de la invitación ---------- */
const portada = document.getElementById('portada');
const invitacion = document.getElementById('invitacion');
let abierta = false;

async function abrir(conMusica) {
  if (abierta) return;
  abierta = true;
  if (conMusica && musica) { try { await musica.play(); } catch (e) { console.warn(e); } }

  const mostrar = () => {
    invitacion.hidden = false;
    invitacion.classList.add('entrando');
    document.body.classList.remove('cerrada');
    window.scrollTo(0, 0);
    iniciarSecciones();
    if (musica) { btnMusica.hidden = false; pintarBotonMusica(); }
  };

  if (reducido) {
    portada.classList.add('saliendo');
    mostrar();
    setTimeout(() => portada.remove(), 400);
    return;
  }
  portada.classList.add('abriendo');
  setTimeout(() => { mostrar(); portada.classList.add('saliendo'); }, 2100);
  setTimeout(() => { portada.remove(); particulasPortada.detener(); }, 3300);
}

document.querySelectorAll('[data-abrir]').forEach((b) =>
  b.addEventListener('click', () => abrir(b.dataset.abrir === 'con-musica'))
);

/* ---------- 4. Secciones: revelado al desplazarse ---------- */
let seccionesIniciadas = false;
function iniciarSecciones() {
  if (seccionesIniciadas) return;
  seccionesIniciadas = true;
  iniciarGaleria(CFG.fotos);
  document.querySelectorAll('.particulas--suaves').forEach((c) => iniciarParticulas(c, { densidad: 0.6 }));
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.revelar').forEach((el) => obs.observe(el));
}

/* ---------- Inicio ---------- */
aplicarConfiguracion();
ocultarDependencias();
iniciarEvento(CFG);
iniciarFiesta(CFG);
iniciarFormularios();
iniciarInstagram(CFG);
iniciarCompartir(CFG);
const particulasPortada = iniciarParticulas(portada.querySelector('.particulas'));
