export * from './auth.service';
export * from './user.service';
export * from './media.service';
export * from './teacher-book.service';
export * from './address.service';
export * from './gradebook.service';
export * from './curriculum.service';

import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { MediaService } from './media.service';
import { TeacherBookService } from './teacher-book.service';
import { AddressService } from './address.service';
import { GradebookService } from './gradebook.service';
import { CurriculumService } from './curriculum.service';
import { TeacherHelper } from '../common/helpers/teacher.helper';

export const SERVICES = [
  AuthService,
  UserService,
  MediaService,
  TeacherBookService,
  AddressService,
  GradebookService,
  CurriculumService,
  TeacherHelper,
];
