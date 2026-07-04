export * from './user.repository';
export * from './blacklist.repository';
export * from './address.repository';
export * from './gradebook.repository';
export * from './curriculum.repository';
export * from './teacher-book-shared.repository';
export * from './student-list.repository';
export * from './student-monitoring.repository';
export * from './student-portal.repository';

import { UserRepository } from './user.repository';
import { BlacklistRepository } from './blacklist.repository';
import { AddressRepository } from './address.repository';
import { GradebookRepository } from './gradebook.repository';
import { CurriculumRepository } from './curriculum.repository';
import { TeacherBookSharedRepository } from './teacher-book-shared.repository';
import { StudentListRepository } from './student-list.repository';
import { StudentMonitoringRepository } from './student-monitoring.repository';

export const REPOSITORIES = [
  UserRepository,
  BlacklistRepository,
  AddressRepository,
  GradebookRepository,
  CurriculumRepository,
  TeacherBookSharedRepository,
  StudentListRepository,
  StudentMonitoringRepository,
];

import { AdminUserRepository } from './admin-user.repository';
import { AdminSubjectRepository } from './admin-subject.repository';
import { AdminYearSubjectRepository } from './admin-year-subject.repository';
import { AdminClassRepository } from './admin-class.repository';
import { AdminAssignmentRepository } from './admin-assignment.repository';

export const ADMIN_REPOSITORIES = [
  AdminUserRepository,
  AdminSubjectRepository,
  AdminYearSubjectRepository,
  AdminClassRepository,
  AdminAssignmentRepository,
];
