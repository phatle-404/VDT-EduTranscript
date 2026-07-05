export * from '../modules/auth/auth.service';
export * from '../modules/user/user.service';
export * from '../modules/media/media.service';
export * from '../modules/address/address.service';
export * from '../modules/gradebook/gradebook.service';
export * from '../modules/curriculum/curriculum.service';
export * from '../modules/teacher-book/teacher-context.service';
export * from '../modules/student-list/student-list.service';
export * from '../modules/student-monitoring/student-monitoring.service';
export * from '../modules/student-portal/student-portal.service';

import { AuthService } from '../modules/auth/auth.service';
import { UserService } from '../modules/user/user.service';
import { MediaService } from '../modules/media/media.service';
import { AddressService } from '../modules/address/address.service';
import { GradebookService } from '../modules/gradebook/gradebook.service';
import { CurriculumService } from '../modules/curriculum/curriculum.service';
import { TeacherHelper } from '../common/helpers/teacher.helper';
import { TeacherBookSharedRepository } from '../modules/teacher-book/teacher-book-shared.repository';
import { TeacherContextService } from '../modules/teacher-book/teacher-context.service';
import { StudentListRepository } from '../modules/student-list/student-list.repository';
import { StudentListService } from '../modules/student-list/student-list.service';
import { StudentMonitoringRepository } from '../modules/student-monitoring/student-monitoring.repository';
import { StudentMonitoringService } from '../modules/student-monitoring/student-monitoring.service';
import { StudentPortalService } from '../modules/student-portal/student-portal.service';
import { StudentPortalRepository } from '../modules/student-portal/student-portal.repository';

export const SERVICES = [
  AuthService,
  UserService,
  MediaService,
  AddressService,
  GradebookService,
  CurriculumService,
  TeacherHelper,
  TeacherBookSharedRepository,
  TeacherContextService,
  StudentListRepository,
  StudentListService,
  StudentMonitoringRepository,
  StudentMonitoringService,
  StudentPortalRepository,
  StudentPortalService,
];

import { AdminUserService } from '../modules/admin-user/admin-user.service';
import { AdminSubjectService } from '../modules/admin-subject/admin-subject.service';
import { AdminYearSubjectService } from '../modules/admin-year-subject/admin-year-subject.service';
import { AdminClassService } from '../modules/admin-class/admin-class.service';
import { AdminAssignmentService } from '../modules/admin-assignment/admin-assignment.service';

export const ADMIN_SERVICES = [
  AdminUserService,
  AdminSubjectService,
  AdminYearSubjectService,
  AdminClassService,
  AdminAssignmentService,
];
