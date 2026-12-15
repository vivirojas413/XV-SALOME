// Código QR de Instagram (real y descargable) y botones para compartir la invitación.
import qrcode from '../vendor/qrcode.mjs';

const $ = (s, r = document) => r.querySelector(s);

function avisoTemporal(el, txt) { el.textContent = txt; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 3500); }
async function copiarTexto(txt) {
  try { await navigator.clipboard.writeText(txt); return true; }
  catch {
    const t = Object.assign(document.createElement('textarea'), { value: txt });
    t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

/** Enlace general de la invitación (nunca el enlace personal de quien la está viendo). */
export function enlaceInvitacion(cfg) {
  if (cfg.urlInvitacion) return cfg.urlInvitacion.replace(/[?#].*$/, '');
  return `${location.origin}${location.pathname.replace(/index\.html$/, '')}`;
}

function enlaceInstagram(cfg) {
  const ig = cfg.instagram || {};
  if (ig.url) return ig.url;
  const u = (ig.usuario || '').replace(/^@/, '').trim();
  return u ? `https://www.instagram.com/${encodeURIComponent(u)}/` : null;
}

/** Dibuja el QR en un canvas. Devuelve la matriz para poder exportarla. */
function dibujarQR(canvas, texto, { modulo = 8, margen = 4, color = '#3d2e24' } = {}) {
  const qr = qrcode(0, 'M');
  qr.addData(texto);
  qr.make();
  const n = qr.getModuleCount();
  const lado = (n + margen * 2) * modulo;
  canvas.width = canvas.height = lado;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, lado, lado);
  ctx.fillStyle = color;
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (qr.isDark(f, c)) ctx.fillRect((c + margen) * modulo, (f + margen) * modulo, modulo, modulo);
  return qr;
}

/** Imagen PNG para descargar: QR grande con título, usuario y hashtag. */
function pngParaDescargar(cfg, url) {
  const qrCanvas = document.createElement('canvas');
  dibujarQR(qrCanvas, url, { modulo: 16, margen: 4 });
  const ancho = qrCanvas.width + 160, alto = qrCanvas.height + 360;
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffaf6'; ctx.fillRect(0, 0, ancho, alto);
  ctx.strokeStyle = '#d8b97f'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, ancho - 48, alto - 48);
  ctx.textAlign = 'center'; ctx.fillStyle = '#b8925a';
  ctx.font = '96px "Pinyon Script", cursive'; ctx.fillText(cfg.nombre, ancho / 2, 150);
  ctx.drawImage(qrCanvas, 80, 200);
  ctx.fillStyle = '#5b4636'; ctx.font = '600 36px Montserrat, sans-serif';
  const usuario = cfg.instagram?.usuario ? `@${cfg.instagram.usuario.replace(/^@/, '')}` : '';
  if (usuario) ctx.fillText(usuario, ancho / 2, 200 + qrCanvas.height + 60);
  ctx.fillStyle = '#b8925a'; ctx.font = '500 44px "Cormorant Garamond", serif';
  ctx.fillText(cfg.hashtag || '', ancho / 2, 200 + qrCanvas.height + 120);
  return c;
}

export function iniciarInstagram(cfg) {
  document.querySelectorAll('[data-hashtag]').forEach((e) => { e.textContent = cfg.hashtag || ''; e.hidden = !cfg.hashtag; });
  const sec = document.getElementById('instagram');
  const url = enlaceInstagram(cfg);
  if (!url) { $('[data-ig-pendiente]', sec).hidden = false; return; }

  dibujarQR($('[data-qr]', sec), url);
  $('[data-qr-caja]', sec).hidden = false;
  $('[data-ig-botones]', sec).hidden = false;
  $('[data-ig-abrir]', sec).href = url;
  if (cfg.instagram?.usuario) { const u = $('[data-ig-usuario]', sec); u.textContent = `@${cfg.instagram.usuario.replace(/^@/, '')}`; u.hidden = false; }
  const ok = $('[data-ig-ok]', sec);
  $('[data-ig-copiar]', sec).addEventListener('click', async () => avisoTemporal(ok, (await copiarTexto(url)) ? 'Enlace copiado' : url));
  $('[data-qr-descargar]', sec).addEventListener('click', async () => {
    await document.fonts?.ready;
    pngParaDescargar(cfg, url).toBlob((b) => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'QR-Instagram-XV.png' });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    }, 'image/png');
  });
}

export function iniciarCompartir(cfg) {
  const sec = document.getElementById('compartir');
  const url = enlaceInvitacion(cfg);
  const texto = `${cfg.mensajeWhatsApp}\n${url}`;
  $('[data-wa]', sec).href = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  const ok = $('[data-compartir-ok]', sec);
  $('[data-copiar-invitacion]', sec).addEventListener('click', async () => avisoTemporal(ok, (await copiarTexto(url)) ? 'Enlace de la invitación copiado' : url));
  const nativo = $('[data-compartir-nativo]', sec);
  if (navigator.share) {
    nativo.hidden = false;
    nativo.addEventListener('click', async () => {
      try { await navigator.share({ title: `${cfg.celebracion} · ${cfg.nombre}`, text: cfg.mensajeWhatsApp, url }); }
      catch (e) { if (e.name !== 'AbortError') console.warn(e); }
    });
  }
}
