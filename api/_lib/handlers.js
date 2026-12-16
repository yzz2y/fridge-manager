// Vercel 서버리스 함수(api/*.js)와 로컬 서버(server.js)가 같이 쓰는 처리 로직. (_lib 폴더는 함수로 배포되지 않음)
// Gemini API 키는 서버 환경변수에만 있고 브라우저로 전달되지 않는다.

const env = (k, d = '') => process.env[k] || d;
const RETRY_STATUS = [503, 429, 500, 404]; // 이 상태면 보조 모델로 재시도

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

// 브라우저가 Supabase에 접속할 때 쓰는 공개 설정 (anon/publishable key는 공개용 키)
function config(req, res) {
  send(res, 200, {
    supabaseUrl: env('SUPABASE_URL'),
    supabaseAnonKey: env('SUPABASE_ANON_KEY'),
    model: env('GEMINI_MODEL', 'gemini-3.5-flash'),
    fallback: env('GEMINI_FALLBACK_MODEL', 'gemini-3.1-flash-lite'),
    ready: !!(env('SUPABASE_URL') && env('SUPABASE_ANON_KEY') && env('GEMINI_API_KEY')),
  });
}

// 로그인한 사용자인지 Supabase에 확인 (주소를 아는 사람이 키를 마음대로 쓰지 못하게)
async function verifyUser(req) {
  const auth = req.headers['authorization'] || '';
  if (!auth.startsWith('Bearer ')) return null;
  const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: env('SUPABASE_ANON_KEY') },
  });
  if (!r.ok) return null;
  return r.json();
}

async function callGemini(parts) {
  const base = env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com');
  const models = [env('GEMINI_MODEL', 'gemini-3.5-flash'), env('GEMINI_FALLBACK_MODEL', 'gemini-3.1-flash-lite')].filter(Boolean);
  let lastErr = 'AI 호출 실패';
  for (const model of models) {
    let r;
    try {
      r = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env('GEMINI_API_KEY') },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      });
    } catch (e) { lastErr = `[${model}] 네트워크 오류`; continue; }
    if (!r.ok) {
      const body = await r.text();
      lastErr = `[${model}] ${r.status} ${body.slice(0, 200)}`;
      console.warn('Gemini error', lastErr);
      if (RETRY_STATUS.includes(r.status)) continue;
      break;
    }
    const data = await r.json();
    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    return { text, model };
  }
  throw new Error(lastErr);
}

async function gemini(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!env('GEMINI_API_KEY')) return send(res, 500, { error: '서버에 GEMINI_API_KEY가 설정되지 않았어요.' });
  try {
    const user = await verifyUser(req);
    if (!user) return send(res, 401, { error: '로그인이 필요해요. 다시 로그인해주세요.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (!Array.isArray(body.parts) || !body.parts.length) return send(res, 400, { error: '요청 형식이 올바르지 않아요.' });
    send(res, 200, await callGemini(body.parts));
  } catch (e) {
    console.error(e);
    send(res, 502, { error: 'AI 호출에 실패했어요. ' + e.message });
  }
}

export { config, gemini, send };
