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

CREATE UNIQUE INDEX "AdminRefreshToken_tokenHash_key"
ON "AdminRefreshToken"("tokenHash");

CREATE INDEX "AdminRefreshToken_adminId_expiresAt_idx"
ON "AdminRefreshToken"("adminId", "expiresAt");

CREATE INDEX "AdminRefreshToken_familyId_revokedAt_idx"
ON "AdminRefreshToken"("familyId", "revokedAt");

ALTER TABLE "AdminRefreshToken"
ADD CONSTRAINT "AdminRefreshToken_adminId_fkey"
FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
