// AI 專屬貼紙：把同學輸入的一句話變成一張去背的插畫貼紙。
// 金鑰放在 Netlify 的環境變數 OPENAI_API_KEY，不會出現在網頁原始碼裡。
// 網址：/.netlify/functions/sticker（POST {"text":"戴耳機的藍色貓咪"}）

const BLOCK = ['色情', '裸', '性愛', '暴力', '殺', '血腥', '毒品', '槍', '幹你', '靠北', '白癡', '智障', '去死', '自殺', '屌'];

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim().slice(0, 30);
  if (!text) return Response.json({ error: 'empty' }, { status: 400 });
  if (BLOCK.some((w) => text.includes(w))) return Response.json({ error: 'blocked' }, { status: 400 });

  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'no_key' }, { status: 501 });

  const prompt =
    `One cute die-cut sticker illustration of: ${text}. ` +
    'Flat vector style, bold clean outlines, soft sky-blue, navy and white palette inspired by Calpis polka dots, ' +
    'friendly and wholesome for high school students, single subject centered, no words or letters, transparent background.';

  const r = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      size: '1024x1024',
      quality: 'low',
      background: 'transparent',
      output_format: 'png',
      n: 1,
    }),
  });
  const j = await r.json().catch(() => ({}));

  if (!r.ok) {
    const code = j.error && j.error.code;
    // 被安全審查擋下的內容，前端會請同學換一句話
    if (code === 'moderation_blocked' || code === 'content_policy_violation') return Response.json({ error: 'blocked' }, { status: 400 });
    return Response.json({ error: 'api_error', message: j.error && j.error.message }, { status: 502 });
  }
  return Response.json({ image: `data:image/png;base64,${j.data[0].b64_json}` });
};
