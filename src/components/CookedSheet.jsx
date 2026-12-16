import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { isEmptyQty } from '../lib/constants.js';

// 요리 후 차감: AI가 제안한 '사용 후 수량'을 사용자가 고쳐서 반영
export default function CookedSheet({ recipe, onClose, onDone }) {
  const { inventory, toast } = useApp();
  const [rows, setRows] = useState(() => (recipe['사용재료'] || []).map(u => {
    const it = inventory.items.find(i => i.id === u.id) || inventory.items.find(i => i.name === u['품목명']);
    return it ? { id: it.id, name: it.name, before: it.qty, after: u['사용후수량'] || it.qty, on: true } : null;
  }).filter(Boolean));
  const patch = (id, p) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...p } : r)));

  function apply() {
    let n = 0, gone = 0;
    inventory.update(d => {
      for (const r of rows) {
        if (!r.on) continue;
        if (isEmptyQty(r.after)) { d.items = d.items.filter(i => i.id !== r.id); gone++; }
        else { const it = d.items.find(i => i.id === r.id); if (it) { it.qty = r.after.trim(); n++; } }
      }
    });
    onDone();
    toast(`${n}개 수량 변경${gone ? `, ${gone}개 다 씀` : ''}`);
  }

  return (
    <>
      <div className="sheet-bg" onClick={onClose} />
      <div className="sheet">
        <h2>🍽 {recipe['이름']} 완성!</h2>
        <div className="s">AI가 사용한 재료만큼 재고 차감을 제안했어요. 다르면 고쳐서 반영해주세요. '없음'이면 냉장고에서 빠져요.</div>
        <div className="card">
          {!rows.length && <div className="empty" style={{ padding: 14 }}>차감할 재고가 없어요.</div>}
          {rows.map(r => (
            <div className="dd" key={r.id}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="checkbox" checked={r.on} onChange={e => patch(r.id, { on: e.target.checked })} />{r.name}
              </label>
              <div className="b">{r.before}</div><div style={{ color: 'var(--sub)' }}>→</div>
              <input type="text" value={r.after} onChange={e => patch(r.id, { after: e.target.value })} />
            </div>
          ))}
        </div>
        <button className="btn" onClick={apply}>재고에 반영하기</button>
        <div style={{ height: 8 }} />
        <button className="btn ghost" onClick={onClose}>취소</button>
      </div>
    </>
  );
}
