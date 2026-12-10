import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type UserModel = runtime.Types.Result.DefaultSelection<Prisma.$UserPayload>;
export type AggregateUser = {
    _count: UserCountAggregateOutputType | null;
    _min: UserMinAggregateOutputType | null;
    _max: UserMaxAggregateOutputType | null;
};
export type UserMinAggregateOutputType = {
    id: string | null;
    integrationId: string | null;
    externalUserId: string | null;
    fullName: string | null;
    email: string | null;
    active: boolean | null;
    createdAt: Date | null;
};
export type UserMaxAggregateOutputType = {
    id: string | null;
    integrationId: string | null;
    externalUserId: string | null;
    fullName: string | null;
    email: string | null;
    active: boolean | null;
    createdAt: Date | null;
};
export type UserCountAggregateOutputType = {
    id: number;
    integrationId: number;
    externalUserId: number;
    fullName: number;
    email: number;
    active: number;
    createdAt: number;
    _all: number;
};
export type UserMinAggregateInputType = {
    id?: true;
    integrationId?: true;
    externalUserId?: true;
    fullName?: true;
    email?: true;
    active?: true;
    createdAt?: true;
};
export type UserMaxAggregateInputType = {
    id?: true;
    integrationId?: true;
    externalUserId?: true;
    fullName?: true;
    email?: true;
    active?: true;
    createdAt?: true;
};
export type UserCountAggregateInputType = {
    id?: true;
    integrationId?: true;
    externalUserId?: true;
    fullName?: true;
    email?: true;
    active?: true;
    createdAt?: true;
    _all?: true;
};
export type UserAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput | Prisma.UserOrderByWithRelationInput[];
    cursor?: Prisma.UserWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | UserCountAggregateInputType;
    _min?: UserMinAggregateInputType;
    _max?: UserMaxAggregateInputType;
};
export type GetUserAggregateType<T extends UserAggregateArgs> = {
    [P in keyof T & keyof AggregateUser]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateUser[P]> : Prisma.GetScalarType<T[P], AggregateUser[P]>;
};
export type UserGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithAggregationInput | Prisma.UserOrderByWithAggregationInput[];
    by: Prisma.UserScalarFieldEnum[] | Prisma.UserScalarFieldEnum;
    having?: Prisma.UserScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: UserCountAggregateInputType | true;
    _min?: UserMinAggregateInputType;
    _max?: UserMaxAggregateInputType;
};
export type UserGroupByOutputType = {
    id: string;
    integrationId: string;
    externalUserId: string;
    fullName: string | null;
    email: string | null;
    active: boolean;
    createdAt: Date;
    _count: UserCountAggregateOutputType | null;
    _min: UserMinAggregateOutputType | null;
    _max: UserMaxAggregateOutputType | null;
};
export type GetUserGroupByPayload<T extends UserGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<UserGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof UserGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], UserGroupByOutputType[P]> : Prisma.GetScalarType<T[P], UserGroupByOutputType[P]>;
}>>;
export type UserWhereInput = {
    AND?: Prisma.UserWhereInput | Prisma.UserWhereInput[];
    OR?: Prisma.UserWhereInput[];
    NOT?: Prisma.UserWhereInput | Prisma.UserWhereInput[];
    id?: Prisma.UuidFilter<"User"> | string;
    integrationId?: Prisma.UuidFilter<"User"> | string;
    externalUserId?: Prisma.StringFilter<"User"> | string;
    fullName?: Prisma.StringNullableFilter<"User"> | string | null;
    email?: Prisma.StringNullableFilter<"User"> | string | null;
    active?: Prisma.BoolFilter<"User"> | boolean;
    createdAt?: Prisma.DateTimeFilter<"User"> | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationListRelationFilter;
    interactions?: Prisma.WidgetInteractionListRelationFilter;
    sessions?: Prisma.WidgetSessionListRelationFilter;
    obligations?: Prisma.WidgetObligationListRelationFilter;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
};
export type UserOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    externalUserId?: Prisma.SortOrder;
    fullName?: Prisma.SortOrderInput | Prisma.SortOrder;
    email?: Prisma.SortOrderInput | Prisma.SortOrder;
    active?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    evaluations?: Prisma.SatisfactionEvaluationOrderByRelationAggregateInput;
    interactions?: Prisma.WidgetInteractionOrderByRelationAggregateInput;
    sessions?: Prisma.WidgetSessionOrderByRelationAggregateInput;
    obligations?: Prisma.WidgetObligationOrderByRelationAggregateInput;
    integration?: Prisma.IntegrationOrderByWithRelationInput;
};
export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string;
    integrationId_externalUserId?: Prisma.UserIntegrationIdExternalUserIdCompoundUniqueInput;
    AND?: Prisma.UserWhereInput | Prisma.UserWhereInput[];
    OR?: Prisma.UserWhereInput[];
    NOT?: Prisma.UserWhereInput | Prisma.UserWhereInput[];
    integrationId?: Prisma.UuidFilter<"User"> | string;
    externalUserId?: Prisma.StringFilter<"User"> | string;
    fullName?: Prisma.StringNullableFilter<"User"> | string | null;
    email?: Prisma.StringNullableFilter<"User"> | string | null;
    active?: Prisma.BoolFilter<"User"> | boolean;
    createdAt?: Prisma.DateTimeFilter<"User"> | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationListRelationFilter;
    interactions?: Prisma.WidgetInteractionListRelationFilter;
    sessions?: Prisma.WidgetSessionListRelationFilter;
    obligations?: Prisma.WidgetObligationListRelationFilter;
    integration?: Prisma.XOR<Prisma.IntegrationScalarRelationFilter, Prisma.IntegrationWhereInput>;
}, "id" | "integrationId_externalUserId">;
export type UserOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    externalUserId?: Prisma.SortOrder;
    fullName?: Prisma.SortOrderInput | Prisma.SortOrder;
    email?: Prisma.SortOrderInput | Prisma.SortOrder;
    active?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.UserCountOrderByAggregateInput;
    _max?: Prisma.UserMaxOrderByAggregateInput;
    _min?: Prisma.UserMinOrderByAggregateInput;
};
export type UserScalarWhereWithAggregatesInput = {
    AND?: Prisma.UserScalarWhereWithAggregatesInput | Prisma.UserScalarWhereWithAggregatesInput[];
    OR?: Prisma.UserScalarWhereWithAggregatesInput[];
    NOT?: Prisma.UserScalarWhereWithAggregatesInput | Prisma.UserScalarWhereWithAggregatesInput[];
    id?: Prisma.UuidWithAggregatesFilter<"User"> | string;
    integrationId?: Prisma.UuidWithAggregatesFilter<"User"> | string;
    externalUserId?: Prisma.StringWithAggregatesFilter<"User"> | string;
    fullName?: Prisma.StringNullableWithAggregatesFilter<"User"> | string | null;
    email?: Prisma.StringNullableWithAggregatesFilter<"User"> | string | null;
    active?: Prisma.BoolWithAggregatesFilter<"User"> | boolean;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"User"> | Date | string;
};
export type UserCreateInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationCreateNestedManyWithoutUserInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutUsersInput;
};
export type UserUncheckedCreateInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionUncheckedCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionUncheckedCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationUncheckedCreateNestedManyWithoutUserInput;
};
export type UserUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUpdateManyWithoutUserNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutUsersNestedInput;
};
export type UserUncheckedUpdateInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUncheckedUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUncheckedUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserCreateManyInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
};
export type UserUpdateManyMutationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type UserUncheckedUpdateManyInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type UserListRelationFilter = {
    every?: Prisma.UserWhereInput;
    some?: Prisma.UserWhereInput;
    none?: Prisma.UserWhereInput;
};
export type UserOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type UserIntegrationIdExternalUserIdCompoundUniqueInput = {
    integrationId: string;
    externalUserId: string;
};
export type UserCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    externalUserId?: Prisma.SortOrder;
    fullName?: Prisma.SortOrder;
    email?: Prisma.SortOrder;
    active?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type UserMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    externalUserId?: Prisma.SortOrder;
    fullName?: Prisma.SortOrder;
    email?: Prisma.SortOrder;
    active?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type UserMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    integrationId?: Prisma.SortOrder;
    externalUserId?: Prisma.SortOrder;
    fullName?: Prisma.SortOrder;
    email?: Prisma.SortOrder;
    active?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type UserScalarRelationFilter = {
    is?: Prisma.UserWhereInput;
    isNot?: Prisma.UserWhereInput;
};
export type UserCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput> | Prisma.UserCreateWithoutIntegrationInput[] | Prisma.UserUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutIntegrationInput | Prisma.UserCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.UserCreateManyIntegrationInputEnvelope;
    connect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
};
export type UserUncheckedCreateNestedManyWithoutIntegrationInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput> | Prisma.UserCreateWithoutIntegrationInput[] | Prisma.UserUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutIntegrationInput | Prisma.UserCreateOrConnectWithoutIntegrationInput[];
    createMany?: Prisma.UserCreateManyIntegrationInputEnvelope;
    connect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
};
export type UserUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput> | Prisma.UserCreateWithoutIntegrationInput[] | Prisma.UserUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutIntegrationInput | Prisma.UserCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.UserUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.UserUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.UserCreateManyIntegrationInputEnvelope;
    set?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    disconnect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    delete?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    connect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    update?: Prisma.UserUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.UserUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.UserUpdateManyWithWhereWithoutIntegrationInput | Prisma.UserUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.UserScalarWhereInput | Prisma.UserScalarWhereInput[];
};
export type UserUncheckedUpdateManyWithoutIntegrationNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput> | Prisma.UserCreateWithoutIntegrationInput[] | Prisma.UserUncheckedCreateWithoutIntegrationInput[];
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutIntegrationInput | Prisma.UserCreateOrConnectWithoutIntegrationInput[];
    upsert?: Prisma.UserUpsertWithWhereUniqueWithoutIntegrationInput | Prisma.UserUpsertWithWhereUniqueWithoutIntegrationInput[];
    createMany?: Prisma.UserCreateManyIntegrationInputEnvelope;
    set?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    disconnect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    delete?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    connect?: Prisma.UserWhereUniqueInput | Prisma.UserWhereUniqueInput[];
    update?: Prisma.UserUpdateWithWhereUniqueWithoutIntegrationInput | Prisma.UserUpdateWithWhereUniqueWithoutIntegrationInput[];
    updateMany?: Prisma.UserUpdateManyWithWhereWithoutIntegrationInput | Prisma.UserUpdateManyWithWhereWithoutIntegrationInput[];
    deleteMany?: Prisma.UserScalarWhereInput | Prisma.UserScalarWhereInput[];
};
export type UserCreateNestedOneWithoutEvaluationsInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutEvaluationsInput, Prisma.UserUncheckedCreateWithoutEvaluationsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutEvaluationsInput;
    connect?: Prisma.UserWhereUniqueInput;
};
export type UserUpdateOneRequiredWithoutEvaluationsNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutEvaluationsInput, Prisma.UserUncheckedCreateWithoutEvaluationsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutEvaluationsInput;
    upsert?: Prisma.UserUpsertWithoutEvaluationsInput;
    connect?: Prisma.UserWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.UserUpdateToOneWithWhereWithoutEvaluationsInput, Prisma.UserUpdateWithoutEvaluationsInput>, Prisma.UserUncheckedUpdateWithoutEvaluationsInput>;
};
export type UserCreateNestedOneWithoutInteractionsInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutInteractionsInput, Prisma.UserUncheckedCreateWithoutInteractionsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutInteractionsInput;
    connect?: Prisma.UserWhereUniqueInput;
};
export type UserUpdateOneRequiredWithoutInteractionsNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutInteractionsInput, Prisma.UserUncheckedCreateWithoutInteractionsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutInteractionsInput;
    upsert?: Prisma.UserUpsertWithoutInteractionsInput;
    connect?: Prisma.UserWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.UserUpdateToOneWithWhereWithoutInteractionsInput, Prisma.UserUpdateWithoutInteractionsInput>, Prisma.UserUncheckedUpdateWithoutInteractionsInput>;
};
export type UserCreateNestedOneWithoutSessionsInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutSessionsInput, Prisma.UserUncheckedCreateWithoutSessionsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutSessionsInput;
    connect?: Prisma.UserWhereUniqueInput;
};
export type UserUpdateOneRequiredWithoutSessionsNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutSessionsInput, Prisma.UserUncheckedCreateWithoutSessionsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutSessionsInput;
    upsert?: Prisma.UserUpsertWithoutSessionsInput;
    connect?: Prisma.UserWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.UserUpdateToOneWithWhereWithoutSessionsInput, Prisma.UserUpdateWithoutSessionsInput>, Prisma.UserUncheckedUpdateWithoutSessionsInput>;
};
export type UserCreateNestedOneWithoutObligationsInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutObligationsInput, Prisma.UserUncheckedCreateWithoutObligationsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutObligationsInput;
    connect?: Prisma.UserWhereUniqueInput;
};
export type UserUpdateOneRequiredWithoutObligationsNestedInput = {
    create?: Prisma.XOR<Prisma.UserCreateWithoutObligationsInput, Prisma.UserUncheckedCreateWithoutObligationsInput>;
    connectOrCreate?: Prisma.UserCreateOrConnectWithoutObligationsInput;
    upsert?: Prisma.UserUpsertWithoutObligationsInput;
    connect?: Prisma.UserWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.UserUpdateToOneWithWhereWithoutObligationsInput, Prisma.UserUpdateWithoutObligationsInput>, Prisma.UserUncheckedUpdateWithoutObligationsInput>;
};
export type UserCreateWithoutIntegrationInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationCreateNestedManyWithoutUserInput;
};
export type UserUncheckedCreateWithoutIntegrationInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionUncheckedCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionUncheckedCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationUncheckedCreateNestedManyWithoutUserInput;
};
export type UserCreateOrConnectWithoutIntegrationInput = {
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput>;
};
export type UserCreateManyIntegrationInputEnvelope = {
    data: Prisma.UserCreateManyIntegrationInput | Prisma.UserCreateManyIntegrationInput[];
    skipDuplicates?: boolean;
};
export type UserUpsertWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.UserWhereUniqueInput;
    update: Prisma.XOR<Prisma.UserUpdateWithoutIntegrationInput, Prisma.UserUncheckedUpdateWithoutIntegrationInput>;
    create: Prisma.XOR<Prisma.UserCreateWithoutIntegrationInput, Prisma.UserUncheckedCreateWithoutIntegrationInput>;
};
export type UserUpdateWithWhereUniqueWithoutIntegrationInput = {
    where: Prisma.UserWhereUniqueInput;
    data: Prisma.XOR<Prisma.UserUpdateWithoutIntegrationInput, Prisma.UserUncheckedUpdateWithoutIntegrationInput>;
};
export type UserUpdateManyWithWhereWithoutIntegrationInput = {
    where: Prisma.UserScalarWhereInput;
    data: Prisma.XOR<Prisma.UserUpdateManyMutationInput, Prisma.UserUncheckedUpdateManyWithoutIntegrationInput>;
};
export type UserScalarWhereInput = {
    AND?: Prisma.UserScalarWhereInput | Prisma.UserScalarWhereInput[];
    OR?: Prisma.UserScalarWhereInput[];
    NOT?: Prisma.UserScalarWhereInput | Prisma.UserScalarWhereInput[];
    id?: Prisma.UuidFilter<"User"> | string;
    integrationId?: Prisma.UuidFilter<"User"> | string;
    externalUserId?: Prisma.StringFilter<"User"> | string;
    fullName?: Prisma.StringNullableFilter<"User"> | string | null;
    email?: Prisma.StringNullableFilter<"User"> | string | null;
    active?: Prisma.BoolFilter<"User"> | boolean;
    createdAt?: Prisma.DateTimeFilter<"User"> | Date | string;
};
export type UserCreateWithoutEvaluationsInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    interactions?: Prisma.WidgetInteractionCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationCreateNestedManyWithoutUserInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutUsersInput;
};
export type UserUncheckedCreateWithoutEvaluationsInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    interactions?: Prisma.WidgetInteractionUncheckedCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionUncheckedCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationUncheckedCreateNestedManyWithoutUserInput;
};
export type UserCreateOrConnectWithoutEvaluationsInput = {
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateWithoutEvaluationsInput, Prisma.UserUncheckedCreateWithoutEvaluationsInput>;
};
export type UserUpsertWithoutEvaluationsInput = {
    update: Prisma.XOR<Prisma.UserUpdateWithoutEvaluationsInput, Prisma.UserUncheckedUpdateWithoutEvaluationsInput>;
    create: Prisma.XOR<Prisma.UserCreateWithoutEvaluationsInput, Prisma.UserUncheckedCreateWithoutEvaluationsInput>;
    where?: Prisma.UserWhereInput;
};
export type UserUpdateToOneWithWhereWithoutEvaluationsInput = {
    where?: Prisma.UserWhereInput;
    data: Prisma.XOR<Prisma.UserUpdateWithoutEvaluationsInput, Prisma.UserUncheckedUpdateWithoutEvaluationsInput>;
};
export type UserUpdateWithoutEvaluationsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    interactions?: Prisma.WidgetInteractionUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUpdateManyWithoutUserNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutUsersNestedInput;
};
export type UserUncheckedUpdateWithoutEvaluationsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    interactions?: Prisma.WidgetInteractionUncheckedUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUncheckedUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserCreateWithoutInteractionsInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationCreateNestedManyWithoutUserInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutUsersInput;
};
export type UserUncheckedCreateWithoutInteractionsInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionUncheckedCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationUncheckedCreateNestedManyWithoutUserInput;
};
export type UserCreateOrConnectWithoutInteractionsInput = {
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateWithoutInteractionsInput, Prisma.UserUncheckedCreateWithoutInteractionsInput>;
};
export type UserUpsertWithoutInteractionsInput = {
    update: Prisma.XOR<Prisma.UserUpdateWithoutInteractionsInput, Prisma.UserUncheckedUpdateWithoutInteractionsInput>;
    create: Prisma.XOR<Prisma.UserCreateWithoutInteractionsInput, Prisma.UserUncheckedCreateWithoutInteractionsInput>;
    where?: Prisma.UserWhereInput;
};
export type UserUpdateToOneWithWhereWithoutInteractionsInput = {
    where?: Prisma.UserWhereInput;
    data: Prisma.XOR<Prisma.UserUpdateWithoutInteractionsInput, Prisma.UserUncheckedUpdateWithoutInteractionsInput>;
};
export type UserUpdateWithoutInteractionsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUpdateManyWithoutUserNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutUsersNestedInput;
};
export type UserUncheckedUpdateWithoutInteractionsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUncheckedUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserCreateWithoutSessionsInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationCreateNestedManyWithoutUserInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutUsersInput;
};
export type UserUncheckedCreateWithoutSessionsInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionUncheckedCreateNestedManyWithoutUserInput;
    obligations?: Prisma.WidgetObligationUncheckedCreateNestedManyWithoutUserInput;
};
export type UserCreateOrConnectWithoutSessionsInput = {
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateWithoutSessionsInput, Prisma.UserUncheckedCreateWithoutSessionsInput>;
};
export type UserUpsertWithoutSessionsInput = {
    update: Prisma.XOR<Prisma.UserUpdateWithoutSessionsInput, Prisma.UserUncheckedUpdateWithoutSessionsInput>;
    create: Prisma.XOR<Prisma.UserCreateWithoutSessionsInput, Prisma.UserUncheckedCreateWithoutSessionsInput>;
    where?: Prisma.UserWhereInput;
};
export type UserUpdateToOneWithWhereWithoutSessionsInput = {
    where?: Prisma.UserWhereInput;
    data: Prisma.XOR<Prisma.UserUpdateWithoutSessionsInput, Prisma.UserUncheckedUpdateWithoutSessionsInput>;
};
export type UserUpdateWithoutSessionsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUpdateManyWithoutUserNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutUsersNestedInput;
};
export type UserUncheckedUpdateWithoutSessionsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUncheckedUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserCreateWithoutObligationsInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionCreateNestedManyWithoutUserInput;
    integration: Prisma.IntegrationCreateNestedOneWithoutUsersInput;
};
export type UserUncheckedCreateWithoutObligationsInput = {
    id?: string;
    integrationId: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedCreateNestedManyWithoutUserInput;
    interactions?: Prisma.WidgetInteractionUncheckedCreateNestedManyWithoutUserInput;
    sessions?: Prisma.WidgetSessionUncheckedCreateNestedManyWithoutUserInput;
};
export type UserCreateOrConnectWithoutObligationsInput = {
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateWithoutObligationsInput, Prisma.UserUncheckedCreateWithoutObligationsInput>;
};
export type UserUpsertWithoutObligationsInput = {
    update: Prisma.XOR<Prisma.UserUpdateWithoutObligationsInput, Prisma.UserUncheckedUpdateWithoutObligationsInput>;
    create: Prisma.XOR<Prisma.UserCreateWithoutObligationsInput, Prisma.UserUncheckedCreateWithoutObligationsInput>;
    where?: Prisma.UserWhereInput;
};
export type UserUpdateToOneWithWhereWithoutObligationsInput = {
    where?: Prisma.UserWhereInput;
    data: Prisma.XOR<Prisma.UserUpdateWithoutObligationsInput, Prisma.UserUncheckedUpdateWithoutObligationsInput>;
};
export type UserUpdateWithoutObligationsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUpdateManyWithoutUserNestedInput;
    integration?: Prisma.IntegrationUpdateOneRequiredWithoutUsersNestedInput;
};
export type UserUncheckedUpdateWithoutObligationsInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    integrationId?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUncheckedUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserCreateManyIntegrationInput = {
    id?: string;
    externalUserId: string;
    fullName?: string | null;
    email?: string | null;
    active?: boolean;
    createdAt?: Date | string;
};
export type UserUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUpdateManyWithoutUserNestedInput;
};
export type UserUncheckedUpdateWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    evaluations?: Prisma.SatisfactionEvaluationUncheckedUpdateManyWithoutUserNestedInput;
    interactions?: Prisma.WidgetInteractionUncheckedUpdateManyWithoutUserNestedInput;
    sessions?: Prisma.WidgetSessionUncheckedUpdateManyWithoutUserNestedInput;
    obligations?: Prisma.WidgetObligationUncheckedUpdateManyWithoutUserNestedInput;
};
export type UserUncheckedUpdateManyWithoutIntegrationInput = {
    id?: Prisma.StringFieldUpdateOperationsInput | string;
    externalUserId?: Prisma.StringFieldUpdateOperationsInput | string;
    fullName?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    email?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    active?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type UserCountOutputType = {
    evaluations: number;
    interactions: number;
    sessions: number;
    obligations: number;
};
export type UserCountOutputTypeSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    evaluations?: boolean | UserCountOutputTypeCountEvaluationsArgs;
    interactions?: boolean | UserCountOutputTypeCountInteractionsArgs;
    sessions?: boolean | UserCountOutputTypeCountSessionsArgs;
    obligations?: boolean | UserCountOutputTypeCountObligationsArgs;
};
export type UserCountOutputTypeDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserCountOutputTypeSelect<ExtArgs> | null;
};
export type UserCountOutputTypeCountEvaluationsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.SatisfactionEvaluationWhereInput;
};
export type UserCountOutputTypeCountInteractionsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetInteractionWhereInput;
};
export type UserCountOutputTypeCountSessionsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetSessionWhereInput;
};
export type UserCountOutputTypeCountObligationsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WidgetObligationWhereInput;
};
export type UserSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    integrationId?: boolean;
    externalUserId?: boolean;
    fullName?: boolean;
    email?: boolean;
    active?: boolean;
    createdAt?: boolean;
    evaluations?: boolean | Prisma.User$evaluationsArgs<ExtArgs>;
    interactions?: boolean | Prisma.User$interactionsArgs<ExtArgs>;
    sessions?: boolean | Prisma.User$sessionsArgs<ExtArgs>;
    obligations?: boolean | Prisma.User$obligationsArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
    _count?: boolean | Prisma.UserCountOutputTypeDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["user"]>;
export type UserSelectCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    integrationId?: boolean;
    externalUserId?: boolean;
    fullName?: boolean;
    email?: boolean;
    active?: boolean;
    createdAt?: boolean;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["user"]>;
export type UserSelectUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    integrationId?: boolean;
    externalUserId?: boolean;
    fullName?: boolean;
    email?: boolean;
    active?: boolean;
    createdAt?: boolean;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["user"]>;
export type UserSelectScalar = {
    id?: boolean;
    integrationId?: boolean;
    externalUserId?: boolean;
    fullName?: boolean;
    email?: boolean;
    active?: boolean;
    createdAt?: boolean;
};
export type UserOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "integrationId" | "externalUserId" | "fullName" | "email" | "active" | "createdAt", ExtArgs["result"]["user"]>;
export type UserInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    evaluations?: boolean | Prisma.User$evaluationsArgs<ExtArgs>;
    interactions?: boolean | Prisma.User$interactionsArgs<ExtArgs>;
    sessions?: boolean | Prisma.User$sessionsArgs<ExtArgs>;
    obligations?: boolean | Prisma.User$obligationsArgs<ExtArgs>;
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
    _count?: boolean | Prisma.UserCountOutputTypeDefaultArgs<ExtArgs>;
};
export type UserIncludeCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type UserIncludeUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    integration?: boolean | Prisma.IntegrationDefaultArgs<ExtArgs>;
};
export type $UserPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "User";
    objects: {
        evaluations: Prisma.$SatisfactionEvaluationPayload<ExtArgs>[];
        interactions: Prisma.$WidgetInteractionPayload<ExtArgs>[];
        sessions: Prisma.$WidgetSessionPayload<ExtArgs>[];
        obligations: Prisma.$WidgetObligationPayload<ExtArgs>[];
        integration: Prisma.$IntegrationPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: string;
        integrationId: string;
        externalUserId: string;
        fullName: string | null;
        email: string | null;
        active: boolean;
        createdAt: Date;
    }, ExtArgs["result"]["user"]>;
    composites: {};
};
export type UserGetPayload<S extends boolean | null | undefined | UserDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$UserPayload, S>;
export type UserCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<UserFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: UserCountAggregateInputType | true;
};
export interface UserDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['User'];
        meta: {
            name: 'User';
        };
    };
    findUnique<T extends UserFindUniqueArgs>(args: Prisma.SelectSubset<T, UserFindUniqueArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends UserFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, UserFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends UserFindFirstArgs>(args?: Prisma.SelectSubset<T, UserFindFirstArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends UserFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, UserFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends UserFindManyArgs>(args?: Prisma.SelectSubset<T, UserFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends UserCreateArgs>(args: Prisma.SelectSubset<T, UserCreateArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends UserCreateManyArgs>(args?: Prisma.SelectSubset<T, UserCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    createManyAndReturn<T extends UserCreateManyAndReturnArgs>(args?: Prisma.SelectSubset<T, UserCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>;
    delete<T extends UserDeleteArgs>(args: Prisma.SelectSubset<T, UserDeleteArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends UserUpdateArgs>(args: Prisma.SelectSubset<T, UserUpdateArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends UserDeleteManyArgs>(args?: Prisma.SelectSubset<T, UserDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends UserUpdateManyArgs>(args: Prisma.SelectSubset<T, UserUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateManyAndReturn<T extends UserUpdateManyAndReturnArgs>(args: Prisma.SelectSubset<T, UserUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>;
    upsert<T extends UserUpsertArgs>(args: Prisma.SelectSubset<T, UserUpsertArgs<ExtArgs>>): Prisma.Prisma__UserClient<runtime.Types.Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends UserCountArgs>(args?: Prisma.Subset<T, UserCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], UserCountAggregateOutputType> : number>;
    aggregate<T extends UserAggregateArgs>(args: Prisma.Subset<T, UserAggregateArgs>): Prisma.PrismaPromise<GetUserAggregateType<T>>;
    groupBy<T extends UserGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: UserGroupByArgs['orderBy'];
    } : {
        orderBy?: UserGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, UserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: UserFieldRefs;
}
export interface Prisma__UserClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    evaluations<T extends Prisma.User$evaluationsArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.User$evaluationsArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$SatisfactionEvaluationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    interactions<T extends Prisma.User$interactionsArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.User$interactionsArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetInteractionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    sessions<T extends Prisma.User$sessionsArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.User$sessionsArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetSessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    obligations<T extends Prisma.User$obligationsArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.User$obligationsArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WidgetObligationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    integration<T extends Prisma.IntegrationDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.IntegrationDefaultArgs<ExtArgs>>): Prisma.Prisma__IntegrationClient<runtime.Types.Result.GetResult<Prisma.$IntegrationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface UserFieldRefs {
    readonly id: Prisma.FieldRef<"User", 'String'>;
    readonly integrationId: Prisma.FieldRef<"User", 'String'>;
    readonly externalUserId: Prisma.FieldRef<"User", 'String'>;
    readonly fullName: Prisma.FieldRef<"User", 'String'>;
    readonly email: Prisma.FieldRef<"User", 'String'>;
    readonly active: Prisma.FieldRef<"User", 'Boolean'>;
    readonly createdAt: Prisma.FieldRef<"User", 'DateTime'>;
}
export type UserFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where: Prisma.UserWhereUniqueInput;
};
export type UserFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where: Prisma.UserWhereUniqueInput;
};
export type UserFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput | Prisma.UserOrderByWithRelationInput[];
    cursor?: Prisma.UserWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.UserScalarFieldEnum | Prisma.UserScalarFieldEnum[];
};
export type UserFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput | Prisma.UserOrderByWithRelationInput[];
    cursor?: Prisma.UserWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.UserScalarFieldEnum | Prisma.UserScalarFieldEnum[];
};
export type UserFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput | Prisma.UserOrderByWithRelationInput[];
    cursor?: Prisma.UserWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.UserScalarFieldEnum | Prisma.UserScalarFieldEnum[];
};
export type UserCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.UserCreateInput, Prisma.UserUncheckedCreateInput>;
};
export type UserCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.UserCreateManyInput | Prisma.UserCreateManyInput[];
    skipDuplicates?: boolean;
};
export type UserCreateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelectCreateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    data: Prisma.UserCreateManyInput | Prisma.UserCreateManyInput[];
    skipDuplicates?: boolean;
    include?: Prisma.UserIncludeCreateManyAndReturn<ExtArgs> | null;
};
export type UserUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.UserUpdateInput, Prisma.UserUncheckedUpdateInput>;
    where: Prisma.UserWhereUniqueInput;
};
export type UserUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.UserUpdateManyMutationInput, Prisma.UserUncheckedUpdateManyInput>;
    where?: Prisma.UserWhereInput;
    limit?: number;
};
export type UserUpdateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelectUpdateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.UserUpdateManyMutationInput, Prisma.UserUncheckedUpdateManyInput>;
    where?: Prisma.UserWhereInput;
    limit?: number;
    include?: Prisma.UserIncludeUpdateManyAndReturn<ExtArgs> | null;
};
export type UserUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where: Prisma.UserWhereUniqueInput;
    create: Prisma.XOR<Prisma.UserCreateInput, Prisma.UserUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.UserUpdateInput, Prisma.UserUncheckedUpdateInput>;
};
export type UserDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
    where: Prisma.UserWhereUniqueInput;
};
export type UserDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.UserWhereInput;
    limit?: number;
};
export type User$evaluationsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.SatisfactionEvaluationSelect<ExtArgs> | null;
    omit?: Prisma.SatisfactionEvaluationOmit<ExtArgs> | null;
    include?: Prisma.SatisfactionEvaluationInclude<ExtArgs> | null;
    where?: Prisma.SatisfactionEvaluationWhereInput;
    orderBy?: Prisma.SatisfactionEvaluationOrderByWithRelationInput | Prisma.SatisfactionEvaluationOrderByWithRelationInput[];
    cursor?: Prisma.SatisfactionEvaluationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.SatisfactionEvaluationScalarFieldEnum | Prisma.SatisfactionEvaluationScalarFieldEnum[];
};
export type User$interactionsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WidgetInteractionSelect<ExtArgs> | null;
    omit?: Prisma.WidgetInteractionOmit<ExtArgs> | null;
    include?: Prisma.WidgetInteractionInclude<ExtArgs> | null;
    where?: Prisma.WidgetInteractionWhereInput;
    orderBy?: Prisma.WidgetInteractionOrderByWithRelationInput | Prisma.WidgetInteractionOrderByWithRelationInput[];
    cursor?: Prisma.WidgetInteractionWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WidgetInteractionScalarFieldEnum | Prisma.WidgetInteractionScalarFieldEnum[];
};
export type User$sessionsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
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
export type User$obligationsArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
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
export type UserDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.UserSelect<ExtArgs> | null;
    omit?: Prisma.UserOmit<ExtArgs> | null;
    include?: Prisma.UserInclude<ExtArgs> | null;
};
