import { useState } from 'react';
import { useApp } from '../AppContext.js';

function ItemRow({ item }) {
  const { inventory, toast } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [qty, setQty] = useState(item.qty);

  function save() {
    if (!name.trim()) return toast('이름을 입력해주세요');
    inventory.update(d => {
      const it = d.items.find(i => i.id === item.id);
      it.name = name.trim(); it.qty = qty.trim() || '보통';
    });
    setEditing(false);
  }
  function remove() {
    inventory.update(d => { d.items = d.items.filter(i => i.id !== item.id); });
    toast('삭제했어요');
  }

  if (editing) return (
    <div className="item" style={{ gap: 6 }}>
      <input type="text" id="en" value={name} onChange={e => setName(e.target.value)} style={{ flex: 1.4 }} />
      <input type="text" id="eq" value={qty} onChange={e => setQty(e.target.value)} style={{ flex: 1 }} />
      <button className="edit" onClick={save}>저장</button>
    </div>
  );
  return (
    <div className="item">
      <div className="nm"><div className="n">{item.name}</div><div className="q">{item.qty}</div></div>
      <button className="edit" onClick={() => { setName(item.name); setQty(item.qty); setEditing(true); }}>수정</button>
      <button className="del" onClick={remove}>✕</button>
    </div>
  );
}

export default function FridgePage() {
  const { inventory, go, fridgeZone, setFridgeZone, setAddState } = useApp();
  const { items, zones } = inventory;
  const zone = fridgeZone !== '전체' && zones.includes(fridgeZone) ? fridgeZone : '전체';

  if (!items.length) return (
    <div className="card empty">
      <div className="big">🧊</div>냉장고가 비어 있어요.<br />사진을 찍어서 재료를 등록해보세요.<br /><br />
      <button className="btn" onClick={() => go('add')}>📷 재료 등록하기</button>
    </div>
  );

  const names = [...new Set(items.map(i => i.name))];
  const startSync = z => { setAddState({ mode: 'sync', zone: z, photos: [] }); go('add'); };
  const startAdd = z => { setAddState({ mode: 'new', zone: z, photos: [] }); go('add'); };
  const zoneItems = items.filter(i => i.zone === zone);

  return (
    <>
      <div className="stat">
        <div><b>{names.length}</b>보관 중인 재료</div>
        <div><b>{zones.filter(z => items.some(i => i.zone === z)).length}</b>등록된 칸</div>
      </div>

      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={'chip' + (zone === '전체' ? ' on' : '')} onClick={() => setFridgeZone('전체')}>전체</button>
        {zones.map(z => {
          const n = items.filter(i => i.zone === z).length;
          return (
            <button key={z} className={'chip' + (zone === z ? ' on' : '')} onClick={() => setFridgeZone(z)}>
              {z}{n > 0 && <span style={{ color: 'var(--sub)', fontWeight: 500 }}> {n}</span>}
            </button>
          );
        })}
      </div>

      {zone === '전체' ? (
        // 재료별 합산 보기: 같은 이름은 한 줄로, 수량은 칸별 표현을 그대로 이어서 표시
        <div className="card">
          {names.map(n => {
            const list = items.filter(i => i.name === n).sort((a, b) => zones.indexOf(a.zone) - zones.indexOf(b.zone));
            const zl = zones.filter(z => list.some(i => i.zone === z));
            return (
              <div className="item" key={n}>
                <div className="nm"><div className="n">{n}</div><div className="q">{list.map(i => i.qty).join(' + ')}</div></div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {zl.map(z => <button key={z} className="chip static" style={{ cursor: 'pointer' }} onClick={() => setFridgeZone(z)}>{z}</button>)}
                </div>
              </div>
            );
          })}
          <div style={{ fontSize: 12, color: 'var(--sub)', marginTop: 8 }}>칸 이름을 누르면 그 칸의 재료를 수정하거나 동기화할 수 있어요.</div>
        </div>
      ) : (
        <div className="card">
          <div className="zone-h">{zone}
            <span>{zoneItems.length}개 품목
              {zoneItems.length > 0 && <> · <button className="edit" style={{ padding: '0 2px' }} onClick={() => startSync(zone)}>🔄 이 칸 동기화</button></>}
            </span>
          </div>
          {!zoneItems.length && (
            <div className="empty" style={{ padding: 18 }}>이 칸에 등록된 재료가 없어요.<br /><br />
              <button className="btn small" onClick={() => startAdd(zone)}>📷 이 칸 등록하기</button>
            </div>
          )}
          {zoneItems.map(i => <ItemRow key={i.id} item={i} />)}
        </div>
      )}

      <button className="btn ghost" onClick={() => go('recipe')}>🍳 이 재료로 레시피 추천받기</button>
    </>
  );
}
