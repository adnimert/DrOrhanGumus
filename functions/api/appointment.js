// Randevu talebi uç noktası (Cloudflare Pages Functions): doğrular, spam kontrolü yapar, Supabase'e service anahtarıyla yazar.
// Ortam değişkenleri (Cloudflare > Pages projesi > Settings > Variables and Secrets):
//   SUPABASE_URL, SUPABASE_SECRET_KEY (zorunlu)
//   RESEND_API_KEY + NOTIFY_EMAIL (+ NOTIFY_FROM) (isteğe bağlı)

const json = (status, body) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

const supabaseHeaders = key => ({
    apikey: key,
    'Content-Type': 'application/json',
    ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {})
});

async function countRecent(base, key, filter, limit) {
    const response = await fetch(`${base}/rest/v1/appointments?select=id&${filter}&limit=${limit}`, { headers: supabaseHeaders(key) });
    if (!response.ok) throw new Error(`count:${response.status}`);
    return (await response.json()).length;
}

async function notify(env, siteUrl) {
    const { RESEND_API_KEY, NOTIFY_EMAIL, NOTIFY_FROM } = env;
    if (!RESEND_API_KEY || !NOTIFY_EMAIL) return;
    try {
        await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: NOTIFY_FROM || 'Randevu bildirimi <onboarding@resend.dev>',
                to: [NOTIFY_EMAIL],
                subject: 'Yeni randevu talebi',
                text: `Siteden yeni bir randevu talebi geldi. Ayrıntılar için yönetim panelini açın: ${siteUrl}/admin/appointments.html`
            })
        });
    } catch {
        // Bildirim gönderilemese de talep kaydedilmiştir.
    }
}

export async function onRequestPost({ request, env }) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    if (origin) {
        try {
            if (new URL(origin).host !== url.host) return json(403, { error: 'origin' });
        } catch {
            return json(400, { error: 'origin' });
        }
    }

    const base = env.SUPABASE_URL;
    const key = env.SUPABASE_SECRET_KEY;
    if (!base || !key) return json(500, { error: 'config' });

    const raw = await request.text();
    if (raw.length > 5000) return json(413, { error: 'size' });

    let data;
    try {
        data = JSON.parse(raw);
    } catch {
        return json(400, { error: 'json' });
    }
    if (!data || typeof data !== 'object') return json(400, { error: 'json' });

    // Bal küpü alanı: insanlar doldurmaz; botlara başarılıymış gibi yanıt verilir.
    if (data.website) return json(200, { ok: true });

    const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
    const name = text(data.name, 100);
    const phone = text(data.phone, 20);
    const topic = text(data.topic, 100);
    const preferredTime = text(data.preferredTime, 200);
    const note = text(data.note, 300);
    const consentVersion = text(data.consentVersion, 20);

    if (name.length < 2) return json(400, { error: 'name' });
    if (!/^[+\d][\d\s()-]{9,19}$/.test(phone)) return json(400, { error: 'phone' });
    if (!topic) return json(400, { error: 'topic' });
    if (data.consent !== true || !/^v\d{1,3}$/.test(consentVersion)) return json(400, { error: 'consent' });

    let stage = 'count';
    try {
        const since = encodeURIComponent(new Date(Date.now() - 10 * 60 * 1000).toISOString());
        if (await countRecent(base, key, `phone=eq.${encodeURIComponent(phone)}&created_at=gte.${since}`, 1) > 0) return json(429, { error: 'rate' });
        if (await countRecent(base, key, `created_at=gte.${since}`, 31) > 30) return json(429, { error: 'rate' });

        stage = 'store';
        const response = await fetch(`${base}/rest/v1/appointments`, {
            method: 'POST',
            headers: { ...supabaseHeaders(key), Prefer: 'return=minimal' },
            body: JSON.stringify({
                name,
                phone,
                topic,
                preferred_time: preferredTime || null,
                note: note || null,
                consent_version: consentVersion
            })
        });
        if (!response.ok) {
            const details = (await response.text()).slice(0, 500);
            console.error('appointment_insert_failed', { status: response.status, details });
            return json(502, { error: 'store' });
        }
    } catch (error) {
        console.error('appointment_persistence_failed', stage, error instanceof Error ? error.message : error);
        const statusMatch = error instanceof Error ? error.message.match(/^[a-z]+:(\d+)$/) : null;
        return json(502, { error: stage, ...(statusMatch ? { code: Number(statusMatch[1]) } : {}) });
    }

    await notify(env, url.origin);
    return json(200, { ok: true });
}

export const onRequest = () => json(405, { error: 'method' });