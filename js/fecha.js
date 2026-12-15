// Utilidades de fecha del evento. La hora se interpreta SIEMPRE en hora de
// Colombia (UTC−5, sin horario de verano), para que la cuenta regresiva sea
// igual desde cualquier país.

export const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const OFFSET_COLOMBIA = '-05:00';

export function estadoFecha(ev) {
  const anioOk = Number.isInteger(ev.anio);
  const horaOk = typeof ev.hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(ev.hora);
  return { anioOk, horaOk, completa: anioOk && horaOk };
}

/** Fecha/hora del inicio del evento como objeto Date, o null si falta algún dato. */
export function inicioEvento(ev) {
  const { completa } = estadoFecha(ev);
  if (!completa) return null;
  const mm = String(ev.mes).padStart(2, '0');
  const dd = String(ev.dia).padStart(2, '0');
  const d = new Date(`${ev.anio}-${mm}-${dd}T${ev.hora}:00${OFFSET_COLOMBIA}`);
  return isNaN(d) ? null : d;
}

/** "15 · ENERO · 2027" o "15 · ENERO" si el año no está confirmado. */
export function fechaCorta(ev) {
  const partes = [ev.dia, MESES[ev.mes - 1].toUpperCase()];
  if (Number.isInteger(ev.anio)) partes.push(ev.anio);
  return partes.join(' · ');
}

/** "Viernes 15 de enero de 2027" (día de la semana solo si hay año). */
export function fechaLarga(ev) {
  let txt = `${ev.dia} de ${MESES[ev.mes - 1]}`;
  if (Number.isInteger(ev.anio)) {
    const dSemana = new Date(Date.UTC(ev.anio, ev.mes - 1, ev.dia, 12)).getUTCDay();
    txt = `${DIAS[dSemana]} ${txt} de ${ev.anio}`;
    txt = txt[0].toUpperCase() + txt.slice(1);
  }
  return txt;
}

/** "7:30 p. m." a partir de "19:30". */
export function horaLegible(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const sufijo = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(m).padStart(2, '0')} ${sufijo}`;
}
