import { useApp } from '../AppContext.js';
import { BASE_ZONES } from '../lib/constants.js';

export default function SettingsPage() {
  const { session, logout, inventory, toast, cfg } = useApp();
  const { items, customZones } = inventory;

  function deleteZone(z) {
    if (items.some(i => i.zone === z)) return toast('재료가 있는 칸은 지울 수 없어요. 재료를 먼저 정리해주세요');
    inventory.update(d => { d.zones = d.zones.filter(x => x !== z); });
    toast('칸을 삭제했어요');
  }
  function resetAll() {
    if (!confirm('재고를 모두 지울까요?')) return;
    inventory.update(d => { d.items = []; });
    toast('초기화했어요');
  }

  return (
    <>
      <div className="sec-title">계정</div>
      <div className="card"><div className="item">
        <div className="nm"><div className="n">{session?.user?.email}</div><div className="q">로그인됨 · 재고는 계정에 저장돼요</div></div>
        <button className="edit" onClick={logout}>로그아웃</button>
      </div></div>

      <div className="sec-title">냉장고 칸</div>
      <div className="card">
        <div style={{ fontSize: 13, color: 'var(--sub)', marginBottom: 8 }}>기본 칸: {BASE_ZONES.join(' · ')}</div>
        {customZones.length
          ? customZones.map(z => (
            <div className="item" key={z}>
              <div className="nm"><div className="n">{z}</div><div className="q">재료 {items.filter(i => i.zone === z).length}개</div></div>
              <button className="del" onClick={() => deleteZone(z)}>✕</button>
            </div>))
          : <div style={{ fontSize: 13, color: 'var(--sub)' }}>추가한 칸이 없어요. 재료 등록 화면에서 ＋ 칸 추가로 만들 수 있어요.</div>}
      </div>

      <div className="sec-title">데이터</div>
      <div className="card">
        <div style={{ fontSize: 13, color: 'var(--sub)', marginBottom: 10 }}>재고 {items.length}개 저장됨</div>
        <button className="btn ghost" onClick={resetAll}>재고 전체 초기화</button>
      </div>

      <div className="sec-title">AI 연결</div>
      <div className="card" style={{ fontSize: 13, color: 'var(--sub)' }}>서버를 통해 연결됨 · 모델 {cfg?.model} (보조 {cfg?.fallback})</div>
    </>
  );
}
