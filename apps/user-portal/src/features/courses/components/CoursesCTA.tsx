import { Link } from 'react-router-dom';

export function CoursesCTA() {
  return (
    <section className="courses-cta">
      <h2>还不确定从哪门课开始？</h2>
      <p>联系顾问匹配适合你的课程组合，或先登录查看已开通的录播。</p>
      <div className="courses-cta-actions">
        <Link to="/membership" className="shell-cta">
          了解会员
        </Link>
        <Link to="/login" className="shell-cta shell-cta-ghost">
          去登录
        </Link>
      </div>
    </section>
  );
}
