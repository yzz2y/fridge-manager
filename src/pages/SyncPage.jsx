import { useEffect } from 'react';
import { useApp } from '../AppContext.js';
import { uid, isEmptyQty } from '../lib/constants.js';
import Thumbs from '../components/Thumbs.jsx';
import ConfBadge from '../components/ConfBadge.jsx';

// 동기화 결과: 새로 보여요 / 달라졌어요 / 안 보였어요 중 체크한 항목만 반영
export default function SyncPage() {
  const { syncResult: R, setSyncResult, inventory, setAddState, go, toast } = useApp();
  useEffect(() => { if (!R) go('add'); }, [R, go]);
  if (!R) return null;

  const patch = (group, key, p) => setSyncResult(r => ({ ...r, [group]: r[group].map(x => (x.key === key ? { ...x, ...p } : x)) }));
  const total = R.add.length + R.chg.length + R.gone.length;
  const done = () => { setSyncResult(null); setAddState(s => ({ ...s, photos: [] })); go('fridge'); };

  const Check = ({ group, row }) => (
    <input type="checkbox" checked={row.on} style={{ width: 18, height: 18 }} onChange={e => patch(group, row.key, { on: e.target.checked })} />
  );

  const header = (
    <>
      <div className="card" style={{ padding: '12px 14px' }}><div className="zone-h">🔄 {R.zone}<span>변경 후보 {total}개</span></div></div>
      <Thumbs srcs={R.thumbs} style={{ margin: '-4px 0 12px' }} />
      {R.model && <div className="model-tag">비교 모델: {R.model}</div>}
    </>
  );
  if (!total) return (
    <>{header}<div className="card empty">달라진 점이 없어요. 재고가 최신 상태예요 👍</div>
      <button className="btn" onClick={done}>내 냉장고로</button></>
  );

  const selected = [...R.add, ...R.chg, ...R.gone].filter(r => r.on).length;
  const hasEmpty = R.add.some(r => r.on && !r.name.trim());

  function apply() {
    let a = 0, c = 0, g = 0;
    inventory.update(d => {
      for (const r of R.add) {
        if (!r.on || !r.name.trim()) continue;
        const name = r.name.trim();
        const ex = d.items.find(i => i.zone === R.zone && i.name === name);
        if (ex) ex.qty = r.qty || '보통';
        else d.items.push({ id: uid(), name, qty: r.qty || '보통', zone: R.zone, source: 'ai' });
        a++;
      }
      for (const r of R.chg) {
        if (!r.on) continue;
        const it = d.items.find(i => i.id === r.id); if (!it) continue;
        if (isEmptyQty(r.after)) { d.items = d.items.filter(i => i.id !== r.id); g++; }
        else { it.qty = r.after.trim(); c++; }
      }
      for (const r of R.gone) {
        if (!r.on) continue;
        d.items = d.items.filter(i => i.id !== r.id); g++;
      }
    });
    done();
    toast(`추가 ${a} · 변경 ${c} · 삭제 ${g}`);
  }

  return (
    <>
      {header}
      <div className="notice info">체크한 항목만 반영되고, 체크를 끈 항목은 기존 값을 그대로 유지해요.</div>

      {R.add.length > 0 && <>
        <div className="sec-title">➕ 새로 보여요 ({R.add.length})</div>
        <div className="card">
          {R.add.map(r => (
            <div key={r.key} className={'ck ' + (r.conf === 'unk' ? 'unk' : r.conf === 'high' ? '' : r.conf)} style={{ gridTemplateColumns: '24px 1fr 86px' }}>
              <Check group="add" row={r} />
              <input type="text" value={r.name} placeholder={r.conf === 'unk' ? '예: 김치, 멸치볶음' : '재료 이름'} onChange={e => patch('add', r.key, { name: e.target.value })} />
              <input type="text" value={r.qty} onChange={e => patch('add', r.key, { qty: e.target.value })} />
              <div className="meta"><ConfBadge conf={r.conf} hideHigh /></div>
            </div>
          ))}
        </div>
      </>}

      {R.chg.length > 0 && <>
        <div className="sec-title">🔁 달라졌어요 ({R.chg.length})</div>
        <div className="card">
          {R.chg.map(r => (
            <div key={r.key}>
              <div className="dd" style={{ gridTemplateColumns: '24px 1fr 64px 16px 86px' }}>
                <Check group="chg" row={r} /><div>{r.name}</div>
                <div className="b">{r.before}</div><div style={{ color: 'var(--sub)' }}>→</div>
                <input type="text" value={r.after} onChange={e => patch('chg', r.key, { after: e.target.value })} />
              </div>
              {r.conf !== 'high' && <div style={{ padding: '4px 0 6px 30px' }}><ConfBadge conf={r.conf} /></div>}
            </div>
          ))}
        </div>
      </>}

      {R.gone.length > 0 && <>
        <div className="sec-title">👻 안 보였어요 ({R.gone.length})</div>
        <div className="card">
          {R.gone.map(r => (
            <div key={r.key} className="dd" style={{ gridTemplateColumns: '24px 1fr auto' }}>
              <Check group="gone" row={r} />
              <div><s style={{ color: 'var(--sub)' }}>{r.name}</s> <span style={{ fontSize: 12, color: 'var(--sub)' }}>{r.before}</span></div>
              <div style={{ fontSize: 12, color: 'var(--bad)' }}>삭제</div>
            </div>
          ))}
          <div style={{ fontSize: 12, color: 'var(--sub)', marginTop: 8 }}>다 먹었거나 버린 재료라면 체크한 채로 두세요. 다른 칸에 옮겼거나 가려진 거라면 체크를 꺼주세요.</div>
        </div>
      </>}

      <button className="btn" id="syncBtn" disabled={hasEmpty || !selected} onClick={apply}>
        {hasEmpty ? '이름이 빈 재료를 입력해주세요' : selected ? `✅ 선택한 변경 ${selected}개 반영하기` : '반영할 항목을 선택해주세요'}
      </button>
      <div style={{ height: 8 }} />
      <button className="btn ghost" onClick={() => { setSyncResult(null); go('add'); }}>다시 찍기</button>
    </>
  );
}
