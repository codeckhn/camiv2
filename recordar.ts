import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import webpush from 'npm:web-push@3.6.7';
const env = (k: string) => Deno.env.get(k)!;

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('no', { status: 401 });
  webpush.setVapidDetails('https://github.com', env('VAPID_PUBLIC'), env('VAPID_PRIVATE'));
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const { data, error } = await db.from('recordatorios').select();
  if (error) return new Response(error.message, { status: 500 });
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  for (const r of data) {
    const [fecha, hora] = new Date().toLocaleString('sv', { timeZone: r.zona }).split(' ');
    const atraso = min(hora) - min(r.hora);
    if (r.ultimo === fecha || atraso < 0 || atraso > 10) continue;
    try {
      await webpush.sendNotification(r.sub, 'Hora de caminar. ¡Tu ruta te espera!');
      await db.from('recordatorios').update({ ultimo: fecha }).eq('user_id', r.user_id);
    } catch (e) { console.error(e); }
  }
  return new Response('ok');
});