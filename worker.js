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
    if (!texto) {
      return new Response('Falta el texto', { status: 400 });
    }

    const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    const respuestaTelegram = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: texto,
        parse_mode: 'HTML',
      }),
    });

    const resultado = await respuestaTelegram.json();
    return new Response(JSON.stringify(resultado), {
      status: respuestaTelegram.ok ? 200 : 502,
      headers: { 'Content-Type': 'application/json' },
    });
  },
};
