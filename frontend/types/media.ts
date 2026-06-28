export interface Media {
  id: number;
  image_url: string;
  media_type: "AVATAR" | "SCORE_PROOF";
  proof_type?: "FREQUENT" | "MIDTERM" | "FINAL" | null;
  score_index?: number | null;
  uploaded_at: string;
}
