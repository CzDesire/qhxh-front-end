import { useNavigate } from 'react-router-dom';

export function SprintEmpty() {
  const navigate = useNavigate();
  return (
    <div className="shell-empty">
      <div className="shell-kicker">
        <i /> 满绩冲刺
      </div>
      <h2>还没有交出去的卷</h2>
      <p>上传 PDF 或图片，指定一位在职老师。答案会绑在同一条任务上。</p>
      <button type="button" className="shell-cta" onClick={() => navigate('/sprint/new')}>
        上传作业
      </button>
    </div>
  );
}
