// Panel privado de la familia.
import { auth, db, normalizarNombre } from './datos.js';
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail,
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp
} from '../vendor/firebase.js';
import { crearXLSX, crearCSV, descargar } from './xlsx.js';

const CFG = window.INVITACION;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let D = { rsvp: [], invitados: [], canciones: [], mensajes: [] };
let filtro = 'todos';

/* ===================== utilidades ===================== */
function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) if (h !== null && h !== undefined && h !== false) e.append(h instanceof Node ? h : document.createTextNode(String(h)));
  return e;
}
const fecha = (ts) => (ts?.toDate ? ts.toDate().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : '');
// Para exportar: AAAA-MM-DD HH:MM (hora local), ordenable en Excel
const fechaISO = (ts) => { if (!ts?.toDate) return ''; const d = ts.toDate(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const coincide = (texto, q) => !q || normalizarNombre(texto).includes(normalizarNombre(q));
function toast(msg) { const t = $('[data-toast]'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }
function errorPanel(e) {
  console.error(e);
  const box = $('[data-panel-error]');
  box.textContent = e?.code === 'permission-denied'
    ? 'Tu usuario no tiene permiso para esta acción. Verifica que esté registrado como administrador.'
    : 'No se pudo completar la acción. Revisa tu conexión e inténtalo de nuevo.';
  box.hidden = false;
}
function codigoNuevo() {
  const usados = new Set(D.invitados.map((i) => i.id));
  let c;
  do { const r = crypto.getRandomValues(new Uint32Array(8)); c = [...r].map((n) => ALFABETO[n % ALFABETO.length]).join(''); } while (usados.has(c));
  return c;
}
function baseInvitacion() {
  if (CFG.urlInvitacion) return CFG.urlInvitacion.replace(/[?#].*$/, '');
  return new URL('./', location.href).href;
}
const enlacePersonal = (codigo) => `${baseInvitacion()}?i=${codigo}`;
function telefonoWA(t) {
  const d = String(t || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 10 && d.startsWith('3') ? `57${d}` : d;
}

/* ===================== ingreso ===================== */
const ingreso = $('#ingreso'), app = $('#app');
$$('[data-cfg]').forEach((e) => { if (CFG[e.dataset.cfg]) e.textContent = CFG[e.dataset.cfg]; });

$('#form-ingreso').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target, err = $('[data-error]', f);
  err.hidden = true;
  const b = $('button[type=submit]', f); b.disabled = true;
  try { await signInWithEmailAndPassword(auth, f.correo.value.trim(), f.clave.value); }
  catch (e) {
    err.textContent = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(e.code)
      ? 'Correo o contraseña incorrectos.' : e.code === 'auth/too-many-requests' ? 'Demasiados intentos. Espera unos minutos.' : 'No se pudo ingresar. Revisa tu conexión.';
    err.hidden = false;
  } finally { b.disabled = false; }
});
$('[data-olvide]').addEventListener('click', async () => {
  const f = $('#form-ingreso'), ok = $('[data-ok]', f), err = $('[data-error]', f);
  ok.hidden = err.hidden = true;
  if (!f.correo.value.trim()) { err.textContent = 'Escribe tu correo y vuelve a tocar «Olvidé mi contraseña».'; err.hidden = false; return; }
  try { await sendPasswordResetEmail(auth, f.correo.value.trim()); ok.textContent = 'Si el correo está registrado, te llegará un enlace para cambiar la contraseña.'; ok.hidden = false; }
  catch { err.textContent = 'No se pudo enviar el correo de recuperación.'; err.hidden = false; }
});
$('[data-salir]').addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, async (u) => {
  if (!u || u.isAnonymous) { app.hidden = true; ingreso.hidden = false; return; }
  try {
    const a = await getDoc(doc(db, 'admins', u.uid));
    if (!a.exists()) throw Object.assign(new Error('no-admin'), { code: 'no-admin' });
  } catch (e) {
    const err = $('#form-ingreso [data-error]');
    err.textContent = `Este usuario no está autorizado como administrador. Pide que registren este identificador en la colección «admins»: ${u.uid}`;
    err.hidden = false; ingreso.hidden = false; app.hidden = true;
    return;
  }
  ingreso.hidden = true; app.hidden = false;
  cargar();
});

/* ===================== datos ===================== */
async function cargar() {
  $('[data-panel-error]').hidden = true;
  try {
    const [r, i, c, m] = await Promise.all(['rsvp', 'invitados', 'canciones', 'mensajes'].map((n) => getDocs(collection(db, n))));
    const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
    D = { rsvp: lista(r), invitados: lista(i), canciones: lista(c), mensajes: lista(m) };
    const porFecha = (a, b) => (b.creado?.seconds ?? 0) - (a.creado?.seconds ?? 0);
    D.rsvp.sort(porFecha); D.canciones.sort(porFecha); D.mensajes.sort(porFecha);
    D.invitados.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    pintarTodo();
  } catch (e) { errorPanel(e); }
}
$('[data-recargar]').addEventListener('click', async () => { await cargar(); toast('Datos actualizados'); });

/* ===================== cálculos ===================== */
function calcular() {
  const si = D.rsvp.filter((r) => r.asiste);
  const no = D.rsvp.filter((r) => !r.asiste);
  const asistentes = si.reduce((a, r) => a + (r.personas || 0), 0);
  const acomp = si.reduce((a, r) => a + Math.max(0, (r.personas || 0) - 1), 0);
  const respondidos = new Set(D.rsvp.map((r) => r.id));
  const pendientes = D.invitados.filter((i) => !respondidos.has(i.id));
  const cupos = D.invitados.reduce((a, i) => a + (i.cupos || 0), 0);
  const cuposPend = pendientes.reduce((a, i) => a + (i.cupos || 0), 0);
  return { si, no, asistentes, acomp, pendientes, cupos, cuposPend };
}

function controles(k) {
  const out = [];
  const invPorId = new Map(D.invitados.map((i) => [i.id, i]));
  // 1. Cuadre de totales
  const sumaDetalle = k.si.length + k.acomp;
  out.push(sumaDetalle === k.asistentes
    ? { ok: true, t: `Cuadre: ${k.si.length} invitados principales + ${k.acomp} acompañantes = ${k.asistentes} asistentes.` }
    : { ok: false, t: `Descuadre: principales + acompañantes (${sumaDetalle}) ≠ total (${k.asistentes}).` });
  // 2. Personas por encima de cupos
  const exceso = k.si.filter((r) => r.codigo && invPorId.get(r.codigo) && r.personas > invPorId.get(r.codigo).cupos);
  out.push(exceso.length ? { ok: false, t: `${exceso.length} confirmación(es) superan los cupos asignados: ${exceso.map((r) => r.nombre).join(', ')}.` } : { ok: true, t: 'Ninguna confirmación supera los cupos asignados.' });
  // 3. Nombres de acompañantes incompletos
  const incompletos = k.si.filter((r) => (r.acompanantes || []).filter(Boolean).length !== Math.max(0, r.personas - 1));
  out.push(incompletos.length ? { ok: false, t: `${incompletos.length} confirmación(es) con nombres de acompañantes incompletos: ${incompletos.map((r) => r.nombre).join(', ')}.` } : { ok: true, t: 'Todos los acompañantes tienen nombre.' });
  // 4. Confirmaciones de códigos que ya no están en la lista
  const huerfanas = D.rsvp.filter((r) => r.codigo && !invPorId.has(r.codigo));
  if (huerfanas.length) out.push({ ok: false, t: `${huerfanas.length} confirmación(es) de invitaciones que ya no están en la lista: ${huerfanas.map((r) => r.nombre).join(', ')}.` });
  // 5. Posibles duplicados (no se elimina nada automáticamente)
  const dups = posiblesDuplicados();
  out.push(dups.length ? { ok: false, t: `Posibles duplicados para revisar: ${dups.map((p) => `«${p[0]}» y «${p[1]}»`).join('; ')}.` } : { ok: true, t: 'No se detectaron nombres duplicados o muy parecidos.' });
  return out;
}

function tokens(n) { return new Set(normalizarNombre(n).split('-').filter((t) => t.length > 1)); }
function parecidos(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return false;
  const comunes = [...A].filter((t) => B.has(t)).length;
  const menor = Math.min(A.size, B.size);
  return comunes >= 2 && comunes === menor;   // todas las palabras del nombre corto están en el largo
}
function posiblesDuplicados() {
  const pares = [];
  // Entre confirmaciones
  for (let i = 0; i < D.rsvp.length; i++) for (let j = i + 1; j < D.rsvp.length; j++) {
    if (parecidos(D.rsvp[i].nombre, D.rsvp[j].nombre)) pares.push([D.rsvp[i].nombre, D.rsvp[j].nombre]);
  }
  // Confirmación por enlace general de alguien que tiene invitación personal
  for (const r of D.rsvp.filter((x) => !x.codigo)) for (const inv of D.invitados) {
    const nombres = [inv.nombre, ...(inv.integrantes || [])];
    const hit = nombres.find((n) => parecidos(r.nombre, n));
    if (hit) pares.push([r.nombre, `${hit} (invitación ${inv.id})`]);
  }
  return pares;
}

/* ===================== pintar ===================== */
function pintarTodo() { pintarResumen(); pintarConfirmaciones(); pintarInvitados(); pintarCanciones(); pintarMensajes(); }

function pintarResumen() {
  const k = calcular();
  const set = (c, v) => { $(`[data-k="${c}"]`).textContent = v; };
  set('asistentes', k.asistentes);
  set('asistentes-det', `${k.si.length} confirmaciones + ${k.acomp} acompañantes`);
  set('si', k.si.length); set('acomp', k.acomp); set('no', k.no.length);
  set('pend', D.invitados.length ? `${k.pendientes.length}` : '—');
  set('cupos', k.cupos); set('canciones', D.canciones.length);
  set('mensajes', D.mensajes.filter((m) => !m.aprobado).length);
  const ul = $('[data-controles]'); ul.textContent = '';
  controles(k).forEach((c) => ul.append(el('li', { class: c.ok ? 'ok' : 'alerta' }, c.t)));
  if (!D.invitados.length) ul.append(el('li', { class: 'alerta' }, 'Aún no hay lista de invitados: sin ella no es posible saber quién está pendiente.'));
}

function tabla(nombre, encabezados, filas, pie) {
  const t = $(`[data-tabla="${nombre}"]`); t.textContent = '';
  t.append(el('thead', {}, el('tr', {}, encabezados.map((h) => el('th', { scope: 'col' }, h)))));
  const tb = el('tbody');
  if (!filas.length) tb.append(el('tr', {}, el('td', { class: 'vacio', colspan: encabezados.length }, 'No hay registros.')));
  filas.forEach((f) => tb.append(el('tr', {}, f.map((c) => (c instanceof Node && c.tagName === 'TD' ? c : el('td', {}, c))))));
  t.append(tb);
  if (pie) t.append(el('tfoot', {}, el('tr', {}, pie.map((c) => (c instanceof Node ? c : el('td', {}, c))))));
}
const tdNum = (v) => el('td', { class: 'num' }, v);
const tdLargo = (v) => el('td', {}, el('div', { class: 'texto-largo' }, v || ''));
const etiqueta = (tipo, txt) => el('span', { class: `etiqueta etiqueta--${tipo}` }, txt);
const boton = (txt, fn, peligro) => el('button', { type: 'button', class: `accion${peligro ? ' accion--peligro' : ''}`, onclick: fn }, txt);

/* ---------- Confirmaciones ---------- */
function filasConfirmaciones() {
  const q = $('[data-buscar="confirmaciones"]').value;
  const k = calcular();
  if (filtro === 'pendientes') {
    return { pendientes: true, filas: k.pendientes.filter((i) => coincide([i.nombre, ...(i.integrantes || [])].join(' '), q)) };
  }
  let f = D.rsvp;
  if (filtro === 'si') f = f.filter((r) => r.asiste);
  if (filtro === 'no') f = f.filter((r) => !r.asiste);
  return { filas: f.filter((r) => coincide([r.nombre, ...(r.acompanantes || [])].join(' '), q)) };
}
function pintarConfirmaciones() {
  const { pendientes, filas } = filasConfirmaciones();
  const inv = new Map(D.invitados.map((i) => [i.id, i]));
  if (pendientes) {
    tabla('confirmaciones', ['Invitación', 'Integrantes', 'Cupos', 'Teléfono', 'Acciones'],
      filas.map((i) => [i.nombre, (i.integrantes || []).join(', '), tdNum(i.cupos), i.telefono || '', el('td', {}, el('div', { class: 'acciones' }, boton('Copiar enlace', () => copiar(enlacePersonal(i.id))), i.telefono ? boton('WhatsApp', () => abrirWA(i)) : null))]),
      ['Total pendientes', '', tdNum(filas.reduce((a, i) => a + i.cupos, 0)), '', '']);
    return;
  }
  tabla('confirmaciones', ['Nombre', 'Respuesta', 'Personas', 'Acompañantes', 'Observaciones', 'Origen', 'Actualizado', 'Acciones'],
    filas.map((r) => {
      const cupo = r.codigo && inv.get(r.codigo)?.cupos;
      return [
        r.nombre,
        el('td', {}, r.asiste ? etiqueta('si', 'Asiste') : etiqueta('no', 'No asiste'), cupo && r.personas > cupo ? [' ', etiqueta('alerta', 'Supera cupos')] : null),
        tdNum(r.personas),
        tdLargo((r.acompanantes || []).join('\n')),
        tdLargo(r.observaciones),
        r.codigo ? `Enlace personal (${inv.get(r.codigo)?.nombre || r.codigo})` : 'Enlace general',
        fecha(r.actualizado || r.creado),
        el('td', {}, el('div', { class: 'acciones' }, boton('Editar', () => editarRSVP(r)), boton('Eliminar', () => eliminar('rsvp', r.id, `la confirmación de ${r.nombre}`), true)))
      ];
    }),
    ['Total', `${filas.filter((r) => r.asiste).length} asisten`, tdNum(filas.filter((r) => r.asiste).reduce((a, r) => a + r.personas, 0)), '', '', '', '', '']);
}
$$('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
  filtro = b.dataset.filtro;
  $$('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  pintarConfirmaciones();
}));

/* ---------- Invitados ---------- */
function pintarInvitados() {
  const q = $('[data-buscar="invitados"]').value;
  const resp = new Map(D.rsvp.map((r) => [r.id, r]));
  const filas = D.invitados.filter((i) => coincide([i.nombre, ...(i.integrantes || [])].join(' '), q));
  tabla('invitados', ['Invitación', 'Integrantes', 'Cupos', 'Estado', 'Código', 'Teléfono', 'Acciones'],
    filas.map((i) => {
      const r = resp.get(i.id);
      return [
        i.nombre, tdLargo((i.integrantes || []).join('\n')), tdNum(i.cupos),
        el('td', {}, !r ? etiqueta('pend', 'Pendiente') : r.asiste ? etiqueta('si', `Asisten ${r.personas}`) : etiqueta('no', 'No asisten')),
        i.id, i.telefono || '',
        el('td', {}, el('div', { class: 'acciones' },
          boton('Copiar enlace', () => copiar(enlacePersonal(i.id))),
          boton('WhatsApp', () => abrirWA(i)),
          boton('Editar', () => editarInvitado(i)),
          boton('Eliminar', () => eliminar('invitados', i.id, `la invitación de ${i.nombre}`), true)))
      ];
    }),
    ['Total', `${filas.length} invitaciones`, tdNum(filas.reduce((a, i) => a + i.cupos, 0)), '', '', '', '']);
}
async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); toast('Enlace copiado'); }
  catch { prompt('Copia el enlace:', txt); }
}
function abrirWA(i) {
  const msg = `${CFG.mensajeWhatsApp}\n${enlacePersonal(i.id)}`;
  const tel = telefonoWA(i.telefono);
  window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
}
$('[data-nuevo-invitado]').addEventListener('click', () => editarInvitado(null));

/* ---------- Canciones y mensajes ---------- */
function pintarCanciones() {
  const q = $('[data-buscar="canciones"]').value;
  const filas = D.canciones.filter((c) => coincide(`${c.nombre} ${c.cancion} ${c.artista}`, q));
  tabla('canciones', ['Canción', 'Artista', 'Sugerida por', 'Dedicatoria', 'Fecha', 'Acciones'],
    filas.map((c) => [c.cancion, c.artista, c.nombre, tdLargo(c.dedicatoria), fecha(c.creado),
      el('td', {}, boton('Eliminar', () => eliminar('canciones', c.id, `la canción «${c.cancion}»`), true))]));
}
function pintarMensajes() {
  const q = $('[data-buscar="mensajes"]').value;
  const filas = D.mensajes.filter((m) => coincide(`${m.nombre} ${m.mensaje}`, q));
  tabla('mensajes', ['Mensaje', 'De', 'Estado', 'Fecha', 'Acciones'],
    filas.map((m) => [tdLargo(m.mensaje), m.nombre, el('td', {}, m.aprobado ? etiqueta('si', 'Publicado') : etiqueta('pend', 'Por aprobar')), fecha(m.creado),
      el('td', {}, el('div', { class: 'acciones' },
        boton(m.aprobado ? 'Ocultar' : 'Aprobar', () => aprobar(m)),
        boton('Eliminar', () => eliminar('mensajes', m.id, `el mensaje de ${m.nombre}`), true)))]));
}
async function aprobar(m) {
  try { await updateDoc(doc(db, 'mensajes', m.id), { aprobado: !m.aprobado }); m.aprobado = !m.aprobado; pintarMensajes(); pintarResumen(); toast(m.aprobado ? 'Mensaje publicado en la invitación' : 'Mensaje ocultado'); }
  catch (e) { errorPanel(e); }
}

$$('[data-buscar]').forEach((i) => i.addEventListener('input', () => ({ confirmaciones: pintarConfirmaciones, invitados: pintarInvitados, canciones: pintarCanciones, mensajes: pintarMensajes })[i.dataset.buscar]()));

/* ===================== pestañas ===================== */
$$('[data-tab]').forEach((t) => t.addEventListener('click', () => {
  $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
  $$('[data-vista]').forEach((v) => { v.hidden = v.dataset.vista !== t.dataset.tab; });
}));

/* ===================== editor genérico ===================== */
const editor = $('#editor');
function abrirEditor(titulo, campos, alGuardar, textoGuardar = 'Guardar') {
  $('#editor-titulo').textContent = titulo;
  const caja = $('[data-editor-campos]'); caja.textContent = '';
  const err = $('[data-error]', editor); err.hidden = true;
  campos.forEach((c) => {
    if (c.tipo === 'texto-info') { caja.append(el('p', { class: 'gracias__texto' }, c.valor)); return; }
    let input;
    if (c.tipo === 'textarea') input = el('textarea', { name: c.nombre, rows: c.filas || 3, maxlength: c.max });
    else if (c.tipo === 'select') { input = el('select', { name: c.nombre }); c.opciones.forEach(([v, t]) => input.add(new Option(t, v))); }
    else input = el('input', { name: c.nombre, type: c.tipo || 'text', maxlength: c.max, min: c.min, max: c.maxNum, required: c.requerido });
    input.value = c.valor ?? '';
    caja.append(el('label', { class: 'campo' }, el('span', { class: 'campo__lbl' }, c.etiqueta), input));
  });
  const g = $('[data-guardar]', editor); g.textContent = textoGuardar;
  g.classList.toggle('accion--peligro', textoGuardar === 'Eliminar');
  editor.onsubmit = async (ev) => {
    ev.preventDefault();
    const valores = Object.fromEntries(new FormData(ev.target));
    g.disabled = true;
    try { const msg = await alGuardar(valores); if (msg) { err.textContent = msg; err.hidden = false; return; } editor.close(); }
    catch (e) { console.error(e); err.textContent = e.code === 'permission-denied' ? 'Los datos no cumplen las validaciones o no tienes permiso.' : 'No se pudo guardar. Inténtalo de nuevo.'; err.hidden = false; }
    finally { g.disabled = false; }
  };
  editor.showModal();
}
$('[data-cancelar]').addEventListener('click', () => editor.close());

function editarRSVP(r) {
  abrirEditor(`Editar confirmación`, [
    { nombre: 'nombre', etiqueta: 'Nombre', valor: r.nombre, max: 80, requerido: true },
    { nombre: 'asiste', etiqueta: 'Respuesta', tipo: 'select', opciones: [['si', 'Asiste'], ['no', 'No asiste']], valor: r.asiste ? 'si' : 'no' },
    { nombre: 'personas', etiqueta: 'Total de personas (0 si no asiste)', tipo: 'number', min: 0, maxNum: 30, valor: r.personas },
    { nombre: 'acompanantes', etiqueta: 'Acompañantes (uno por línea)', tipo: 'textarea', valor: (r.acompanantes || []).join('\n') },
    { nombre: 'observaciones', etiqueta: 'Observaciones', tipo: 'textarea', max: 500, valor: r.observaciones }
  ], async (v) => {
    const asiste = v.asiste === 'si';
    const personas = asiste ? parseInt(v.personas, 10) : 0;
    const acompanantes = asiste ? v.acompanantes.split('\n').map((s) => s.trim()).filter(Boolean) : [];
    if (!v.nombre.trim()) return 'El nombre es obligatorio.';
    if (asiste && !(personas >= 1)) return 'Si asiste, el total de personas debe ser al menos 1.';
    if (acompanantes.length > Math.max(0, personas - 1)) return `Hay ${acompanantes.length} acompañantes para ${personas} personas en total.`;
    const cambios = { nombre: v.nombre.trim(), asiste, personas, acompanantes, observaciones: v.observaciones.trim(), actualizado: serverTimestamp() };
    await updateDoc(doc(db, 'rsvp', r.id), cambios);
    Object.assign(r, cambios, { actualizado: { toDate: () => new Date(), seconds: Date.now() / 1000 } });
    pintarTodo(); toast('Confirmación actualizada');
  });
}

function editarInvitado(i) {
  abrirEditor(i ? 'Editar invitación' : 'Nueva invitación', [
    { nombre: 'nombre', etiqueta: 'Nombre de la invitación (ej. Familia Pérez Gómez)', valor: i?.nombre, max: 120, requerido: true },
    { nombre: 'integrantes', etiqueta: 'Integrantes (uno por línea)', tipo: 'textarea', valor: (i?.integrantes || []).join('\n') },
    { nombre: 'cupos', etiqueta: 'Cupos', tipo: 'number', min: 1, maxNum: 30, valor: i?.cupos ?? 1 },
    { nombre: 'telefono', etiqueta: 'Celular (opcional, para enviar por WhatsApp)', tipo: 'tel', max: 20, valor: i?.telefono }
  ], async (v) => {
    const integrantes = v.integrantes.split('\n').map((s) => s.trim()).filter(Boolean);
    const cupos = parseInt(v.cupos, 10);
    if (!v.nombre.trim()) return 'El nombre es obligatorio.';
    if (!(cupos >= 1 && cupos <= 30)) return 'Los cupos deben estar entre 1 y 30.';
    if (integrantes.length > cupos) return `Hay ${integrantes.length} integrantes para ${cupos} cupos.`;
    const id = i?.id || codigoNuevo();
    const datos = { nombre: v.nombre.trim(), integrantes, cupos, telefono: v.telefono.trim(), actualizado: serverTimestamp(), creado: i?.creado || serverTimestamp() };
    await setDoc(doc(db, 'invitados', id), datos);
    if (i) Object.assign(i, datos); else D.invitados.push({ id, ...datos });
    D.invitados.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    pintarTodo(); toast(i ? 'Invitación actualizada' : `Invitación creada. Código ${id}`);
  });
}

function eliminar(coleccion, id, descripcion) {
  abrirEditor('¿Eliminar registro?', [{ tipo: 'texto-info', valor: `Vas a eliminar ${descripcion}. Esta acción no se puede deshacer. Te sugerimos exportar a Excel antes, como respaldo.` }],
    async () => {
      await deleteDoc(doc(db, coleccion, id));
      D[coleccion] = D[coleccion].filter((x) => x.id !== id);
      pintarTodo(); toast('Registro eliminado');
    }, 'Eliminar');
}

/* ===================== importar lista de invitados ===================== */
function leerCSV(texto) {
  const sep = (texto.split('\n')[0].match(/;/g) || []).length >= (texto.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const filas = []; let fila = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (comillas) { if (ch === '"' && texto[i + 1] === '"') { campo += '"'; i++; } else if (ch === '"') comillas = false; else campo += ch; }
    else if (ch === '"') comillas = true;
    else if (ch === sep) { fila.push(campo); campo = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else campo += ch;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((c) => c.trim()));
}
$('[data-importar]').addEventListener('change', async (ev) => {
  const archivo = ev.target.files[0]; ev.target.value = '';
  if (!archivo) return;
  const filas = leerCSV((await archivo.text()).replace(/^﻿/, ''));
  const cab = filas.shift().map((c) => normalizarNombre(c));
  const col = (n) => cab.indexOf(n);
  if (col('nombre') < 0 || col('cupos') < 0) { errorPanel({}); $('[data-panel-error]').textContent = 'El archivo debe tener al menos las columnas «nombre» y «cupos».'; return; }
  const validas = [], errores = [];
  const existentes = new Set(D.invitados.map((i) => normalizarNombre(i.nombre)));
  filas.forEach((f, n) => {
    const nombre = (f[col('nombre')] || '').trim(), cupos = parseInt(f[col('cupos')], 10);
    const integrantes = col('integrantes') >= 0 ? (f[col('integrantes')] || '').split(',').map((s) => s.trim()).filter(Boolean) : [];
    const telefono = col('telefono') >= 0 ? (f[col('telefono')] || '').trim() : '';
    if (!nombre || !(cupos >= 1 && cupos <= 30) || integrantes.length > cupos) errores.push(`fila ${n + 2}`);
    else if (existentes.has(normalizarNombre(nombre))) errores.push(`fila ${n + 2} (ya existe «${nombre}»)`);
    else { existentes.add(normalizarNombre(nombre)); validas.push({ nombre, cupos, integrantes, telefono }); }
  });
  abrirEditor('Importar invitados', [{ tipo: 'texto-info', valor: `Se crearán ${validas.length} invitaciones (${validas.reduce((a, v) => a + v.cupos, 0)} cupos).${errores.length ? ` No se importarán: ${errores.join(', ')}.` : ''}` }],
    async () => {
      for (const v of validas) {
        const id = codigoNuevo();
        const datos = { ...v, creado: serverTimestamp(), actualizado: serverTimestamp() };
        await setDoc(doc(db, 'invitados', id), datos);
        D.invitados.push({ id, ...datos });
      }
      D.invitados.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      pintarTodo(); toast(`${validas.length} invitaciones importadas`);
    }, 'Importar');
});

/* ===================== exportar ===================== */
function hojas() {
  const k = calcular();
  const inv = new Map(D.invitados.map((i) => [i.id, i]));
  const resp = new Map(D.rsvp.map((r) => [r.id, r]));
  const f = fechaISO;
  return {
    resumen: { nombre: 'Resumen', encabezados: ['Concepto', 'Valor'], filas: [
      ['Total de asistentes confirmados', k.asistentes], ['Confirmaciones «sí asistiré»', k.si.length], ['Acompañantes', k.acomp],
      ['No asistirán', k.no.length], ['Invitaciones pendientes', k.pendientes.length], ['Cupos pendientes', k.cuposPend],
      ['Cupos asignados en la lista', k.cupos], ['Canciones sugeridas', D.canciones.length], ['Mensajes', D.mensajes.length],
      ['Fecha de exportación', new Date().toLocaleString('es-CO')]
    ] },
    confirmaciones: { nombre: 'Confirmaciones', encabezados: ['Nombre', 'Asiste', 'Personas', 'Acompañantes', 'Observaciones', 'Origen', 'Código', 'Invitación', 'Cupos asignados', 'Creado', 'Actualizado'],
      filas: D.rsvp.map((r) => [r.nombre, r.asiste ? 'Sí' : 'No', r.personas, (r.acompanantes || []).join(', '), r.observaciones, r.codigo ? 'Enlace personal' : 'Enlace general', r.codigo || '', inv.get(r.codigo)?.nombre || '', inv.get(r.codigo)?.cupos ?? '', f(r.creado), f(r.actualizado)]) },
    pendientes: { nombre: 'Pendientes', encabezados: ['Invitación', 'Integrantes', 'Cupos', 'Teléfono', 'Enlace personal'],
      filas: k.pendientes.map((i) => [i.nombre, (i.integrantes || []).join(', '), i.cupos, i.telefono || '', enlacePersonal(i.id)]) },
    invitados: { nombre: 'Invitados', encabezados: ['Invitación', 'Integrantes', 'Cupos', 'Estado', 'Personas confirmadas', 'Código', 'Teléfono', 'Enlace personal'],
      filas: D.invitados.map((i) => { const r = resp.get(i.id); return [i.nombre, (i.integrantes || []).join(', '), i.cupos, !r ? 'Pendiente' : r.asiste ? 'Asiste' : 'No asiste', r ? r.personas : '', i.id, i.telefono || '', enlacePersonal(i.id)]; }) },
    canciones: { nombre: 'Canciones', encabezados: ['Canción', 'Artista', 'Sugerida por', 'Dedicatoria', 'Fecha'],
      filas: D.canciones.map((c) => [c.cancion, c.artista, c.nombre, c.dedicatoria, f(c.creado)]) },
    mensajes: { nombre: 'Mensajes', encabezados: ['Mensaje', 'De', 'Estado', 'Fecha'],
      filas: D.mensajes.map((m) => [m.mensaje, m.nombre, m.aprobado ? 'Publicado' : 'Por aprobar', f(m.creado)]) }
  };
}
const sello = () => new Date().toISOString().slice(0, 10);
$('[data-excel]').addEventListener('click', () => {
  const h = hojas();
  descargar(crearXLSX([h.resumen, h.confirmaciones, h.pendientes, h.invitados, h.canciones, h.mensajes]), `XV-${CFG.nombre}-invitados-${sello()}.xlsx`);
});
$$('[data-csv]').forEach((b) => b.addEventListener('click', () => {
  const h = hojas()[b.dataset.csv === 'confirmaciones' && filtro === 'pendientes' ? 'pendientes' : b.dataset.csv];
  descargar(crearCSV(h), `XV-${CFG.nombre}-${h.nombre.toLowerCase()}-${sello()}.csv`);
}));
