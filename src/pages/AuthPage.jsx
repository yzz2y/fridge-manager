import { useState } from 'react';
import { useApp } from '../AppContext.js';

function friendly(message) {
  const m = String(message || '');
  if (/Invalid login/i.test(m)) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (/already registered/i.test(m)) return '이미 가입된 이메일이에요. 로그인해주세요.';
  if (/at least 6/i.test(m)) return '비밀번호는 6자 이상이어야 해요.';
  return m;
}

export default function AuthPage() {
  const { sb, signedIn, setLoadingMsg } = useApp();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const join = mode === 'join';

  async function submit() {
    setError('');
    if (!email.trim() || !password) return setError('이메일과 비밀번호를 입력해주세요.');
    setLoadingMsg(join ? '가입 중…' : '로그인 중…');
    try {
      const r = join
        ? await sb.auth.signUp({ email: email.trim(), password })
        : await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (r.error) throw r.error;
      if (!r.data.session) {
        setLoadingMsg('');
        return setError('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해주세요.');
      }
      await signedIn(sb, r.data.session);
    } catch (e) {
      setError(friendly(e.message));
    }
    setLoadingMsg('');
  }

  return (
    <>
      <div style={{ textAlign: 'center', padding: '26px 0 18px' }}>
        <div style={{ fontSize: 54 }}>🧊</div>
        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>냉장고 매니저</div>
        <div style={{ fontSize: 13, color: 'var(--sub)', marginTop: 4 }}>사진 한 장으로 등록하고, 있는 재료로 해먹기</div>
      </div>
      <div className="card">
        <div className="row-gap" style={{ marginBottom: 6 }}>
          <button className={'chip' + (!join ? ' on' : '')} style={{ flex: 1 }} onClick={() => setMode('login')}>로그인</button>
          <button className={'chip' + (join ? ' on' : '')} style={{ flex: 1 }} onClick={() => setMode('join')}>회원가입</button>
        </div>
        <label className="lb" htmlFor="aEmail">이메일</label>
        <input type="text" id="aEmail" inputMode="email" autoComplete="email" placeholder="you@example.com"
          value={email} onChange={e => setEmail(e.target.value)} />
        <label className="lb" htmlFor="aPw">비밀번호 {join && '(6자 이상)'}</label>
        <input type="password" id="aPw" autoComplete={join ? 'new-password' : 'current-password'}
          value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
        <div id="aErr" style={{ color: 'var(--bad)', fontSize: 13, marginTop: 10, minHeight: 18 }}>{error}</div>
        <button className="btn" onClick={submit}>{join ? '가입하고 시작하기' : '로그인'}</button>
      </div>
    </>
  );
}
