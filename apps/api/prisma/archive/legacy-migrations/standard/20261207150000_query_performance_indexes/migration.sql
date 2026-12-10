-- Support time-window reporting, stable cursor ordering, and per-system skip counts.
CREATE INDEX "EvaluationHistory_answeredAt_id_idx"
  ON "EvaluationHistory"("answeredAt", "id");

CREATE INDEX "WidgetInteraction_systemId_action_occurredAt_idx"
  ON "WidgetInteraction"("systemId", "action", "occurredAt");

DROP INDEX "AuditLog_createdAt_idx";
CREATE INDEX "AuditLog_createdAt_id_idx"
  ON "AuditLog"("createdAt", "id");
