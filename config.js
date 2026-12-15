/* =====================================================================
   CONFIGURACIÓN CENTRAL DE LA INVITACIÓN · XV AÑOS DE SALOMÉ
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que hay que editar para actualizar los datos.
   Reglas:
   - Escriba los textos entre comillas "así".
   - Deje null (sin comillas) cuando un dato todavía no está confirmado:
     la invitación mostrará "Por confirmar" en lugar de inventar algo.
   - No borre las comas al final de cada línea.
   ===================================================================== */

window.INVITACION = {

  /* ---------- Quinceañera ---------- */
  nombre: "Salomé",
  celebracion: "Mis XV años",
  frasePortada:
    "Hay momentos que se convierten en recuerdos para toda la vida. Quiero compartir este momento tan especial contigo.",

  /* ---------- Fecha y hora del evento (hora de Colombia) ----------
     anio: número, por ejemplo 2027        (null = por confirmar)
     hora: "HH:MM" en formato 24 h, ej "19:30" (null = por confirmar) */
  evento: {
    dia: 15,
    mes: 1,            // 1 = enero
    anio: null,
    hora: null,
    duracionHoras: 6,  // se usa para el botón "Agendar"
    lugar: null,       // ej: "Salón de eventos ..."
    direccion: null,   // ej: "Calle 00 # 00-00, Ciudad"
    ciudad: null,
    mapaUrl: null      // opcional: enlace de Google Maps; si es null se busca la dirección
  },

  /* ---------- Fiesta: tarjetas informativas ---------- */
  vestuario: null,     // ej: "Formal. Te sugerimos evitar el color rosa, reservado para la quinceañera."
  notas: null,         // ej: "Llegada 30 minutos antes. Parqueadero disponible."
  lluviaDeSobres: {
    mostrar: true,
    texto: "El mejor regalo es tu compañía. Si deseas tener un detalle conmigo, habrá una caja para sobres el día de la celebración."
  },

  /* ---------- Redes ---------- */
  instagram: {
    usuario: null,     // sin @, ej: "salome.xv"
    url: null          // opcional: si es null se arma con el usuario
  },
  hashtag: "#Los15DeSalome",

  /* ---------- Compartir ---------- */
  urlInvitacion: null, // se completa al publicar, ej: "https://vivirojas413.github.io/xv-salome/"
  mensajeWhatsApp:
    "✨ Con mucha alegría te invito a celebrar mis XV años. Abre tu invitación aquí y confirma tu asistencia:",

  /* ---------- Música ambiental ----------
     null  = melodía de caja musical generada por la página (sin derechos de autor).
     "musica/archivo.mp3" = un archivo propio con licencia libre. */
  musicaArchivo: null,

  /* ---------- Galería (la completa la etapa 2) ---------- */
  fotos: []
};
