import { useRef, useState } from 'react';
import { useApp } from '../AppContext.js';
import { readImage, toParts } from '../lib/image.js';
import { PROMPT_RECOGNIZE, promptSync } from '../lib/prompts.js';
import { MAX_PHOTOS, BASE_ZONES, confOf, uid } from '../lib/constants.js';
import Thumbs from '../components/Thumbs.jsx';

export default function AddPage() {
  const { inventory, addState, setAddState, setReview, setSyncResult, go, toast, setLoadingMsg, ai } = useApp();
  const { mode, photos } = addState;
  const zone = inventory.zones.includes(addState.zone) ? addState.zone : BASE_ZONES[0];
  const sync = mode === 'sync';
  const zoneItems = inventory.items.filter(i => i.zone === zone);
  const [addingZone, setAddingZone] = useState(false);
  const [newZone, setNewZone] = useState('');
  const fileRef = useRef(null);

  const set = patch => setAddState(s => ({ ...s, ...patch }));

  function addZone() {
    const n = newZone.trim();
    if (!n) return toast('칸 이름을 입력해주세요');
    if (inventory.zones.includes(n)) return toast('이미 있는 칸이에요');
    inventory.update(d => { d.zones.push(n); });
    set({ zone: n }); setAddingZone(false); setNewZone('');
    toast(`'${n}' 칸을 추가했어요`);
  }

  async function addPhotos(files) {
    setLoadingMsg('사진 준비 중…');
    const next = [...photos];
    try {
      for (const f of files) {
        if (next.length >= MAX_PHOTOS) { toast(`한 칸에 사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요`); break; }
        next.push(await readImage(f));
      }
    } catch { toast('사진을 읽지 못했어요'); }
    set({ photos: next });
    setLoadingMsg('');
    if (fileRef.current) fileRef.current.value = '';
  }

  async function recognize() {
    setLoadingMsg('AI가 냉장고 속 재료를 찾고 있어요…');
    try {
      const { json, model } = await ai([{ text: PROMPT_RECOGNIZE }, ...toParts(photos)]);
      const arr = Array.isArray(json) ? json : (json.items || json['식재료'] || []);
      const rows = arr.map(o => {
        const name = (o['품목명'] || '').trim();
        const unk = !name || name.includes('알 수 없음');
        return { key: uid(), name: unk ? '' : name, qty: (o['수량'] || '보통').trim(), conf: unk ? 'unk' : confOf(o['확신도']) };
      });
      setReview({ zone, rows, model, thumbs: photos.map(p => p.dataUrl) });
      go('review');
    } catch (e) { console.error(e); alert('인식에 실패했어요.\n' + e.message); }
    setLoadingMsg('');
  }

  async function runSync() {
    setLoadingMsg('기존 재고와 새 사진을 비교하고 있어요…');
    try {
      const { json, model } = await ai([{ text: promptSync(zone, zoneItems) }, ...toParts(photos)]);
      const find = o => zoneItems.find(i => i.id === o.id) || zoneItems.find(i => i.name === o['품목명']);
      const add = (json['새로생김'] || []).map(o => {
        const n = (o['품목명'] || '').trim(); const unk = !n || n.includes('알 수 없음');
        return { key: uid(), name: unk ? '' : n, qty: (o['수량'] || '보통').trim(), conf: unk ? 'unk' : confOf(o['확신도']), on: true };
      });
      const chg = (json['수량변함'] || []).map(o => { const it = find(o); return it && { key: uid(), id: it.id, name: it.name, before: it.qty, after: (o['새수량'] || it.qty).trim(), conf: confOf(o['확신도']), on: true }; }).filter(Boolean);
      const gone = (json['없어짐'] || []).map(o => { const it = find(o); return it && { key: uid(), id: it.id, name: it.name, before: it.qty, conf: confOf(o['확신도']), on: true }; }).filter(Boolean);
      setSyncResult({ zone, add, chg, gone, model, thumbs: photos.map(p => p.dataUrl) });
      go('sync');
    } catch (e) { console.error(e); alert('동기화에 실패했어요.\n' + e.message); }
    setLoadingMsg('');
  }

  function manualStart() {
    setReview({ zone, rows: [{ key: uid(), name: '', qty: '1개', conf: 'user' }], model: '', thumbs: [] });
    go('review');
  }

  return (
    <>
      <div className="row-gap" style={{ marginBottom: 4 }}>
        <button className={'chip' + (!sync ? ' on' : '')} style={{ flex: 1 }} onClick={() => set({ mode: 'new' })}>📷 새로 등록</button>
        <button className={'chip' + (sync ? ' on' : '')} style={{ flex: 1 }} onClick={() => set({ mode: 'sync' })}>🔄 동기화 (다시 찍기)</button>
      </div>
      {sync && <div className="notice info" style={{ marginTop: 10 }}>🔄 등록해둔 칸을 다시 찍으면 기존 재고와 비교해서 <b>새로 보여요 / 달라졌어요 / 안 보였어요</b> 후보를 알려드려요. 체크한 것만 반영돼요.</div>}

      <div className="sec-title">1. 어느 칸을 찍을까요?</div>
      <div className="chips">
        {inventory.zones.map(z => <button key={z} className={'chip' + (zone === z ? ' on' : '')} onClick={() => set({ zone: z })}>{z}</button>)}
        {!sync && (addingZone ? (
          <span style={{ display: 'flex', gap: 6, width: '100%', marginTop: 4 }}>
            <input type="text" id="newZone" autoFocus placeholder="예: 야채칸, 김치냉장고" style={{ flex: 1 }}
              value={newZone} onChange={e => setNewZone(e.target.value)} onKeyDown={e => e.key === 'Enter' && addZone()} />
            <button className="btn small" onClick={addZone}>추가</button>
            <button className="btn small ghost" onClick={() => setAddingZone(false)}>취소</button>
          </span>
        ) : (
          <button className="chip" style={{ borderStyle: 'dashed', color: 'var(--sub)' }} onClick={() => setAddingZone(true)}>＋ 칸 추가</button>
        ))}
      </div>

      <div className="sec-title">2. 그 칸의 사진을 올려주세요</div>
      <div className="notice info">📌 촬영 가이드: 한 번에 한 칸씩, 문을 활짝 열고 정면에서 찍어주세요. 서랍은 열어서 한 장 더 찍고, 뒤쪽에 가려진 재료는 앞으로 꺼내서 찍으면 더 정확해요.</div>
      <label className="drop" htmlFor="file">
        <div style={{ fontSize: 30 }}>📷</div><b>사진 선택 / 촬영</b><br /><span style={{ fontSize: 12 }}>여러 장 선택 가능 (최대 {MAX_PHOTOS}장)</span>
      </label>
      <input id="file" ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => addPhotos([...e.target.files])} />
      <Thumbs srcs={photos.map(p => p.dataUrl)} onRemove={k => set({ photos: photos.filter((_, i) => i !== k) })} />

      <div style={{ height: 16 }} />
      {sync ? (
        <>
          {zoneItems.length
            ? <div className="model-tag" style={{ textAlign: 'left', margin: '0 0 8px' }}>{zone}의 기존 재고 {zoneItems.length}개와 비교해요</div>
            : <div className="notice warn">{zone}에 등록된 재고가 없어요. 처음이라면 '새로 등록'을 이용해주세요.</div>}
          <button className="btn" disabled={!photos.length || !zoneItems.length} onClick={runSync}>🔄 기존 재고와 비교하기 ({photos.length}장)</button>
        </>
      ) : (
        <>
          <button className="btn" disabled={!photos.length} onClick={recognize}>🔍 AI로 재료 인식하기 ({photos.length}장)</button>
          <div className="sec-title">또는</div>
          <button className="btn ghost" onClick={manualStart}>✏️ 사진 없이 직접 입력하기</button>
        </>
      )}
    </>
  );
}
