import { StudentMonitoringRow, INITIAL_MONITORING_DATA } from "@/app/teacher/teacher-book/student-monitoring/mock-monitoring-data";

const LOCAL_STORAGE_KEY = "vdt_homeroom_monitoring_data";

// Helper: Calculate TBM Cả năm for a subject
export function calculateSubjectCnTbm(hk1Tbm: number | null, hk2Tbm: number | null): number | null {
  if (hk1Tbm === null || hk2Tbm === null) return null;
  return Math.round(((hk1Tbm + hk2Tbm * 2) / 3) * 10) / 10;
}

// Helper: Calculate GPA for a specific term (hk1 or hk2)
export function calculateTermGpa(student: StudentMonitoringRow, term: "hk1" | "hk2"): number | null {
  const gradedSubjects = student.subjects.filter(s => s.evaluation_type === "SCORE");
  let total = 0;
  let count = 0;

  for (const s of gradedSubjects) {
    const tbm = s[term].tbm;
    if (tbm !== null) {
      total += tbm;
      count++;
    }
  }

  if (count === 0 || count < gradedSubjects.length) return null; // Require all subjects to have grades
  return Math.round((total / count) * 10) / 10;
}

// Helper: Calculate GPA Cả năm (overall year GPA)
export function calculateYearGpa(student: StudentMonitoringRow): number | null {
  const hk1Gpa = calculateTermGpa(student, "hk1");
  const hk2Gpa = calculateTermGpa(student, "hk2");
  if (hk1Gpa === null || hk2Gpa === null) return null;
  return Math.round(((hk1Gpa + hk2Gpa * 2) / 3) * 10) / 10;
}

// Helper: Evaluate Academic Rank for a term
export function evaluateTermRank(student: StudentMonitoringRow, term: "hk1" | "hk2"): "Tốt" | "Khá" | "Đạt" | "Chưa đạt" {
  const subjects = student.subjects;
  const gradedTbmList = subjects.filter(s => s.evaluation_type === "SCORE").map(s => s[term].tbm);
  const remarkTbmList = subjects.filter(s => s.evaluation_type === "REMARK").map(s => s[term].tbm);

  // If any graded subject doesn't have a score, return "Chưa đạt" or empty
  if (gradedTbmList.some(val => val === null)) return "Chưa đạt";

  const scores = gradedTbmList as number[];
  const remarks = remarkTbmList as number[]; // 1 = Đạt, 0 = Chưa đạt

  // 1. Mức Tốt
  const allRemarksPass = remarks.every(r => r === 1);
  const allScoresGe6_5 = scores.every(s => s >= 6.5);
  const countScoresGe8_0 = scores.filter(s => s >= 8.0).length;
  if (allRemarksPass && allScoresGe6_5 && countScoresGe8_0 >= 6) {
    return "Tốt";
  }

  // 2. Mức Khá
  const allScoresGe5_0 = scores.every(s => s >= 5.0);
  const countScoresGe6_5 = scores.filter(s => s >= 6.5).length;
  if (allRemarksPass && allScoresGe5_0 && countScoresGe6_5 >= 6) {
    return "Khá";
  }

  // 3. Mức Đạt
  const failedRemarksCount = remarks.filter(r => r === 0).length;
  const countScoresGe5_0 = scores.filter(s => s >= 5.0).length;
  const noScoreLt3_5 = scores.every(s => s >= 3.5);
  if (failedRemarksCount <= 1 && countScoresGe5_0 >= 6 && noScoreLt3_5) {
    return "Đạt";
  }

  // 4. Mức Chưa đạt
  return "Chưa đạt";
}

// Helper: Evaluate Academic Rank for the whole year
export function evaluateYearRank(student: StudentMonitoringRow): "Tốt" | "Khá" | "Đạt" | "Chưa đạt" {
  const subjects = student.subjects;
  
  // Calculate Cả năm TBM for all subjects dynamically
  const cnScores = subjects.filter(s => s.evaluation_type === "SCORE").map(s => {
    return calculateSubjectCnTbm(s.hk1.tbm, s.hk2.tbm);
  });
  
  const cnRemarks = subjects.filter(s => s.evaluation_type === "REMARK").map(s => {
    // For remark, we evaluate Cả năm as PASS (1) if both HK1 and HK2 are PASS (1), or if at least HK2 is PASS (1)
    const hk1 = s.hk1.tbm;
    const hk2 = s.hk2.tbm;
    if (hk2 === 1) return 1;
    return 0; // Otherwise fail
  });

  if (cnScores.some(val => val === null)) return "Chưa đạt";

  const scores = cnScores as number[];
  const remarks = cnRemarks as number[];

  // 1. Mức Tốt
  const allRemarksPass = remarks.every(r => r === 1);
  const allScoresGe6_5 = scores.every(s => s >= 6.5);
  const countScoresGe8_0 = scores.filter(s => s >= 8.0).length;
  if (allRemarksPass && allScoresGe6_5 && countScoresGe8_0 >= 6) {
    return "Tốt";
  }

  // 2. Mức Khá
  const allScoresGe5_0 = scores.every(s => s >= 5.0);
  const countScoresGe6_5 = scores.filter(s => s >= 6.5).length;
  if (allRemarksPass && allScoresGe5_0 && countScoresGe6_5 >= 6) {
    return "Khá";
  }

  // 3. Mức Đạt
  const failedRemarksCount = remarks.filter(r => r === 0).length;
  const countScoresGe5_0 = scores.filter(s => s >= 5.0).length;
  const noScoreLt3_5 = scores.every(s => s >= 3.5);
  if (failedRemarksCount <= 1 && countScoresGe5_0 >= 6 && noScoreLt3_5) {
    return "Đạt";
  }

  return "Chưa đạt";
}

export const studentMonitoringService = {
  // Load data from LocalStorage or initialize with mock data
  getMonitoringData(): StudentMonitoringRow[] {
    if (typeof window === "undefined") return INITIAL_MONITORING_DATA;
    
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Failed to parse stored homeroom monitoring data", e);
      }
    }
    
    // If not in storage, calculate and store initial mock data
    const initial = [...INITIAL_MONITORING_DATA];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  },

  // Save updated rows to LocalStorage
  saveMonitoringData(data: StudentMonitoringRow[]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  },

  // Simulate synchronizing from the system
  syncData(): StudentMonitoringRow[] {
    if (typeof window === "undefined") return INITIAL_MONITORING_DATA;
    
    // Resets to initial mock data (sync from official subject gradebooks)
    const synced = INITIAL_MONITORING_DATA.map(student => {
      // Keep existing comments if any
      const existingData = this.getMonitoringData();
      const match = existingData.find(e => e.student_id === student.student_id);
      return {
        ...student,
        homeroom_remark: match ? match.homeroom_remark : student.homeroom_remark
      };
    });
    
    this.saveMonitoringData(synced);
    return synced;
  }
};
