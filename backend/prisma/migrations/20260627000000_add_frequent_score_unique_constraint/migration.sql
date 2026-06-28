-- CreateIndex
CREATE UNIQUE INDEX "FrequentScores_student_grade_id_score_index_key" ON "FrequentScores"("student_grade_id", "score_index");

-- ResetSequence: sync the autoincrement counter with actual data
SELECT setval(pg_get_serial_sequence('"FrequentScores"', 'id'), COALESCE((SELECT MAX(id) FROM "FrequentScores"), 1));
