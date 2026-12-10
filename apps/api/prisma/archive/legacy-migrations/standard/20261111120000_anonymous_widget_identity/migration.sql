ALTER TABLE "Student" ALTER COLUMN "institutionalCode" DROP NOT NULL;
ALTER TABLE "Student" ADD COLUMN "integrationId" UUID;
ALTER TABLE "Student" ADD COLUMN "anonymousId" TEXT;
ALTER TABLE "Student" ADD CONSTRAINT "Student_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "Integration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE UNIQUE INDEX "Student_integrationId_anonymousId_key" ON "Student"("integrationId", "anonymousId");
