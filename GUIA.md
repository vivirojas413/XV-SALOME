# Guía paso a paso · Invitación XV de Salomé

Esta guía explica, en orden, cómo dejar funcionando la invitación. No hace falta saber programar. Cada paso dice exactamente dónde hacer clic.

| Parte | Qué se logra | Tiempo aproximado |
| --- | --- | --- |
| 1. Firebase | Que se guarden confirmaciones, canciones y mensajes | 15 minutos |
| 2. Administradores | Que la familia pueda entrar al panel | 5 minutos por persona |
| 3. Publicación | Que la invitación tenga su enlace público | 5 minutos |
| 4. Datos del evento | Fecha, hora, lugar, Instagram | Cuando los tengan |
| 5. Lista de invitados | Enlaces personales y pendientes | Cuando la tengan |

---

## 1. Activar Firebase (una sola vez)

Entre a <https://console.firebase.google.com> con la cuenta de Google dueña del proyecto y abra **invitacion-15-anos-salome**.

### 1.1 Base de datos (Firestore)

1. Menú izquierdo: **Compilación (Build) → Firestore Database**.
2. Clic en **Crear base de datos**.
3. Edición: **Standard**. Ubicación: **nam5 (United States)**. Esta ubicación no se puede cambiar después.
4. Modo: **Iniciar en modo de producción**. Clic en **Crear**.

### 1.2 Reglas de seguridad

1. Dentro de Firestore Database, pestaña **Reglas**.
2. Borre todo el texto que aparece.
3. Abra el archivo [`firestore.rules`](firestore.rules) de este repositorio, copie **todo** su contenido y péguelo.
4. Clic en **Publicar**.

Estas reglas hacen que los invitados solo puedan enviar información y que nadie, salvo la familia, pueda leer la lista de confirmaciones.

### 1.3 Ingreso (Authentication)

1. Menú izquierdo: **Compilación → Authentication** → **Comenzar**.
2. Pestaña **Método de acceso (Sign-in method)**:
   - Active **Correo electrónico/contraseña** (solo la primera opción) → **Guardar**.
   - Active **Anónimo** → **Guardar**. Es invisible para los invitados: solo permite que su celular envíe la confirmación.
3. Pestaña **Configuración → Dominios autorizados** → **Agregar dominio** → escriba `vivirojas413.github.io` → **Agregar**.

---

## 2. Crear los usuarios de la familia (panel privado)

Para cada persona que va a administrar:

1. **Authentication → Usuarios → Agregar usuario**. Escriba su correo y una contraseña segura (mínimo 10 caracteres). Clic en **Agregar usuario**.
2. En la lista aparece el usuario con una columna **UID de usuario** (un código largo). Cópielo.
3. Vaya a **Firestore Database → Datos → Iniciar colección**.
   - ID de la colección: `admins` → **Siguiente**.
   - ID del documento: pegue el **UID** copiado.
   - Campo: `nombre`, tipo string, valor: el nombre de la persona. → **Guardar**.
4. Para el siguiente administrador, dentro de la colección `admins` use **Agregar documento** con su UID.

Si alguien entra al panel y no está en `admins`, el panel le muestra su UID para que lo registren.

---

## 3. Publicar en GitHub Pages

1. En GitHub, abra el repositorio **xv-salome** → **Settings → Pages**.
2. En **Build and deployment**: Source **Deploy from a branch**; Branch **main** y carpeta **/ (root)** → **Save**.
3. Espere 1 o 2 minutos. Arriba aparece el enlace: `https://vivirojas413.github.io/xv-salome/`.
4. El panel de la familia queda en: `https://vivirojas413.github.io/xv-salome/admin.html`.

Después de publicar, escriba ese enlace en `config.js`, en `urlInvitacion` (ver parte 4).

**Privacidad:** la página es pública para quien tenga el enlace, aunque no aparece en Google (está marcada para no indexarse). Las fotos de la galería son visibles para cualquier persona con el enlace.

---

## 4. Actualizar los datos del evento

Todo se cambia en un solo archivo: [`config.js`](config.js).

1. En GitHub abra `config.js` y toque el lápiz (**Edit this file**).
2. Cambie solo lo que está entre comillas o los `null`. Ejemplos:

```js
evento: {
  dia: 15,
  mes: 1,
  anio: 2027,                         // número, sin comillas
  hora: "19:00",                      // formato 24 horas
  duracionHoras: 6,
  lugar: "Nombre del salón",
  direccion: "Calle 00 # 00-00",
  ciudad: "Cali",
  mapaUrl: null                       // o el enlace de Google Maps entre comillas
},
vestuario: "Formal.",
notas: "Llegada 30 minutos antes.",
instagram: { usuario: "usuario_sin_arroba", url: null },
urlInvitacion: "https://vivirojas413.github.io/xv-salome/",
```

3. Abajo, **Commit changes**. En 1 o 2 minutos la invitación se actualiza.

Reglas importantes:

- Mientras un dato esté en `null`, la invitación muestra «Por confirmar». Nada se inventa.
- La cuenta regresiva empieza sola cuando `anio` y `hora` estén completos. Se calcula en hora de Colombia.
- El botón **Agendar** aparece cuando hay año y hora. **Cómo llegar** aparece cuando hay dirección o `mapaUrl`.
- El QR de Instagram aparece cuando hay `usuario` o `url`.
- `vestuario` o `notas` en `false` ocultan su tarjeta.
- Si se equivoca, en GitHub puede ver el historial del archivo y volver a la versión anterior.

### Cambiar las fotos

- Las fotos optimizadas están en la carpeta `fotos/` (dos tamaños por foto: `-md` y `-lg`).
- El orden y cuáles se muestran se controla con la lista `fotos` de `config.js`: borre una línea para quitar una foto o cambie el orden de las líneas.
- `fotos/INVENTARIO.csv` relaciona cada foto publicada con su archivo original de WhatsApp y registra las 4 fotos que se dejaron por fuera.
- Para agregar fotos nuevas, pídale a Claude que las optimice: así se eliminan los datos ocultos (fecha, celular, ubicación) y se reduce el peso.

---

## 5. Lista de invitados y enlaces personales

En el panel → pestaña **Invitados**:

- **Agregar invitación**: nombre de la familia, integrantes (uno por línea), cupos y celular.
- **Importar CSV**: un archivo con columnas `nombre;integrantes;cupos;telefono`, con los integrantes separados por coma. Desde Excel: *Guardar como → CSV UTF-8*.
- Cada invitación genera un **enlace personal** (`...?i=CODIGO`). Quien lo abre ve «Esta invitación es para», sus nombres y sus cupos. No puede confirmar más personas que los cupos asignados.
- **WhatsApp** abre el chat con el mensaje y el enlace personal ya escritos.

Con la lista cargada, el panel calcula los **pendientes** (invitaciones sin respuesta).

### Cómo se evitan los duplicados

- Con enlace personal: una invitación = una respuesta. Si la familia vuelve a confirmar, se actualiza la misma respuesta.
- Con enlace general: el nombre se normaliza (sin tildes ni mayúsculas). Un segundo registro con el mismo nombre desde otro celular se rechaza.
- El panel además señala nombres parecidos («Ana Pérez» y «Ana María Pérez») en **Controles de consistencia**. Nada se borra automáticamente: la familia decide.

---

## 6. Uso del panel

| Pestaña | Para qué sirve |
| --- | --- |
| Resumen | Total de asistentes (destacado), acompañantes, no asisten, pendientes y controles de consistencia |
| Confirmaciones | Buscar, filtrar (asisten, no asisten, pendientes), editar y eliminar |
| Invitados | Lista, enlaces personales, WhatsApp, importación |
| Canciones | Canciones sugeridas, quién las pidió y su dedicatoria |
| Mensajes | Aprobar u ocultar mensajes del libro «Un recuerdo para siempre» |

- **Exportar Excel** descarga un libro con 6 hojas: Resumen, Confirmaciones, Pendientes, Invitados, Canciones y Mensajes.
- Cada pestaña tiene **CSV** (separado por punto y coma, abre directo en Excel en español).
- Antes de eliminar registros, exporte a Excel como respaldo: la eliminación no se puede deshacer.
- Cuadre de control: *total de asistentes = confirmaciones «sí» + acompañantes*. El panel lo verifica solo.

---

## 7. Límites del plan gratuito (Spark)

| Recurso | Límite diario gratuito | Uso esperado |
| --- | --- | --- |
| Lecturas de Firestore | 50.000 | Unos cientos |
| Escrituras de Firestore | 20.000 | Unas decenas o cientos |
| Almacenamiento | 1 GiB | Menos de 1 MB |

No se usa Firebase Storage (exige plan pago) ni Google Analytics (no se instalan cookies de seguimiento).

---

## 8. Datos técnicos (para quien dé soporte)

- Sitio estático: HTML, CSS y JavaScript sin compilación. Se puede abrir con cualquier servidor local (`python3 -m http.server`).
- `vendor/firebase.js`: SDK de Firebase 13.5.1 (Firestore lite + Auth) empaquetado, para no depender de CDNs.
- `vendor/qrcode.mjs`: generador de QR de Kazuhiko Arase, licencia MIT.
- `js/xlsx.js`: generador propio de .xlsx, sin dependencias.
- Pruebas locales con los emuladores de Firebase: `firebase emulators:start --only firestore,auth --project demo-xv` y abrir la página con `?emulador=1`.
- La configuración web de Firebase (`firebase-config.js`) es pública por diseño. La seguridad está en `firestore.rules`.
