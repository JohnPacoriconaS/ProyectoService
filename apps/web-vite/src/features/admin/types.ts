import type { EvaluationTrigger, FrequencyUnit } from "@satisfaccion/types";

export type View =
  | 'overview'
  | 'systems'
  | 'widget'
  | 'evaluations'
  | 'reports'
  | 'audit';

export type Admin = { id: string; fullName: string; email: string; role: { name: string } };

export type System = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  baseUrl: string | null;
  active: boolean;
  createdAt: string;
  integration?: {
    id: string;
    allowedOrigins: string[];
    active: boolean;
    createdAt: string;
  } | null;
  configuration?: (WidgetConfiguration & { createdAt: string; updatedAt: string }) | null;
};

export type Integration = {
  id: string;
  systemId: string;
  allowedOrigins: string[];
  active: boolean;
  createdAt: string;
  system: { name: string; code: string };
};

export type WidgetConfiguration = {
  id?: string;
  systemId?: string;
  triggerMoments: EvaluationTrigger[];
  frequencyInterval: number;
  maxEvaluations: number;
  frequencyUnit: FrequencyUnit;
  promptDelayMinutes: number;
  promptDelaySeconds: number;
  allowSkip: boolean;
  allowComments: boolean;
  obligationEnabled: boolean;
  warnOnExit: boolean;
  requireOnReentry: boolean;
  active: boolean;
};

export type Overview = {
  users: number;
  systems: number;
  evaluations: number;
  averageRating: number;
};

export type SystemReport = {
  system: { id: string; name: string; code: string };
  averageRating: number;
  totalEvaluations: number;
};

export type RatingReport = { rating: number; total: number };

export type AuditEntry = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  description: string | null;
  createdAt: string;
  admin: { fullName: string; email: string } | null;
};

export type HistoryEntry = {
  id: string;
  rating: number;
  comment: string | null;
  answeredAt: string;
  evaluation: {
    user: { externalUserId: string; fullName?: string | null };
    system: { id: string; name: string; code: string };
  };
};
