import { UserRepository } from './user.repository';
import { TeacherBookRepository } from './teacher-book.repository';
import { BlacklistRepository } from './blacklist.repository';
import { AddressRepository } from './address.repository';

export const REPOSITORIES = [
  UserRepository,
  TeacherBookRepository,
  BlacklistRepository,
  AddressRepository,
];
