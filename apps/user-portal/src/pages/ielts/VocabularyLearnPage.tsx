import { useSearchParams } from 'react-router-dom';
import StudyPage from '../vocabulary/StudyPage';

/**
 * PRD 路径：/ielts/vocabulary/learn?bookId=&mode=new|review
 * 直接复用 StudyPage（不再二次跳转到 /vocabulary/study，避免路由/鉴权分叉）。
 */
export default function VocabularyLearnPage() {
  const [searchParams] = useSearchParams();
  // StudyPage 同时支持 query bookId 与 path param；此处注入 path 兼容
  const bookId = searchParams.get('bookId') || '';
  // 通过 key 强制在 book/mode 变化时重挂载
  const mode = searchParams.get('mode') || 'new';
  return <StudyPage key={`${bookId}-${mode}`} />;
}
