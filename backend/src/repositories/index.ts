export * from './user.repository';
export * from './teacher-book.repository';
export * from './blacklist.repository';
export * from './address.repository';
export * from './gradebook.repository';
export * from './curriculum.repository';

import { UserRepository } from './user.repository';
import { TeacherBookRepository } from './teacher-book.repository';
import { BlacklistRepository } from './blacklist.repository';
import { AddressRepository } from './address.repository';
import { GradebookRepository } from './gradebook.repository';
import { CurriculumRepository } from './curriculum.repository';

export const REPOSITORIES = [
  UserRepository,
  TeacherBookRepository,
  BlacklistRepository,
  AddressRepository,
  GradebookRepository,
  CurriculumRepository,
];
