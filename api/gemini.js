// Vercel 서버리스 함수: POST /api/gemini (로그인한 사용자의 요청만 Gemini로 전달)
import { gemini } from './_lib/handlers.js';
export default gemini;
