export * from './auth.service';
export * from './user.service';
export * from './cloudinary.service';
export * from './teacher-book.service';
export * from './address.service';
export * from './gradebook.service';
export * from './curriculum.service';

import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { CloudinaryService } from './cloudinary.service';
import { TeacherBookService } from './teacher-book.service';
import { AddressService } from './address.service';
import { GradebookService } from './gradebook.service';
import { CurriculumService } from './curriculum.service';
import { TeacherHelper } from '../common/helpers/teacher.helper';

export const SERVICES = [
  AuthService,
  UserService,
  CloudinaryService,
  TeacherBookService,
  AddressService,
  GradebookService,
  CurriculumService,
  TeacherHelper,
];
