import { AcademicRank } from './academic-rank';

export type MonitoringTab = 'ALL' | AcademicRank | 'INCOMPLETE';

export function getMonitoringTabLabel(tab: MonitoringTab): string {
  switch (tab) {
    case 'ALL':
      return 'Tất cả';
    case AcademicRank.EXCELLENT:
      return 'Xuất sắc';
    case AcademicRank.GOOD:
      return 'Tốt';
    case AcademicRank.FAIR:
      return 'Khá';
    case AcademicRank.PASS:
      return 'Đạt';
    case AcademicRank.FAIL:
      return 'Chưa đạt';
    case 'INCOMPLETE':
      return 'Chưa đầy đủ';
    default:
      return 'N/A';
  }
}

export function getMonitoringTabCount(
  tabCounts: Record<string, number>,
  tab: MonitoringTab,
): number {
  if (tab === 'ALL') {
    return tabCounts.all || 0;
  }
  if (tab === 'INCOMPLETE') {
    return tabCounts.incomplete || 0;
  }
  const key = tabCounts[tab as string];
  return key || 0;
}
