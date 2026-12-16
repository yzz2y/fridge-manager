import { useCallback, useRef, useState } from 'react';
import { BASE_ZONES } from './constants.js';

// 재고 상태 + Supabase 저장
// 화면은 바로 바꾸고, DB에는 마지막 저장 상태와 비교한 변경분만 보낸다 (추가·수정 = upsert, 삭제 = delete)
const rowOf = i => ({ id: i.id, name: i.name, qty: i.qty, zone: i.zone, source: i.source || 'ai' });
const EMPTY = { items: [], zones: [] };

export function useInventory(onError) {
  const [inv, setInv] = useState(EMPTY);
  const current = useRef(EMPTY);
  const synced = useRef({ items: new Map(), zones: new Set() });
  const queue = useRef(Promise.resolve());
  const sbRef = useRef(null);

  const mark = s => {
    synced.current = { items: new Map(s.items.map(i => [i.id, JSON.stringify(rowOf(i))])), zones: new Set(s.zones) };
  };
  const commit = s => { current.current = s; setInv(s); };

  const load = useCallback(async sb => {
    sbRef.current = sb;
    const [it, zn] = await Promise.all([
      sb.from('items').select('id,name,qty,zone,source').order('created_at'),
      sb.from('zones').select('name').order('created_at'),
    ]);
    if (it.error) throw it.error;
    if (zn.error) throw zn.error;
    const zones = zn.data.map(z => z.name);
    for (const i of it.data) if (!BASE_ZONES.includes(i.zone) && !zones.includes(i.zone)) zones.push(i.zone);
    const s = { items: it.data, zones };
    mark(s); commit(s);
  }, []);

  const clear = useCallback(() => { mark(EMPTY); commit(EMPTY); }, []);

  // fn(draft): draft.items / draft.zones를 직접 바꾼다
  const update = useCallback(fn => {
    const draft = { items: current.current.items.map(i => ({ ...i })), zones: [...current.current.zones] };
    fn(draft);
    commit(draft);

    const sb = sbRef.current;
    const prev = synced.current;
    const upserts = draft.items.filter(i => prev.items.get(i.id) !== JSON.stringify(rowOf(i))).map(rowOf);
    const ids = new Set(draft.items.map(i => i.id));
    const dels = [...prev.items.keys()].filter(id => !ids.has(id));
    const zAdd = draft.zones.filter(z => !prev.zones.has(z));
    const zDel = [...prev.zones].filter(z => !draft.zones.includes(z));
    mark(draft);
    if (!sb || (!upserts.length && !dels.length && !zAdd.length && !zDel.length)) return;

    queue.current = queue.current.then(async () => {
      const jobs = [];
      if (upserts.length) jobs.push(sb.from('items').upsert(upserts));
      if (dels.length) jobs.push(sb.from('items').delete().in('id', dels));
      if (zAdd.length) jobs.push(sb.from('zones').upsert(zAdd.map(name => ({ name })), { onConflict: 'user_id,name' }));
      if (zDel.length) jobs.push(sb.from('zones').delete().in('name', zDel));
      const out = await Promise.all(jobs);
      const err = out.find(r => r.error);
      if (err) { console.error(err.error); onError?.('저장에 실패했어요. 새로고침 후 다시 시도해주세요'); }
    });
  }, [onError]);

  const allZones = [...BASE_ZONES, ...inv.zones];
  return { items: inv.items, customZones: inv.zones, zones: allZones, load, clear, update };
}
