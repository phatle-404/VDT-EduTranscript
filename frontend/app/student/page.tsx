"use client";

import Header from "@/components/layout/Header";
import { ProfileSection } from "@/components/student/profile-section";
import { TranscriptTable } from "@/components/student/transcript-table";
import { StudentPageSkeleton } from "@/components/student/student-page-skeleton";
import { useStudentProfile } from "@/hooks/use-student-profile";

export default function StudentPage() {
  const { isLoading } = useStudentProfile();

  if (isLoading) {
    return <StudentPageSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground font-sans">
      <div className="bg-card border-b border-border">
        <Header />
      </div>
      <main className="flex-1 p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto space-y-6">
        <ProfileSection />
        <TranscriptTable />
      </main>
    </div>
  );
}
