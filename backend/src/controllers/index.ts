import { AuthController } from './auth.controller';
import { UserController } from './user.controller';
import { TeacherBookController } from './teacher-book.controller';
import { AddressController } from './address.controller';
import { GradebookController } from './gradebook.controller';
import { CurriculumController } from './curriculum.controller';
import { StudentListController } from './student-list.controller';
import { StudentMonitoringController } from './student-monitoring.controller';

export const CONTROLLERS = [
  AuthController,
  UserController,
  AddressController,
  GradebookController,
  CurriculumController,
  TeacherBookController,
  StudentListController,
  StudentMonitoringController,
];
