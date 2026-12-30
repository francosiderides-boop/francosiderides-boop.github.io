/** Los videos se descargan al acercarse y solo se reproducen mientras se ven */
export function moverAlVerse(selector: string) {
  const ahorro = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!ahorro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const mirar = new IntersectionObserver(
      (entradas) =>
        entradas.forEach(({ target, isIntersecting }) => {
          const video = target as HTMLVideoElement;
          if (!isIntersecting) return video.pause();
          if (!video.src) {
            video.addEventListener('playing', () => (video.dataset.listo = ''), { once: true });
            // Si la copia externa no responde, se usa la del propio sitio
            video.addEventListener(
              'error',
              () => {
                video.src = video.dataset.local!;
                video.play().catch(() => {});
              },
              { once: true },
            );
            video.src = video.dataset.src!;
          }
          video.play().catch(() => {});
        }),
      { rootMargin: '150px 0px' },
    );
    document.querySelectorAll(selector).forEach((v) => mirar.observe(v));
  }
}
