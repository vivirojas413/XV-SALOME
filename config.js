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
    dia: 16,
    mes: 1,            // 1 = enero
    anio: 2027,        // sábado 16 de enero de 2027
    hora: "20:00",     // 8:00 p. m.
    presentacion: "22:00", // hora de la presentación de la quinceañera (null = no mostrar)
    duracionHoras: 6,  // se usa para el botón "Agendar"
    lugar: "Salón Saraluz",
    direccion: "Calle 8 # 23-67, Alameda",
    ciudad: "Cali",
    mapaUrl: "https://maps.app.goo.gl/LYRCbyihZ3aH9oy4A"  // enlace de Google Maps enviado por la familia
  },

  /* ---------- Mensaje de la quinceañera (pergamino) · null = ocultar ---------- */
  mensajeQuinceanera:
    "Con la bendición de Dios y el amor de mi familia, dejo atrás mi infancia para dar paso a una nueva etapa llena de sueños e ilusiones, y comenzar un nuevo capítulo en esta hermosa historia.",

  /* ---------- Quiénes invitan ----------
     Cada grupo: rol (ej. "Mi madre") y lista de nombres. Dejar grupos: [] para ocultar la sección. */
  anfitriones: {
    titulo: "Con el amor de mi familia",
    grupos: [
      { rol: "Mi madre", nombres: ["Leidy Jhoana Barco Rojas"] },
      { rol: "Mis abuelos", nombres: ["Pedro Pablo Barco", "Ruby Stella Rojas"] }
    ],
    frase: "tienen el honor de invitarte a celebrar mis XV años"
  },

  /* ---------- Fiesta: tarjetas informativas ----------
     null  = la tarjeta se muestra con "Información por confirmar"
     false = la tarjeta no se muestra */
  vestuario: "Los colores lila y negro están reservados para la quinceañera. Te agradecemos no usarlos.",
  notas: false,        // false = tarjeta oculta
  lluviaDeSobres: {
    mostrar: true,
    texto: "El mejor regalo es tu compañía. Si deseas tener un detalle conmigo, habrá una caja para sobres el día de la celebración."
  },

  /* ---------- Redes ---------- */
  instagram: {
    usuario: "saloo.br", // sin @
    url: null          // opcional: si es null se arma con el usuario
  },
  hashtag: "#Los15DeSalome",

  /* ---------- Compartir ---------- */
  urlInvitacion: null, // se completa al publicar, ej: "https://vivirojas413.github.io/xv-salome/"
  mensajeWhatsApp:
    "✨ Con mucha alegría te invito a celebrar mis XV años. Abre tu invitación aquí y confirma tu asistencia:",

  /* ---------- Música ambiental ----------
     null  = "Vals de los deseos", pieza original generada por la página (sin derechos de autor),
             con efectos sincronizados con la apertura del sobre.
     "musica/archivo.mp3" = un archivo propio con licencia libre. */
  musicaArchivo: null,

  /* ---------- La canción de mis XV (video oficial de YouTube) ----------
     Se muestra como tarjeta con el video visible: el invitado le da play.
     Se usa el video OFICIAL publicado por el dueño de los derechos (aquí,
     DisneyMusicLAVEVO), por eso puede insertarse. youtubeId: null = ocultar. */
  cancionEspecial: {
    titulo: "La canción de mis XV",
    texto: "Una canción que me acompaña en este sueño",
    cancion: "Veo en ti la luz",
    artista: "Chayanne y Danna Paola · de la película Enredados (Disney)",
    youtubeId: null      // oculto a pedido de la familia; video oficial: "fZSZMp32XaA"
  },

  /* ---------- Galería "De niña a quinceañera" ----------
     Nombres de las fotos que están en la carpeta /fotos (sin -md / -lg ni .webp).
     El orden de esta lista es el orden del carrusel. Para quitar una foto,
     borre su línea; para agregar una, vea la GUIA.md.
     Trazabilidad foto web ↔ archivo original: fotos/INVENTARIO.csv */
  tituloGaleria: "De niña a quinceañera",
  fotos: [
    "salome-01",
    "salome-02",
    "salome-03",
    "salome-04",
    "salome-05",
    "salome-06",
    "salome-07",
    "salome-08",
    "salome-09",
    "salome-10",
    "salome-11",
    "salome-12",
    "salome-13",
    "salome-14",
    "salome-15",
    "salome-16",
    "salome-17",
    "salome-18",
    "salome-19",
    "salome-20",
    "salome-21",
    "salome-22",
    "salome-23",
    "salome-24",
    "salome-25",
    "salome-26",
    "salome-27",
    "salome-28",
    "salome-29",
    "salome-30",
    "salome-31",
    "salome-32"
  ]
};
