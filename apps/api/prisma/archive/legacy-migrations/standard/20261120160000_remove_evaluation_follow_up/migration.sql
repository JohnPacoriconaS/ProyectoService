DROP INDEX IF EXISTS "EvaluationHistory_followUpStatus_answeredAt_idx";
ALTER TABLE "EvaluationHistory"
  DROP COLUMN IF EXISTS "followUpStatus",
  DROP COLUMN IF EXISTS "followUpNote";
DROP TYPE IF EXISTS "FollowUpStatus";
