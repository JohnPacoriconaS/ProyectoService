import type * as runtime from "@prisma/client/runtime/client";
import type * as $Enums from "../enums.js";
import type * as Prisma from "../internal/prismaNamespace.js";
export type WidgetObligationModel = runtime.Types.Result.DefaultSelection<Prisma.$WidgetObligationPayload>;
export type AggregateWidgetObligation = {
    _count: WidgetObligationCountAggregateOutputType | null;
    _min: WidgetObligationMinAggregateOutputType | null;
    _max: WidgetObligationMaxAggregateOutputType | null;
};
export type WidgetObligationMinAggregateOutputType = {
    id: string | null;
    userId: string | null;
    systemId: string | null;
    integrationId: string | null;
    resolution: $Enums.ObligationResolution | null;
    resolvedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type WidgetObligationMaxAggregateOutputType = {
    id: string | null;
    userId: string | null;
    systemId: string | null;
    integrationId: string | null;
    resolution: $Enums.ObligationResolution | null;
    resolvedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type WidgetObligationCountAggregateOutputType = {
    id: number;
    userId: number;
    systemId: number;
    integrationId: number;
    resolution: number;
    resolvedAt: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type WidgetObligationMinAggregateInputType = {
    id?: true;
    userId?: true;
    systemId?: true;
    integrationId?: true;
    resolution?: true;
    resolvedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type WidgetObligationMaxAggregateInputType = {
    id?: true;
    userId?: true;
    systemId?: true;
    integrationId?: true;
    resolution?: true;
    resolvedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type WidgetObligationCountAggregateInputType = {
    id?: true;
    userId?: true;
    systemId?: true;
    integrationId?: true;
    resolution?: true;
    resolvedAt?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type WidgetObligationAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetObligationWhereInput;
    orderBy?: Prisma.WidgetObligationOrderByWithRelationInput | Prisma.WidgetObligationOrderByWithRelationInput[];
    cursor?: Prisma.WidgetObligationWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | WidgetObligationCountAggregateInputType;
    _min?: WidgetObligationMinAggregateInputType;
    _max?: WidgetObligationMaxAggregateInputType;
};
export type GetWidgetObligationAggregateType<T extends WidgetObligationAggregateArgs> = {
    [P in keyof T & keyof AggregateWidgetObligation]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateWidgetObligation[P]> : Prisma.GetScalarType<T[P], AggregateWidgetObligation[P]>;
};
export type WidgetObligationGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetObligationWhereInput;
    orderBy?: Prisma.WidgetObligationOrderByWithAggregationInput | Prisma.WidgetObligationOrderByWithAggregationInput[];
    by: Prisma.WidgetObligationScalarFieldEnum[] | Prisma.WidgetObligationScalarFieldEnum;
    having?: Prisma.WidgetObligationScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: WidgetObligationCountAggregateInputType | true;
    _min?: WidgetObligationMinAggregateInputType;
    _max?: WidgetObligationMaxAggregateInputType;
};
export type WidgetObligationGroupByOutputType = {
    id: string;
    userId: string;
    systemId: string;
    integrationId: string;
    resolution: $Enums.ObligationResolution | null;
    resolvedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: WidgetObligationCountAggregateOutputType | null;
    _min: WidgetObligationMinAggregateOutputType | null;
    _max: WidgetObligationMaxAggregateOutputType | null;
};
export type GetWidgetObligationGroupByPayload<T extends WidgetObligationGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<WidgetObligationGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof WidgetObligationGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], WidgetObligationGroupByOutputType[P]> : Prisma.GetScalarType<T[P], WidgetObligationGroupByOutputType[P]>;
}>>;
export type WidgetObligationWhereInput = {
    AND?: Prisma.WidgetObligationWhereInput | Prisma.WidgetObligationWhereInput[];
    OR?: Prisma.WidgetObligationWhereInput[];
    NOT?: Prisma.WidgetObligationWhereInput | Prisma.WidgetObligationWhereInput[];
    id?: Prisma.UuidFilter<"WidgetObligation"> | string;
    userId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    systemId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    resolution?: Prisma.EnumObligationResolutionNullableFilter<"WidgetObligation"> | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.DateTimeNullableFilter<"WidgetObligation"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
    user?: Prisma.XOR<Prisma.UserScalarRelationFilter, Prisma.UserWhereInput>;
    system?: Prisma.XOR<Prisma.SystemScalarRelationFilter, Prisma.SystemWhereInput>;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
};
export type WidgetObligationOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    systemId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    resolution?: Prisma.SortOrderInput | Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    user?: Prisma.UserOrderByWithRelationInput;
    system?: Prisma.SystemOrderByWithRelationInput;
    integration?: Prisma.IntegrationOrderByWithRelationInput;
};
export type WidgetObligationWhereUniqueInput = Prisma.AtLeast<{
    id?: string;
    userId_systemId?: Prisma.WidgetObligationUserIdSystemIdCompoundUniqueInput;
    AND?: Prisma.WidgetObligationWhereInput | Prisma.WidgetObligationWhereInput[];
    OR?: Prisma.WidgetObligationWhereInput[];
    NOT?: Prisma.WidgetObligationWhereInput | Prisma.WidgetObligationWhereInput[];
    userId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    systemId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    resolution?: Prisma.EnumObligationResolutionNullableFilter<"WidgetObligation"> | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.DateTimeNullableFilter<"WidgetObligation"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
    user?: Prisma.XOR<Prisma.UserScalarRelationFilter, Prisma.UserWhereInput>;
    system?: Prisma.XOR<Prisma.SystemScalarRelationFilter, Prisma.SystemWhereInput>;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
}, "id" | "userId_systemId">;
export type WidgetObligationOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    systemId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    resolution?: Prisma.SortOrderInput | Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.WidgetObligationCountOrderByAggregateInput;
    _max?: Prisma.WidgetObligationMaxOrderByAggregateInput;
    _min?: Prisma.WidgetObligationMinOrderByAggregateInput;
};
export type WidgetObligationScalarWhereWithAggregatesInput = {
    AND?: Prisma.WidgetObligationScalarWhereWithAggregatesInput | Prisma.WidgetObligationScalarWhereWithAggregatesInput[];
    OR?: Prisma.WidgetObligationScalarWhereWithAggregatesInput[];
    NOT?: Prisma.WidgetObligationScalarWhereWithAggregatesInput | Prisma.WidgetObligationScalarWhereWithAggregatesInput[];
    id?: Prisma.UuidWithAggregatesFilter<"WidgetObligation"> | string;
    userId?: Prisma.UuidWithAggregatesFilter<"WidgetObligation"> | string;
    systemId?: Prisma.UuidWithAggregatesFilter<"WidgetObligation"> | string;
    integrationId?: Prisma.UuidWithAggregatesFilter<"WidgetObligation"> | string;
    resolution?: Prisma.EnumObligationResolutionNullableWithAggregatesFilter<"WidgetObligation"> | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"WidgetObligation"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"WidgetObligation"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"WidgetObligation"> | Date | string;
};
export type WidgetObligationCreateInput = {
    id?: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    user: Prisma.UserCreateNestedOneWithoutObligationsInput;
    system: Prisma.SystemCreateNestedOneWithoutObligationsInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutObligationsInput;
};
export type WidgetObligationUncheckedCreateInput = {
    id?: string;
    userId: string;
    systemId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    user?: Prisma.UserUpdateOneRequiredWithoutObligationsNestedInput;
    system?: Prisma.SystemUpdateOneRequiredWithoutObligationsNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutObligationsNestedInput;
};
export type WidgetObligationUncheckedUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationCreateManyInput = {
    id?: string;
    userId: string;
    systemId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationUpdateManyMutationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationUncheckedUpdateManyInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationListRelationFilter = {
    every?: Prisma.WidgetObligationWhereInput;
    some?: Prisma.WidgetObligationWhereInput;
    none?: Prisma.WidgetObligationWhereInput;
};
export type WidgetObligationOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type WidgetObligationUserIdSystemIdCompoundUniqueInput = {
    userId: string;
    systemId: string;
};
export type WidgetObligationCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    systemId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    resolution?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type WidgetObligationMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    systemId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    resolution?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type WidgetObligationMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    userId?: Prisma.SortOrder;
    systemId?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    resolution?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type WidgetObligationCreateNestedManyWithoutSystemInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput> | Prisma.WidgetObligationCreateWithoutSystemInput[] | Prisma.WidgetObligationUncheckedCreateWithoutSystemInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutSystemInput | Prisma.WidgetObligationCreateOrConnectWithoutSystemInput[];
    createMany?: Prisma.WidgetObligationCreateManySystemInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUncheckedCreateNestedManyWithoutSystemInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput> | Prisma.WidgetObligationCreateWithoutSystemInput[] | Prisma.WidgetObligationUncheckedCreateWithoutSystemInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutSystemInput | Prisma.WidgetObligationCreateOrConnectWithoutSystemInput[];
    createMany?: Prisma.WidgetObligationCreateManySystemInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUpdateManyWithoutSystemNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput> | Prisma.WidgetObligationCreateWithoutSystemInput[] | Prisma.WidgetObligationUncheckedCreateWithoutSystemInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutSystemInput | Prisma.WidgetObligationCreateOrConnectWithoutSystemInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutSystemInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutSystemInput[];
    createMany?: Prisma.WidgetObligationCreateManySystemInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutSystemInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutSystemInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutSystemInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutSystemInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type WidgetObligationUncheckedUpdateManyWithoutSystemNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput> | Prisma.WidgetObligationCreateWithoutSystemInput[] | Prisma.WidgetObligationUncheckedCreateWithoutSystemInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutSystemInput | Prisma.WidgetObligationCreateOrConnectWithoutSystemInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutSystemInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutSystemInput[];
    createMany?: Prisma.WidgetObligationCreateManySystemInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutSystemInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutSystemInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutSystemInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutSystemInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type WidgetObligationCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetObligationCreateWithoutIntegrationInput[] | Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput | Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.WidgetObligationCreateManyIntegrationInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUncheckedCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetObligationCreateWithoutIntegrationInput[] | Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput | Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.WidgetObligationCreateManyIntegrationInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetObligationCreateWithoutIntegrationInput[] | Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput | Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.WidgetObligationCreateManyIntegrationInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutIntegrationInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type WidgetObligationUncheckedUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput> | Prisma.WidgetObligationCreateWithoutIntegrationInput[] | Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput | Prisma.WidgetObligationCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.WidgetObligationCreateManyIntegrationInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutIntegrationInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type WidgetObligationCreateNestedManyWithoutUserInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput> | Prisma.WidgetObligationCreateWithoutUserInput[] | Prisma.WidgetObligationUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutUserInput | Prisma.WidgetObligationCreateOrConnectWithoutUserInput[];
    createMany?: Prisma.WidgetObligationCreateManyUserInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUncheckedCreateNestedManyWithoutUserInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput> | Prisma.WidgetObligationCreateWithoutUserInput[] | Prisma.WidgetObligationUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutUserInput | Prisma.WidgetObligationCreateOrConnectWithoutUserInput[];
    createMany?: Prisma.WidgetObligationCreateManyUserInputEnvelope;
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
};
export type WidgetObligationUpdateManyWithoutUserNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput> | Prisma.WidgetObligationCreateWithoutUserInput[] | Prisma.WidgetObligationUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutUserInput | Prisma.WidgetObligationCreateOrConnectWithoutUserInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutUserInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutUserInput[];
    createMany?: Prisma.WidgetObligationCreateManyUserInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutUserInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutUserInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutUserInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutUserInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type WidgetObligationUncheckedUpdateManyWithoutUserNestedInput = {
    create?: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput> | Prisma.WidgetObligationCreateWithoutUserInput[] | Prisma.WidgetObligationUncheckedCreateWithoutUserInput[];
    connectOrCreate?: Prisma.WidgetObligationCreateOrConnectWithoutUserInput | Prisma.WidgetObligationCreateOrConnectWithoutUserInput[];
    upsert?: Prisma.WidgetObligationUpsertWithWhereUniqueWithoutUserInput | Prisma.WidgetObligationUpsertWithWhereUniqueWithoutUserInput[];
    createMany?: Prisma.WidgetObligationCreateManyUserInputEnvelope;
    set?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    disconnect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    delete?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    connect?: Prisma.WidgetObligationWhereUniqueInput | Prisma.WidgetObligationWhereUniqueInput[];
    update?: Prisma.WidgetObligationUpdateWithWhereUniqueWithoutUserInput | Prisma.WidgetObligationUpdateWithWhereUniqueWithoutUserInput[];
    updateMany?: Prisma.WidgetObligationUpdateManyWithWhereWithoutUserInput | Prisma.WidgetObligationUpdateManyWithWhereWithoutUserInput[];
    deleteMany?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
};
export type NullableEnumObligationResolutionFieldUpdateOperationsInput = {
    set?: $Enums.ObligationResolution | null;
};
export type WidgetObligationCreateWithoutSystemInput = {
    id?: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    user: Prisma.UserCreateNestedOneWithoutObligationsInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutObligationsInput;
};
export type WidgetObligationUncheckedCreateWithoutSystemInput = {
    id?: string;
    userId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationCreateOrConnectWithoutSystemInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput>;
};
export type WidgetObligationCreateManySystemInputEnvelope = {
    data: Prisma.WidgetObligationCreateManySystemInput | Prisma.WidgetObligationCreateManySystemInput[];
    skipDuplicates?: boolean;
};
export type WidgetObligationUpsertWithWhereUniqueWithoutSystemInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    update: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutSystemInput, Prisma.WidgetObligationUncheckedUpdateWithoutSystemInput>;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutSystemInput, Prisma.WidgetObligationUncheckedCreateWithoutSystemInput>;
};
export type WidgetObligationUpdateWithWhereUniqueWithoutSystemInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutSystemInput, Prisma.WidgetObligationUncheckedUpdateWithoutSystemInput>;
};
export type WidgetObligationUpdateManyWithWhereWithoutSystemInput = {
    where: Prisma.WidgetObligationScalarWhereInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateManyMutationInput, Prisma.WidgetObligationUncheckedUpdateManyWithoutSystemInput>;
};
export type WidgetObligationScalarWhereInput = {
    AND?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
    OR?: Prisma.WidgetObligationScalarWhereInput[];
    NOT?: Prisma.WidgetObligationScalarWhereInput | Prisma.WidgetObligationScalarWhereInput[];
    id?: Prisma.UuidFilter<"WidgetObligation"> | string;
    userId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    systemId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    integrationId?: Prisma.UuidFilter<"WidgetObligation"> | string;
    resolution?: Prisma.EnumObligationResolutionNullableFilter<"WidgetObligation"> | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.DateTimeNullableFilter<"WidgetObligation"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"WidgetObligation"> | Date | string;
};
export type WidgetObligationCreateWithoutIntegrationInput = {
    id?: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    user: Prisma.UserCreateNestedOneWithoutObligationsInput;
    system: Prisma.SystemCreateNestedOneWithoutObligationsInput;
};
export type WidgetObligationUncheckedCreateWithoutIntegrationInput = {
    id?: string;
    userId: string;
    systemId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationCreateOrConnectWithoutIntegrationInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput>;
};
export type WidgetObligationCreateManyIntegrationInputEnvelope = {
    data: Prisma.WidgetObligationCreateManyIntegrationInput | Prisma.WidgetObligationCreateManyIntegrationInput[];
    skipDuplicates?: boolean;
};
export type WidgetObligationUpsertWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    update: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedUpdateWithoutIntegrationInput>;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedCreateWithoutIntegrationInput>;
};
export type WidgetObligationUpdateWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutIntegrationInput, Prisma.WidgetObligationUncheckedUpdateWithoutIntegrationInput>;
};
export type WidgetObligationUpdateManyWithWhereWithoutIntegrationInput = {
    where: Prisma.WidgetObligationScalarWhereInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateManyMutationInput, Prisma.WidgetObligationUncheckedUpdateManyWithoutIntegrationInput>;
};
export type WidgetObligationCreateWithoutUserInput = {
    id?: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    system: Prisma.SystemCreateNestedOneWithoutObligationsInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutObligationsInput;
};
export type WidgetObligationUncheckedCreateWithoutUserInput = {
    id?: string;
    systemId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationCreateOrConnectWithoutUserInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput>;
};
export type WidgetObligationCreateManyUserInputEnvelope = {
    data: Prisma.WidgetObligationCreateManyUserInput | Prisma.WidgetObligationCreateManyUserInput[];
    skipDuplicates?: boolean;
};
export type WidgetObligationUpsertWithWhereUniqueWithoutUserInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    update: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutUserInput, Prisma.WidgetObligationUncheckedUpdateWithoutUserInput>;
    create: Prisma.XOR<Prisma.WidgetObligationCreateWithoutUserInput, Prisma.WidgetObligationUncheckedCreateWithoutUserInput>;
};
export type WidgetObligationUpdateWithWhereUniqueWithoutUserInput = {
    where: Prisma.WidgetObligationWhereUniqueInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateWithoutUserInput, Prisma.WidgetObligationUncheckedUpdateWithoutUserInput>;
};
export type WidgetObligationUpdateManyWithWhereWithoutUserInput = {
    where: Prisma.WidgetObligationScalarWhereInput;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateManyMutationInput, Prisma.WidgetObligationUncheckedUpdateManyWithoutUserInput>;
};
export type WidgetObligationCreateManySystemInput = {
    id?: string;
    userId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationUpdateWithoutSystemInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    user?: Prisma.UserUpdateOneRequiredWithoutObligationsNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutObligationsNestedInput;
};
export type WidgetObligationUncheckedUpdateWithoutSystemInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationUncheckedUpdateManyWithoutSystemInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationCreateManyIntegrationInput = {
    id?: string;
    userId: string;
    systemId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    user?: Prisma.UserUpdateOneRequiredWithoutObligationsNestedInput;
    system?: Prisma.SystemUpdateOneRequiredWithoutObligationsNestedInput;
};
export type WidgetObligationUncheckedUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationUncheckedUpdateManyWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    userId?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationCreateManyUserInput = {
    id?: string;
    systemId: string;
    integrationId: string;
    resolution?: $Enums.ObligationResolution | null;
    resolvedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type WidgetObligationUpdateWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    system?: Prisma.SystemUpdateOneRequiredWithoutObligationsNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutObligationsNestedInput;
};
export type WidgetObligationUncheckedUpdateWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationUncheckedUpdateManyWithoutUserInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    systemId?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    resolution?: Prisma.NullableEnumObligationResolutionFieldUpdateOperationsInput | $Enums.ObligationResolution | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WidgetObligationSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    userId?: boolean;
    systemId?: boolean;
    integrationId?: boolean;
    resolution?: boolean;
    resolvedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetObligation"]>;
export type WidgetObligationSelectCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    userId?: boolean;
    systemId?: boolean;
    integrationId?: boolean;
    resolution?: boolean;
    resolvedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetObligation"]>;
export type WidgetObligationSelectUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    userId?: boolean;
    systemId?: boolean;
    integrationId?: boolean;
    resolution?: boolean;
    resolvedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["widgetObligation"]>;
export type WidgetObligationSelectScalar = {
    id?: boolean;
    userId?: boolean;
    systemId?: boolean;
    integrationId?: boolean;
    resolution?: boolean;
    resolvedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type WidgetObligationOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "userId" | "systemId" | "integrationId" | "resolution" | "resolvedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["widgetObligation"]>;
export type WidgetObligationInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type WidgetObligationIncludeCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type WidgetObligationIncludeUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    user?: boolean | Prisma.UserDefaultArgs<ExtArgs>;
    system?: boolean | Prisma.SystemDefaultArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type $WidgetObligationPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "WidgetObligation";
    objects: {
        user: Prisma.$UserPayload<ExtArgs>;
        system: Prisma.$SystemPayload<ExtArgs>;
        integration: Prisma.$IntegrationPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: string;
        userId: string;
        systemId: string;
        integrationId: string;
        resolution: $Enums.ObligationResolution | null;
        resolvedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["widgetObligation"]>;
    composites: {};
};
export type WidgetObligationGetPayload<S extends boolean | null | undefined | WidgetObligationDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload, S>;
export type WidgetObligationCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<WidgetObligationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: WidgetObligationCountAggregateInputType | true;
};
export interface WidgetObligationDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['WidgetObligation'];
        meta: {
            name: 'WidgetObligation';
        };
    };
    findUnique<T extends WidgetObligationFindUniqueArgs>(args: Prisma.SelectSubset<T, WidgetObligationFindUniqueArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends WidgetObligationFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, WidgetObligationFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends WidgetObligationFindFirstArgs>(args?: Prisma.SelectSubset<T, WidgetObligationFindFirstArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends WidgetObligationFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, WidgetObligationFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends WidgetObligationFindManyArgs>(args?: Prisma.SelectSubset<T, WidgetObligationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends WidgetObligationCreateArgs>(args: Prisma.SelectSubset<T, WidgetObligationCreateArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends WidgetObligationCreateManyArgs>(args?: Prisma.SelectSubset<T, WidgetObligationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    createManyAndReturn<T extends WidgetObligationCreateManyAndReturnArgs>(args?: Prisma.SelectSubset<T, WidgetObligationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>;
    delete<T extends WidgetObligationDeleteArgs>(args: Prisma.SelectSubset<T, WidgetObligationDeleteArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends WidgetObligationUpdateArgs>(args: Prisma.SelectSubset<T, WidgetObligationUpdateArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends WidgetObligationDeleteManyArgs>(args?: Prisma.SelectSubset<T, WidgetObligationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends WidgetObligationUpdateManyArgs>(args: Prisma.SelectSubset<T, WidgetObligationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateManyAndReturn<T extends WidgetObligationUpdateManyAndReturnArgs>(args: Prisma.SelectSubset<T, WidgetObligationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>;
    upsert<T extends WidgetObligationUpsertArgs>(args: Prisma.SelectSubset<T, WidgetObligationUpsertArgs<ExtArgs>>): Prisma.Prisma__WidgetObligationClient<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends WidgetObligationCountArgs>(args?: Prisma.Subset<T, WidgetObligationCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], WidgetObligationCountAggregateOutputType> : number>;
    aggregate<T extends WidgetObligationAggregateArgs>(args: Prisma.Subset<T, WidgetObligationAggregateArgs>): Prisma.PrismaPromise<GetWidgetObligationAggregateType<T>>;
    groupBy<T extends WidgetObligationGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: WidgetObligationGroupByArgs['orderBy'];
    } : {
        orderBy?: WidgetObligationGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, WidgetObligationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetWidgetObligationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: WidgetObligationFieldRefs;
}
export interface Prisma__WidgetObligationClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    user<T extends Prisma.UserDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.UserDefaultArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    system<T extends Prisma.SystemDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.SystemDefaultArgs<ExtArgs>>): Prisma.Prisma__SystemClient<runtime.Types.Result.GetResult<Prisma.$SystemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    integration<T extends Prisma.IntegrationDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.IntegrationDefaultArgs<ExtArgs>>): Prisma.Prisma__IntegrationClient<runtime.Types.Result.GetResult<Prisma.$IntegrationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface WidgetObligationFieldRefs {
    readonly id: Prisma.FieldRef<"WidgetObligation", 'String'>;
    readonly userId: Prisma.FieldRef<"WidgetObligation", 'String'>;
    readonly systemId: Prisma.FieldRef<"WidgetObligation", 'String'>;
    readonly integrationId: Prisma.FieldRef<"WidgetObligation", 'String'>;
    readonly resolution: Prisma.FieldRef<"WidgetObligation", 'ObligationResolution'>;
    readonly resolvedAt: Prisma.FieldRef<"WidgetObligation", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"WidgetObligation", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"WidgetObligation", 'DateTime'>;
}
export type WidgetObligationFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where: Prisma.WidgetObligationWhereUniqueInput;
};
export type WidgetObligationFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where: Prisma.WidgetObligationWhereUniqueInput;
};
export type WidgetObligationFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where?: Prisma.WidgetObligationWhereInput;
    orderBy?: Prisma.WidgetObligationOrderByWithRelationInput | Prisma.WidgetObligationOrderByWithRelationInput[];
    cursor?: Prisma.WidgetObligationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetObligationScalarFieldEnum | Prisma.WidgetObligationScalarFieldEnum[];
};
export type WidgetObligationFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where?: Prisma.WidgetObligationWhereInput;
    orderBy?: Prisma.WidgetObligationOrderByWithRelationInput | Prisma.WidgetObligationOrderByWithRelationInput[];
    cursor?: Prisma.WidgetObligationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetObligationScalarFieldEnum | Prisma.WidgetObligationScalarFieldEnum[];
};
export type WidgetObligationFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where?: Prisma.WidgetObligationWhereInput;
    orderBy?: Prisma.WidgetObligationOrderByWithRelationInput | Prisma.WidgetObligationOrderByWithRelationInput[];
    cursor?: Prisma.WidgetObligationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetObligationScalarFieldEnum | Prisma.WidgetObligationScalarFieldEnum[];
};
export type WidgetObligationCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetObligationCreateInput, Prisma.WidgetObligationUncheckedCreateInput>;
};
export type WidgetObligationCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.WidgetObligationCreateManyInput | Prisma.WidgetObligationCreateManyInput[];
    skipDuplicates?: boolean;
};
export type WidgetObligationCreateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelectCreateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    data: Prisma.WidgetObligationCreateManyInput | Prisma.WidgetObligationCreateManyInput[];
    skipDuplicates?: boolean;
    include?: Prisma.WidgetObligationIncludeCreateManyAndReturn<ExtArgs> | null;
};
export type WidgetObligationUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateInput, Prisma.WidgetObligationUncheckedUpdateInput>;
    where: Prisma.WidgetObligationWhereUniqueInput;
};
export type WidgetObligationUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.WidgetObligationUpdateManyMutationInput, Prisma.WidgetObligationUncheckedUpdateManyInput>;
    where?: Prisma.WidgetObligationWhereInput;
    limit?: number;
};
export type WidgetObligationUpdateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelectUpdateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WidgetObligationUpdateManyMutationInput, Prisma.WidgetObligationUncheckedUpdateManyInput>;
    where?: Prisma.WidgetObligationWhereInput;
    limit?: number;
    include?: Prisma.WidgetObligationIncludeUpdateManyAndReturn<ExtArgs> | null;
};
export type WidgetObligationUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where: Prisma.WidgetObligationWhereUniqueInput;
    create: Prisma.XOR<Prisma.WidgetObligationCreateInput, Prisma.WidgetObligationUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.WidgetObligationUpdateInput, Prisma.WidgetObligationUncheckedUpdateInput>;
};
export type WidgetObligationDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
    where: Prisma.WidgetObligationWhereUniqueInput;
};
export type WidgetObligationDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetObligationWhereInput;
    limit?: number;
};
export type WidgetObligationDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetObligationSelect<ExtArgs> | null;
    omit?: Prisma.WidgetObligationOmit<ExtArgs> | null;
    include?: Prisma.WidgetObligationInclude<ExtArgs> | null;
};
