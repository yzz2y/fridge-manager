// 사진 미리보기 격자 (onRemove가 있으면 지우기 버튼 표시)
export default function Thumbs({ srcs, onRemove, style }) {
  if (!srcs.length) return null;
  return (
    <div className="thumbs" style={style}>
      {srcs.map((src, k) => (
        <div className="t" key={k}>
          <img src={src} alt={`사진 ${k + 1}`} />
          {onRemove && <button className="x" onClick={() => onRemove(k)}>✕</button>}
        </div>
      ))}
    </div>
  );
}
