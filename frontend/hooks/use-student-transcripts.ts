"use client";

import { useQuery } from "@tanstack/react-query";
import { studentPortalService } from "@/services/student-portal";

export function useStudentTranscripts(selectedYearId: number | undefined) {
  return useQuery({
    queryKey: ["student-transcripts", selectedYearId],
    queryFn: () => studentPortalService.getTranscripts(selectedYearId),
    enabled: true,
  });
}
