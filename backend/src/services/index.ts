export * from './auth.service';
export * from './user.service';
export * from './media.service';
export * from './address.service';
export * from './gradebook.service';
export * from './curriculum.service';
export * from './teacher-context.service';
export * from './student-list.service';
export * from './student-monitoring.service';
export * from './student-portal.service';

import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { MediaService } from './media.service';
import { AddressService } from './address.service';
import { GradebookService } from './gradebook.service';
import { CurriculumService } from './curriculum.service';
import { TeacherHelper } from '../common/helpers/teacher.helper';
import { TeacherBookSharedRepository } from '../repositories/teacher-book-shared.repository';
import { TeacherContextService } from './teacher-context.service';
import { StudentListRepository } from '../repositories/student-list.repository';
import { StudentListService } from './student-list.service';
import { StudentMonitoringRepository } from '../repositories/student-monitoring.repository';
import { StudentMonitoringService } from './student-monitoring.service';
import { StudentPortalService } from './student-portal.service';
import { StudentPortalRepository } from '../repositories/student-portal.repository';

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

import { AdminUserService } from './admin-user.service';
import { AdminSubjectService } from './admin-subject.service';
import { AdminYearSubjectService } from './admin-year-subject.service';
import { AdminClassService } from './admin-class.service';
import { AdminAssignmentService } from './admin-assignment.service';

export const ADMIN_SERVICES = [
  AdminUserService,
  AdminSubjectService,
  AdminYearSubjectService,
  AdminClassService,
  AdminAssignmentService,
];
