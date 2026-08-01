export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('Solo se aceptan peticiones POST', { status: 405 });
    }

    const secretoRecibido = request.headers.get('X-Secret');
    if (secretoRecibido !== env.SHARED_SECRET) {
      return new Response('No autorizado', { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return new Response('JSON inválido', { status: 400 });
    }

    const texto = body.texto || '';
    const imagenUrl = body.imagen_url || '';
    if (!texto) {
      return new Response('Falta el texto', { status: 400 });
    }

    async function mandarSoloTexto() {
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: texto }),
      });
      const j = await r.json();
      return new Response(JSON.stringify(j), {
        status: r.ok ? 200 : 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!imagenUrl) {
      return await mandarSoloTexto();
    }

    // Descargamos la imagen nosotros mismos (con un User-Agent normal, como
    // haria un navegador) y la mandamos como archivo, en vez de solo pasarle
    // la URL a Telegram - asi evitamos que la proteccion anti-hotlink del
    // sitio bloquee a Telegram al intentar traerla directo.
    try {
      const respImagen = await fetch(imagenUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://datgarscan.page.gd/',
        },
      });
      if (!respImagen.ok) return await mandarSoloTexto();

      const bytesImagen = await respImagen.arrayBuffer();
      if (bytesImagen.byteLength === 0) return await mandarSoloTexto();

      const formulario = new FormData();
      formulario.append('chat_id', env.TELEGRAM_CHAT_ID);
      formulario.append('caption', texto.slice(0, 1024));
      formulario.append('photo', new Blob([bytesImagen]), 'imagen.jpg');

      const respuestaTelegram = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, {
        method: 'POST',
        body: formulario,
      });

      if (!respuestaTelegram.ok) return await mandarSoloTexto();

      const resultado = await respuestaTelegram.json();
      return new Response(JSON.stringify(resultado), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (e) {
      return await mandarSoloTexto();
    }
  },
};

