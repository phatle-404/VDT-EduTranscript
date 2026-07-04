import { AuthController } from './auth.controller';
import { UserController } from './user.controller';
import { TeacherBookController } from './teacher-book.controller';
import { AddressController } from './address.controller';
import { GradebookController } from './gradebook.controller';
import { CurriculumController } from './curriculum.controller';
import { StudentListController } from './student-list.controller';
import { StudentMonitoringController } from './student-monitoring.controller';

import { StudentPortalController } from './student-portal.controller';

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

import { AdminUserController } from './admin-user.controller';
import { AdminSubjectController } from './admin-subject.controller';
import { AdminYearSubjectController } from './admin-year-subject.controller';
import { AdminClassController } from './admin-class.controller';
import { AdminAssignmentController } from './admin-assignment.controller';

export const ADMIN_CONTROLLERS = [
  AdminUserController,
  AdminSubjectController,
  AdminYearSubjectController,
  AdminClassController,
  AdminAssignmentController,
];
