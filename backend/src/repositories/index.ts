export * from '../modules/user/user.repository';
export * from '../modules/auth/blacklist.repository';
export * from '../modules/address/address.repository';
export * from '../modules/gradebook/gradebook.repository';
export * from '../modules/curriculum/curriculum.repository';
export * from '../modules/teacher-book/teacher-book-shared.repository';
export * from '../modules/student-list/student-list.repository';
export * from '../modules/student-monitoring/student-monitoring.repository';
export * from '../modules/student-portal/student-portal.repository';

import { UserRepository } from '../modules/user/user.repository';
import { BlacklistRepository } from '../modules/auth/blacklist.repository';
import { AddressRepository } from '../modules/address/address.repository';
import { GradebookRepository } from '../modules/gradebook/gradebook.repository';
import { CurriculumRepository } from '../modules/curriculum/curriculum.repository';
import { TeacherBookSharedRepository } from '../modules/teacher-book/teacher-book-shared.repository';
import { StudentListRepository } from '../modules/student-list/student-list.repository';
import { StudentMonitoringRepository } from '../modules/student-monitoring/student-monitoring.repository';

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

import { AdminUserRepository } from '../modules/admin-user/admin-user.repository';
import { AdminSubjectRepository } from '../modules/admin-subject/admin-subject.repository';
import { AdminYearSubjectRepository } from '../modules/admin-year-subject/admin-year-subject.repository';
import { AdminClassRepository } from '../modules/admin-class/admin-class.repository';
import { AdminAssignmentRepository } from '../modules/admin-assignment/admin-assignment.repository';

export const ADMIN_REPOSITORIES = [
  AdminUserRepository,
  AdminSubjectRepository,
  AdminYearSubjectRepository,
  AdminClassRepository,
  AdminAssignmentRepository,
];
