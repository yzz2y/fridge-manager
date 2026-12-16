// 확신도 표시 배지
const LABELS = {
  high: ['high', '확신도 높음'],
  mid: ['mid', '확신도 중간 · 확인해주세요'],
  low: ['low', '확신도 낮음 · 확인해주세요'],
  unk: ['unk', '용기 속 재료 · 이름을 입력해주세요'],
  user: ['user', '직접 입력'],
};

export default function ConfBadge({ conf, hideHigh }) {
  if (hideHigh && conf === 'high') return null;
  const v = LABELS[conf];
  return v ? <span className={'badge ' + v[0]}>{v[1]}</span> : null;
}
