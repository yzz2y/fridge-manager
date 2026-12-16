import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { AppContext } from './AppContext.js';
import { loadConfig, callGemini } from './lib/api.js';
import { useInventory } from './lib/useInventory.js';
import { BASE_ZONES } from './lib/constants.js';
import Header from './components/Header.jsx';
import BottomNav from './components/BottomNav.jsx';
import Loading from './components/Loading.jsx';
import Toast from './components/Toast.jsx';
import AuthPage from './pages/AuthPage.jsx';
import FridgePage from './pages/FridgePage.jsx';
import AddPage from './pages/AddPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import SyncPage from './pages/SyncPage.jsx';
import RecipePage from './pages/RecipePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

const PAGES = { fridge: FridgePage, add: AddPage, review: ReviewPage, sync: SyncPage, recipe: RecipePage, settings: SettingsPage };

export default function App() {
  const [cfg, setCfg] = useState(null);
  const [sb, setSb] = useState(null);
  const [session, setSession] = useState(null);
  const [bootError, setBootError] = useState('');
  const [tab, setTab] = useState('auth');
  const [loadingMsg, setLoadingMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);

  // 화면 사이에서 이어지는 작업 상태
  const [addState, setAddState] = useState({ mode: 'new', zone: BASE_ZONES[0], photos: [] });
  const [review, setReview] = useState(null);   // 인식 결과 확인 중인 내용
  const [syncResult, setSyncResult] = useState(null);
  const [recipeState, setRecipeState] = useState({ pick: [], time: '제한 없음', list: null, model: '' });
  const [fridgeZone, setFridgeZone] = useState('전체');

  const toast = useCallback(msg => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2000);
  }, []);
  const inventory = useInventory(toast);

  const go = useCallback(t => { setTab(t); window.scrollTo(0, 0); }, []);

  const signedIn = useCallback(async (client, s) => {
    setSession(s);
    setLoadingMsg('내 냉장고를 불러오는 중…');
    try { await inventory.load(client); } catch (e) { console.error(e); toast('재고를 불러오지 못했어요'); }
    setLoadingMsg('');
    setTab('fridge');
  }, [inventory.load, toast]);

  // 시작: 서버에서 공개 설정을 받아 Supabase 연결 → 저장된 로그인 세션 확인
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      try {
        const c = await loadConfig();
        if (!c.supabaseUrl || !c.supabaseAnonKey) throw new Error('서버 환경변수(SUPABASE_URL, SUPABASE_ANON_KEY)가 설정되지 않았어요.');
        const client = createClient(c.supabaseUrl, c.supabaseAnonKey);
        setCfg(c); setSb(client);
        const { data: { session: s } } = await client.auth.getSession();
        if (s) await signedIn(client, s);
      } catch (e) {
        console.error(e);
        setBootError(e.message);
      }
    })();
  }, [signedIn]);

  const logout = useCallback(async () => {
    await sb.auth.signOut();
    setSession(null);
    inventory.clear();
    setReview(null); setSyncResult(null); setFridgeZone('전체');
    setAddState({ mode: 'new', zone: BASE_ZONES[0], photos: [] });
    setRecipeState({ pick: [], time: '제한 없음', list: null, model: '' });
    setTab('auth');
  }, [sb, inventory.clear]);

  const ai = useCallback(parts => callGemini(sb, parts), [sb]);

  const ctx = useMemo(() => ({
    cfg, sb, session, inventory, go, tab, toast, setLoadingMsg, ai, logout, signedIn,
    addState, setAddState, review, setReview, syncResult, setSyncResult,
    recipeState, setRecipeState, fridgeZone, setFridgeZone,
  }), [cfg, sb, session, inventory, go, tab, toast, ai, logout, signedIn, addState, review, syncResult, recipeState, fridgeZone]);

  const Page = PAGES[tab];
  return (
    <AppContext.Provider value={ctx}>
      <div className="phone">
        {tab !== 'auth' && <Header />}
        <main>
          {bootError
            ? <div className="notice bad" style={{ marginTop: 20 }}>서비스 설정을 불러오지 못했어요.<br />{bootError}</div>
            : tab === 'auth' ? (sb ? <AuthPage /> : null) : <Page />}
        </main>
        {tab !== 'auth' && <BottomNav />}
      </div>
      {loadingMsg && <Loading message={loadingMsg} />}
      <Toast message={toastMsg} />
    </AppContext.Provider>
  );
}
