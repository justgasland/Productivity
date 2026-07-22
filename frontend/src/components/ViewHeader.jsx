import { Cube, CaretRight } from '@phosphor-icons/react';
import NotificationBell from './NotificationBell';
import UserMenu from './UserMenu';

// Accurate breadcrumb trail: Space / Section [/ Page] ... actions | bell | avatar
export default function ViewHeader({ space = 'Team', section, sectionIcon: SectionIcon, page, right }) {
  return (
    <div className="view-head">
      <span className="crumb">
        <span className="crumb-icon">
          <Cube weight="fill" />
        </span>
        {space}
      </span>
      {section && (
        <>
          <CaretRight className="crumb-sep" size={11} />
          <span className={`crumb${page ? '' : ' current'}`}>
            {SectionIcon && <SectionIcon size={14} style={{ color: page ? undefined : 'var(--brand)' }} />}
            {section}
          </span>
        </>
      )}
      {page && (
        <>
          <CaretRight className="crumb-sep" size={11} />
          <span className="crumb current">{page}</span>
        </>
      )}
      <div className="view-head-spacer" />
      {right}
      <NotificationBell />
      <UserMenu />
    </div>
  );
}
