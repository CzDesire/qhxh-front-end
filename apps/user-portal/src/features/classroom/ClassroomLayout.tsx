import { NavLink, Outlet } from 'react-router-dom';
import './classroom.css';

const TABS = [
  { to: '/classroom/schedule', label: '课表' },
  { to: '/classroom/lesson-plans', label: '教案' },
  { to: '/classroom/materials', label: '资料' },
  { to: '/classroom/homework', label: '作业' },
] as const;

export default function ClassroomLayout() {
  return (
    <div className="classroom-page">
      <div className="classroom-hero">
        <h1>我的课堂</h1>
        <p>查看课表、教案、资料，并提交老师布置的作业</p>
        <nav className="classroom-tabs" aria-label="课堂分区">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) => `classroom-tab${isActive ? ' is-active' : ''}`}
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="classroom-body">
        <Outlet />
      </div>
    </div>
  );
}
