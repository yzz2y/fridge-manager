// AI 호출: 브라우저 → 서버(/api/gemini) → Gemini API
// API 키는 서버 환경변수에만 있다. 로그인 토큰을 함께 보내 서버가 사용자를 확인한다.

function parseJSON(text) {
  const t = text.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  return JSON.parse(t);
}

export async function callGemini(sb, parts) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error('로그인이 필요해요.');
  let res;
  try {
    res = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ parts }),
    });
  } catch {
    throw new Error('서버에 연결하지 못했어요. 네트워크를 확인해주세요.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '서버 오류 ' + res.status);
  return { json: parseJSON(data.text || ''), model: data.model };
}

export async function loadConfig() {
  const res = await fetch('/api/config');
  if (!res.ok) throw new Error('서버 설정을 불러오지 못했어요.');
  return res.json();
}
