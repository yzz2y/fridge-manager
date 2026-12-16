import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { promptRecipe } from '../lib/prompts.js';
import { TIME_OPTIONS } from '../lib/constants.js';
import CookedSheet from '../components/CookedSheet.jsx';

export default function RecipePage() {
  const { inventory, recipeState: S, setRecipeState, go, setLoadingMsg, ai } = useApp();
  const [cooking, setCooking] = useState(null);   // '이거 만들었어요'를 누른 레시피
  const set = p => setRecipeState(s => ({ ...s, ...p }));
  const names = [...new Set(inventory.items.map(i => i.name))];

  if (!inventory.items.length) return (
    <div className="card empty"><div className="big">🍳</div>먼저 냉장고 재료를 등록해주세요.<br /><br />
      <button className="btn" onClick={() => go('add')}>📷 재료 등록하기</button></div>
  );

  const togglePick = n => set({ pick: S.pick.includes(n) ? S.pick.filter(x => x !== n) : [...S.pick, n] });

  async function getRecipes() {
    setLoadingMsg('냉장고 재료로 만들 수 있는 요리를 찾고 있어요…');
    try {
      const { json, model } = await ai([{ text: promptRecipe(inventory.items, S.pick.filter(n => names.includes(n)), S.time) }]);
      set({ list: json['레시피'] || json.recipes || (Array.isArray(json) ? json : []), model });
    } catch (e) { console.error(e); alert('레시피 추천에 실패했어요.\n' + e.message); }
    setLoadingMsg('');
  }

  return (
    <>
      <div className="sec-title">꼭 쓰고 싶은 재료 (선택)</div>
      <div className="chips">
        {names.map(n => <button key={n} className={'chip' + (S.pick.includes(n) ? ' on' : '')} onClick={() => togglePick(n)}>{n}</button>)}
      </div>
      <div className="sec-title">최대 조리 시간</div>
      <div className="chips">
        {TIME_OPTIONS.map(t => <button key={t} className={'chip' + (S.time === t ? ' on' : '')} onClick={() => set({ time: t })}>{t}</button>)}
      </div>
      <div style={{ height: 14 }} />
      <button className="btn" onClick={getRecipes}>✨ 레시피 추천받기</button>

      {S.list && <>
        <div className="sec-title">추천 레시피 {S.list.length}개 {S.model && <span style={{ fontWeight: 500 }}>{S.model}</span>}</div>
        {S.list.map((r, k) => {
          const miss = (r['부족한재료'] || []).filter(Boolean);
          return (
            <div className="card recipe" key={k}>
              <h3>{r['이름']}</h3>
              <div className="tm">⏱ {r['조리시간'] || '-'}</div>
              <div className="lbl">냉장고에 있는 재료</div>
              <div className="chips">{(r['사용재료'] || []).map((u, j) => <span key={j} className="chip static on">{u['품목명']} {u['사용량'] || ''}</span>)}</div>
              {miss.length > 0 && <>
                <div className="lbl">부족한 재료</div>
                <div className="chips">{miss.map((m, j) => <span key={j} className="chip static miss">🛒 {m}</span>)}</div>
              </>}
              <details><summary>조리 순서 보기</summary><ol>{(r['조리순서'] || []).map((s, j) => <li key={j}>{s}</li>)}</ol></details>
              <div style={{ height: 12 }} />
              <button className="btn" onClick={() => setCooking(r)}>🍽 이거 만들었어요</button>
            </div>
          );
        })}
      </>}

      {cooking && <CookedSheet recipe={cooking} onClose={() => setCooking(null)} onDone={() => { setCooking(null); set({ list: null }); go('fridge'); }} />}
    </>
  );
}
