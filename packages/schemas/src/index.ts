import { z } from 'zod';
export { z };
const AllowedOriginSchema = z.string().url()
  .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), {
    message: 'El origen debe usar HTTP o HTTPS',
  })
  .transform((value) => new URL(value).origin);
export const CreateSystemSchema = z.object({
  name: z.string().trim().min(3).max(100),
  code: z.string().trim().min(2).max(30).toUpperCase(),
  description: z.string().trim().optional(),
  baseUrl: z.string().url()
    .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), {
      message: 'La URL base debe usar HTTP o HTTPS',
    })
    .transform((value) => new URL(value).origin)
    .optional(),
});

export const UpdateSystemSchema = CreateSystemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Debes proporcionar al menos un campo para actualizar' },
);

export type CreateSystemInput = z.infer<typeof CreateSystemSchema>;
export type UpdateSystemInput = z.infer<typeof UpdateSystemSchema>;

export const UpdateAdminProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(8).max(128).optional(),
}).refine(
  (data) => Boolean(data.newPassword) === Boolean(data.currentPassword),
  {
    message: 'La contraseña actual y la nueva deben enviarse juntas',
    path: ['currentPassword'],
  },
);

export type UpdateAdminProfileInput = z.infer<typeof UpdateAdminProfileSchema>;

export const CreateIntegrationSchema = z.object({
  allowedOrigins: z.array(AllowedOriginSchema).min(1, 'Agrega al menos un dominio para el widget').default([]),
});

export type CreateIntegrationInput = z.infer<
  typeof CreateIntegrationSchema
>;
export const RegisterUserSchema = z.object({
  integrationId: z.string().uuid(),
  externalUserId: z.string().trim().min(1).max(200),
  fullName: z.string().trim().min(2).max(150).optional(),
  email: z.string().trim().email().transform((value) => value.toLowerCase()).optional(),
});

export type RegisterUserInput = z.infer<
  typeof RegisterUserSchema
>;
export const RevokeWidgetSessionSchema = z.object({
  integrationId: z.string().uuid(),
  externalUserId: z.string().trim().min(1).max(200),
});
export type RevokeWidgetSessionInput = z.infer<typeof RevokeWidgetSessionSchema>;
export const EvaluationTriggerSchema = z.enum([
  'LOGIN',
  'LOGOUT',
  'DURING',
  'MANUAL',
]);

export const SubmitEvaluationSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
  trigger: EvaluationTriggerSchema,
  sessionId: z.string().trim().min(1).max(200).optional(),
});

export type SubmitEvaluationInput = z.infer<
  typeof SubmitEvaluationSchema
>;
export const WidgetInteractionSchema = z.object({
  action: z.enum(['SHOWN', 'SKIPPED']),
  trigger: EvaluationTriggerSchema,
  sessionId: z.string().trim().min(1).max(200).optional(),
});

export type WidgetInteractionInput = z.infer<
  typeof WidgetInteractionSchema
>;
export const UpdateIntegrationSchema = z.object({
  allowedOrigins: z.array(AllowedOriginSchema).min(1, 'Agrega al menos un dominio para el widget').optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Debes proporcionar al menos un campo para actualizar' },
);

export type UpdateIntegrationInput = z.infer<
  typeof UpdateIntegrationSchema
>;
export const UpdateWidgetConfigurationSchema = z.object({
  triggerMoments: z.array(z.enum(['LOGIN', 'LOGOUT', 'DURING', 'MANUAL'])).min(1).optional(),
  frequencyInterval: z.number().int().min(1).max(365).optional(),
  maxEvaluations: z.number().int().min(1).max(100).optional(),
  frequencyUnit: z.enum(['DAY', 'WEEK', 'MONTH', 'YEAR']).optional(),
  promptDelayMinutes: z.number().int().min(0).max(1440).optional(),
  promptDelaySeconds: z.number().int().min(0).max(86400).optional(),
  allowSkip: z.boolean().optional(),
  allowComments: z.boolean().optional(),
  obligationEnabled: z.boolean().optional(),
  warnOnExit: z.boolean().optional(),
  requireOnReentry: z.boolean().optional(),
  active: z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Debes proporcionar al menos un campo para actualizar' },
).refine(
  (data) => data.requireOnReentry !== true || data.obligationEnabled !== false,
  {
    message: 'La obligación de reingreso requiere que las obligaciones estén activadas',
    path: ['obligationEnabled'],
  },
);
export type UpdateWidgetConfigurationInput = z.infer<
  typeof UpdateWidgetConfigurationSchema
>;

export const AuditQuerySchema = z.object({
  action: z.string().trim().min(1).max(50).optional(),
  entity: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().uuid().optional(),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().uuid().optional(),
});

export const SystemsQuerySchema = PaginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
});

export const IntegrationsQuerySchema = PaginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
});

export const AdminEvaluationHistoryQuerySchema = PaginationQuerySchema.extend({
  systemId: z.string().uuid().optional(),
  externalUserId: z.string().trim().min(1).max(200).optional(),
});

export type AdminEvaluationHistoryQuery = z.infer<typeof AdminEvaluationHistoryQuerySchema>;

export const ReportQuerySchema = z.object({
  systemId: z.string().uuid().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: 'La fecha inicial debe ser anterior o igual a la fecha final',
  path: ['to'],
});
export type ReportQuery = z.infer<typeof ReportQuerySchema>;
