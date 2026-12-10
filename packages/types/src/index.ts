export type EvaluationTrigger =
  | 'LOGIN'
  | 'LOGOUT'
  | 'DURING'
  | 'MANUAL';

export type FrequencyUnit =
  | 'DAY'
  | 'WEEK'
  | 'MONTH'
  | 'YEAR';

export type EvaluationAction =
  | 'SHOWN'
  | 'SKIPPED'
  | 'SUBMITTED';
