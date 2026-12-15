// Capa de datos: conexión a Firebase (Firestore + Authentication).
import {
  initializeApp, getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator,
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, addDoc, collection,
  getDocs, query, where, serverTimestamp
} from '../vendor/firebase.js';

const app = initializeApp(window.FIREBASE_CONFIG);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Solo para pruebas locales: ?emulador=1 en localhost usa los emuladores de Firebase.
const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if (enLocal && new URLSearchParams(location.search).has('emulador')) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

/** Sesión anónima e invisible para el invitado (necesaria para escribir). */
let sesionLista = null;
export function asegurarSesion() {
  if (!sesionLista) {
    sesionLista = new Promise((resolve, reject) => {
      const stop = onAuthStateChanged(auth, async (u) => {
        stop();
        try { resolve(u || (await signInAnonymously(auth)).user); } catch (e) { sesionLista = null; reject(e); }
      });
    });
  }
  return sesionLista;
}

/** "Ana María  Pérez" → "ana-maria-perez" (para detectar duplicados por nombre). */
export function normalizarNombre(nombre) {
  return nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
}
const limpio = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/* ---------- Invitación personal (?i=CODIGO) ---------- */
export const CODIGO_VALIDO = /^[A-Z2-9]{8}$/;
export async function leerInvitacion(codigo) {
  await asegurarSesion();
  const s = await getDoc(doc(db, 'invitados', codigo));
  return s.exists() ? { codigo, ...s.data() } : null;
}

/* ---------- Confirmación de asistencia ---------- */
export async function leerRespuesta(id) {
  await asegurarSesion();
  try {
    const s = await getDoc(doc(db, 'rsvp', id));
    return { permitido: true, existe: s.exists(), datos: s.exists() ? s.data() : null };
  } catch (e) {
    if (e.code === 'permission-denied') return { permitido: false, existe: true, datos: null };
    throw e;
  }
}

/**
 * Guarda la confirmación. Devuelve { estado: 'creada' | 'actualizada' | 'duplicada' }.
 * 'duplicada' = ya existe una respuesta con ese nombre registrada desde otro celular.
 */
export async function guardarRSVP({ codigo, nombre, asiste, personas, acompanantes, observaciones }) {
  const usuario = await asegurarSesion();
  nombre = limpio(nombre);
  const id = codigo || `n-${normalizarNombre(nombre)}`;
  if (!codigo && id.length < 4) throw new Error('nombre-invalido');
  const previa = await leerRespuesta(id);
  if (!previa.permitido) return { estado: 'duplicada' };

  const datos = {
    nombre,
    asiste: !!asiste,
    personas: asiste ? Number(personas) : 0,
    acompanantes: asiste ? acompanantes.map(limpio).filter(Boolean).slice(0, 29) : [],
    observaciones: limpio(observaciones).slice(0, 500),
    codigo: codigo || null,
    uid: usuario.uid,
    creado: previa.existe ? previa.datos.creado : serverTimestamp(),
    actualizado: serverTimestamp()
  };
  try {
    await setDoc(doc(db, 'rsvp', id), datos);
  } catch (e) {
    if (e.code === 'permission-denied' && !codigo) return { estado: 'duplicada' };
    throw e;
  }
  return { estado: previa.existe ? 'actualizada' : 'creada', id };
}

/* ---------- Canciones y mensajes ---------- */
export async function guardarCancion({ nombre, cancion, artista, dedicatoria }) {
  const u = await asegurarSesion();
  await addDoc(collection(db, 'canciones'), {
    nombre: limpio(nombre), cancion: limpio(cancion), artista: limpio(artista),
    dedicatoria: String(dedicatoria ?? '').trim().slice(0, 600), uid: u.uid, creado: serverTimestamp()
  });
}

export async function guardarMensaje({ nombre, mensaje }) {
  const u = await asegurarSesion();
  await addDoc(collection(db, 'mensajes'), {
    nombre: limpio(nombre), mensaje: String(mensaje ?? '').trim().slice(0, 600),
    aprobado: false, uid: u.uid, creado: serverTimestamp()
  });
}

export async function leerMensajesAprobados() {
  await asegurarSesion();
  const s = await getDocs(query(collection(db, 'mensajes'), where('aprobado', '==', true)));
  return s.docs.map((d) => d.data()).sort((a, b) => (b.creado?.seconds ?? 0) - (a.creado?.seconds ?? 0));
}
