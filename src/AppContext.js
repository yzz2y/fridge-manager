import { createContext, useContext } from 'react';

// 화면 전체가 같이 쓰는 상태와 동작 (재고, 화면 이동, 알림, 로딩, 로그인 정보)
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
