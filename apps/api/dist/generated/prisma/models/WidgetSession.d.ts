import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type WidgetSessionModel = runtime.Types.Result.DefaultSelection<Prisma.$WidgetSessionPayload>;
export type AggregateWidgetSession = {
    _count: WidgetSessionCountAggregateOutputType | null;
    _min: WidgetSessionMinAggregateOutputType | null;
    _max: WidgetSessionMaxAggregateOutputType | null;
};
export type WidgetSessionMinAggregateOutputType = {
    id: string | null;
    jti: string | null;
    userId: string | null;
    integrationId: string | null;
    expiresAt: Date | null;
    revokedAt: Date | null;
    createdAt: Date | null;
};
export type WidgetSessionMaxAggregateOutputType = {
    id: string | null;
    jti: string | null;
    userId: string | null;
    integrationId: string | null;
    expiresAt: Date | null;
    revokedAt: Date | null;
    createdAt: Date | null;
};
export type WidgetSessionCountAggregateOutputType = {
    id: number;
    jti: number;
    userId: number;
    integrationId: number;
    expiresAt: number;
    revokedAt: number;
    createdAt: number;
    _all: number;
};
export type WidgetSessionMinAggregateInputType = {
    id?: true;
    jti?: true;
    userId?: true;
    integrationId?: true;
    expiresAt?: true;
    revokedAt?: true;
    createdAt?: true;
};
export type WidgetSessionMaxAggregateInputType = {
    id?: true;
    jti?: true;
    userId?: true;
    integrationId?: true;
    expiresAt?: true;
    revokedAt?: true;
    createdAt?: true;
};
export type WidgetSessionCountAggregateInputType = {
    id?: true;
    jti?: true;
    userId?: true;
    integrationId?: true;
    expiresAt?: true;
    revokedAt?: true;
    createdAt?: true;
    _all?: true;
};
export type WidgetSessionAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetSessionWhereInput;
    orderBy?: Prisma.WidgetSessionOrderByWithRelationInput | Prisma.WidgetSessionOrderByWithRelationInput[];
    cursor?: Prisma.WidgetSessionWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | WidgetSessionCountAggregateInputType;
    _min?: WidgetSessionMinAggregateInputType;
    _max?: WidgetSessionMaxAggregateInputType;
};
export type GetWidgetSessionAggregateType<T extends WidgetSessionAggregateArgs> = {
    [P in keyof T & keyof AggregateWidgetSession]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateWidgetSession[P]> : Prisma.GetScalarType<T[P], AggregateWidgetSession[P]>;
};
export type WidgetSessionGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetSessionWhereInput;
    orderBy?: Prisma.WidgetSessionOrderByWithAggregationInput | Prisma.WidgetSessionOrderByWithAggregationInput[];
    by: Prisma.WidgetSessionScalarFieldEnum[] | Prisma.WidgetSessionScalarFieldEnum;
    having?: Prisma.WidgetSessionScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: WidgetSessionCountAggregateInputType | true;
    _min?: WidgetSessionMinAggregateInputType;
    _max?: WidgetSessionMaxAggregateInputType;
};
export type WidgetSessionGroupByOutputType = {
    id: string;
    jti: string;
    userId: string;
    integrationId: string;
    expiresAt: Date;
    revokedAt: Date | null;
    createdAt: Date;
    _count: WidgetSessionCountAggregateOutputType | null;
    _min: WidgetSessionMinAggregateOutputType | null;
    _max: WidgetSessionMaxAggregateOutputType | null;
};
export type GetWidgetSessionGroupByPayload<T extends WidgetSessionGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<WidgetSessionGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof WidgetSessionGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], WidgetSessionGroupByOutputType[P]> : Prisma.GetScalarType<T[P], WidgetSessionGroupByOutputType[P]>;
}>>;
export type WidgetSessionWhereInput = {
    AND?: Prisma.WidgetSessionWhereInput | Prisma.WidgetSessionWhereInput[];
    OR?: Prisma.WidgetSessionWhereInput[];
    NOT?: Prisma.WidgetSessionWhereInput | Prisma.WidgetSessionWhereInput[];
    id?: Prisma.UuidFilter<"WidgetSession"> | string;
    jti?: Prisma.StringFilter<"WidgetSession"> | string;
    userId?: Prisma.UuidFilter<"WidgetSession"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetSession"> | string;
    expiresAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
    revokedAt?: Prisma.DateTimeNullableFilter<"WidgetSession"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
    user?: Prisma.XOR<Prisma.UserScalarRelationFilter, Prisma.UserWhereInput>;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
};
export type WidgetSessionOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    jti?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    expiresAt?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    user?: Prisma.UserOrderByWithRelationInput;
    integration?: Prisma.IntegrationOrderByWithRelationInput;
};
export type WidgetSessionWhereUniqueInput = Prisma.AtLeast<{
    id?: string;
    jti?: string;
    AND?: Prisma.WidgetSessionWhereInput | Prisma.WidgetSessionWhereInput[];
    OR?: Prisma.WidgetSessionWhereInput[];
    NOT?: Prisma.WidgetSessionWhereInput | Prisma.WidgetSessionWhereInput[];
    userId?: Prisma.UuidFilter<"WidgetSession"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetSession"> | string;
    expiresAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
    revokedAt?: Prisma.DateTimeNullableFilter<"WidgetSession"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
    user?: Prisma.XOR<Prisma.UserScalarRelationFilter, Prisma.UserWhereInput>;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
}, "id" | "jti">;
export type WidgetSessionOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    jti?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    expiresAt?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.WidgetSessionCountOrderByAggregateInput;
    _max?: Prisma.WidgetSessionMaxOrderByAggregateInput;
    _min?: Prisma.WidgetSessionMinOrderByAggregateInput;
};
export type WidgetSessionScalarWhereWithAggregatesInput = {
    AND?: Prisma.WidgetSessionScalarWhereWithAggregatesInput | Prisma.WidgetSessionScalarWhereWithAggregatesInput[];
    OR?: Prisma.WidgetSessionScalarWhereWithAggregatesInput[];
    NOT?: Prisma.WidgetSessionScalarWhereWithAggregatesInput | Prisma.WidgetSessionScalarWhereWithAggregatesInput[];
    id?: Prisma.UuidWithAggregatesFilter<"WidgetSession"> | string;
    jti?: Prisma.StringWithAggregatesFilter<"WidgetSession"> | string;
    userId?: Prisma.UuidWithAggregatesFilter<"WidgetSession"> | string;
    integrationId?: Prisma.UuidWithAggregatesFilter<"WidgetSession"> | string;
    expiresAt?: Prisma.DateTimeWithAggregatesFilter<"WidgetSession"> | Date | string;
    revokedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"WidgetSession"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"WidgetSession"> | Date | string;
};
export type WidgetSessionCreateInput = {
    id?: string;
    jti: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    user: Prisma.UserCreateNestedOneWithoutSessionsInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutSessionsInput;
};
export type WidgetSessionUncheckedCreateInput = {
    id?: string;
    jti: string;
    userId: string;
    integrationId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    user?: Prisma.UserUpdateOneRequiredWithoutSessionsNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutSessionsNestedInput;
};
export type WidgetSessionUncheckedUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionCreateManyInput = {
    id?: string;
    jti: string;
    userId: string;
    integrationId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionUpdateManyMutationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionUncheckedUpdateManyInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionListRelationFilter = {
    every?: Prisma.WidgetSessionWhereInput;
    some?: Prisma.WidgetSessionWhereInput;
    none?: Prisma.WidgetSessionWhereInput;
};
export type WidgetSessionOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type WidgetSessionCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    jti?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    expiresAt?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WidgetSessionMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    jti?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    expiresAt?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WidgetSessionMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    jti?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    expiresAt?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WidgetSessionCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetSessionCreateWithoutIntegrationInput[] | Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput | Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.WidgetSessionCreateManyIntegrationInputEnvelope;
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
};
export type WidgetSessionUncheckedCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetSessionCreateWithoutIntegrationInput[] | Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput | Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.WidgetSessionCreateManyIntegrationInputEnvelope;
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
};
export type WidgetSessionUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetSessionCreateWithoutIntegrationInput[] | Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput | Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.WidgetSessionUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetSessionUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.WidgetSessionCreateManyIntegrationInputEnvelope;
    set?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    disconnect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    delete?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    update?: Prisma.WidgetSessionUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetSessionUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.WidgetSessionUpdateManyWithWhereWithoutIntegrationInput | Prisma.WidgetSessionUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
};
export type WidgetSessionUncheckedUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetSessionCreateWithoutIntegrationInput[] | Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput | Prisma.WidgetSessionCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.WidgetSessionUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetSessionUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.WidgetSessionCreateManyIntegrationInputEnvelope;
    set?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    disconnect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    delete?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    update?: Prisma.WidgetSessionUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetSessionUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.WidgetSessionUpdateManyWithWhereWithoutIntegrationInput | Prisma.WidgetSessionUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
};
export type WidgetSessionCreateNestedManyWithoutUserInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput> | Prisma.WidgetSessionCreateWithoutUserInput[] | Prisma.WidgetSessionUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutUserInput | Prisma.WidgetSessionCreateOrConnectWithoutUserInput[];
    createMany?: Prisma.WidgetSessionCreateManyUserInputEnvelope;
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
};
export type WidgetSessionUncheckedCreateNestedManyWithoutUserInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput> | Prisma.WidgetSessionCreateWithoutUserInput[] | Prisma.WidgetSessionUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutUserInput | Prisma.WidgetSessionCreateOrConnectWithoutUserInput[];
    createMany?: Prisma.WidgetSessionCreateManyUserInputEnvelope;
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
};
export type WidgetSessionUpdateManyWithoutUserNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput> | Prisma.WidgetSessionCreateWithoutUserInput[] | Prisma.WidgetSessionUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutUserInput | Prisma.WidgetSessionCreateOrConnectWithoutUserInput[];
    upsert?: Prisma.WidgetSessionUpsertWithWhereUniqueWithoutUserInput | Prisma.WidgetSessionUpsertWithWhereUniqueWithoutUserInput[];
    createMany?: Prisma.WidgetSessionCreateManyUserInputEnvelope;
    set?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    disconnect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    delete?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    update?: Prisma.WidgetSessionUpdateWithWhereUniqueWithoutUserInput | Prisma.WidgetSessionUpdateWithWhereUniqueWithoutUserInput[];
    updateMany?: Prisma.WidgetSessionUpdateManyWithWhereWithoutUserInput | Prisma.WidgetSessionUpdateManyWithWhereWithoutUserInput[];
    deleteMany?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
};
export type WidgetSessionUncheckedUpdateManyWithoutUserNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput> | Prisma.WidgetSessionCreateWithoutUserInput[] | Prisma.WidgetSessionUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetSessionCreateOrConnectWithoutUserInput | Prisma.WidgetSessionCreateOrConnectWithoutUserInput[];
    upsert?: Prisma.WidgetSessionUpsertWithWhereUniqueWithoutUserInput | Prisma.WidgetSessionUpsertWithWhereUniqueWithoutUserInput[];
    createMany?: Prisma.WidgetSessionCreateManyUserInputEnvelope;
    set?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    disconnect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    delete?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    connect?: Prisma.WidgetSessionWhereUniqueInput | Prisma.WidgetSessionWhereUniqueInput[];
    update?: Prisma.WidgetSessionUpdateWithWhereUniqueWithoutUserInput | Prisma.WidgetSessionUpdateWithWhereUniqueWithoutUserInput[];
    updateMany?: Prisma.WidgetSessionUpdateManyWithWhereWithoutUserInput | Prisma.WidgetSessionUpdateManyWithWhereWithoutUserInput[];
    deleteMany?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
};
export type WidgetSessionCreateWithoutIntegrationInput = {
    id?: string;
    jti: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    user: Prisma.UserCreateNestedOneWithoutSessionsInput;
};
export type WidgetSessionUncheckedCreateWithoutIntegrationInput = {
    id?: string;
    jti: string;
    userId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionCreateOrConnectWithoutIntegrationInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput>;
};
export type WidgetSessionCreateManyIntegrationInputEnvelope = {
    data: Prisma.WidgetSessionCreateManyIntegrationInput | Prisma.WidgetSessionCreateManyIntegrationInput[];
    skipDuplicates?: boolean;
};
export type WidgetSessionUpsertWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    update: Prisma.XOR<Prisma.WidgetSessionUpdateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedUpdateWithoutIntegrationInput>;
    create: Prisma.XOR<Prisma.WidgetSessionCreateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedCreateWithoutIntegrationInput>;
};
export type WidgetSessionUpdateWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateWithoutIntegrationInput, Prisma.WidgetSessionUncheckedUpdateWithoutIntegrationInput>;
};
export type WidgetSessionUpdateManyWithWhereWithoutIntegrationInput = {
    where: Prisma.WidgetSessionScalarWhereInput;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateManyMutationInput, Prisma.WidgetSessionUncheckedUpdateManyWithoutIntegrationInput>;
};
export type WidgetSessionScalarWhereInput = {
    AND?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
    OR?: Prisma.WidgetSessionScalarWhereInput[];
    NOT?: Prisma.WidgetSessionScalarWhereInput | Prisma.WidgetSessionScalarWhereInput[];
    id?: Prisma.UuidFilter<"WidgetSession"> | string;
    jti?: Prisma.StringFilter<"WidgetSession"> | string;
    userId?: Prisma.UuidFilter<"WidgetSession"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetSession"> | string;
    expiresAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
    revokedAt?: Prisma.DateTimeNullableFilter<"WidgetSession"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetSession"> | Date | string;
};
export type WidgetSessionCreateWithoutUserInput = {
    id?: string;
    jti: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    integration: Prisma.IntegrationCreateNestedOneWithoutSessionsInput;
};
export type WidgetSessionUncheckedCreateWithoutUserInput = {
    id?: string;
    jti: string;
    integrationId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionCreateOrConnectWithoutUserInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput>;
};
export type WidgetSessionCreateManyUserInputEnvelope = {
    data: Prisma.WidgetSessionCreateManyUserInput | Prisma.WidgetSessionCreateManyUserInput[];
    skipDuplicates?: boolean;
};
export type WidgetSessionUpsertWithWhereUniqueWithoutUserInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    update: Prisma.XOR<Prisma.WidgetSessionUpdateWithoutUserInput, Prisma.WidgetSessionUncheckedUpdateWithoutUserInput>;
    create: Prisma.XOR<Prisma.WidgetSessionCreateWithoutUserInput, Prisma.WidgetSessionUncheckedCreateWithoutUserInput>;
};
export type WidgetSessionUpdateWithWhereUniqueWithoutUserInput = {
    where: Prisma.WidgetSessionWhereUniqueInput;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateWithoutUserInput, Prisma.WidgetSessionUncheckedUpdateWithoutUserInput>;
};
export type WidgetSessionUpdateManyWithWhereWithoutUserInput = {
    where: Prisma.WidgetSessionScalarWhereInput;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateManyMutationInput, Prisma.WidgetSessionUncheckedUpdateManyWithoutUserInput>;
};
export type WidgetSessionCreateManyIntegrationInput = {
    id?: string;
    jti: string;
    userId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    user?: Prisma.UserUpdateOneRequiredWithoutSessionsNestedInput;
};
export type WidgetSessionUncheckedUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionUncheckedUpdateManyWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionCreateManyUserInput = {
    id?: string;
    jti: string;
    integrationId: string;
    expiresAt: Date | string;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
};
export type WidgetSessionUpdateWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutSessionsNestedInput;
};
export type WidgetSessionUncheckedUpdateWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionUncheckedUpdateManyWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    jti?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    expiresAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetSessionSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    jti?: boolean;
    userId?: boolean;
    integrationId?: boolean;
    expiresAt?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetSession"]>;
export type WidgetSessionSelectCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    jti?: boolean;
    userId?: boolean;
    integrationId?: boolean;
    expiresAt?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetSession"]>;
export type WidgetSessionSelectUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    jti?: boolean;
    userId?: boolean;
    integrationId?: boolean;
    expiresAt?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetSession"]>;
export type WidgetSessionSelectScalar = {
    id?: boolean;
    jti?: boolean;
    userId?: boolean;
    integrationId?: boolean;
    expiresAt?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
};
export type WidgetSessionOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "jti" | "userId" | "integrationId" | "expiresAt" | "revokedAt" | "createdAt", ExtArgs["result"]["widgetSession"]>;
export type WidgetSessionInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type WidgetSessionIncludeCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type WidgetSessionIncludeUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type $WidgetSessionPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "WidgetSession";
    objects: {
        user: Prisma.$UserPayload<ExtArgs>;
        integration: Prisma.$IntegrationPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: string;
        jti: string;
        userId: string;
        integrationId: string;
        expiresAt: Date;
        revokedAt: Date | null;
        createdAt: Date;
    }, ExtArgs["result"]["widgetSession"]>;
    composites: {};
};
export type WidgetSessionGetPayload<S extends boolean | null | undefined | WidgetSessionDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload, S>;
export type WidgetSessionCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<WidgetSessionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: WidgetSessionCountAggregateInputType | true;
};
export interface WidgetSessionDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['WidgetSession'];
        meta: {
            name: 'WidgetSession';
        };
    };
    findUnique<T extends WidgetSessionFindUniqueArgs>(args: Prisma.SelectSubset<T, WidgetSessionFindUniqueArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends WidgetSessionFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, WidgetSessionFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends WidgetSessionFindFirstArgs>(args?: Prisma.SelectSubset<T, WidgetSessionFindFirstArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends WidgetSessionFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, WidgetSessionFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends WidgetSessionFindManyArgs>(args?: Prisma.SelectSubset<T, WidgetSessionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends WidgetSessionCreateArgs>(args: Prisma.SelectSubset<T, WidgetSessionCreateArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends WidgetSessionCreateManyArgs>(args?: Prisma.SelectSubset<T, WidgetSessionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    createManyAndReturn<T extends WidgetSessionCreateManyAndReturnArgs>(args?: Prisma.SelectSubset<T, WidgetSessionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>;
    delete<T extends WidgetSessionDeleteArgs>(args: Prisma.SelectSubset<T, WidgetSessionDeleteArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends WidgetSessionUpdateArgs>(args: Prisma.SelectSubset<T, WidgetSessionUpdateArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends WidgetSessionDeleteManyArgs>(args?: Prisma.SelectSubset<T, WidgetSessionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends WidgetSessionUpdateManyArgs>(args: Prisma.SelectSubset<T, WidgetSessionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateManyAndReturn<T extends WidgetSessionUpdateManyAndReturnArgs>(args: Prisma.SelectSubset<T, WidgetSessionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>;
    upsert<T extends WidgetSessionUpsertArgs>(args: Prisma.SelectSubset<T, WidgetSessionUpsertArgs<ExtArgs>>): Prisma.Prisma__WidgetSessionClient<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends WidgetSessionCountArgs>(args?: Prisma.Subset<T, WidgetSessionCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], WidgetSessionCountAggregateOutputType> : number>;
    aggregate<T extends WidgetSessionAggregateArgs>(args: Prisma.Subset<T, WidgetSessionAggregateArgs>): Prisma.PrismaPromise<GetWidgetSessionAggregateType<T>>;
    groupBy<T extends WidgetSessionGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: WidgetSessionGroupByArgs['orderBy'];
    } : {
        orderBy?: WidgetSessionGroupByArgs['orderBy'];
    }, OrderFields extends Prisma.ExcludeUnderscoreKeys<Prisma.Keys<Prisma.MaybeTupleToUnion<T['orderBy']>>>, ByFields extends Prisma.MaybeTupleToUnion<T['by']>, ByValid extends Prisma.Has<ByFields, OrderFields>, HavingFields extends Prisma.GetHavingFields<T['having']>, HavingValid extends Prisma.Has<ByFields, HavingFields>, ByEmpty extends T['by'] extends never[] ? Prisma.True : Prisma.False, InputErrors extends ByEmpty extends Prisma.True ? `Error: "by" must not be empty.` : HavingValid extends Prisma.False ? {
        [P in HavingFields]: P extends ByFields ? never : P extends string ? `Error: Field "${P}" used in "having" needs to be provided in "by".` : [
            Error,
            'Field ',
            P,
            ` in "having" needs to be provided in "by"`
        ];
    }[HavingFields] : 'take' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "take", you also need to provide "orderBy"' : 'skip' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "skip", you also need to provide "orderBy"' : ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, WidgetSessionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetWidgetSessionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: WidgetSessionFieldRefs;
}
export interface Prisma__WidgetSessionClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    user<T extends Prisma.UserDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.UserDefaultArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    integration<T extends Prisma.IntegrationDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.IntegrationDefaultArgs<ExtArgs>>): Prisma.Prisma__IntegrationClient<runtime.Types.Result.GetResult<Prisma.$IntegrationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface WidgetSessionFieldRefs {
    readonly id: Prisma.FieldRef<"WidgetSession", 'String'>;
    readonly jti: Prisma.FieldRef<"WidgetSession", 'String'>;
    readonly userId: Prisma.FieldRef<"WidgetSession", 'String'>;
    readonly integrationId: Prisma.FieldRef<"WidgetSession", 'String'>;
    readonly expiresAt: Prisma.FieldRef<"WidgetSession", 'DateTime'>;
    readonly revokedAt: Prisma.FieldRef<"WidgetSession", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"WidgetSession", 'DateTime'>;
}
export type WidgetSessionFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where: Prisma.WidgetSessionWhereUniqueInput;
};
export type WidgetSessionFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where: Prisma.WidgetSessionWhereUniqueInput;
};
export type WidgetSessionFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where?: Prisma.WidgetSessionWhereInput;
    orderBy?: Prisma.WidgetSessionOrderByWithRelationInput | Prisma.WidgetSessionOrderByWithRelationInput[];
    cursor?: Prisma.WidgetSessionWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetSessionScalarFieldEnum | Prisma.WidgetSessionScalarFieldEnum[];
};
export type WidgetSessionFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where?: Prisma.WidgetSessionWhereInput;
    orderBy?: Prisma.WidgetSessionOrderByWithRelationInput | Prisma.WidgetSessionOrderByWithRelationInput[];
    cursor?: Prisma.WidgetSessionWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetSessionScalarFieldEnum | Prisma.WidgetSessionScalarFieldEnum[];
};
export type WidgetSessionFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where?: Prisma.WidgetSessionWhereInput;
    orderBy?: Prisma.WidgetSessionOrderByWithRelationInput | Prisma.WidgetSessionOrderByWithRelationInput[];
    cursor?: Prisma.WidgetSessionWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetSessionScalarFieldEnum | Prisma.WidgetSessionScalarFieldEnum[];
};
export type WidgetSessionCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetSessionCreateInput, Prisma.WidgetSessionUncheckedCreateInput>;
};
export type WidgetSessionCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.WidgetSessionCreateManyInput | Prisma.WidgetSessionCreateManyInput[];
    skipDuplicates?: boolean;
};
export type WidgetSessionCreateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelectCreateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    data: Prisma.WidgetSessionCreateManyInput | Prisma.WidgetSessionCreateManyInput[];
    skipDuplicates?: boolean;
    include?: Prisma.WidgetSessionIncludeCreateManyAndReturn<ExtArgs> | null;
};
export type WidgetSessionUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateInput, Prisma.WidgetSessionUncheckedUpdateInput>;
    where: Prisma.WidgetSessionWhereUniqueInput;
};
export type WidgetSessionUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.WidgetSessionUpdateManyMutationInput, Prisma.WidgetSessionUncheckedUpdateManyInput>;
    where?: Prisma.WidgetSessionWhereInput;
    limit?: number;
};
export type WidgetSessionUpdateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelectUpdateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetSessionUpdateManyMutationInput, Prisma.WidgetSessionUncheckedUpdateManyInput>;
    where?: Prisma.WidgetSessionWhereInput;
    limit?: number;
    include?: Prisma.WidgetSessionIncludeUpdateManyAndReturn<ExtArgs> | null;
};
export type WidgetSessionUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where: Prisma.WidgetSessionWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetSessionCreateInput, Prisma.WidgetSessionUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.WidgetSessionUpdateInput, Prisma.WidgetSessionUncheckedUpdateInput>;
};
export type WidgetSessionDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
    where: Prisma.WidgetSessionWhereUniqueInput;
};
export type WidgetSessionDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetSessionWhereInput;
    limit?: number;
};
export type WidgetSessionDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetSessionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetSessionOmit<ExtArgs> | null;
    include?: Prisma.WidgetSessionInclude<ExtArgs> | null;
};
