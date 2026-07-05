export enum Semester {
  SEMESTER_1 = "SEMESTER_1",
  SEMESTER_2 = "SEMESTER_2",
}

export const getSemesterViLabel: Record<Semester, string> = {
  [Semester.SEMESTER_1]: "Học kỳ I",
  [Semester.SEMESTER_2]: "Học kỳ II",
};

export function getSemesterNameLabel(
  semester: Semester | string | null,
): string {
  switch (semester) {
    case Semester.SEMESTER_1:
      return "Học kỳ 1";
    case Semester.SEMESTER_2:
      return "Học kỳ 2";
    default:
      return "N/A";
  }
}

export function getSemesterNameShort(
  semester: Semester | string | null,
): string {
  switch (semester) {
    case Semester.SEMESTER_1:
      return "HK1";
    case Semester.SEMESTER_2:
      return "HK2";
    default:
      return "N/A";
  }
}

export const getAllSemesters = (): Array<{
  value: Semester;
  label: string;
}> => {
  return Object.values(Semester).map((semester) => ({
    value: semester,
    label: getSemesterViLabel[semester],
  }));
};
