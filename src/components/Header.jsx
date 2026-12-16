import { useApp } from '../AppContext.js';

const TITLES = {
  fridge: ['내 냉장고', '자취생 냉장고 매니저'],
  add: ['재료 등록', '사진으로 한 번에 등록'],
  review: ['인식 결과 확인', '저장 전에 한 번만 확인해주세요'],
  sync: ['동기화 결과 확인', '바뀐 점만 골라서 반영해요'],
  recipe: ['레시피 추천', '냉장고 재료로 뭐 해먹지?'],
  settings: ['설정', '계정 · 냉장고 칸 · 데이터'],
};

export default function Header() {
  const { tab, go } = useApp();
  const [title, sub] = TITLES[tab] || ['', ''];
  return (
    <header>
      <div>
        <h1 id="hTitle">{title}</h1>
        <div className="sub">{sub}</div>
      </div>
      <button className="icon-btn" title="설정" id="gearBtn" onClick={() => go('settings')}>⚙️</button>
    </header>
  );
}
