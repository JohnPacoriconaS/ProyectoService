UPDATE "WidgetConfiguration"
SET "triggerMoments" = COALESCE(
  (
    SELECT ARRAY_AGG(mapped_moment ORDER BY mapped_moment)
    FROM (
      SELECT DISTINCT CASE
        WHEN moment = 'DURING'::"TriggerMoment" THEN 'LOGIN'::"TriggerMoment"
        ELSE moment
      END AS mapped_moment
      FROM UNNEST("WidgetConfiguration"."triggerMoments") AS configured(moment)
      WHERE moment IN (
        'LOGIN'::"TriggerMoment",
        'LOGOUT'::"TriggerMoment",
        'DURING'::"TriggerMoment"
      )
    ) AS supported_moments
  ),
  ARRAY['LOGIN'::"TriggerMoment"]
)
WHERE "triggerMoments" && ARRAY['DURING'::"TriggerMoment", 'MANUAL'::"TriggerMoment"];
