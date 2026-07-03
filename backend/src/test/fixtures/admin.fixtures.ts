export const makeUser = (overrides = {}) => ({
  id: 1,
  username: 'admin01',
  full_name: 'Admin User',
  role: 'ADMIN' as const,
  is_active: true,
  deleted_at: null,
  created_at: new Date('2024-01-01'),
  ...overrides,
});

export const makeStudent = (overrides = {}) => ({
  id: 1,
  student_code: 'HS001',
  full_name: 'Nguyen Van A',
  gender: 'MALE' as const,
  user_id: null,
  deleted_at: null,
  ...overrides,
});

export const makeTeacher = (overrides = {}) => ({
  id: 1,
  teacher_code: 'GV001',
  full_name: 'Tran Thi B',
  gender: 'FEMALE' as const,
  user_id: null,
  deleted_at: null,
  ...overrides,
});

export const makeClass = (overrides = {}) => ({
  id: 1,
  class_code: 'LOP01',
  name: '10A1',
  grade_level: 'GRADE_10' as const,
  academic_year_id: 1,
  ...overrides,
});

export const makeClassWithYear = (overrides = {}) => ({
  id: 1,
  name: '10A1',
  grade_level: 'GRADE_10' as const,
  academic_year_id: 1,
  academic_year: { name: '2025-2026' },
  ...overrides,
});

export const makeSubject = (overrides = {}) => ({
  id: 1,
  subject_code: 'TOAN',
  name: 'Toán học',
  evaluation_type: 'SCORE' as const,
  subject_type: 'CORE' as const,
  frequent_score_count: 0,
  ...overrides,
});

export const makeAcademicYear = (overrides = {}) => ({
  id: 1,
  name: '2025-2026',
  start_year: 2025,
  ...overrides,
});

export const makeSemester = (overrides = {}) => ({
  id: 1,
  name: 'SEMESTER_1' as const,
  academic_year_id: 1,
  ...overrides,
});

export const makeAssignment = (overrides = {}) => ({
  id: 1,
  class_id: 1,
  subject_id: 1,
  semester_id: 1,
  teacher_id: 1,
  teacher: { id: 1, full_name: 'Tran Thi B', teacher_code: 'GV001' },
  ...overrides,
});

export const makeYearSubject = (overrides = {}) => ({
  id: 1,
  academic_year_id: 1,
  subject_id: 1,
  ...overrides,
});
