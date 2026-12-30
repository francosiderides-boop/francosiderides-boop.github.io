import { sitio } from './sitio';

// Huella de cada video subido (la escribe scripts/publicar.mjs). Va en la dirección para que, al
// reemplazar un video, nadie siga viendo el anterior guardado en la caché.
const subidos = Object.values(
  import.meta.glob<Record<string, { md5: string }>>('/.videos-subidos.json', { eager: true, import: 'default', exhaustive: true }),
)[0];

/** Atributos para que un cuadro de la portada muestre un tramo de su video de YouTube (ver TarjetaProyecto) */
export function atributosAdelanto(data: { video: string[]; adelanto?: object | null }) {
  const id = data.adelanto && data.video[0]?.match(/(?:v=|youtu\.be\/)([\w-]+)/)?.[1];
  return id ? { 'data-youtube': id, 'data-adelanto': JSON.stringify(data.adelanto) } : {};
}

/**
 * Convierte un enlace de YouTube, Vimeo, Instagram o LinkedIn en la dirección del reproductor embebido.
 * Usa las versiones que no dejan cookies de seguimiento.
 */
export function urlEmbebida(url: string): { plataforma: 'YouTube' | 'Vimeo' | 'Instagram' | 'LinkedIn' | 'archivo'; src: string } | null {
  if (!url) return null;
  // Archivo de video propio guardado en /public. Si sitio.json tiene "videosDesde", se sirve
  // desde esa dirección (GitHub Pages) para no gastar el tráfico del hosting principal.
  if (/^\/[^/].*\.(mp4|webm|mov)$/i.test(url)) {
    const base = (sitio as { videosDesde?: string }).videosDesde?.replace(/\/$/, '') ?? '';
    const md5 = base && subidos?.[url.slice(1)]?.md5;
    return { plataforma: 'archivo', src: base + url + (md5 ? `?v=${md5.slice(0, 8)}` : '') };
  }
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, '');

  if (host === 'youtu.be' || host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? u.pathname.slice(1)
        : u.searchParams.get('v') || u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
    if (!id) return null;
    return { plataforma: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` };
  }

  if (host === 'instagram.com') {
    // instagram.com/p/ID, /reel/ID o /tv/ID → reproductor embebido de Instagram
    const m = u.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/);
    if (!m) return null;
    return { plataforma: 'Instagram', src: `https://www.instagram.com/${m[1]}/${m[2]}/embed/` };
  }

  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
    // linkedin.com/posts/...-ugcPost-ID-xxxx o /feed/update/urn:li:ugcPost:ID → reproductor embebido (publicaciones públicas)
    const m = decodeURIComponent(u.pathname).match(/(ugcPost|activity|share)[-:](\d+)/);
    if (!m) return null;
    return { plataforma: 'LinkedIn', src: `https://www.linkedin.com/embed/feed/update/urn:li:${m[1]}:${m[2]}?compact=1` };
  }

  if (host.endsWith('vimeo.com')) {
    // vimeo.com/123456, vimeo.com/123456/hash, player.vimeo.com/video/123456?h=hash
    const partes = u.pathname.split('/').filter(Boolean);
    const i = partes.findIndex((p) => /^\d+$/.test(p));
    if (i === -1) return null;
    const hash = u.searchParams.get('h') || (partes[i + 1] && /^[a-f0-9]+$/i.test(partes[i + 1]) ? partes[i + 1] : '');
    const params = new URLSearchParams({ autoplay: '1', dnt: '1' });
    if (hash) params.set('h', hash);
    return { plataforma: 'Vimeo', src: `https://player.vimeo.com/video/${partes[i]}?${params}` };
  }

  return null;
}
