// Invitación personal, confirmación de asistencia, canciones y libro de mensajes.
import {
  CODIGO_VALIDO, leerInvitacion, leerRespuesta, guardarRSVP, guardarCancion,
  guardarMensaje, leerMensajesAprobados, normalizarNombre
} from './datos.js';

const MAX_SIN_CODIGO = 10;
const CLAVE_LOCAL = 'xv-rsvp-id';
let invitacion = null;     // datos del enlace personal, si existe

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const plural = (n, uno, varios) => (n === 1 ? uno : varios);

function mensajeError(e) {
  console.error(e);
  if (e?.code === 'unavailable' || !navigator.onLine) return 'No hay conexión a internet. Revisa tu conexión e inténtalo de nuevo.';
  return 'No pudimos guardar tu información en este momento. Por favor inténtalo de nuevo en unos minutos.';
}
function avisar(el, texto) { el.textContent = texto || ''; el.hidden = !texto; }
function ocupado(form, si, textoBoton) {
  const b = $('button[type="submit"]', form);
  if (si) { b.dataset.texto = b.textContent; b.textContent = textoBoton; } else if (b.dataset.texto) b.textContent = b.dataset.texto;
  b.disabled = si;
}
function validarRequeridos(form) {
  let primero = null;
  form.querySelectorAll('[required]').forEach((c) => {
    const vacio = c.type === 'radio' ? !form.querySelector(`[name="${c.name}"]:checked`) : !c.value.trim();
    if (c.type !== 'radio') c.setAttribute('aria-invalid', String(vacio));
    if (vacio && !primero) primero = c;
  });
  if (primero) primero.focus();
  return !primero;
}

/* ---------- Invitación personal ---------- */
async function cargarInvitacionPersonal() {
  const codigo = (new URLSearchParams(location.search).get('i') || '').trim().toUpperCase();
  if (!CODIGO_VALIDO.test(codigo)) return null;
  try {
    const d = await leerInvitacion(codigo);
    if (!d) return null;
    const sec = document.getElementById('para-ti');
    $('[data-pt-nombre]', sec).textContent = d.nombre;
    const ul = $('[data-pt-integrantes]', sec);
    (d.integrantes || []).forEach((n) => { const li = document.createElement('li'); li.textContent = n; ul.append(li); });
    $('[data-pt-cupos]', sec).textContent = d.cupos;
    $('[data-pt-cupos-lbl]', sec).textContent = plural(d.cupos, 'cupo reservado', 'cupos reservados');
    sec.hidden = false;
    return d;
  } catch (e) { console.warn('No se pudo leer la invitación personal', e); return null; }
}

/* ---------- Confirmación de asistencia ---------- */
function iniciarRSVP() {
  const form = document.getElementById('form-rsvp');
  const bloqueSi = $('[data-si-asiste]', form);
  const selPersonas = $('[data-personas]', form);
  const cajaAcomp = $('[data-acompanantes]', form);
  const error = $('[data-error]', form);
  const gracias = $('[data-rsvp-gracias]');
  const max = invitacion ? invitacion.cupos : MAX_SIN_CODIGO;

  for (let i = 1; i <= max; i++) selPersonas.add(new Option(`${i} ${plural(i, 'persona', 'personas')}`, i));

  function pintarAcompanantes() {
    const n = Number(selPersonas.value) - 1;
    const previos = [...cajaAcomp.querySelectorAll('input')].map((i) => i.value);
    cajaAcomp.textContent = '';
    for (let i = 0; i < n; i++) {
      const l = document.createElement('label'); l.className = 'campo';
      const s = document.createElement('span'); s.className = 'campo__lbl'; s.textContent = `Nombre del acompañante ${i + 1}`;
      const inp = document.createElement('input'); inp.type = 'text'; inp.name = 'acompanante'; inp.maxLength = 80; inp.required = true;
      inp.value = previos[i] ?? invitacion?.integrantes?.[i + 1] ?? '';
      l.append(s, inp); cajaAcomp.append(l);
    }
  }
  selPersonas.addEventListener('change', pintarAcompanantes);
  form.querySelectorAll('[name="asiste"]').forEach((r) => r.addEventListener('change', () => {
    const si = form.asiste.value === 'si';
    bloqueSi.hidden = !si;
    bloqueSi.querySelectorAll('input').forEach((i) => { i.required = si; });
    if (si) pintarAcompanantes();
  }));

  function llenar(d) {
    form.nombre.value = d.nombre || '';
    form.querySelector(`[name="asiste"][value="${d.asiste ? 'si' : 'no'}"]`).checked = true;
    bloqueSi.hidden = !d.asiste;
    if (d.asiste) { selPersonas.value = String(Math.min(d.personas, max)); cajaAcomp.textContent = ''; pintarAcompanantes(); cajaAcomp.querySelectorAll('input').forEach((inp, i) => { inp.value = d.acompanantes?.[i] ?? ''; }); }
    form.observaciones.value = d.observaciones || '';
  }

  function mostrarGracias(d, estado) {
    const nombre = d.nombre.split(' ')[0];
    $('[data-gracias-titulo]', gracias).textContent = d.asiste ? `¡Gracias, ${nombre}!` : `Gracias por avisarnos, ${nombre}`;
    $('[data-gracias-texto]', gracias).textContent = d.asiste
      ? `${estado === 'actualizada' ? 'Actualizamos' : 'Registramos'} tu confirmación para ${d.personas} ${plural(d.personas, 'persona', 'personas')}. Te esperamos con mucha ilusión para celebrar juntos este día tan especial.`
      : `${estado === 'actualizada' ? 'Actualizamos' : 'Registramos'} tu respuesta. Te vamos a extrañar; gracias por acompañarnos con tu cariño.`;
    form.hidden = true; gracias.hidden = false; gracias.focus({ preventScroll: true });
    gracias.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('[data-modificar]', gracias).addEventListener('click', () => { gracias.hidden = true; form.hidden = false; form.nombre.focus(); });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    avisar(error, '');
    if (!validarRequeridos(form)) { avisar(error, 'Por favor completa los campos marcados.'); return; }
    if (!invitacion && normalizarNombre(form.nombre.value).length < 2) { avisar(error, 'Escribe tu nombre completo.'); return; }
    const asiste = form.asiste.value === 'si';
    const datos = {
      codigo: invitacion?.codigo || null,
      nombre: form.nombre.value,
      asiste,
      personas: asiste ? Number(selPersonas.value) : 0,
      acompanantes: asiste ? [...cajaAcomp.querySelectorAll('input')].map((i) => i.value) : [],
      observaciones: form.observaciones.value
    };
    ocupado(form, true, 'Guardando…');
    try {
      const r = await guardarRSVP(datos);
      if (r.estado === 'duplicada') {
        avisar(error, 'Ya existe una confirmación registrada con este nombre desde otro dispositivo. Si necesitas cambiarla, escríbele a la familia o usa tu enlace personal.');
      } else {
        localStorage.setItem(CLAVE_LOCAL, r.id);
        mostrarGracias({ ...datos, nombre: datos.nombre.trim() }, r.estado);
      }
    } catch (e) { avisar(error, mensajeError(e)); }
    finally { ocupado(form, false); }
  });

  // Respuesta previa (mismo enlace personal o mismo celular)
  (async () => {
    const id = invitacion?.codigo || localStorage.getItem(CLAVE_LOCAL);
    if (invitacion && !form.nombre.value) form.nombre.value = invitacion.integrantes?.[0] || invitacion.nombre;
    if (!id) return;
    try {
      const r = await leerRespuesta(id);
      if (r.permitido && r.existe) {
        llenar(r.datos);
        avisar($('[data-rsvp-previa]', form), 'Ya tenemos tu respuesta. Si necesitas cambiar algo, modifícala y vuelve a confirmar.');
      }
    } catch (e) { console.warn(e); }
  })();
}

/* ---------- Formularios simples (canción y mensaje) ---------- */
function formularioSimple(id, guardar, textoOk, despues) {
  const form = document.getElementById(id);
  const error = $('[data-error]', form), ok = $('[data-ok]', form);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    avisar(error, ''); avisar(ok, '');
    if (!validarRequeridos(form)) { avisar(error, 'Por favor completa los campos marcados.'); return; }
    const datos = Object.fromEntries(new FormData(form));
    ocupado(form, true, 'Enviando…');
    try {
      await guardar(datos);
      const nombre = form.nombre.value;
      form.reset(); form.nombre.value = nombre;
      form.querySelectorAll('[data-contador]').forEach((t) => t.dispatchEvent(new Event('input')));
      avisar(ok, textoOk);
      despues?.();
    } catch (e) { avisar(error, mensajeError(e)); }
    finally { ocupado(form, false); }
  });
}

async function pintarLibro() {
  const libro = $('[data-libro]');
  try {
    const msjs = await leerMensajesAprobados();
    libro.textContent = '';
    if (!msjs.length) { libro.hidden = true; return; }
    const MOSTRAR = 6;
    msjs.forEach((m, i) => {
      const art = document.createElement('article'); art.className = 'hoja'; if (i >= MOSTRAR) art.hidden = true;
      const p = document.createElement('p'); p.className = 'hoja__texto'; p.textContent = m.mensaje;
      const f = document.createElement('p'); f.className = 'hoja__firma'; f.textContent = `— ${m.nombre}`;
      art.append(p, f); libro.append(art);
    });
    if (msjs.length > MOSTRAR) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--linea btn--mediano libro__mas';
      b.textContent = `Ver los ${msjs.length} mensajes`;
      b.addEventListener('click', () => { libro.querySelectorAll('.hoja[hidden]').forEach((h) => { h.hidden = false; }); b.remove(); });
      libro.append(b);
    }
    libro.hidden = false;
  } catch (e) { console.warn('No se pudieron leer los mensajes', e); libro.hidden = true; }
}

export async function iniciarFormularios() {
  invitacion = await cargarInvitacionPersonal();
  iniciarRSVP();
  formularioSimple('form-cancion', guardarCancion, '¡Gracias! Tu canción fue enviada. Puedes sugerir otra si quieres.');
  formularioSimple('form-mensaje', guardarMensaje, '¡Gracias! Tu mensaje fue enviado y aparecerá aquí cuando la familia lo revise.');
  document.querySelectorAll('[data-contador]').forEach((t) => {
    const out = t.parentElement.querySelector('[data-contador-txt]');
    t.addEventListener('input', () => { out.textContent = `${t.value.length} / ${t.maxLength}`; });
  });
  pintarLibro();
}
