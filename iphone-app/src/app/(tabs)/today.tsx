import { useApp } from '../../lib/store';
import { FanToday } from '../../ui/FanToday';
import { OrganizerToday } from '../../ui/OrganizerToday';
import { TeamToday } from '../../ui/TeamToday';

export default function Today() {
  const role = useApp((s) => s.session?.role);
  return role === 'org' ? <OrganizerToday /> : role === 'fan' ? <FanToday /> : <TeamToday />;
}
