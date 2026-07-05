import { AuthController } from '../modules/auth/auth.controller';
import { UserController } from '../modules/user/user.controller';
import { TeacherBookController } from '../modules/teacher-book/teacher-book.controller';
import { AddressController } from '../modules/address/address.controller';
import { GradebookController } from '../modules/gradebook/gradebook.controller';
import { CurriculumController } from '../modules/curriculum/curriculum.controller';
import { StudentListController } from '../modules/student-list/student-list.controller';
import { StudentMonitoringController } from '../modules/student-monitoring/student-monitoring.controller';

import { StudentPortalController } from '../modules/student-portal/student-portal.controller';

export const CONTROLLERS = [
  AuthController,
  UserController,
  AddressController,
  GradebookController,
  CurriculumController,
  TeacherBookController,
  StudentListController,
  StudentMonitoringController,
  StudentPortalController,
];

import { AdminUserController } from '../modules/admin-user/admin-user.controller';
import { AdminSubjectController } from '../modules/admin-subject/admin-subject.controller';
import { AdminYearSubjectController } from '../modules/admin-year-subject/admin-year-subject.controller';
import { AdminClassController } from '../modules/admin-class/admin-class.controller';
import { AdminAssignmentController } from '../modules/admin-assignment/admin-assignment.controller';

export const ADMIN_CONTROLLERS = [
  AdminUserController,
  AdminSubjectController,
  AdminYearSubjectController,
  AdminClassController,
  AdminAssignmentController,
];
