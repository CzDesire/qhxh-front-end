import { Navigate } from 'react-router-dom';
import { contentPaths } from '../../routes/contentPaths';

/** 机经已改为资料库，旧新建/编辑表单入口重定向。 */
export default function JijingFormPage() {
  return <Navigate to={contentPaths.toolsJijing} replace />;
}
