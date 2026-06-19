export enum Semester {
    SEMESTER_1 = "SEMESTER_1",
    SEMESTER_2 = "SEMESTER_2",
    SEMESTER_SUMMER = "SEMESTER_3",
}

export const getSemesterViLabel: Record<Semester, string> = {
    [Semester.SEMESTER_1]: "Học kỳ I",
    [Semester.SEMESTER_2]: "Học kỳ II",
    [Semester.SEMESTER_SUMMER]: "Học kỳ III",
};

export const getAllSemesters = (): Array<{
    value: Semester;
    label: string;
}> => {
    return Object.values(Semester).map((semester) => ({
        value: semester,
        label: getSemesterViLabel[semester],
    }));
};

