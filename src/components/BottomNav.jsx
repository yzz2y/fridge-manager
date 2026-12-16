import { useApp } from '../AppContext.js';

const TABS = [
  { id: 'fridge', icon: '🧊', label: '내 냉장고' },
  { id: 'add', icon: '📷', label: '재료 등록', also: ['review', 'sync'] },
  { id: 'recipe', icon: '🍳', label: '레시피' },
];

export default function BottomNav() {
  const { tab, go } = useApp();
  return (
    <nav>
      {TABS.map(t => (
        <button key={t.id} className={tab === t.id || t.also?.includes(tab) ? 'on' : ''} onClick={() => go(t.id)}>
          <span className="ic">{t.icon}</span>{t.label}
        </button>
      ))}
    </nav>
  );
}
