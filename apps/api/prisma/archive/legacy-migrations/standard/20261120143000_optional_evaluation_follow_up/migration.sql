ALTER TYPE "FollowUpStatus" ADD VALUE IF NOT EXISTS 'NONE' BEFORE 'OPEN';
UPDATE "EvaluationHistory" SET "followUpStatus" = 'NONE' WHERE "followUpStatus" = 'OPEN';
ALTER TABLE "EvaluationHistory" ALTER COLUMN "followUpStatus" SET DEFAULT 'NONE';
