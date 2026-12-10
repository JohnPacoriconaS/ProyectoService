-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TriggerMoment" AS ENUM ('LOGIN', 'LOGOUT', 'DURING', 'MANUAL');

-- CreateEnum
CREATE TYPE "FrequencyUnit" AS ENUM ('DAY', 'WEEK', 'MONTH', 'YEAR');

-- CreateEnum
CREATE TYPE "EvaluationAction" AS ENUM ('SHOWN', 'SKIPPED', 'SUBMITTED');

-- CreateEnum
CREATE TYPE "ObligationResolution" AS ENUM ('SUBMITTED', 'SKIPPED');

-- CreateTable
CREATE TABLE "System" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "baseUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "System_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" UUID NOT NULL,
    "systemId" UUID NOT NULL,
    "apiKeyHash" TEXT NOT NULL,
    "apiKeyEncrypted" TEXT,
    "allowedOrigins" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "integrationId" UUID NOT NULL,
    "externalUserId" TEXT NOT NULL,
    "fullName" TEXT,
    "email" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WidgetConfiguration" (
    "id" UUID NOT NULL,
    "systemId" UUID NOT NULL,
    "triggerMoments" "TriggerMoment"[] DEFAULT ARRAY['LOGIN']::"TriggerMoment"[],
    "frequencyInterval" INTEGER NOT NULL DEFAULT 1,
    "maxEvaluations" INTEGER NOT NULL DEFAULT 1,
    "frequencyUnit" "FrequencyUnit" NOT NULL DEFAULT 'MONTH',
    "promptDelayMinutes" INTEGER NOT NULL DEFAULT 0,
    "promptDelaySeconds" INTEGER NOT NULL DEFAULT 0,
    "allowSkip" BOOLEAN NOT NULL DEFAULT true,
    "allowComments" BOOLEAN NOT NULL DEFAULT true,
    "obligationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "warnOnExit" BOOLEAN NOT NULL DEFAULT false,
    "requireOnReentry" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WidgetConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SatisfactionEvaluation" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "systemId" UUID NOT NULL,
    "rating" INTEGER,
    "comment" TEXT,
    "lastEvaluatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SatisfactionEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationHistory" (
    "id" UUID NOT NULL,
    "evaluationId" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvaluationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WidgetInteraction" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "systemId" UUID NOT NULL,
    "sessionId" TEXT,
    "action" "EvaluationAction" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WidgetInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WidgetSession" (
    "id" UUID NOT NULL,
    "jti" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "integrationId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WidgetSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WidgetObligation" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "systemId" UUID NOT NULL,
    "integrationId" UUID NOT NULL,
    "resolution" "ObligationResolution",
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WidgetObligation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "roleId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminRefreshToken" (
    "id" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "familyExpiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "adminId" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "description" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "System_code_key" ON "System"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Integration_systemId_key" ON "Integration"("systemId");

-- CreateIndex
CREATE UNIQUE INDEX "Integration_apiKeyHash_key" ON "Integration"("apiKeyHash");

-- CreateIndex
CREATE INDEX "User_integrationId_active_idx" ON "User"("integrationId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "User_integrationId_externalUserId_key" ON "User"("integrationId", "externalUserId");

-- CreateIndex
CREATE UNIQUE INDEX "WidgetConfiguration_systemId_key" ON "WidgetConfiguration"("systemId");

-- CreateIndex
CREATE INDEX "SatisfactionEvaluation_systemId_idx" ON "SatisfactionEvaluation"("systemId");

-- CreateIndex
CREATE UNIQUE INDEX "SatisfactionEvaluation_userId_systemId_key" ON "SatisfactionEvaluation"("userId", "systemId");

-- CreateIndex
CREATE INDEX "EvaluationHistory_evaluationId_answeredAt_idx" ON "EvaluationHistory"("evaluationId", "answeredAt");

-- CreateIndex
CREATE INDEX "EvaluationHistory_evaluationId_rating_idx" ON "EvaluationHistory"("evaluationId", "rating");

-- CreateIndex
CREATE INDEX "EvaluationHistory_answeredAt_id_idx" ON "EvaluationHistory"("answeredAt", "id");

-- CreateIndex
CREATE INDEX "WidgetInteraction_userId_systemId_occurredAt_idx" ON "WidgetInteraction"("userId", "systemId", "occurredAt");

-- CreateIndex
CREATE INDEX "WidgetInteraction_systemId_action_occurredAt_idx" ON "WidgetInteraction"("systemId", "action", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "WidgetInteraction_userId_systemId_sessionId_action_key" ON "WidgetInteraction"("userId", "systemId", "sessionId", "action");

-- CreateIndex
CREATE UNIQUE INDEX "WidgetSession_jti_key" ON "WidgetSession"("jti");

-- CreateIndex
CREATE INDEX "WidgetSession_userId_integrationId_revokedAt_idx" ON "WidgetSession"("userId", "integrationId", "revokedAt");

-- CreateIndex
CREATE INDEX "WidgetSession_expiresAt_idx" ON "WidgetSession"("expiresAt");

-- CreateIndex
CREATE INDEX "WidgetObligation_integrationId_userId_resolvedAt_idx" ON "WidgetObligation"("integrationId", "userId", "resolvedAt");

-- CreateIndex
CREATE INDEX "WidgetObligation_systemId_resolvedAt_idx" ON "WidgetObligation"("systemId", "resolvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WidgetObligation_userId_systemId_key" ON "WidgetObligation"("userId", "systemId");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminRefreshToken_tokenHash_key" ON "AdminRefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "AdminRefreshToken_adminId_expiresAt_idx" ON "AdminRefreshToken"("adminId", "expiresAt");

-- CreateIndex
CREATE INDEX "AdminRefreshToken_familyId_revokedAt_idx" ON "AdminRefreshToken"("familyId", "revokedAt");

-- CreateIndex
CREATE INDEX "AuditLog_adminId_createdAt_idx" ON "AuditLog"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_id_idx" ON "AuditLog"("createdAt", "id");

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "Integration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetConfiguration" ADD CONSTRAINT "WidgetConfiguration_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatisfactionEvaluation" ADD CONSTRAINT "SatisfactionEvaluation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatisfactionEvaluation" ADD CONSTRAINT "SatisfactionEvaluation_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "System"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationHistory" ADD CONSTRAINT "EvaluationHistory_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "SatisfactionEvaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetInteraction" ADD CONSTRAINT "WidgetInteraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetInteraction" ADD CONSTRAINT "WidgetInteraction_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "System"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetSession" ADD CONSTRAINT "WidgetSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetSession" ADD CONSTRAINT "WidgetSession_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "Integration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetObligation" ADD CONSTRAINT "WidgetObligation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetObligation" ADD CONSTRAINT "WidgetObligation_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WidgetObligation" ADD CONSTRAINT "WidgetObligation_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "Integration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminUser" ADD CONSTRAINT "AdminUser_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminRefreshToken" ADD CONSTRAINT "AdminRefreshToken_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
