import { Navigate, useParams } from 'react-router-dom';

/**
 * 兼容旧路由 `/ielts/practice/:paperId`。
 * 新链路使用套题 setId 字符串路径。
 */
export default function PracticePage() {
  const { paperId, setId } = useParams<{ paperId?: string; setId?: string }>();
  const id = setId || paperId;
  if (!id) return <Navigate to="/ielts/practice" replace />;
  // 数字 paperId 映射到 mock 套题
  if (/^\d+$/.test(id)) {
    return <Navigate to={`/ielts/practice/2024-01-13/listening`} replace />;
  }
  return <Navigate to={`/ielts/practice/${id}`} replace />;
}
