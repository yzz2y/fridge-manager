import { useEffect } from 'react';
import { useApp } from '../AppContext.js';
import { uid } from '../lib/constants.js';
import Thumbs from '../components/Thumbs.jsx';
import ConfBadge from '../components/ConfBadge.jsx';

// 인식 결과 확인: AI 결과는 제안일 뿐, 사용자가 확인·수정한 것만 저장된다
export default function ReviewPage() {
  const { review: R, setReview, inventory, setAddState, go, toast } = useApp();
  useEffect(() => { if (!R) go('add'); }, [R, go]);
  if (!R) return null;

  const setRows = fn => setReview(r => ({ ...r, rows: fn(r.rows) }));
  const patchRow = (key, patch) => setRows(rows => rows.map(r => (r.key === key ? { ...r, ...patch } : r)));

  const nUnk = R.rows.filter(r => r.conf === 'unk').length;
  const nChk = R.rows.filter(r => r.conf === 'mid' || r.conf === 'low').length;
  const seen = new Set(), dups = new Set();
  for (const r of R.rows) { const n = r.name.trim(); if (n) (seen.has(n) ? dups.add(n) : seen.add(n)); }
  const hasEmpty = R.rows.some(r => !r.name.trim());

  function commit() {
    let added = 0, updated = 0;
    inventory.update(d => {
      for (const r of R.rows) {
        const name = r.name.trim(); if (!name) continue;
        const ex = d.items.find(i => i.zone === R.zone && i.name === name);
        if (ex) { ex.qty = r.qty || '보통'; updated++; }
        else { d.items.push({ id: uid(), name, qty: r.qty || '보통', zone: R.zone, source: r.conf === 'user' ? 'user' : 'ai' }); added++; }
      }
    });
    setReview(null);
    setAddState(s => ({ ...s, photos: [] }));
    go('fridge');
    toast(`${added}개 추가${updated ? `, ${updated}개 수량 갱신` : ''}했어요`);
  }

  return (
    <>
      <div className="card" style={{ padding: '12px 14px' }}><div className="zone-h">📍 {R.zone}<span>{R.rows.length}개 인식</span></div></div>
      <Thumbs srcs={R.thumbs} style={{ margin: '-4px 0 12px' }} />
      {R.model && <div className="model-tag">인식 모델: {R.model}</div>}

      {nUnk > 0 && <div className="notice bad">🫙 내용물이 안 보이는 용기 {nUnk}개가 있어요. 뚜껑을 열어 확인하고 이름을 직접 입력해주세요.</div>}
      {nChk > 0 && <div className="notice warn">👀 AI가 확실하지 않은 재료 {nChk}개를 노란색으로 표시했어요. 이름과 수량이 맞는지 확인해주세요.</div>}
      {!R.rows.length && <div className="notice warn">🔍 사진에서 인식된 재료가 없어요. 칸을 좀 더 가까이 다시 찍거나, 아래에서 직접 추가해주세요.</div>}
      {dups.size > 0 && <div className="notice warn" id="dupNote">👯 같은 이름의 재료가 두 번 이상 나왔어요. 실제로 따로 있는 거라면 수량을 합쳐서 한 줄로, 같은 걸 두 번 센 거라면 하나를 지워주세요.</div>}
      <div className="notice info">🙈 다른 재료에 가려져 안 찍힌 재료가 있다면 꺼내서 다시 찍거나 아래에서 직접 추가해주세요.</div>

      <div className="card">
        <div className="legend">
          <span><i style={{ background: 'var(--brand-weak)' }} />확실</span>
          <span><i style={{ background: '#f6e3b8' }} />확인 필요</span>
          <span><i style={{ background: '#f5c9c3' }} />직접 입력 필요</span>
        </div>
        {R.rows.map(r => {
          const isDup = dups.has(r.name.trim());
          const cls = r.conf === 'unk' ? 'unk' : r.conf === 'low' ? 'low' : (r.conf === 'mid' || isDup) ? 'mid' : '';
          return (
            <div className={'ck ' + cls} key={r.key}>
              <input type="text" value={r.name} placeholder={r.conf === 'unk' ? '예: 김치, 멸치볶음' : '재료 이름'}
                onChange={e => patchRow(r.key, { name: e.target.value })} />
              <input type="text" value={r.qty} onChange={e => patchRow(r.key, { qty: e.target.value })} />
              <button className="del" onClick={() => setRows(rows => rows.filter(x => x.key !== r.key))}>✕</button>
              <div className="meta">
                <ConfBadge conf={r.conf} />
                {isDup && <> <span className="badge mid dupb">같은 이름이 또 있어요 · 합치거나 하나를 지워주세요</span></>}
              </div>
            </div>
          );
        })}
        <button className="btn ghost small" style={{ marginTop: 6 }}
          onClick={() => setRows(rows => [...rows, { key: uid(), name: '', qty: '1개', conf: 'user' }])}>＋ 재료 직접 추가</button>
      </div>

      <button className="btn" id="saveBtn" disabled={hasEmpty || !R.rows.length} onClick={commit}>
        {hasEmpty ? '이름이 빈 재료를 입력해주세요' : `✅ ${R.zone}에 저장하기`}
      </button>
      <div style={{ height: 8 }} />
      <button className="btn ghost" onClick={() => { setReview(null); go('add'); }}>다시 찍기</button>
    </>
  );
}
