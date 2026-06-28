export interface ScoreDetail {
  frequent: number[];
  midterm: number | null;
  final: number | null;
  tbm: number | null;
  updated_at: string;
  is_disputed: boolean;
  dispute_reason?: string;
  dispute_status?: "PENDING" | "RESOLVED" | "REJECTED";
  dispute_reply?: string;
}

export interface SubjectGrades {
  subject_code: string;
  subject_name: string;
  evaluation_type: "SCORE" | "REMARK";
  hk1: ScoreDetail;
  hk2: ScoreDetail;
  cn: {
    tbm: number | null; // For REMARK: 1 is Đạt (PASS), 0 is Chưa đạt (FAIL)
  };
}

export interface StudentMonitoringRow {
  student_id: number;
  student_code: string;
  full_name: string;
  gender: "MALE" | "FEMALE";
  homeroom_remark: string;
  is_verified_hk1: boolean;
  is_verified_hk2: boolean;
  subjects: SubjectGrades[];
}

export const SUBJECT_LIST = [
  { code: "TOAN", name: "Toán học", type: "SCORE" as const },
  { code: "LY", name: "Vật lý", type: "SCORE" as const },
  { code: "HOA", name: "Hóa học", type: "SCORE" as const },
  { code: "SINH", name: "Sinh học", type: "SCORE" as const },
  { code: "VAN", name: "Ngữ văn", type: "SCORE" as const },
  { code: "SU", name: "Lịch sử", type: "SCORE" as const },
  { code: "DIA", name: "Địa lý", type: "SCORE" as const },
  { code: "ANH", name: "Tiếng Anh", type: "SCORE" as const },
  { code: "TIN", name: "Tin học", type: "SCORE" as const },
  { code: "GDCD", name: "GDCD", type: "SCORE" as const },
  { code: "THE_DUC", name: "Thể dục", type: "REMARK" as const },
];

export const INITIAL_MONITORING_DATA: StudentMonitoringRow[] = [
  {
    student_id: 101,
    student_code: "HS-2026-001",
    full_name: "Lê Hoàng Nam",
    gender: "MALE",
    homeroom_remark: "Học sinh gương mẫu, học đều tất cả các môn, tích cực phát biểu xây dựng bài.",
    is_verified_hk1: true,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 8.5, 9.5], midterm: 9.0, final: 8.5, tbm: 8.9, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [9.5, 9, 10], midterm: 9.5, final: 9.0, tbm: 9.4, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 9.2 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8, 8.5], midterm: 8.5, final: 8.0, tbm: 8.2, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [9, 8.5, 9], midterm: 9.0, final: 8.5, tbm: 8.8, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 8.6 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 8], midterm: 8.0, final: 8.5, tbm: 8.3, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [9, 9.5, 8.5], midterm: 8.5, final: 9.0, tbm: 8.9, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 8.7 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8.5, 9], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [8.5, 9, 9], midterm: 8.5, final: 8.5, tbm: 8.6, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 8.4 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 8], midterm: 7.5, final: 8.0, tbm: 7.8, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [8, 8.5, 8], midterm: 8.0, final: 8.5, tbm: 8.2, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 8.1 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 9], midterm: 8.5, final: 8.0, tbm: 8.4, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [9, 9.5, 9.5], midterm: 9.0, final: 8.5, tbm: 9.0, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 8.8 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8, 9], midterm: 8.0, final: 8.5, tbm: 8.2, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [8.5, 9, 9], midterm: 8.5, final: 9.0, tbm: 8.8, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 8.6 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 9.5, 9.5], midterm: 9.5, final: 9.0, tbm: 9.3, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [9.5, 10, 9.5], midterm: 9.5, final: 9.5, tbm: 9.6, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 9.5 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 9, 10], midterm: 9.0, final: 9.5, tbm: 9.3, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [9.5, 9.5, 10], midterm: 9.5, final: 10, tbm: 9.8, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 9.6 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 9], midterm: 8.5, final: 9.0, tbm: 8.8, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [9, 9, 9.5], midterm: 9.0, final: 9.5, tbm: 9.2, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 9.0 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 102,
    student_code: "HS-2026-002",
    full_name: "Nguyễn Văn Hoàng",
    gender: "MALE",
    homeroom_remark: "Có nỗ lực học tập, học lực trung bình khá, cần cố gắng hơn ở học kỳ sau.",
    is_verified_hk1: true,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 6.5, 7.5], midterm: 7.0, final: 6.5, tbm: 6.8, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [7.5, 7, 8], midterm: 7.5, final: 7.0, tbm: 7.3, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 7.1 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 6], midterm: 6.5, final: 6.0, tbm: 6.3, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7], midterm: 7.0, final: 6.5, tbm: 6.9, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 6.7 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6, 6.5], midterm: 6.0, final: 5.5, tbm: 5.9, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { your_remark: "", frequent: [6.5, 7, 7], midterm: 6.5, final: 6.0, tbm: 6.5, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 6.3 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7, 7.5], midterm: 7.0, final: 6.5, tbm: 6.9, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [7.5, 8, 7.5], midterm: 7.5, final: 7.0, tbm: 7.4, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 7.2 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.0, tbm: 6.4, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 6.9 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 7], midterm: 7.5, final: 7.0, tbm: 7.4, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [8, 8.5, 8], midterm: 8.0, final: 7.5, tbm: 7.9, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 7.7 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7.5, 8], midterm: 7.0, final: 7.0, tbm: 7.2, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 7.5 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [7, 7.5, 8], midterm: 7.0, final: 7.5, tbm: 7.4, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 7.1 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8.5, 8], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [8.5, 9, 8.5], midterm: 8.5, final: 9.0, tbm: 8.7, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 8.5 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [8, 8.5, 8.5], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 7.9 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 103,
    student_code: "HS-2026-003",
    full_name: "Trần Thị Lan",
    gender: "FEMALE",
    homeroom_remark: "Học lực trung bình khá, cần cố gắng hơn ở môn Toán học và Vật lý.",
    is_verified_hk1: false,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5.5, 5], midterm: 5.0, final: 5.5, tbm: 5.3, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 6.0, tbm: 5.8, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 5.6 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 4.5, 5.5], midterm: 5.0, final: 5.0, tbm: 5.0, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 5.4 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.0, tbm: 5.4, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [6, 6, 6.5], midterm: 6.0, final: 6.0, tbm: 6.0, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 5.8 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 6.9 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 6.4 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 6.5], midterm: 6.5, final: 6.0, tbm: 6.3, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 6.8 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6.5, 6], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 6.4 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.0, tbm: 5.4, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 5.9 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [7.5, 8, 7.5], midterm: 7.5, final: 8.0, tbm: 7.7, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 7.5 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [7.5, 8, 7.5], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 7.4 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 104,
    student_code: "HS-2026-004",
    full_name: "Đỗ Minh Tuấn",
    gender: "MALE",
    homeroom_remark: "Học lực yếu môn Hóa học và Vật lý, cần GVBM và gia đình đôn đốc học tập thêm.",
    is_verified_hk1: false,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 4.5, 4], midterm: 5.0, final: 4.5, tbm: 4.6, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [5.5, 5, 5], midterm: 5.0, final: 5.0, tbm: 5.1, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 4.9 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [4, 3.5, 4.5], midterm: 4.0, final: 3.0, tbm: 3.6, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [4.5, 4, 4], midterm: 4.0, final: 3.9, tbm: 3.9, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 3.8 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [3.5, 3, 4], midterm: 3.0, final: 3.0, tbm: 3.2, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [4, 3.5, 3.5], midterm: 4.0, final: 3.0, tbm: 3.5, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 3.4 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5.5, 6], midterm: 5.0, final: 5.5, tbm: 5.3, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 6.0, tbm: 5.8, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 5.6 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5.5, 5.5], midterm: 5.0, final: 5.0, tbm: 5.1, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 5.4 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 5], midterm: 5.5, final: 5.0, tbm: 5.3, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [6, 6.5, 6], midterm: 6.0, final: 5.5, tbm: 5.9, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 5.7 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5.5, 5], midterm: 5.0, final: 5.0, tbm: 5.1, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [5.5, 6, 5.5], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 5.4 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [4, 4.5, 4], midterm: 4.5, final: 4.0, tbm: 4.2, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [4.5, 5, 4.5], midterm: 4.5, final: 4.5, tbm: 4.6, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 4.5 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 5.9 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 6.4 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 105,
    student_code: "HS-2026-005",
    full_name: "Phạm Thị Mai",
    gender: "FEMALE",
    homeroom_remark: "Học sinh xuất sắc, có năng khiếu đặc biệt môn Tiếng Anh và Ngữ văn.",
    is_verified_hk1: true,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 9], midterm: 8.5, final: 8.0, tbm: 8.4, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [9, 9.5, 9], midterm: 9.0, final: 8.5, tbm: 8.9, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 8.7 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8.5, 9], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [8.5, 9, 9], midterm: 8.5, final: 8.5, tbm: 8.6, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 8.4 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8, 8.5], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [8.5, 9, 8.5], midterm: 8.5, final: 8.0, tbm: 8.3, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 8.2 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 8.5], midterm: 8.5, final: 8.5, tbm: 8.5, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [9, 9.5, 9.5], midterm: 9.0, final: 9.0, tbm: 9.1, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 8.9 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [9.0, 9.0, 9.5], midterm: 9.0, final: 9.0, tbm: 9.1, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [9.5, 9.5, 9.5], midterm: 9.5, final: 9.0, tbm: 9.3, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 9.2 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [8.5, 9, 9.5], midterm: 9.0, final: 8.5, tbm: 8.8, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [9, 9.5, 9.5], midterm: 9.5, final: 9.0, tbm: 9.3, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 9.1 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 9.5, 9], midterm: 9.0, final: 9.0, tbm: 9.1, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [9.5, 9.5, 10], midterm: 9.5, final: 9.5, tbm: 9.6, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 9.4 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [9.5, 10, 10], midterm: 10, final: 9.5, tbm: 9.8, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [10, 10, 9.5], midterm: 10, final: 10, tbm: 9.9, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 9.9 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 9.5, 9.5], midterm: 9.0, final: 9.0, tbm: 9.1, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [9.5, 10, 10], midterm: 9.5, final: 9.5, tbm: 9.6, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 8.5 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [9, 9, 9.5], midterm: 9.0, final: 9.0, tbm: 9.1, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [9.5, 9.5, 10], midterm: 9.5, final: 9.5, tbm: 9.6, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 9.4 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 106,
    student_code: "HS-2026-006",
    full_name: "Vũ Hoàng Anh",
    gender: "MALE",
    homeroom_remark: "Đạt học lực Khá, ý thức kỷ luật tốt, tích cực tham gia các phong trào của lớp.",
    is_verified_hk1: false,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 7.5], midterm: 7.0, final: 7.0, tbm: 7.2, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [8, 8, 8.5], midterm: 7.5, final: 7.5, tbm: 7.7, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 7.5 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7, 7.5], midterm: 7.0, final: 6.5, tbm: 6.9, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.0, tbm: 7.4, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 7.2 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.0, tbm: 6.4, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 6.9 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.6, tbm: 7.6, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 7.4 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 7.4 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [8, 8.5, 8], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 7.9 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.0, tbm: 7.1, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 7.4 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8, 8.5], midterm: 8.0, final: 7.5, tbm: 7.8, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [8.5, 9, 8.5], midterm: 8.5, final: 8.0, tbm: 8.4, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 8.2 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [8, 8, 8.5], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [8.5, 9, 8.5], midterm: 8.5, final: 8.5, tbm: 8.5, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 8.4 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [7.5, 8, 8], midterm: 7.5, final: 7.5, tbm: 7.6, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [8, 8.5, 8.5], midterm: 8.0, final: 8.0, tbm: 8.1, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 7.9 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  },
  {
    student_id: 107,
    student_code: "HS-2026-007",
    full_name: "Bùi Minh Triết",
    gender: "MALE",
    homeroom_remark: "Đạt học lực Đạt, cần tập trung hơn nữa ở môn Vật lý và Hóa học.",
    is_verified_hk1: false,
    is_verified_hk2: false,
    subjects: [
      {
        subject_code: "TOAN",
        subject_name: "Toán học",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.0, tbm: 5.4, updated_at: "2026-06-18 10:12", is_disputed: false },
        hk2: { frequent: [6, 6, 6.5], midterm: 6.0, final: 5.5, tbm: 5.8, updated_at: "2026-06-25 09:30", is_disputed: false },
        cn: { tbm: 5.7 }
      },
      {
        subject_code: "LY",
        subject_name: "Vật lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 4.5, 5], midterm: 4.5, final: 4.0, tbm: 4.4, updated_at: "2026-06-17 14:15", is_disputed: false },
        hk2: { frequent: [5.5, 5, 5], midterm: 5.0, final: 4.5, tbm: 4.8, updated_at: "2026-06-24 10:15", is_disputed: false },
        cn: { tbm: 4.7 }
      },
      {
        subject_code: "HOA",
        subject_name: "Hóa học",
        evaluation_type: "SCORE",
        hk1: { frequent: [4.5, 5, 5], midterm: 5.0, final: 4.5, tbm: 4.7, updated_at: "2026-06-16 11:30", is_disputed: false },
        hk2: { frequent: [5, 5.5, 5], midterm: 5.0, final: 5.0, tbm: 5.1, updated_at: "2026-06-23 15:40", is_disputed: false },
        cn: { tbm: 5.0 }
      },
      {
        subject_code: "SINH",
        subject_name: "Sinh học",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6, 6.5], midterm: 6.0, final: 5.5, tbm: 5.8, updated_at: "2026-06-15 08:30", is_disputed: false },
        hk2: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-22 14:20", is_disputed: false },
        cn: { tbm: 6.0 }
      },
      {
        subject_code: "VAN",
        subject_name: "Ngữ văn",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5.5, 5.5], midterm: 5.0, final: 5.0, tbm: 5.1, updated_at: "2026-06-18 16:20", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-25 11:10", is_disputed: false },
        cn: { tbm: 5.4 }
      },
      {
        subject_code: "SU",
        subject_name: "Lịch sử",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6.5, 6], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-14 13:45", is_disputed: false },
        hk2: { frequent: [6.5, 7, 6.5], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-21 16:30", is_disputed: false },
        cn: { tbm: 6.4 }
      },
      {
        subject_code: "DIA",
        subject_name: "Địa lý",
        evaluation_type: "SCORE",
        hk1: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.5, tbm: 5.6, updated_at: "2026-06-13 10:20", is_disputed: false },
        hk2: { frequent: [6, 6.5, 6.5], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-20 09:10", is_disputed: false },
        cn: { tbm: 5.9 }
      },
      {
        subject_code: "ANH",
        subject_name: "Tiếng Anh",
        evaluation_type: "SCORE",
        hk1: { frequent: [5, 5, 5.5], midterm: 5.0, final: 5.0, tbm: 5.0, updated_at: "2026-06-17 15:30", is_disputed: false },
        hk2: { frequent: [5.5, 6, 6], midterm: 5.5, final: 5.0, tbm: 5.3, updated_at: "2026-06-24 14:15", is_disputed: false },
        cn: { tbm: 5.2 }
      },
      {
        subject_code: "TIN",
        subject_name: "Tin học",
        evaluation_type: "SCORE",
        hk1: { frequent: [6, 6.5, 6], midterm: 6.0, final: 6.0, tbm: 6.1, updated_at: "2026-06-16 16:00", is_disputed: false },
        hk2: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.5, tbm: 6.6, updated_at: "2026-06-23 11:30", is_disputed: false },
        cn: { tbm: 6.4 }
      },
      {
        subject_code: "GDCD",
        subject_name: "GDCD",
        evaluation_type: "SCORE",
        hk1: { frequent: [6.5, 7, 7], midterm: 6.5, final: 6.0, tbm: 6.4, updated_at: "2026-06-12 11:00", is_disputed: false },
        hk2: { frequent: [7, 7.5, 7.5], midterm: 7.0, final: 7.1, tbm: 7.1, updated_at: "2026-06-19 15:20", is_disputed: false },
        cn: { tbm: 6.9 }
      },
      {
        subject_code: "THE_DUC",
        subject_name: "Thể dục",
        evaluation_type: "REMARK",
        hk1: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-15 17:00", is_disputed: false },
        hk2: { frequent: [1, 1], midterm: null, final: null, tbm: 1, updated_at: "2026-06-22 17:00", is_disputed: false },
        cn: { tbm: 1 }
      }
    ]
  }
];
