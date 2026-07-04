"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { studentPortalService } from "@/services/student-portal";
import type { StudentProfileUpdatePayload } from "@/types/student-portal";

const PROFILE_QUERY_KEY = ["student-profile"];

export function useStudentProfile() {
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: studentPortalService.getProfile,
  });

  const updateMutation = useMutation({
    mutationFn: (data: StudentProfileUpdatePayload) =>
      studentPortalService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
      toast.success("Cập nhật thông tin thành công!");
    },
    onError: () => {
      toast.error("Có lỗi xảy ra khi cập nhật thông tin. Vui lòng thử lại.");
    },
  });

  return {
    profile: profileQuery.data,
    isLoading: profileQuery.isLoading,
    isError: profileQuery.isError,
    error: profileQuery.error,
    refetch: profileQuery.refetch,
    updateProfile: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
  };
}
