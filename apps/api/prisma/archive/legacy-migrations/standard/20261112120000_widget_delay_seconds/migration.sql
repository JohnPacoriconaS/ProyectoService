ALTER TABLE "WidgetConfiguration"
  ADD COLUMN "promptDelaySeconds" INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT "WidgetConfiguration_prompt_delay_seconds_nonnegative_check"
    CHECK ("promptDelaySeconds" >= 0) NOT VALID;

ALTER TABLE "WidgetConfiguration"
  VALIDATE CONSTRAINT "WidgetConfiguration_prompt_delay_seconds_nonnegative_check";
