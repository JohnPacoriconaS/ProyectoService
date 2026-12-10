CREATE TYPE "FollowUpStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');
ALTER TABLE "EvaluationHistory"
  ADD COLUMN "followUpStatus" "FollowUpStatus" NOT NULL DEFAULT 'OPEN',
  ADD COLUMN "followUpNote" TEXT;
CREATE INDEX "EvaluationHistory_followUpStatus_answeredAt_idx"
  ON "EvaluationHistory"("followUpStatus", "answeredAt");
