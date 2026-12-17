// Punto de entrada de la invitación.
import { iniciarParticulas } from './particulas.js';
import { crearMusica, ENTRADA } from './musica.js';
import { lanzarBruma } from './magia.js';
import { iniciarFarolitos } from './farolitos.js';
import { fechaCorta } from './fecha.js';
import { iniciarGaleria } from './galeria.js';
import { iniciarEvento, iniciarFiesta, iniciarAnfitriones, ocultarDependencias } from './evento.js';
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
  if (conMusica && musica) {
    try { await musica.play({ entrada: !reducido }); } catch (e) { console.warn(e); }
  }

  const hero = document.getElementById('inicio');
  const mostrar = () => {
    invitacion.hidden = false;
    document.body.classList.remove('cerrada');
    window.scrollTo(0, 0);
    iniciarSecciones();
    hero.classList.add('encendida');
    if (musica) { btnMusica.hidden = false; pintarBotonMusica(); }
  };

  if (reducido) {
    portada.classList.add('saliendo');
    mostrar();
    setTimeout(() => portada.remove(), 400);
    return;
  }

  // Secuencia cinematográfica (ver tiempos en css/estilos.css y ENTRADA en musica.js)
  portada.classList.add('abriendo');
  let bruma = null;
  setTimeout(() => {
    const sobre = portada.querySelector('.sobre').getBoundingClientRect();
    bruma = lanzarBruma(portada.querySelector('.magia__bruma'), { x: sobre.left + sobre.width / 2, y: sobre.top + sobre.height * 0.35 });
  }, ENTRADA.bruma * 1000);
  // Detrás del destello ya está la noche de farolitos; luego el destello se disuelve.
  setTimeout(() => { mostrar(); portada.classList.add('saliendo'); particulasPortada.detener(); farolitosPortada.detener(); }, (ENTRADA.destello + 0.9) * 1000);
  setTimeout(() => { bruma?.detener(); portada.remove(); }, (ENTRADA.destello + 2.1) * 1000);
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
  iniciarFarolitos(document.querySelector('#inicio .cielo__farolitos'));
  document.querySelectorAll('.particulas--suaves').forEach((c) => iniciarParticulas(c, { densidad: 0.6 }));
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.revelar').forEach((el) => obs.observe(el));
}

/* ---------- Glicinas colgantes (adorno) ---------- */
function colgarGlicinas() {
  document.querySelectorAll('.glicinas').forEach((cont) => {
    const n = window.innerWidth > 900 ? 13 : 8;
    let html = '';
    for (let i = 0; i < n; i++) {
      const centro = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);   // 0 al centro, 1 en los bordes
      const alto = Math.round(50 + centro * 90 + Math.random() * 30);
      const izq = (i / (n - 1)) * 100;
      html += `<svg viewBox="0 0 40 130" style="left:calc(${izq.toFixed(1)}% - ${alto * 0.15}px);width:${Math.round(alto * 0.31)}px;height:${alto}px;animation-delay:${(-Math.random() * 7).toFixed(2)}s"><use href="#glicina" width="40" height="130"/></svg>`;
    }
    cont.innerHTML = html;
  });
}

/* ---------- Inicio ---------- */
aplicarConfiguracion();
ocultarDependencias();
iniciarAnfitriones(CFG);
iniciarEvento(CFG);
iniciarFiesta(CFG);
iniciarFormularios();
iniciarInstagram(CFG);
iniciarCompartir(CFG);
const particulasPortada = iniciarParticulas(portada.querySelector('.particulas'));
const farolitosPortada = iniciarFarolitos(portada.querySelector('.portada__farolitos'), { densidad: 0.5 });
colgarGlicinas();
