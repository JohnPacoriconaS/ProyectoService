import * as runtime from "@prisma/client/runtime/client";
export const PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError;
export const PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError;
export const PrismaClientRustPanicError = runtime.PrismaClientRustPanicError;
export const PrismaClientInitializationError = runtime.PrismaClientInitializationError;
export const PrismaClientValidationError = runtime.PrismaClientValidationError;
export const sql = runtime.sqltag;
export const empty = runtime.empty;
export const join = runtime.join;
export const raw = runtime.raw;
export const Sql = runtime.Sql;
export const Decimal = runtime.Decimal;
export const getExtensionContext = runtime.Extensions.getExtensionContext;
export const prismaVersion = {
    client: "7.10.1",
    engine: "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8"
};
export const NullTypes = {
    DbNull: runtime.NullTypes.DbNull,
    JsonNull: runtime.NullTypes.JsonNull,
    AnyNull: runtime.NullTypes.AnyNull,
};
export const DbNull = runtime.DbNull;
export const JsonNull = runtime.JsonNull;
export const AnyNull = runtime.AnyNull;
export const ModelName = {
    System: 'System',
    Integration: 'Integration',
    User: 'User',
    WidgetConfiguration: 'WidgetConfiguration',
    SatisfactionEvaluation: 'SatisfactionEvaluation',
    EvaluationHistory: 'EvaluationHistory',
    WidgetInteraction: 'WidgetInteraction',
    WidgetSession: 'WidgetSession',
    WidgetObligation: 'WidgetObligation',
    Role: 'Role',
    AdminUser: 'AdminUser',
    AdminRefreshToken: 'AdminRefreshToken',
    AuditLog: 'AuditLog'
};
export const TransactionIsolationLevel = runtime.makeStrictEnum({
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
});
export const SystemScalarFieldEnum = {
    id: 'id',
    name: 'name',
    code: 'code',
    description: 'description',
    baseUrl: 'baseUrl',
    active: 'active',
    createdAt: 'createdAt'
};
export const IntegrationScalarFieldEnum = {
    id: 'id',
    systemId: 'systemId',
    apiKeyHash: 'apiKeyHash',
    apiKeyEncrypted: 'apiKeyEncrypted',
    allowedOrigins: 'allowedOrigins',
    active: 'active',
    createdAt: 'createdAt'
};
export const UserScalarFieldEnum = {
    id: 'id',
    integrationId: 'integrationId',
    externalUserId: 'externalUserId',
    fullName: 'fullName',
    email: 'email',
    active: 'active',
    createdAt: 'createdAt'
};
export const WidgetConfigurationScalarFieldEnum = {
    id: 'id',
    systemId: 'systemId',
    triggerMoments: 'triggerMoments',
    frequencyInterval: 'frequencyInterval',
    maxEvaluations: 'maxEvaluations',
    frequencyUnit: 'frequencyUnit',
    promptDelayMinutes: 'promptDelayMinutes',
    promptDelaySeconds: 'promptDelaySeconds',
    allowSkip: 'allowSkip',
    allowComments: 'allowComments',
    obligationEnabled: 'obligationEnabled',
    warnOnExit: 'warnOnExit',
    requireOnReentry: 'requireOnReentry',
    active: 'active',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const SatisfactionEvaluationScalarFieldEnum = {
    id: 'id',
    userId: 'userId',
    systemId: 'systemId',
    rating: 'rating',
    comment: 'comment',
    lastEvaluatedAt: 'lastEvaluatedAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const EvaluationHistoryScalarFieldEnum = {
    id: 'id',
    evaluationId: 'evaluationId',
    rating: 'rating',
    comment: 'comment',
    answeredAt: 'answeredAt'
};
export const WidgetInteractionScalarFieldEnum = {
    id: 'id',
    userId: 'userId',
    systemId: 'systemId',
    sessionId: 'sessionId',
    action: 'action',
    occurredAt: 'occurredAt'
};
export const WidgetSessionScalarFieldEnum = {
    id: 'id',
    jti: 'jti',
    userId: 'userId',
    integrationId: 'integrationId',
    expiresAt: 'expiresAt',
    revokedAt: 'revokedAt',
    createdAt: 'createdAt'
};
export const WidgetObligationScalarFieldEnum = {
    id: 'id',
    userId: 'userId',
    systemId: 'systemId',
    integrationId: 'integrationId',
    resolution: 'resolution',
    resolvedAt: 'resolvedAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const RoleScalarFieldEnum = {
    id: 'id',
    name: 'name',
    description: 'description',
    createdAt: 'createdAt'
};
export const AdminUserScalarFieldEnum = {
    id: 'id',
    fullName: 'fullName',
    email: 'email',
    passwordHash: 'passwordHash',
    active: 'active',
    roleId: 'roleId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const AdminRefreshTokenScalarFieldEnum = {
    id: 'id',
    adminId: 'adminId',
    familyId: 'familyId',
    tokenHash: 'tokenHash',
    expiresAt: 'expiresAt',
    familyExpiresAt: 'familyExpiresAt',
    revokedAt: 'revokedAt',
    createdAt: 'createdAt'
};
export const AuditLogScalarFieldEnum = {
    id: 'id',
    adminId: 'adminId',
    action: 'action',
    entity: 'entity',
    entityId: 'entityId',
    description: 'description',
    metadata: 'metadata',
    createdAt: 'createdAt'
};
export const SortOrder = {
    asc: 'asc',
    desc: 'desc'
};
export const NullableJsonNullValueInput = {
    DbNull: DbNull,
    JsonNull: JsonNull
};
export const QueryMode = {
    default: 'default',
    insensitive: 'insensitive'
};
export const NullsOrder = {
    first: 'first',
    last: 'last'
};
export const JsonNullValueFilter = {
    DbNull: DbNull,
    JsonNull: JsonNull,
    AnyNull: AnyNull
};
export const defineExtension = runtime.Extensions.defineExtension;
//# sourceMappingURL=prismaNamespace.js.map