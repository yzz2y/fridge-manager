import { useRef } from 'react';

// 사라지는 동안에도 마지막 문구를 유지해서 빈 말풍선이 보이지 않게 한다
export default function Toast({ message }) {
  const last = useRef('');
  if (message) last.current = message;
  return <div className={'toast' + (message ? ' on' : '')}>{last.current}</div>;
}
