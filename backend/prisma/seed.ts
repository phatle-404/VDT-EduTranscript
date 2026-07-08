import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as bcrypt from "bcrypt";
import "dotenv/config";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not defined");
  process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  const hashedAdmin = await bcrypt.hash("admin123@", 10);
  const hashedTeacher = await bcrypt.hash("teacher123@", 10);

  // 1. Create Admin
  const admin = await prisma.user.upsert({
    where: { username: "adminTest" },
    update: {},
    create: {
      username: "adminTest",
      password_hash: hashedAdmin,
      full_name: "Admin Test",
      role: "ADMIN",
      is_active: true,
    },
  });
  console.log(`  ✅ Admin user: ${admin.username}`);

  // 2. Create teacherTest user
  const teacherTestUser = await prisma.user.upsert({
    where: { username: "teacherTest" },
    update: {},
    create: {
      username: "teacherTest",
      password_hash: hashedTeacher,
      full_name: "Teacher Test",
      role: "TEACHER",
      is_active: true,
    },
  });
  console.log(`  ✅ Teacher user: ${teacherTestUser.username}`);

  const teacherTestProfile = await prisma.teacher.upsert({
    where: { user_id: teacherTestUser.id },
    update: {},
    create: {
      user_id: teacherTestUser.id,
      teacher_code: "T001",
      full_name: "Teacher Test",
      national_id: "000000000000",
      gender: "MALE",
    },
  });
  console.log(`  ✅ Teacher profile T001 created`);

  // 3. Create Academic Year 2026-2027
  const academicYear = await prisma.academicYear.upsert({
    where: { name: "2026-2027" },
    update: {},
    create: {
      name: "2026-2027",
      start_year: 2026,
      end_year: 2027,
    },
  });
  console.log(`  ✅ Academic Year: ${academicYear.name}`);

  // 4. Create Semesters for 2026-2027
  const semester1 = await prisma.semester.findFirst({
    where: { academic_year_id: academicYear.id, name: "SEMESTER_1" },
  }) || await prisma.semester.create({
    data: {
      academic_year_id: academicYear.id,
      name: "SEMESTER_1",
      start_date: new Date("2026-07-08T00:00:00Z"),
      end_date: new Date("2026-12-31T23:59:59Z"),
    },
  });
  console.log(`  ✅ Semester 1 created: ${semester1.name}`);

  const semester2 = await prisma.semester.findFirst({
    where: { academic_year_id: academicYear.id, name: "SEMESTER_2" },
  }) || await prisma.semester.create({
    data: {
      academic_year_id: academicYear.id,
      name: "SEMESTER_2",
      start_date: new Date("2027-01-01T00:00:00Z"),
      end_date: new Date("2027-05-25T23:59:59Z"),
    },
  });
  console.log(`  ✅ Semester 2 created: ${semester2.name}`);

  // 5. Create Class 10A2
  // Check if old 10A2 class exists, rename it to 10A2-2627 to preserve relations
  const oldClass = await prisma.class.findUnique({
    where: { class_code: "10A2" },
  });
  if (oldClass) {
    await prisma.class.update({
      where: { class_code: "10A2" },
      data: {
        class_code: "10A2-2627",
        name: "10A2"
      }
    });
  }

  const class10A2 = await prisma.class.upsert({
    where: { class_code: "10A2-2627" },
    update: {
      name: "10A2",
    },
    create: {
      class_code: "10A2-2627",
      name: "10A2",
      grade_level: "GRADE_10",
      academic_year_id: academicYear.id,
    },
  });
  console.log(`  ✅ Class: ${class10A2.name} (Code: ${class10A2.class_code})`);

  // 6. Create Subjects
  const subjectsData = [
    { subject_code: "MATH", name: "Toán", evaluation_type: "SCORE" as const, subject_type: "CORE" as const },
    { subject_code: "PHYS", name: "Vật lý", evaluation_type: "SCORE" as const, subject_type: "SECONDARY" as const },
    { subject_code: "LIT", name: "Ngữ văn", evaluation_type: "SCORE" as const, subject_type: "CORE" as const },
    { subject_code: "HIST", name: "Lịch sử", evaluation_type: "SCORE" as const, subject_type: "SECONDARY" as const },
  ];

  const subjects: Record<string, any> = {};
  for (const sub of subjectsData) {
    subjects[sub.subject_code] = await prisma.subject.upsert({
      where: { subject_code: sub.subject_code },
      update: {},
      create: {
        subject_code: sub.subject_code,
        name: sub.name,
        evaluation_type: sub.evaluation_type,
        subject_type: sub.subject_type,
        frequent_score_count: 4,
        grade_levels: ["GRADE_10", "GRADE_11", "GRADE_12"],
      },
    });
    console.log(`  ✅ Subject: ${sub.name} (${sub.subject_code})`);
  }

  // 7. Associate Subjects with Class 10A2
  for (const subCode of Object.keys(subjects)) {
    const sub = subjects[subCode];
    await prisma.classSubject.upsert({
      where: {
        class_id_subject_id_academic_year_id: {
          class_id: class10A2.id,
          subject_id: sub.id,
          academic_year_id: academicYear.id,
        },
      },
      update: {},
      create: {
        class_id: class10A2.id,
        subject_id: sub.id,
        academic_year_id: academicYear.id,
        is_active: true,
      },
    });
  }
  console.log(`  ✅ Registered subjects for class 10A2`);

  // 8. Associate teacherTest with Ngữ văn and Lịch sử
  for (const subCode of ["LIT", "HIST"]) {
    const sub = subjects[subCode];
    await prisma.teacherSubject.upsert({
      where: {
        teacher_id_subject_id: {
          teacher_id: teacherTestProfile.id,
          subject_id: sub.id,
        },
      },
      update: {},
      create: {
        teacher_id: teacherTestProfile.id,
        subject_id: sub.id,
        grade_levels: ["GRADE_10", "GRADE_11", "GRADE_12"],
      },
    });
  }
  console.log(`  ✅ Assigned teacherTest to teach Ngữ văn and Lịch sử`);

  // 9. Create 6 additional teachers and associate subjects
  const teachersToCreate = [
    { username: "teacherMath1", name: "Nguyễn Văn Toán Một", code: "T002", gender: "MALE" as const, subjects: ["MATH"] },
    { username: "teacherMath2", name: "Trần Thị Toán Hai", code: "T003", gender: "FEMALE" as const, subjects: ["MATH"] },
    { username: "teacherPhys1", name: "Lê Văn Vật Lý Một", code: "T004", gender: "MALE" as const, subjects: ["PHYS"] },
    { username: "teacherPhys2", name: "Phạm Thị Vật Lý Hai", code: "T005", gender: "FEMALE" as const, subjects: ["PHYS"] },
    { username: "teacherLit2", name: "Bùi Văn Ngữ Văn Hai", code: "T006", gender: "MALE" as const, subjects: ["LIT"] },
    { username: "teacherHist2", name: "Hoàng Thị Lịch Sử Hai", code: "T007", gender: "FEMALE" as const, subjects: ["HIST"] },
  ];

  for (const teacherData of teachersToCreate) {
    const user = await prisma.user.upsert({
      where: { username: teacherData.username },
      update: {},
      create: {
        username: teacherData.username,
        password_hash: hashedTeacher,
        full_name: teacherData.name,
        role: "TEACHER",
        is_active: true,
      },
    });

    const teacherProfile = await prisma.teacher.upsert({
      where: { user_id: user.id },
      update: {},
      create: {
        user_id: user.id,
        teacher_code: teacherData.code,
        full_name: teacherData.name,
        national_id: "000000000000",
        gender: teacherData.gender,
      },
    });

    for (const subCode of teacherData.subjects) {
      const sub = subjects[subCode];
      await prisma.teacherSubject.upsert({
        where: {
          teacher_id_subject_id: {
            teacher_id: teacherProfile.id,
            subject_id: sub.id,
          },
        },
        update: {},
        create: {
          teacher_id: teacherProfile.id,
          subject_id: sub.id,
          grade_levels: ["GRADE_10", "GRADE_11", "GRADE_12"],
        },
      });
    }
    console.log(`  ✅ Teacher ${teacherData.username} (${teacherData.code}) created and linked to ${teacherData.subjects.join(", ")}`);
  }

  // 10. Close old homeroom assignments and open the new one for teacherTest
  // Close any active homeroom assignments of teacherTest for year 2025-2026 by setting end_date to 2026-06-30
  await prisma.homeroomAssignment.updateMany({
    where: {
      teacher_id: teacherTestProfile.id,
      semester: {
        academic_year: {
          name: "2025-2026"
        }
      },
      end_date: null,
    },
    data: {
      end_date: new Date("2026-06-30T23:59:59Z"),
    },
  });
  console.log("  ✅ Closed any open active homeroom assignments for teacherTest from 2025-2026");

  // Create the new homeroom assignment for teacherTest to class 10A2-2627
  const existingNewHomeroom = await prisma.homeroomAssignment.findFirst({
    where: {
      teacher_id: teacherTestProfile.id,
      class_id: class10A2.id,
      semester_id: semester1.id,
    },
  });

  if (!existingNewHomeroom) {
    await prisma.homeroomAssignment.create({
      data: {
        teacher_id: teacherTestProfile.id,
        class_id: class10A2.id,
        semester_id: semester1.id,
        created_by_user_id: admin.id,
        effective_date: new Date("2026-07-08T00:00:00Z"),
        end_date: null,
      },
    });
    console.log("  ✅ Created new homeroom assignment for teacherTest to class 10A2-2627");
  }

  console.log("✅ Seed completed!");
}

main().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
