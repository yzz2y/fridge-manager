export const BASE_ZONES = ['냉장실', '문칸', '냉동실'];
export const TIME_OPTIONS = ['제한 없음', '15분', '30분', '1시간'];
export const MAX_PHOTOS = 6;

export const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 3) | 8).toString(16);
      });

// 모델이 붙인 확신도(높음/중간/낮음)를 화면 표시용 코드로
export const confOf = c => {
  const v = (c || '').trim();
  return v === '높음' ? 'high' : v === '낮음' ? 'low' : 'mid';
};

// '없음', '0', '0개'는 다 쓴 것으로 본다
export const isEmptyQty = q => {
  const v = (q || '').trim();
  return !v || v === '없음' || v === '0' || v === '0개';
};
