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

  const teacher = await prisma.user.upsert({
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
  console.log(`  ✅ Teacher user: ${teacher.username}`);

  await prisma.teacher.upsert({
    where: { user_id: teacher.id },
    update: {},
    create: {
      user_id: teacher.id,
      teacher_code: "T001",
      full_name: "Teacher Test",
      national_id: "000000000000",
      gender: "MALE",
    },
  });

  console.log("✅ Seed completed!");
}

main().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
