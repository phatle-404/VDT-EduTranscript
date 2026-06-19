import { UserRepository } from './user.repository';
import { TeacherBookRepository } from './teacher-book.repository';
import { BlacklistRepository } from './blacklist.repository';

export const REPOSITORIES = [
  UserRepository,
  TeacherBookRepository,
  BlacklistRepository,
];
