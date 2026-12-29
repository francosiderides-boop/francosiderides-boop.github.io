export default {
  fetch(pedido) {
    const url = new URL(pedido.url);
    url.protocol = 'https:';
    url.hostname = 'gonzalezfranco.com.ar';
    return Response.redirect(url.href, 301);
  },
};
