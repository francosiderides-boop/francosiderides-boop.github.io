import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Una imagen puede escribirse como texto ("./still-1.jpg") o con su texto alternativo.
const imagen = z.union([
  z.string(),
  z.object({ src: z.string(), alt: z.string().optional() }),
]);

// Texto opcional: acepta vacío o null (los proyectos importados dejan campos para COMPLETAR).
const texto = z.string().nullish().transform((v) => v ?? '');

// Cada proyecto es una carpeta dentro de /content/proyectos con un archivo index.md
const proyectos = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: './content/proyectos',
    // El identificador es el "slug" del archivo o, si no tiene, el nombre de la carpeta
    generateId: ({ entry, data }) =>
      typeof data.slug === 'string' && data.slug ? data.slug : entry.split('/')[0],
  }),
  schema: z.object({
    titulo: z.string(),
    slug: z.string().optional(),
    anio: z.coerce.number().int(),
    categorias: z.array(z.string()).default([]),
    rol: texto,
    cliente: texto,
    sinopsis: texto,
    // Enlace de Vimeo/YouTube/Instagram/LinkedIn o un archivo propio (ej. /proyectos/slug/video.mp4).
    // Para varios videos (ej. una serie en partes) se puede poner una lista.
    video: z
      .union([z.string(), z.array(z.string())])
      .nullish()
      .transform((v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean)),
    // "vertical" para reels y videos 9:16: cambia el reproductor y la galería
    formato: z.enum(['horizontal', 'vertical']).default('horizontal'),
    duracion: texto,
    // Tramo del video de YouTube que se ve en movimiento en la portada, en segundos.
    // Los primeros 5 no se ven (YouTube muestra sus carteles) y tiene que terminar antes del segundo 58:
    // pasado el primer minuto, YouTube a veces no entrega el video. "zoom" tapa las franjas negras.
    adelanto: z.object({ desde: z.number(), hasta: z.number(), zoom: z.number().default(1) }).nullish(),
    // Clip propio, corto y sin sonido, que se ve en movimiento en la tarjeta (ej. /previas/slug.mp4)
    previa: texto,
    miniatura: imagen,
    // Fotogramas sin texto: el primero es la portada de la tarjeta; todos se recorren al pasar el mouse
    cuadros: z.array(z.string()).nullish().transform((v) => v ?? []),
    // Afiche oficial (vertical)
    afiche: texto,
    // Premios en festivales
    premios: z
      // laurel y logo: dibujos .svg en la carpeta del trabajo (ej. ./laurel.svg)
      .array(z.object({ premio: z.string(), certamen: texto, laurel: texto, logo: texto }))
      .nullish()
      .transform((v) => v ?? []),
    // Selecciones oficiales y muestras (no son premios: van aparte)
    selecciones: z
      .array(z.object({ premio: z.string(), certamen: texto, laurel: texto, logo: texto }))
      .nullish()
      .transform((v) => v ?? []),
    stills: z.array(imagen).nullish().transform((v) => v ?? []),
    ficha: z
      .object({ camara: texto, equipo: texto })
      .partial()
      .nullish()
      .transform((v) => ({ camara: v?.camara ?? '', equipo: v?.equipo ?? '' })),
    // Datos técnicos extra que quieras sumar (ej. "Lentes", "Formato")
    fichaExtra: z
      .array(z.object({ dato: z.string(), valor: z.string() }))
      .nullish()
      .transform((v) => v ?? []),
    // Explicación del trabajo, punto por punto
    proceso: z
      .array(z.object({ titulo: z.string(), texto: z.string() }))
      .nullish()
      .transform((v) => v ?? []),
    // Piezas gráficas del proyecto: imagen y, si está animada, un clip corto sin sonido
    disenos: z
      .array(z.object({ titulo: z.string(), texto, imagen: z.string(), video: texto }))
      .nullish()
      .transform((v) => v ?? []),
    // Imágenes del proceso, paso a paso
    etapas: z
      .object({
        titulo: z.string(),
        etapas: z.array(
          z.object({ titulo: z.string(), imagen: z.string(), ancho: z.enum(['completo', 'medio', 'tercio']).default('medio') }),
        ),
      })
      .nullish(),
    // Versiones verticales para redes
    cortes: z
      .array(z.object({ titulo: z.string(), texto, imagen: z.string(), video: z.string(), duracion: texto }))
      .nullish()
      .transform((v) => v ?? []),
    // Piezas gráficas en formato carrusel (placas 4:5)
    carruseles: z
      .array(z.object({ titulo: z.string(), texto, imagenes: z.array(imagen) }))
      .nullish()
      .transform((v) => v ?? []),
    destacado: z.boolean().default(false),
    // Los borradores se ven en modo local pero no se publican
    publicado: z.boolean().default(true),
    // Datos que usa el importador de Behance (no tocar)
    behance: z
      .object({ id: z.coerce.string(), url: z.string() })
      .partial()
      .nullish(),
  }),
});

export const collections = { proyectos };
