DROP INDEX IF EXISTS "System_baseUrl_key";

CREATE UNIQUE INDEX "System_baseUrl_active_key"
ON "System"("baseUrl")
WHERE "active" = true;
