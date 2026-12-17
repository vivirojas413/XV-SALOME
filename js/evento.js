// Sección "La celebración": datos del evento, Agendar, Cómo llegar y cuenta regresiva.
import { estadoFecha, inicioEvento, fechaLarga, horaLegible } from './fecha.js';

const POR_CONFIRMAR = 'Por confirmar';

function texto(el, valor, pendiente = POR_CONFIRMAR) {
  const ok = typeof valor === 'string' && valor.trim();
  el.textContent = ok ? valor : pendiente;
  el.classList.toggle('pendiente', !ok);
  return !!ok;
}

function desactivar(btn, nota) {
  btn.setAttribute('aria-disabled', 'true');
  btn.removeAttribute('href');
  btn.hidden = true;
  if (nota) nota.hidden = false;
}

/* ---------- Agendar: Google Calendar y archivo .ics ---------- */
const fmtUTC = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function datosAgenda(cfg, inicio) {
  const fin = new Date(inicio.getTime() + (cfg.evento.duracionHoras || 5) * 3600e3);
  const ubic = [cfg.evento.lugar, cfg.evento.direccion, cfg.evento.ciudad].filter(Boolean).join(', ');
  const detalle = [
    cfg.evento.presentacion ? `Presentación de la quinceañera: ${horaLegible(cfg.evento.presentacion)}` : '',
    cfg.urlInvitacion ? `Invitación: ${cfg.urlInvitacion}` : ''
  ].filter(Boolean).join('\n');
  return { titulo: `${cfg.celebracion} · ${cfg.nombre}`, inicio, fin, ubic, detalle };
}
function urlGoogle(a) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: a.titulo, dates: `${fmtUTC(a.inicio)}/${fmtUTC(a.fin)}`, details: a.detalle, location: a.ubic, ctz: 'America/Bogota' });
  return `https://calendar.google.com/calendar/render?${p}`;
}
const escICS = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function archivoICS(a) {
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitacion XV//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:xv-${fmtUTC(a.inicio)}@invitacion`,
    `DTSTAMP:${fmtUTC(new Date())}`,
    `DTSTART:${fmtUTC(a.inicio)}`, `DTEND:${fmtUTC(a.fin)}`,
    `SUMMARY:${escICS(a.titulo)}`,
    a.ubic ? `LOCATION:${escICS(a.ubic)}` : '',
    a.detalle ? `DESCRIPTION:${escICS(a.detalle)}` : '',
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${escICS(a.titulo)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].filter(Boolean);
  return lineas.join('\r\n');
}

/* ---------- Cuenta regresiva ---------- */
// Fecha (AAAA-MM-DD) en hora de Colombia para un instante dado.
const fechaColombia = (d) => new Date(d.getTime() - 5 * 3600e3).toISOString().slice(0, 10);

export function estadoCuenta(cfg, ahora = new Date()) {
  const ev = cfg.evento;
  if (!Number.isInteger(ev.anio)) return { tipo: 'sin-fecha' };
  const diaEvento = `${ev.anio}-${String(ev.mes).padStart(2, '0')}-${String(ev.dia).padStart(2, '0')}`;
  const hoy = fechaColombia(ahora);
  if (hoy === diaEvento) return { tipo: 'hoy' };
  if (hoy > diaEvento) return { tipo: 'pasado' };
  const inicio = inicioEvento(ev);
  if (!inicio) return { tipo: 'sin-hora' };
  let s = Math.max(0, Math.floor((inicio - ahora) / 1000));
  const dias = Math.floor(s / 86400); s %= 86400;
  const horas = Math.floor(s / 3600); s %= 3600;
  return { tipo: 'cuenta', dias, horas, min: Math.floor(s / 60), seg: s % 60 };
}

function iniciarCuenta(cfg) {
  const raiz = document.querySelector('[data-cuenta]');
  const grid = raiz.querySelector('[data-cuenta-grid]');
  const msg = raiz.querySelector('[data-cuenta-mensaje]');
  const titulo = raiz.querySelector('.sobretitulo');
  const n = (k) => raiz.querySelector(`[data-c="${k}"]`);
  const dos = (x) => String(x).padStart(2, '0');
  let timer = 0;

  function mensaje(t, fiesta = false) {
    grid.hidden = true; titulo.hidden = true;
    msg.hidden = false; msg.textContent = t;
    msg.classList.toggle('cuenta__mensaje--fiesta', fiesta);
  }
  function tick() {
    const e = estadoCuenta(cfg);
    switch (e.tipo) {
      case 'sin-fecha': mensaje('La cuenta regresiva comenzará cuando confirmemos el año del evento.'); return;
      case 'sin-hora': mensaje('La cuenta regresiva comenzará cuando confirmemos la hora del evento.'); return;
      case 'hoy': mensaje(`¡Hoy celebramos los XV años de ${cfg.nombre}!`, true); break;
      case 'pasado': mensaje(`Gracias por acompañarme en mis XV años.`); return;
      default:
        grid.hidden = false; titulo.hidden = false; msg.hidden = true;
        n('dias').textContent = e.dias; n('horas').textContent = dos(e.horas);
        n('min').textContent = dos(e.min); n('seg').textContent = dos(e.seg);
    }
    clearTimeout(timer);
    timer = setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  tick();
}

/* ---------- Inicio ---------- */
export function iniciarEvento(cfg) {
  const ev = cfg.evento;
  const raiz = document.getElementById('evento');
  const { anioOk, horaOk, completa } = estadoFecha(ev);

  raiz.querySelector('[data-ev-fecha]').textContent = anioOk ? fechaLarga(ev) : `${fechaLarga(ev)} · año por confirmar`;
  texto(raiz.querySelector('[data-ev-hora]'), horaOk ? horaLegible(ev.hora) : null, 'Hora por confirmar');
  const pres = raiz.querySelector('[data-ev-presentacion]');
  if (typeof ev.presentacion === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(ev.presentacion)) {
    pres.innerHTML = '';
    const b = document.createElement('strong'); b.className = 'dato__hora-pres'; b.textContent = horaLegible(ev.presentacion);
    pres.append('Presentación de la quinceañera', document.createElement('br'), b);
    pres.hidden = false;
  }
  const hayLugar = texto(raiz.querySelector('[data-ev-lugar]'), ev.lugar);
  const hayDir = texto(raiz.querySelector('[data-ev-direccion]'), [ev.direccion, ev.ciudad].filter(Boolean).join(', ') || null);
  // Sin nombre de sitio pero con dirección: se muestra solo la dirección
  // (el botón "Confirmar asistencia" pasa a ese bloque).
  if (!hayLugar && hayDir) {
    const bloque = raiz.querySelector('[data-dato-lugar]');
    const confirmar = bloque.querySelector('[data-requiere="rsvp"]');
    const dirBloque = raiz.querySelector('[data-ev-direccion]').closest('.dato');
    if (confirmar) dirBloque.append(confirmar);
    bloque.nextElementSibling?.classList.contains('separador') && bloque.nextElementSibling.remove();
    bloque.remove();
  }

  // Cómo llegar
  const llegar = raiz.querySelector('[data-como-llegar]');
  if (ev.mapaUrl) llegar.href = ev.mapaUrl;
  else if (hayDir) llegar.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ev.lugar, ev.direccion, ev.ciudad].filter(Boolean).join(', '))}`;
  else desactivar(llegar, raiz.querySelector('[data-mapa-pendiente]'));

  // Agendar
  const caja = raiz.querySelector('[data-agendar]');
  if (!completa) { caja.hidden = true; raiz.querySelector('[data-agendar-pendiente]').hidden = false; }
  else {
    const a = datosAgenda(cfg, inicioEvento(ev));
    const btn = caja.querySelector('[data-agendar-btn]');
    const menu = caja.querySelector('.agendar__menu');
    btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
    caja.querySelector('[data-agendar-google]').href = urlGoogle(a);
    caja.querySelector('[data-agendar-ics]').addEventListener('click', () => {
      const blob = new Blob([archivoICS(a)], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const l = Object.assign(document.createElement('a'), { href: url, download: `XV-${cfg.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.ics` });
      document.body.append(l); l.click(); l.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }

  iniciarCuenta(cfg);
}

/* ---------- Quiénes invitan ---------- */
export function iniciarAnfitriones(cfg) {
  const a = cfg.anfitriones;
  const grupos = (a?.grupos || []).filter((g) => g?.nombres?.some((n) => typeof n === 'string' && n.trim()));
  if (!grupos.length) return;
  const sec = document.getElementById('anfitriones');
  sec.querySelector('[data-anf-titulo]').textContent = a.titulo || '';
  sec.querySelector('[data-anf-frase]').textContent = a.frase || '';
  const cont = sec.querySelector('[data-anf-grupos]');
  for (const g of grupos) {
    const div = document.createElement('div');
    div.className = 'anfitriones__grupo';
    const rol = document.createElement('p'); rol.className = 'anfitriones__rol'; rol.textContent = g.rol || '';
    div.append(rol);
    g.nombres.filter((n) => typeof n === 'string' && n.trim()).forEach((n) => {
      const p = document.createElement('p'); p.className = 'anfitriones__nombre'; p.textContent = n; div.append(p);
    });
    cont.append(div);
  }
  sec.hidden = false;
}

/* ---------- Tarjetas de la fiesta + ventana de información ---------- */
export function iniciarFiesta(cfg) {
  const contenidos = {
    vestuario: { titulo: 'Vestuario', valor: cfg.vestuario },
    notas: { titulo: 'Notas', valor: cfg.notas },
    sobres: { titulo: 'Lluvia de sobres', valor: cfg.lluviaDeSobres?.mostrar ? cfg.lluviaDeSobres.texto : false }
  };
  // false = ocultar la tarjeta; null = mostrarla con "Información por confirmar"
  for (const [k, c] of Object.entries(contenidos)) {
    if (c.valor === false) document.querySelector(`[data-tarjeta="${k}"]`)?.remove();
  }
  const modal = document.getElementById('modal');
  const tit = modal.querySelector('#modal-titulo');
  const txt = modal.querySelector('[data-modal-texto]');
  document.querySelectorAll('[data-modal]').forEach((b) => b.addEventListener('click', () => {
    const c = contenidos[b.dataset.modal];
    tit.textContent = c.titulo;
    const ok = typeof c.valor === 'string' && c.valor.trim();
    txt.textContent = ok ? c.valor : 'Información por confirmar. Pronto la compartiremos aquí.';
    txt.classList.toggle('pendiente', !ok);
    modal.showModal();
  }));
  modal.querySelector('[data-cerrar]').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
}

/* Oculta botones/tarjetas que apuntan a secciones que todavía no existen */
export function ocultarDependencias() {
  document.querySelectorAll('[data-requiere]').forEach((el) => {
    if (!document.getElementById(el.dataset.requiere)) el.hidden = true;
  });
}
