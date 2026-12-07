import {
  addressSearchResponseSchema,
  adminBootstrapResponseSchema,
  adminEntitlementConfigResponseSchema,
  adminBillingAuditSchema,
  adminBillingEventDetailSchema,
  adminAppleNotificationHistoryResponseSchema,
  adminUserEntitlementResponseSchema,
  updateAdminUserEntitlementRequestSchema,
  adminDashboardPeriodKeySchema,
  adminDashboardResponseSchema,
  adminHouseResponseSchema,
  adminHousesResponseSchema,
  adminHouseClaimsResponseSchema,
  adminHouseInvitationsResponseSchema,
  adminRecommendationCatalogItemResponseSchema,
  adminRecommendationCatalogResponseSchema,
  updateAdminRecommendationGuideRequestSchema,
  adminTaskClusterResponseSchema,
  adminTaskClustersResponseSchema,
  correctAdminTaskClusterTaskRequestSchema,
  mergeAdminTaskClustersRequestSchema,
  splitAdminTaskClusterRequestSchema,
  updateAdminTaskClusterRequestSchema,
  adminGuideResponseSchema,
  adminGuidesResponseSchema,
  guideResponseSchema,
  guidesResponseSchema,
  guideOpenRequestSchema,
  guideStatusUpdateRequestSchema,
  adminPasswordLoginRequestSchema,
  adminUserResponseSchema,
  adminUsersResponseSchema,
  appBootstrapResponseSchema,
  authSessionResponseSchema,
  currentUserResponseSchema,
  houseImprovementResponseSchema,
  houseImprovementsResponseSchema,
  houseImprovementDetailSchema,
  housePhotoResponseSchema,
  enrichHouseDraftResponseSchema,
  logoutResponseSchema,
  maintenanceHistoryResponseSchema,
  maintenanceHistoryDetailResponseSchema,
  reverseMaintenanceCompletionResponseSchema,
  maintenanceRecommendationsResponseSchema,
  maintenanceCatalogResponseSchema,
  houseFactsResponseSchema,
  dismissMaintenanceRecommendationResponseSchema,
  maintenanceTaskResponseSchema,
  maintenanceTasksResponseSchema,
  houseDocumentResponseSchema,
  houseDocumentsResponseSchema,
  refreshSessionRequestSchema,
  requestMagicLinkResponseSchema,
  updateProfileResponseSchema,
  updateMaintenanceSettingsResponseSchema,
  updateDefaultHouseResponseSchema,
  savedHouseResponseSchema,
  savedHousesResponseSchema,
  houseMembershipSchema,
  houseInvitationSchema,
  healthResponseSchema,
  notificationsResponseSchema,
  notificationUnreadCountResponseSchema,
  notificationPreferencesResponseSchema,
  notificationSchema,
  notificationDeviceSchema,
  adminNotificationDevicesResponseSchema,
  adminNotificationTestSchema,
  adminNotificationTestHistoryResponseSchema,
  createAdminNotificationTestRequestSchema,
  houseDraftOverviewPreviewResponseSchema,
  houseDraftResponseSchema,
  homeBootstrapResponseSchema,
  housePublicDataWithProfileResponseV1Schema,
  applePurchaseSyncRequestSchema,
  billingSyncResponseSchema,
  type AddressSearchResponse,
  type AdminBootstrapResponse,
  type AdminEntitlementConfigResponse,
  type AdminBillingAudit,
  type AdminBillingEventDetail,
  type AdminAppleNotificationHistoryResponse,
  type AdminUserEntitlementResponse,
  type UpdateAdminUserEntitlementRequest,
  type AdminDashboardPeriodKey,
  type AdminDashboardResponse,
  type AdminHousePublicDataStatusFilter,
  type AdminHouseResponse,
  type AdminHouseClaimsResponse,
  type AdminHouseClaimStatusFilter,
  type AdminHouseInvitationsResponse,
  type AdminHouseInvitationStatusFilter,
  type AdminHouseSort,
  type AdminHousesResponse,
  type AdminRecommendationActiveFilter,
  type AdminRecommendationCatalogItemResponse,
  type AdminRecommendationCatalogResponse,
  type UpdateAdminRecommendationGuideRequest,
  type AdminGuideResponse,
  type AdminGuidesResponse,
  type AdminRecommendationCatalogSort,
  type AdminTaskClusterResponse,
  type AdminTaskClustersResponse,
  type CorrectAdminTaskClusterTaskRequest,
  type MergeAdminTaskClustersRequest,
  type SplitAdminTaskClusterRequest,
  type TaskClusterStatus,
  type UpdateAdminTaskClusterRequest,
  type AdminPasswordLoginRequest,
  type AdminSortOrder,
  type AdminUserResponse,
  type AdminUserSort,
  type AdminUserStatusFilter,
  type AdminUsersResponse,
  type UpdateAdminEntitlementPlanConfigRequest,
  type AppBootstrapResponse,
  type AuthSessionResponse,
  type ConsumeMagicLinkRequest,
  type CurrentUserResponse,
  type CreateHouseImprovementRequest,
  type UpdateHouseImprovementRequest,
  type AttachHouseImprovementDocumentRequest,
  type CreateMaintenanceTaskRequest,
  type AcceptMaintenanceRecommendationRequest,
  type CompleteMaintenanceTaskRequest,
  type CreateSavedHouseRequest,
  type EnrichHouseDraftRequest,
  type EnrichHouseDraftResponse,
  type HealthResponse,
  type HouseDraftId,
  type HouseDraftOverviewPreviewResponse,
  type HouseDraftResponse,
  type HouseId,
  type HouseMembership,
  type HouseInvitation,
  type HouseImprovementResponse,
  type HouseImprovementsResponse,
  type HousePhotoResponse,
  type HousePublicDataWithProfileResponseV1,
  type HomeBootstrapResponse,
  type GuideResponse,
  type GuidesResponse,
  type GuideOpenRequest,
  type GuideStatusUpdateRequest,
  type LogoutResponse,
  type MaintenanceTaskResponse,
  type MaintenanceTasksResponse,
  type MaintenanceHistoryResponse,
  type MaintenanceHistoryDetailResponse,
  type MaintenanceHistoryQuery,
  type ReverseMaintenanceCompletionRequest,
  type ReverseMaintenanceCompletionResponse,
  type MaintenanceCompletionId,
  type MaintenanceRecommendationId,
  type DismissMaintenanceRecommendationRequest,
  type MaintenanceRecommendationsResponse,
  type MaintenanceCatalogResponse,
  type HouseFactsResponse,
  type UpsertHouseFactRequest,
  type UpsertHouseComponentRequest,
  type DismissMaintenanceRecommendationResponse,
  type MoveMaintenanceTaskRequest,
  type RefreshSessionRequest,
  type RequestMagicLinkRequest,
  type RequestMagicLinkResponse,
  type SavedHouseResponse,
  type SavedHousesResponse,
  type SelectedAddressInput,
  type SessionTokens,
  type TaskId,
  type DocumentId,
  type HouseDocumentResponse,
  type HouseDocumentsResponse,
  type UploadHouseDocumentRequest,
  type UpdateHouseDocumentRequest,
  type UploadHousePhotoRequest,
  type UpdateMaintenanceTaskRequest,
  type UpdateMaintenanceTaskStatusRequest,
  type UpdateProfileRequest,
  type UpdateProfileResponse,
  type UpdateMaintenanceSettingsRequest,
  type UpdateMaintenanceSettingsResponse,
  type UpdateDefaultHouseRequest,
  type UpdateDefaultHouseResponse
  ,type ApplePurchaseSyncRequest
  ,type BillingSyncResponse
  ,type NotificationsResponse
  ,type NotificationPreferencesResponse
  ,type UpdateNotificationPreferencesRequest
  ,type RegisterNotificationDeviceRequest
  ,type NotificationDevice
  ,type Notification
  ,type CreateAdminNotificationTestRequest
  ,type AdminNotificationDevicesResponse
  ,type AdminNotificationTest
  ,type AdminNotificationTestHistoryResponse
} from "@matriva/shared";

export type MatrivaApiClientOptions = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  appVersion?: string | null;
  appBuild?: string | number | null;
  getAccessToken?: () => string | null | undefined;
  getRefreshToken?: () => string | null | undefined;
  onSessionRefreshed?: (tokens: SessionTokens) => void | Promise<void>;
  onSessionExpired?: () => void | Promise<void>;
};

export type AdminListRequest<Sort extends string> = {
  query?: string;
  page?: number;
  pageSize?: number;
  sort?: Sort;
  order?: AdminSortOrder;
  signal?: AbortSignal;
};

export class MatrivaApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.name = "MatrivaApiError";
    this.status = status;
    this.code = code;
  }
}

async function parseApiResponse(response: Response, fallbackMessage: string) {
  if (response.ok) {
    return response.json();
  }

  let message = fallbackMessage;
  let code: string | null = null;

  try {
    const payload = await response.json();

    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
    ) {
      message = payload.message;
    }

    if (
      typeof payload === "object" &&
      payload !== null &&
      "code" in payload &&
      typeof payload.code === "string"
    ) {
      code = payload.code;
    }
  } catch {
    // Keep the route-specific fallback when the API response is not JSON.
  }

  throw new MatrivaApiError(response.status, code, message);
}

function adminListSearchParams(input: Record<string, unknown> = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(input)) {
    if (
      key === "signal" ||
      value === undefined ||
      value === null ||
      value === ""
    ) {
      continue;
    }

    params.set(key, String(value));
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

function clientIdentityHeaders(options: MatrivaApiClientOptions, extra?: HeadersInit) {
  const headers = new Headers(extra);

  if (options.appVersion?.trim()) {
    headers.set("x-matriva-app-version", options.appVersion.trim());
  }

  if (options.appBuild !== undefined && options.appBuild !== null && `${options.appBuild}`.trim()) {
    headers.set("x-matriva-app-build", `${options.appBuild}`.trim());
  }

  return headers;
}

export type MatrivaApiClient = {
  readonly baseUrl: string;
  getHealth: () => Promise<HealthResponse>;
  health: () => Promise<HealthResponse>;
  getBootstrap: () => Promise<HomeBootstrapResponse>;
  syncApplePurchase: (input: ApplePurchaseSyncRequest) => Promise<BillingSyncResponse>;
  adminLogin: (input: AdminPasswordLoginRequest) => Promise<AuthSessionResponse>;
  requestMagicLink: (input: RequestMagicLinkRequest) => Promise<RequestMagicLinkResponse>;
  consumeMagicLink: (input: ConsumeMagicLinkRequest) => Promise<AuthSessionResponse>;
  refreshSession: (input: RefreshSessionRequest) => Promise<AuthSessionResponse>;
  logout: (input: RefreshSessionRequest) => Promise<LogoutResponse>;
  getCurrentUser: () => Promise<CurrentUserResponse>;
  getAdminBootstrap: () => Promise<AdminBootstrapResponse>;
  getAdminDashboard: (input?: {
    period?: AdminDashboardPeriodKey;
    signal?: AbortSignal;
  }) => Promise<AdminDashboardResponse>;
  getAdminUsers: (
    input?: AdminListRequest<AdminUserSort> & {
      status?: AdminUserStatusFilter;
    }
  ) => Promise<AdminUsersResponse>;
  getAdminUser: (
    userId: string,
    input?: { signal?: AbortSignal }
  ) => Promise<AdminUserResponse>;
  getAdminUserEntitlements: (
    userId: string,
    input?: { signal?: AbortSignal }
  ) => Promise<AdminUserEntitlementResponse>;
  getAdminBillingEvents: (userId: string, before?: string | null) => Promise<AdminBillingAudit>;
  getAdminBillingEventDetail: (userId: string, eventId: string) => Promise<AdminBillingEventDetail>;
  auditAdminBillingPayloadAction: (userId: string, eventId: string, action: "copy_raw" | "copy_decoded" | "download") => Promise<void>;
  updateAdminUserEntitlement: (
    userId: string,
    input: UpdateAdminUserEntitlementRequest
  ) => Promise<AdminUserEntitlementResponse>;
  getAdminEntitlementConfig: () => Promise<AdminEntitlementConfigResponse>;
  updateAdminEntitlementConfig: (
    plan: "free" | "pro",
    input: UpdateAdminEntitlementPlanConfigRequest
  ) => Promise<AdminEntitlementConfigResponse["plans"][number]>;
  getAdminHouses: (
    input?: AdminListRequest<AdminHouseSort> & {
      publicDataStatus?: AdminHousePublicDataStatusFilter;
    }
  ) => Promise<AdminHousesResponse>;
  getAdminHouse: (
    houseId: string,
    input?: { signal?: AbortSignal }
  ) => Promise<AdminHouseResponse>;
  getAdminHouseClaims: (input?: { status?: AdminHouseClaimStatusFilter; signal?: AbortSignal }) => Promise<AdminHouseClaimsResponse>;
  getAdminHouseInvitations: (input?: { status?: AdminHouseInvitationStatusFilter; signal?: AbortSignal }) => Promise<AdminHouseInvitationsResponse>;
  resolveAdminHouseClaim: (claimId: string, decision: "approve" | "reject", note?: string) => Promise<unknown>;
  getAdminRecommendationCatalog: (
    input?: AdminListRequest<AdminRecommendationCatalogSort> & {
      active?: AdminRecommendationActiveFilter;
    }
  ) => Promise<AdminRecommendationCatalogResponse>;
  getAdminRecommendationCatalogItem: (
    catalogKey: string,
    input?: { signal?: AbortSignal }
  ) => Promise<AdminRecommendationCatalogItemResponse>;
  getAdminTaskClusters: (input?: { status?: TaskClusterStatus | "all"; query?: string; signal?: AbortSignal }) => Promise<AdminTaskClustersResponse>;
  getAdminTaskCluster: (clusterId: string, input?: { signal?: AbortSignal }) => Promise<AdminTaskClusterResponse>;
  updateAdminTaskCluster: (clusterId: string, input: UpdateAdminTaskClusterRequest) => Promise<AdminTaskClusterResponse>;
  correctAdminTaskClusterTask: (taskId: string, input: CorrectAdminTaskClusterTaskRequest) => Promise<AdminTaskClustersResponse | AdminTaskClusterResponse>;
  mergeAdminTaskClusters: (input: MergeAdminTaskClustersRequest) => Promise<AdminTaskClusterResponse>;
  splitAdminTaskCluster: (input: SplitAdminTaskClusterRequest) => Promise<AdminTaskClusterResponse>;
  updateAdminRecommendationGuide: (
    catalogKey: string,
    input: UpdateAdminRecommendationGuideRequest
  ) => Promise<AdminRecommendationCatalogItemResponse>;
  getAdminGuides: (input?: { status?: "all" | "draft" | "published"; signal?: AbortSignal }) => Promise<AdminGuidesResponse>;
  getAdminGuide: (guideId: string, input?: { signal?: AbortSignal }) => Promise<AdminGuideResponse>;
  updateAdminGuideStatus: (guideId: string, input: GuideStatusUpdateRequest) => Promise<AdminGuideResponse>;
  listGuides: (input?: { previewDrafts?: boolean }) => Promise<GuidesResponse>;
  getGuide: (guideId: string, input?: { previewDraft?: boolean }) => Promise<GuideResponse>;
  recordGuideOpen: (guideId: string, input: GuideOpenRequest) => Promise<void>;
  getGuideAsset: (assetKey: string) => Promise<string>;
  updateProfile: (input: UpdateProfileRequest) => Promise<UpdateProfileResponse>;
  updateMaintenanceSettings: (
    input: UpdateMaintenanceSettingsRequest
  ) => Promise<UpdateMaintenanceSettingsResponse>;
  updateDefaultHouse: (input: UpdateDefaultHouseRequest) => Promise<UpdateDefaultHouseResponse>;
  listNotifications: (input?: { limit?: number; cursor?: string | null; houseId?: HouseId | null }) => Promise<NotificationsResponse>;
  getNotificationUnreadCount: (houseId?: HouseId | null) => Promise<{ count: number }>;
  markNotificationRead: (notificationId: string, houseId?: HouseId | null) => Promise<Notification>;
  deleteNotification: (notificationId: string, houseId?: HouseId | null) => Promise<{ deleted: boolean }>;
  markAllNotificationsRead: (houseId?: HouseId | null) => Promise<{ updated: number }>;
  getNotificationPreferences: () => Promise<NotificationPreferencesResponse>;
  updateNotificationPreferences: (input: UpdateNotificationPreferencesRequest) => Promise<NotificationPreferencesResponse>;
  registerNotificationDevice: (input: RegisterNotificationDeviceRequest) => Promise<NotificationDevice>;
  disableNotificationDevice: (deviceId: string) => Promise<{ disabled: boolean }>;
  getAppBootstrap: () => Promise<AppBootstrapResponse>;
  searchAddresses: (query: string) => Promise<AddressSearchResponse>;
  createHouseDraft: (input: SelectedAddressInput) => Promise<HouseDraftResponse>;
  getHouseDraftOverviewPreview: (
    houseDraftId: HouseDraftId
  ) => Promise<HouseDraftOverviewPreviewResponse>;
  enrichHouseDraft: (
    input: EnrichHouseDraftRequest
  ) => Promise<EnrichHouseDraftResponse>;
  listHouses: () => Promise<SavedHousesResponse>;
  createSavedHouse: (
    input: CreateSavedHouseRequest
  ) => Promise<SavedHouseResponse>;
  getHouse: (houseId: HouseId) => Promise<SavedHouseResponse>;
  createHouseClaim: (houseId: HouseId, claimType?: "owner" | "resident" | "household_member") => Promise<unknown>;
  approveHouseClaimByToken: (token: string) => Promise<unknown>;
  resolveHouseClaimAsOwner: (claimId: string, decision: "approve" | "reject") => Promise<unknown>;
  listHouseMembers: (houseId: HouseId) => Promise<{ members: HouseMembership[]; invitations: HouseInvitation[]; canManage: boolean }>;
  revokeHouseMembership: (houseId: HouseId, membershipId: string) => Promise<unknown>;
  inviteHouseMember: (houseId: HouseId, input: { email: string; role?: "owner" | "member" }) => Promise<unknown>;
  revokeHouseInvitation: (houseId: HouseId, invitationId: string) => Promise<unknown>;
  acceptHouseInvitation: (token: string) => Promise<{ houseId: HouseId }>;
  acceptHouseInvitationById: (invitationId: string) => Promise<{ houseId: HouseId }>;
  getHousePublicData: (
    houseId: HouseId
  ) => Promise<HousePublicDataWithProfileResponseV1>;
  refreshHousePublicData: (
    houseId: HouseId
  ) => Promise<HousePublicDataWithProfileResponseV1>;
  listMaintenanceTasks: (
    houseId: HouseId
  ) => Promise<MaintenanceTasksResponse>;
  createMaintenanceTask: (
    houseId: HouseId,
    input: CreateMaintenanceTaskRequest
  ) => Promise<MaintenanceTaskResponse>;
  getMaintenanceTask: (
    houseId: HouseId,
    taskId: TaskId
  ) => Promise<MaintenanceTaskResponse>;
  updateMaintenanceTask: (
    houseId: HouseId,
    taskId: TaskId,
    input: UpdateMaintenanceTaskRequest
  ) => Promise<MaintenanceTaskResponse>;
  moveMaintenanceTask: (
    houseId: HouseId,
    taskId: TaskId,
    input: MoveMaintenanceTaskRequest
  ) => Promise<MaintenanceTaskResponse>;
  completeMaintenanceTask: (
    houseId: HouseId,
    taskId: TaskId,
    input: CompleteMaintenanceTaskRequest
  ) => Promise<MaintenanceTaskResponse>;
  deleteMaintenanceTask: (
    houseId: HouseId,
    taskId: TaskId
  ) => Promise<MaintenanceTaskResponse>;
  updateMaintenanceTaskStatus: (
    houseId: HouseId,
    taskId: TaskId,
    input: UpdateMaintenanceTaskStatusRequest
  ) => Promise<MaintenanceTaskResponse>;
  listMaintenanceHistory: (
    houseId: HouseId,
    query?: MaintenanceHistoryQuery
  ) => Promise<MaintenanceHistoryResponse>;
  getMaintenanceHistoryEntry: (
    houseId: HouseId,
    completionId: MaintenanceCompletionId
  ) => Promise<MaintenanceHistoryDetailResponse>;
  reverseMaintenanceCompletion: (
    houseId: HouseId,
    completionId: MaintenanceCompletionId,
    input: ReverseMaintenanceCompletionRequest
  ) => Promise<ReverseMaintenanceCompletionResponse>;
  listHouseDocuments: (
    houseId: HouseId
  ) => Promise<HouseDocumentsResponse>;
  uploadHouseDocument: (
    houseId: HouseId,
    input: UploadHouseDocumentRequest
  ) => Promise<HouseDocumentResponse>;
  deleteHouseDocument: (
    houseId: HouseId,
    documentId: DocumentId
  ) => Promise<HouseDocumentResponse>;
  updateHouseDocument: (
    houseId: HouseId,
    documentId: DocumentId,
    input: UpdateHouseDocumentRequest
  ) => Promise<HouseDocumentResponse>;
  listMaintenanceRecommendations: (
    houseId: HouseId,
    status?: "pending" | "dismissed"
  ) => Promise<MaintenanceRecommendationsResponse>;
  listMaintenanceCatalog: (
    houseId: HouseId,
    scope?: "recommended" | "all"
  ) => Promise<MaintenanceCatalogResponse>;
  getHouseFacts: (houseId: HouseId) => Promise<HouseFactsResponse>;
  upsertHouseFact: (houseId: HouseId, factKey: string, input: UpsertHouseFactRequest) => Promise<HouseFactsResponse>;
  upsertHouseComponent: (houseId: HouseId, componentKey: string, input: UpsertHouseComponentRequest) => Promise<HouseFactsResponse>;
  acceptMaintenanceRecommendation: (
    houseId: HouseId,
    recommendationId: MaintenanceRecommendationId,
    input: AcceptMaintenanceRecommendationRequest
  ) => Promise<MaintenanceTaskResponse>;
  dismissMaintenanceRecommendation: (
    houseId: HouseId,
    recommendationId: MaintenanceRecommendationId,
    input?: DismissMaintenanceRecommendationRequest
  ) => Promise<unknown>;
  restoreMaintenanceRecommendation: (
    houseId: HouseId,
    recommendationId: MaintenanceRecommendationId
  ) => Promise<DismissMaintenanceRecommendationResponse>;
  listHouseImprovements: (
    houseId: HouseId
  ) => Promise<HouseImprovementsResponse>;
  createHouseImprovement: (
    houseId: HouseId,
    input: CreateHouseImprovementRequest
  ) => Promise<HouseImprovementResponse>;
  getHouseImprovement: (houseId: HouseId, improvementId: string) => Promise<HouseImprovementResponse>;
  updateHouseImprovement: (houseId: HouseId, improvementId: string, input: UpdateHouseImprovementRequest) => Promise<HouseImprovementResponse>;
  deleteHouseImprovement: (houseId: HouseId, improvementId: string) => Promise<unknown>;
  attachHouseImprovementDocument: (houseId: HouseId, improvementId: string, input: AttachHouseImprovementDocumentRequest) => Promise<HouseImprovementResponse>;
  detachHouseImprovementDocument: (houseId: HouseId, improvementId: string, documentId: string) => Promise<unknown>;
  getHousePhoto: (houseId: HouseId) => Promise<HousePhotoResponse>;
  setHousePhoto: (
    houseId: HouseId,
    input: UploadHousePhotoRequest
  ) => Promise<HousePhotoResponse>;
  removeHousePhoto: (houseId: HouseId) => Promise<HousePhotoResponse>;
};

export type MatrivaAdminApiClient = Pick<
  MatrivaApiClient,
  | "baseUrl"
  | "adminLogin"
  | "refreshSession"
  | "logout"
  | "getAdminBootstrap"
  | "getAdminDashboard"
  | "getAdminUsers"
  | "getAdminUser"
  | "getAdminUserEntitlements"
  | "getAdminBillingEvents"
  | "getAdminBillingEventDetail"
  | "auditAdminBillingPayloadAction"
  | "updateAdminUserEntitlement"
  | "getAdminEntitlementConfig"
  | "updateAdminEntitlementConfig"
  | "getAdminHouses"
  | "getAdminHouse"
  | "getAdminHouseClaims"
  | "getAdminHouseInvitations"
  | "resolveAdminHouseClaim"
  | "getAdminRecommendationCatalog"
  | "getAdminRecommendationCatalogItem"
  | "getAdminTaskClusters"
  | "getAdminTaskCluster"
  | "updateAdminTaskCluster"
  | "correctAdminTaskClusterTask"
  | "mergeAdminTaskClusters"
  | "splitAdminTaskCluster"
  | "updateAdminRecommendationGuide"
  | "getAdminGuides"
  | "getAdminGuide"
  | "updateAdminGuideStatus"
  | "getGuideAsset"
> & {
  getAdminAppleNotificationHistory: (userId: string, input?: {
    environment?: "sandbox" | "production";
    transactionId?: string;
    days?: number;
    onlyFailures?: boolean;
    includeRaw?: boolean;
    cursor?: string;
    signal?: AbortSignal;
  }) => Promise<AdminAppleNotificationHistoryResponse>;
  getAdminNotificationDevices: (userId: string, input?: { signal?: AbortSignal }) => Promise<AdminNotificationDevicesResponse>;
  createAdminNotificationTest: (input: CreateAdminNotificationTestRequest) => Promise<AdminNotificationTest>;
  getAdminNotificationTest: (notificationId: string) => Promise<AdminNotificationTest>;
  getAdminNotificationTestHistory: (input?: { limit?: number; signal?: AbortSignal }) => Promise<AdminNotificationTestHistoryResponse>;
};

export function createMatrivaAdminApiClient(
  options: MatrivaApiClientOptions
): MatrivaAdminApiClient {
  const normalizedBaseUrl = options.baseUrl.replace(/\/$/, "");
  const rawFetcher = options.fetchImpl ?? fetch;
  const fetcher: typeof fetch = (input, init) =>
    rawFetcher(input, { ...init, headers: clientIdentityHeaders(options, init?.headers) });

  function authHeaders(extra?: HeadersInit): HeadersInit {
    const token = options.getAccessToken?.();

    return {
      ...(extra ?? {}),
      ...(token ? { authorization: `Bearer ${token}` } : {})
    };
  }

  return {
    baseUrl: normalizedBaseUrl,
    async adminLogin(input) {
      adminPasswordLoginRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return authSessionResponseSchema.parse(
        await parseApiResponse(response, "Could not log in to admin.")
      );
    },
    async refreshSession(input) {
      refreshSessionRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return authSessionResponseSchema.parse(
        await parseApiResponse(response, "Could not refresh session.")
      );
    },
    async logout(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/logout`, {
        method: "POST",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });

      return logoutResponseSchema.parse(
        await parseApiResponse(response, "Could not log out.")
      );
    },
    async getAdminBootstrap() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/bootstrap`, {
        headers: authHeaders()
      });

      return adminBootstrapResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin session.")
      );
    },
    async getAdminDashboard(input = {}) {
      const period = adminDashboardPeriodKeySchema.parse(input.period ?? "30d");
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/dashboard?period=${period}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminDashboardResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin dashboard.")
      );
    },
    async getAdminUsers(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users${adminListSearchParams(input)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminUsersResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin users.")
      );
    },
    async getAdminUser(userId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminUserResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin user.")
      );
    },
    async getAdminNotificationDevices(userId, input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/notification-devices`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminNotificationDevicesResponseSchema.parse(await parseApiResponse(response, "Kunne ikke indlæse brugerens notification-devices."));
    },
    async createAdminNotificationTest(input) {
      createAdminNotificationTestRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/notification-tests`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminNotificationTestSchema.parse(await parseApiResponse(response, "Testnotifikationen kunne ikke oprettes."));
    },
    async getAdminNotificationTest(notificationId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/notification-tests/${encodeURIComponent(notificationId)}`, { headers: authHeaders() });
      return adminNotificationTestSchema.parse(await parseApiResponse(response, "Teststatus kunne ikke indlæses."));
    },
    async getAdminNotificationTestHistory(input = {}) {
      const params = input.limit ? `?limit=${encodeURIComponent(String(input.limit))}` : "";
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/notification-tests/history${params}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminNotificationTestHistoryResponseSchema.parse(await parseApiResponse(response, "Testhistorikken kunne ikke indlæses."));
    },
    async getAdminUserEntitlements(userId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/entitlements`,
        { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) }
      );
      return adminUserEntitlementResponseSchema.parse(
        await parseApiResponse(response, "Kunne ikke indlæse brugerens entitlements.")
      );
    },
    async getAdminBillingEvents(userId, before = null) {
      const params = before ? `?before=${encodeURIComponent(before)}` : "";
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events${params}`, { headers: authHeaders() });
      return adminBillingAuditSchema.parse(await parseApiResponse(response, "Abonnementshændelser kunne ikke indlæses."));
    },
    async getAdminBillingEventDetail(userId, eventId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events/${encodeURIComponent(eventId)}`, { headers: authHeaders() });
      return adminBillingEventDetailSchema.parse(await parseApiResponse(response, "Apple-data kunne ikke indlæses."));
    },
    async getAdminAppleNotificationHistory(userId, input = {}) {
      const params = new URLSearchParams({
        environment: input.environment ?? "sandbox",
        days: String(input.days ?? 30),
        onlyFailures: String(input.onlyFailures ?? false),
        includeRaw: String(input.includeRaw ?? false)
      });
      if (input.transactionId) params.set("transactionId", input.transactionId);
      if (input.cursor) params.set("cursor", input.cursor);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/apple-notification-history?${params}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminAppleNotificationHistoryResponseSchema.parse(await parseApiResponse(response, "Apples leveringshistorik kunne ikke indlæses."));
    },
    async auditAdminBillingPayloadAction(userId, eventId, action) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events/${encodeURIComponent(eventId)}/audit`,
        { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ action }) });
      await parseApiResponse(response, "Brugen af Apple-data kunne ikke registreres.");
    },
    async updateAdminUserEntitlement(userId, input) {
      updateAdminUserEntitlementRequestSchema.parse(input);
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/entitlements`,
        { method: "PUT", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) }
      );
      return adminUserEntitlementResponseSchema.parse(await parseApiResponse(response, "Kunne ikke opdatere Gratis PRO."));
    },
    async getAdminEntitlementConfig() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/entitlements/config`, { headers: authHeaders() });
      return adminEntitlementConfigResponseSchema.parse(
        await parseApiResponse(response, "Kunne ikke indlæse entitlement-konfigurationen.")
      );
    },
    async updateAdminEntitlementConfig(plan, input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/entitlements/config/${plan}`, {
        method: "PUT",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      const payload = await parseApiResponse(response, "Kunne ikke gemme entitlement-konfigurationen.");
      return adminEntitlementConfigResponseSchema.shape.plans.element.parse(payload.plan);
    },
    async getAdminHouses(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/houses${adminListSearchParams(input)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminHousesResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin houses.")
      );
    },
    async getAdminHouse(houseId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/houses/${encodeURIComponent(houseId)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminHouseResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin house.")
      );
    },
    async getAdminHouseClaims(input = {}) {
      const params = new URLSearchParams();
      if (input.status && input.status !== "all") params.set("status", input.status);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-claims${params.toString() ? `?${params}` : ""}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminHouseClaimsResponseSchema.parse(await parseApiResponse(response, "Could not load access claims."));
    },
    async getAdminHouseInvitations(input = {}) {
      const params = new URLSearchParams();
      if (input.status && input.status !== "all") params.set("status", input.status);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-invitations${params.toString() ? `?${params}` : ""}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminHouseInvitationsResponseSchema.parse(await parseApiResponse(response, "Could not load house invitations."));
    },
    async resolveAdminHouseClaim(claimId, decision, note) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-claims/${encodeURIComponent(claimId)}/${decision}`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ note: note ?? null }) });
      return parseApiResponse(response, "Could not resolve access claim.");
    },
    async getAdminRecommendationCatalog(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/recommendations/catalog${adminListSearchParams(
          input
        )}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminRecommendationCatalogResponseSchema.parse(
        await parseApiResponse(
          response,
          "Could not load admin recommendation catalog."
        )
      );
    },
    async getAdminRecommendationCatalogItem(catalogKey, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/recommendations/catalog/${encodeURIComponent(
          catalogKey
        )}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminRecommendationCatalogItemResponseSchema.parse(
        await parseApiResponse(
          response,
          "Could not load admin recommendation catalog item."
        )
      );
    },
    async updateAdminRecommendationGuide(catalogKey, input) {
      updateAdminRecommendationGuideRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/recommendations/catalog/${encodeURIComponent(catalogKey)}`, {
        method: "PATCH",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      return adminRecommendationCatalogItemResponseSchema.parse(await parseApiResponse(response, "Could not update recommendation guide."));
    },
    async getAdminGuides(input = {}) {
      const status = input.status ?? "all";
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides?status=${encodeURIComponent(status)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminGuidesResponseSchema.parse(await parseApiResponse(response, "Could not load admin guides."));
    },
    async getAdminGuide(guideId, input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides/${encodeURIComponent(guideId)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminGuideResponseSchema.parse(await parseApiResponse(response, "Could not load admin guide."));
    },
    async getAdminTaskClusters(input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters${adminListSearchParams(input)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminTaskClustersResponseSchema.parse(await parseApiResponse(response, "Could not load admin task clusters."));
    },
    async getAdminTaskCluster(clusterId, input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/${encodeURIComponent(clusterId)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not load admin task cluster."));
    },
    async updateAdminTaskCluster(clusterId, input) {
      updateAdminTaskClusterRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/${encodeURIComponent(clusterId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not update admin task cluster."));
    },
    async correctAdminTaskClusterTask(taskId, input) {
      correctAdminTaskClusterTaskRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/tasks/${encodeURIComponent(taskId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      const payload = await parseApiResponse(response, "Could not correct admin task classification.");
      return "item" in payload ? adminTaskClusterResponseSchema.parse(payload) : adminTaskClustersResponseSchema.parse(payload);
    },
    async mergeAdminTaskClusters(input) {
      mergeAdminTaskClustersRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/merge`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not merge admin task clusters."));
    },
    async splitAdminTaskCluster(input) {
      splitAdminTaskClusterRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/split`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not split admin task cluster."));
    },
    async updateAdminGuideStatus(guideId, input) {
      guideStatusUpdateRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides/${encodeURIComponent(guideId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminGuideResponseSchema.parse(await parseApiResponse(response, "Could not update guide status."));
    },
    async getGuideAsset(assetKey) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/guides/assets/${encodeURIComponent(assetKey)}`, { headers: authHeaders({ "x-matriva-guide-preview": "true" }) });
      if (!response.ok) throw new MatrivaApiError(response.status, "guide_asset_load_failed", "Could not load guide asset.");
      const contentType = response.headers.get("content-type") ?? "image/png";
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return `data:${contentType};base64,${btoa(binary)}`;
    }
  };
}

export function createMatrivaApiClient(
  options: MatrivaApiClientOptions
): MatrivaApiClient {
  const normalizedBaseUrl = options.baseUrl.replace(/\/$/, "");
  const rawFetcher = options.fetchImpl ?? fetch;
  const request: typeof fetch = (input, init) =>
    rawFetcher(input, { ...init, headers: clientIdentityHeaders(options, init?.headers) });
  type SessionRefreshResult = {
    refreshed: boolean;
    expired: boolean;
    sourceRefreshToken: string | null;
  };
  let sessionRefreshPromise: Promise<SessionRefreshResult> | null = null;

  function authHeaders(extra?: HeadersInit): HeadersInit {
    const token = options.getAccessToken?.();

    return {
      ...(extra ?? {}),
      ...(token ? { authorization: `Bearer ${token}` } : {})
    };
  }

  async function refreshAccessToken(): Promise<SessionRefreshResult> {
    if (!options.getRefreshToken) {
      return { refreshed: false, expired: true, sourceRefreshToken: null };
    }

    if (!sessionRefreshPromise) {
      sessionRefreshPromise = (async () => {
        const refreshToken = options.getRefreshToken?.();

        if (!refreshToken) {
          return { refreshed: false, expired: true, sourceRefreshToken: null };
        }

        const response = await request(`${normalizedBaseUrl}/v1/auth/refresh`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ refreshToken })
        });

        if (!response.ok) {
          return { refreshed: false, expired: response.status === 401, sourceRefreshToken: refreshToken };
        }

        const payload = authSessionResponseSchema.parse(await response.json());
        await options.onSessionRefreshed?.(payload.tokens);
        return { refreshed: true, expired: false, sourceRefreshToken: refreshToken };
      })()
        .catch(() => ({ refreshed: false, expired: false, sourceRefreshToken: null }))
        .finally(() => {
          sessionRefreshPromise = null;
        });
    }

    const refreshed = await sessionRefreshPromise;

    if (
      !refreshed.refreshed &&
      refreshed.expired &&
      options.getRefreshToken?.() === refreshed.sourceRefreshToken
    ) {
      await options.onSessionExpired?.();
    }

    return refreshed;
  }

  const fetcher: typeof fetch = async (input, init) => {
    const response = await request(input, init);

    if (response.status !== 401 || !options.getRefreshToken) {
      return response;
    }

    let code: string | null = null;

    try {
      const payload = await response.clone().json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "code" in payload &&
        typeof payload.code === "string"
      ) {
        code = payload.code;
      }
    } catch {
      return response;
    }

    if (code !== "auth_required") {
      return response;
    }

    const refreshResult = await refreshAccessToken();
    if (!refreshResult.refreshed) {
      const currentRefreshToken = options.getRefreshToken?.();
      const currentAccessToken = options.getAccessToken?.();
      if (
        currentAccessToken &&
        refreshResult.sourceRefreshToken !== null &&
        currentRefreshToken !== refreshResult.sourceRefreshToken
      ) {
        const retryHeaders = new Headers(init?.headers);
        retryHeaders.set("authorization", `Bearer ${currentAccessToken}`);
        return request(input, { ...init, headers: retryHeaders });
      }
      throw new MatrivaApiError(
        401,
        "session_invalid",
        "Din session er udløbet. Log ind igen."
      );
    }

    const retryHeaders = new Headers(init?.headers);
    const accessToken = options.getAccessToken?.();

    if (accessToken) {
      retryHeaders.set("authorization", `Bearer ${accessToken}`);
    } else {
      retryHeaders.delete("authorization");
    }

    return request(input, { ...init, headers: retryHeaders });
  };

  async function parseApiResponse(response: Response, fallbackMessage: string) {
    if (response.ok) {
      return response.json();
    }

    let message = fallbackMessage;
    let code: string | null = null;

    try {
      const payload = await response.json();

      if (
        typeof payload === "object" &&
        payload !== null &&
        "message" in payload &&
        typeof payload.message === "string"
      ) {
        message = payload.message;
      }

      if (
        typeof payload === "object" &&
        payload !== null &&
        "code" in payload &&
        typeof payload.code === "string"
      ) {
        code = payload.code;
      }
    } catch {
      // Keep the route-specific fallback when the API response is not JSON.
    }

    throw new MatrivaApiError(response.status, code, message);
  }

  async function getHealth() {
    const response = await fetcher(`${normalizedBaseUrl}/health`);

    if (!response.ok) {
      throw new Error(`Health request failed with status ${response.status}`);
    }

    return healthResponseSchema.parse(await response.json());
  }

  function adminListSearchParams(input: Record<string, unknown> = {}) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(input)) {
      if (
        key === "signal" ||
        value === undefined ||
        value === null ||
        value === ""
      ) {
        continue;
      }

      params.set(key, String(value));
    }

    const query = params.toString();
    return query ? `?${query}` : "";
  }

  return {
    baseUrl: normalizedBaseUrl,
    getHealth,
    async health() {
      return getHealth();
    },
    async getBootstrap() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/bootstrap`);

      return homeBootstrapResponseSchema.parse(
        await parseApiResponse(response, "Could not load home data.")
      );
    },
    async syncApplePurchase(input) {
      applePurchaseSyncRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/billing/apple/transactions`, {
        method: "POST",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      return billingSyncResponseSchema.parse(await parseApiResponse(response, "Apple-abonnementet kunne ikke synkroniseres."));
    },
    async adminLogin(input) {
      adminPasswordLoginRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return authSessionResponseSchema.parse(
        await parseApiResponse(response, "Could not log in to admin.")
      );
    },
    async requestMagicLink(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/magic-link/request`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return requestMagicLinkResponseSchema.parse(
        await parseApiResponse(response, "Could not request login link.")
      );
    },
    async consumeMagicLink(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/magic-link/consume`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return authSessionResponseSchema.parse(
        await parseApiResponse(response, "Could not log in with this link.")
      );
    },
    async refreshSession(input) {
      refreshSessionRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input)
      });

      return authSessionResponseSchema.parse(
        await parseApiResponse(response, "Could not refresh session.")
      );
    },
    async logout(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/auth/logout`, {
        method: "POST",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });

      return logoutResponseSchema.parse(
        await parseApiResponse(response, "Could not log out.")
      );
    },
    async getCurrentUser() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/me`, {
        headers: authHeaders()
      });

      return currentUserResponseSchema.parse(
        await parseApiResponse(response, "Could not load profile.")
      );
    },
    async getAdminBootstrap() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/bootstrap`, {
        headers: authHeaders()
      });

      return adminBootstrapResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin session.")
      );
    },
    async getAdminDashboard(input = {}) {
      const period = adminDashboardPeriodKeySchema.parse(input.period ?? "30d");
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/dashboard?period=${period}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminDashboardResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin dashboard.")
      );
    },
    async getAdminUsers(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users${adminListSearchParams(input)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminUsersResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin users.")
      );
    },
    async getAdminUser(userId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminUserResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin user.")
      );
    },
    async getAdminUserEntitlements(userId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/entitlements`,
        { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) }
      );
      return adminUserEntitlementResponseSchema.parse(
        await parseApiResponse(response, "Kunne ikke indlæse brugerens entitlements.")
      );
    },
    async getAdminBillingEvents(userId, before = null) {
      const params = before ? `?before=${encodeURIComponent(before)}` : "";
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events${params}`, { headers: authHeaders() });
      return adminBillingAuditSchema.parse(await parseApiResponse(response, "Abonnementshændelser kunne ikke indlæses."));
    },
    async getAdminBillingEventDetail(userId, eventId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events/${encodeURIComponent(eventId)}`, { headers: authHeaders() });
      return adminBillingEventDetailSchema.parse(await parseApiResponse(response, "Apple-data kunne ikke indlæses."));
    },
    async auditAdminBillingPayloadAction(userId, eventId, action) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events/${encodeURIComponent(eventId)}/audit`,
        { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ action }) });
      await parseApiResponse(response, "Brugen af Apple-data kunne ikke registreres.");
    },
    async updateAdminUserEntitlement(userId, input) {
      updateAdminUserEntitlementRequestSchema.parse(input);
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/users/${encodeURIComponent(userId)}/entitlements`,
        { method: "PUT", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) }
      );
      return adminUserEntitlementResponseSchema.parse(await parseApiResponse(response, "Kunne ikke opdatere Gratis PRO."));
    },
    async getAdminEntitlementConfig() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/entitlements/config`, { headers: authHeaders() });
      return adminEntitlementConfigResponseSchema.parse(
        await parseApiResponse(response, "Kunne ikke indlæse entitlement-konfigurationen.")
      );
    },
    async updateAdminEntitlementConfig(plan, input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/entitlements/config/${plan}`, {
        method: "PUT",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      const payload = await parseApiResponse(response, "Kunne ikke gemme entitlement-konfigurationen.");
      return adminEntitlementConfigResponseSchema.shape.plans.element.parse(payload.plan);
    },
    async getAdminHouses(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/houses${adminListSearchParams(input)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminHousesResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin houses.")
      );
    },
    async getAdminHouse(houseId, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/houses/${encodeURIComponent(houseId)}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminHouseResponseSchema.parse(
        await parseApiResponse(response, "Could not load admin house.")
      );
    },
    async getAdminHouseClaims(input = {}) {
      const params = new URLSearchParams();
      if (input.status && input.status !== "all") params.set("status", input.status);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-claims${params.toString() ? `?${params}` : ""}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminHouseClaimsResponseSchema.parse(await parseApiResponse(response, "Could not load access claims."));
    },
    async getAdminHouseInvitations(input = {}) {
      const params = new URLSearchParams();
      if (input.status && input.status !== "all") params.set("status", input.status);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-invitations${params.toString() ? `?${params}` : ""}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminHouseInvitationsResponseSchema.parse(await parseApiResponse(response, "Could not load house invitations."));
    },
    async resolveAdminHouseClaim(claimId, decision, note) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/house-claims/${encodeURIComponent(claimId)}/${decision}`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ note: note ?? null }) });
      return parseApiResponse(response, "Could not resolve access claim.");
    },
    async getAdminRecommendationCatalog(input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/recommendations/catalog${adminListSearchParams(
          input
        )}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminRecommendationCatalogResponseSchema.parse(
        await parseApiResponse(
          response,
          "Could not load admin recommendation catalog."
        )
      );
    },
    async getAdminRecommendationCatalogItem(catalogKey, input = {}) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/admin/recommendations/catalog/${encodeURIComponent(
          catalogKey
        )}`,
        {
          headers: authHeaders(),
          ...(input.signal ? { signal: input.signal } : {})
        }
      );

      return adminRecommendationCatalogItemResponseSchema.parse(
        await parseApiResponse(
          response,
          "Could not load admin recommendation catalog item."
        )
      );
    },
    async getAdminGuides(input = {}) {
      const status = input.status ?? "all";
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides?status=${encodeURIComponent(status)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminGuidesResponseSchema.parse(await parseApiResponse(response, "Could not load admin guides."));
    },
    async getAdminGuide(guideId, input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides/${encodeURIComponent(guideId)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminGuideResponseSchema.parse(await parseApiResponse(response, "Could not load admin guide."));
    },
    async updateAdminGuideStatus(guideId, input) {
      guideStatusUpdateRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/guides/${encodeURIComponent(guideId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminGuideResponseSchema.parse(await parseApiResponse(response, "Could not update guide status."));
    },
    async updateAdminRecommendationGuide(catalogKey, input) {
      updateAdminRecommendationGuideRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/recommendations/catalog/${encodeURIComponent(catalogKey)}`, {
        method: "PATCH",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      return adminRecommendationCatalogItemResponseSchema.parse(await parseApiResponse(response, "Could not update recommendation guide."));
    },
    async getAdminTaskClusters(input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters${adminListSearchParams(input)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminTaskClustersResponseSchema.parse(await parseApiResponse(response, "Could not load admin task clusters."));
    },
    async getAdminTaskCluster(clusterId, input = {}) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/${encodeURIComponent(clusterId)}`, { headers: authHeaders(), ...(input.signal ? { signal: input.signal } : {}) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not load admin task cluster."));
    },
    async updateAdminTaskCluster(clusterId, input) {
      updateAdminTaskClusterRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/${encodeURIComponent(clusterId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not update admin task cluster."));
    },
    async correctAdminTaskClusterTask(taskId, input) {
      correctAdminTaskClusterTaskRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/tasks/${encodeURIComponent(taskId)}`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      const payload = await parseApiResponse(response, "Could not correct admin task classification.");
      return "item" in payload ? adminTaskClusterResponseSchema.parse(payload) : adminTaskClustersResponseSchema.parse(payload);
    },
    async mergeAdminTaskClusters(input) {
      mergeAdminTaskClustersRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/merge`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not merge admin task clusters."));
    },
    async splitAdminTaskCluster(input) {
      splitAdminTaskClusterRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/admin/task-clusters/split`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return adminTaskClusterResponseSchema.parse(await parseApiResponse(response, "Could not split admin task cluster."));
    },
    async listGuides(input = {}) {
      const preview = input.previewDrafts ? { "x-matriva-guide-preview": "true" } : {};
      const response = await fetcher(`${normalizedBaseUrl}/v1/guides`, { headers: authHeaders(preview) });
      return guidesResponseSchema.parse(await parseApiResponse(response, "Could not load guides."));
    },
    async getGuide(guideId, input = {}) {
      const preview = input.previewDraft ? { "x-matriva-guide-preview": "true" } : {};
      const response = await fetcher(`${normalizedBaseUrl}/v1/guides/${encodeURIComponent(guideId)}`, { headers: authHeaders(preview) });
      return guideResponseSchema.parse(await parseApiResponse(response, "Could not load guide."));
    },
    async recordGuideOpen(guideId, input) {
      guideOpenRequestSchema.parse(input);
      const response = await fetcher(`${normalizedBaseUrl}/v1/guides/${encodeURIComponent(guideId)}/open`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      await parseApiResponse(response, "Could not record guide open.");
    },
    async getGuideAsset(assetKey) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/guides/assets/${encodeURIComponent(assetKey)}`, { headers: authHeaders({ "x-matriva-guide-preview": "true" }) });
      if (!response.ok) throw new MatrivaApiError(response.status, "guide_asset_load_failed", "Could not load guide asset.");
      const contentType = response.headers.get("content-type") ?? "image/png";
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return `data:${contentType};base64,${btoa(binary)}`;
    },
    async updateProfile(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/me/profile`, {
        method: "PUT",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });

      return updateProfileResponseSchema.parse(
        await parseApiResponse(response, "Could not save profile.")
      );
    },
    async updateMaintenanceSettings(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/me/maintenance-settings`, {
        method: "PUT",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });

      return updateMaintenanceSettingsResponseSchema.parse(
        await parseApiResponse(response, "Could not save maintenance settings.")
      );
    },
    async updateDefaultHouse(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/me/default-house`, {
        method: "PUT",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(input)
      });
      return updateDefaultHouseResponseSchema.parse(
        await parseApiResponse(response, "Could not save default house.")
      );
    },
    async listNotifications(input = {}) {
      const params = new URLSearchParams();
      if (input.limit) params.set("limit", String(input.limit));
      if (input.cursor) params.set("cursor", input.cursor);
      if (input.houseId) params.set("houseId", input.houseId);
      const response = await fetcher(`${normalizedBaseUrl}/v1/notifications${params.size ? `?${params}` : ""}`, { headers: authHeaders() });
      return notificationsResponseSchema.parse(await parseApiResponse(response, "Could not load notifications."));
    },
    async getNotificationUnreadCount(houseId) {
      const params = new URLSearchParams();
      if (houseId) params.set("houseId", houseId);
      const response = await fetcher(`${normalizedBaseUrl}/v1/notifications/unread-count${params.size ? `?${params}` : ""}`, { headers: authHeaders() });
      return notificationUnreadCountResponseSchema.parse(await parseApiResponse(response, "Could not load unread notifications."));
    },
    async markNotificationRead(notificationId, houseId) {
      const params = new URLSearchParams();
      if (houseId) params.set("houseId", houseId);
      const response = await fetcher(`${normalizedBaseUrl}/v1/notifications/${encodeURIComponent(notificationId)}/read${params.size ? `?${params}` : ""}`, { method: "POST", headers: authHeaders() });
      return notificationSchema.parse(await parseApiResponse(response, "Could not mark notification as read."));
    },
    async deleteNotification(notificationId, houseId) {
      const params = new URLSearchParams();
      if (houseId) params.set("houseId", houseId);
      const response = await fetcher(`${normalizedBaseUrl}/v1/notifications/${encodeURIComponent(notificationId)}${params.size ? `?${params}` : ""}`, { method: "DELETE", headers: authHeaders() });
      return await parseApiResponse(response, "Could not delete notification.") as { deleted: boolean };
    },
    async markAllNotificationsRead(houseId) {
      const params = new URLSearchParams();
      if (houseId) params.set("houseId", houseId);
      const response = await fetcher(`${normalizedBaseUrl}/v1/notifications/read-all${params.size ? `?${params}` : ""}`, { method: "POST", headers: authHeaders() });
      return await parseApiResponse(response, "Could not mark notifications as read.") as { updated: number };
    },
    async getNotificationPreferences() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/notification-preferences`, { headers: authHeaders() });
      return notificationPreferencesResponseSchema.parse(await parseApiResponse(response, "Could not load notification preferences."));
    },
    async updateNotificationPreferences(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/notification-preferences`, { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return notificationPreferencesResponseSchema.parse(await parseApiResponse(response, "Could not save notification preferences."));
    },
    async registerNotificationDevice(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/notification-devices`, { method: "PUT", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return notificationDeviceSchema.parse(await parseApiResponse(response, "Could not register notification device."));
    },
    async disableNotificationDevice(deviceId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/notification-devices/${encodeURIComponent(deviceId)}`, { method: "DELETE", headers: authHeaders() });
      return await parseApiResponse(response, "Could not disable notification device.") as { disabled: boolean };
    },
    async getAppBootstrap() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/app-bootstrap`, {
        headers: authHeaders()
      });

      return appBootstrapResponseSchema.parse(
        await parseApiResponse(response, "Could not load app state.")
      );
    },
    async searchAddresses(query) {
      const searchParams = new URLSearchParams({ q: query });
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/addresses/search?${searchParams.toString()}`
      );

      return addressSearchResponseSchema.parse(
        await parseApiResponse(response, "Could not search addresses.")
      );
    },
    async createHouseDraft(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/house-drafts`, {
        method: "POST",
        headers: authHeaders({
          "content-type": "application/json"
        }),
        body: JSON.stringify(input)
      });

      return houseDraftResponseSchema.parse(
        await parseApiResponse(response, "Could not create house draft.")
      );
    },
    async getHouseDraftOverviewPreview(houseDraftId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/house-drafts/${houseDraftId}/overview-preview`,
        { headers: authHeaders() }
      );

      return houseDraftOverviewPreviewResponseSchema.parse(
        await parseApiResponse(response, "Could not load house overview.")
      );
    },
    async enrichHouseDraft(input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/house-drafts/enrich`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return enrichHouseDraftResponseSchema.parse(
        await parseApiResponse(response, "Could not load house data.")
      );
    },
    async listHouses() {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses`, {
        headers: authHeaders()
      });

      return savedHousesResponseSchema.parse(
        await parseApiResponse(response, "Could not load saved houses.")
      );
    },
    async createSavedHouse(input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses`, {
        method: "POST",
        headers: authHeaders({
          "content-type": "application/json"
        }),
        body: JSON.stringify(input)
      });

      return savedHouseResponseSchema.parse(
        await parseApiResponse(response, "Could not save house.")
      );
    },
    async getHouse(houseId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}`, {
        headers: authHeaders()
      });

      return savedHouseResponseSchema.parse(
        await parseApiResponse(response, "Could not load house.")
      );
    },
    async createHouseClaim(houseId, claimType = "resident") {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/claims`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ claimType }) });
      return parseApiResponse(response, "Could not create access claim.");
    },
    async approveHouseClaimByToken(token) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/house-claims/owner-approve`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ token }) });
      return parseApiResponse(response, "Could not approve access claim.");
    },
    async resolveHouseClaimAsOwner(claimId, decision) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/house-claims/${encodeURIComponent(claimId)}/${decision}`, { method: "POST", headers: authHeaders() });
      return parseApiResponse(response, "Could not resolve access claim.");
    },
    async listHouseMembers(houseId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/members`, { headers: authHeaders() });
      const payload = await parseApiResponse(response, "Could not load house members.") as { members?: unknown; invitations?: unknown; canManage?: boolean };
      return { canManage: payload.canManage === true, members: Array.isArray(payload.members) ? payload.members.map((member) => houseMembershipSchema.parse(member)) : [], invitations: Array.isArray(payload.invitations) ? payload.invitations.map((invitation) => houseInvitationSchema.parse(invitation)) : [] };
    },
    async revokeHouseMembership(houseId, membershipId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${encodeURIComponent(houseId)}/members/${encodeURIComponent(membershipId)}`, { method: "DELETE", headers: authHeaders() });
      return parseApiResponse(response, "Could not remove house member.");
    },
    async inviteHouseMember(houseId, input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/members`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) });
      return parseApiResponse(response, "Could not create invitation.");
    },
    async revokeHouseInvitation(houseId, invitationId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${encodeURIComponent(houseId)}/invitations/${encodeURIComponent(invitationId)}`, { method: "DELETE", headers: authHeaders() });
      return parseApiResponse(response, "Could not revoke invitation.");
    },
    async acceptHouseInvitation(token) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/house-invitations/accept`, { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ token }) });
      return parseApiResponse(response, "Could not accept invitation.") as Promise<{ houseId: HouseId }>;
    },
    async acceptHouseInvitationById(invitationId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/house-invitations/${encodeURIComponent(invitationId)}/accept`, { method: "POST", headers: authHeaders() });
      return parseApiResponse(response, "Could not accept invitation.") as Promise<{ houseId: HouseId }>;
    },
    async getHousePublicData(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/public-data`,
        { headers: authHeaders() }
      );

      return housePublicDataWithProfileResponseV1Schema.parse(
        await parseApiResponse(response, "Could not load public house data.")
      );
    },
    async refreshHousePublicData(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/public-data/refresh`,
        {
          method: "POST",
          headers: authHeaders()
        }
      );

      return housePublicDataWithProfileResponseV1Schema.parse(
        await parseApiResponse(response, "Could not refresh public house data.")
      );
    },
    async listMaintenanceTasks(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks`,
        { headers: authHeaders() }
      );

      return maintenanceTasksResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance tasks.")
      );
    },
    async createMaintenanceTask(houseId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not create maintenance task.")
      );
    },
    async getMaintenanceTask(houseId, taskId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}`,
        { headers: authHeaders() }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance task.")
      );
    },
    async updateMaintenanceTask(houseId, taskId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}`,
        {
          method: "PATCH",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not update maintenance task.")
      );
    },
    async moveMaintenanceTask(houseId, taskId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}/move`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not move maintenance task.")
      );
    },
    async completeMaintenanceTask(houseId, taskId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}/complete`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not complete maintenance task.")
      );
    },
    async deleteMaintenanceTask(houseId, taskId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}`,
        {
          method: "DELETE",
          headers: authHeaders()
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not delete maintenance task.")
      );
    },
    async updateMaintenanceTaskStatus(houseId, taskId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-tasks/${taskId}/status`,
        {
          method: "PATCH",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not update maintenance task.")
      );
    },
    async listMaintenanceHistory(houseId, query) {
      const searchParams = new URLSearchParams();

      if (query?.year) {
        searchParams.set("year", `${query.year}`);
      }

      const queryString = searchParams.toString();
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-history${queryString ? `?${queryString}` : ""}`,
        { headers: authHeaders() }
      );

      return maintenanceHistoryResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance history.")
      );
    },
    async getMaintenanceHistoryEntry(houseId, completionId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-history/${completionId}`,
        { headers: authHeaders() }
      );

      return maintenanceHistoryDetailResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance history detail.")
      );
    },
    async reverseMaintenanceCompletion(
      houseId,
      completionId,
      input: ReverseMaintenanceCompletionRequest
    ): Promise<ReverseMaintenanceCompletionResponse> {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-history/${completionId}/reverse`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return reverseMaintenanceCompletionResponseSchema.parse(
        await parseApiResponse(response, "Could not restore maintenance completion.")
      );
    },
    async listHouseDocuments(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/documents`,
        { headers: authHeaders() }
      );

      return houseDocumentsResponseSchema.parse(
        await parseApiResponse(response, "Could not load house documents.")
      );
    },
    async uploadHouseDocument(houseId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/documents`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return houseDocumentResponseSchema.parse(
        await parseApiResponse(response, "Could not upload house document.")
      );
    },
    async deleteHouseDocument(houseId, documentId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/documents/${documentId}`,
        {
          method: "DELETE",
          headers: authHeaders()
        }
      );

      return houseDocumentResponseSchema.parse(
        await parseApiResponse(response, "Could not delete house document.")
      );
    },
    async updateHouseDocument(houseId, documentId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/documents/${documentId}`,
        { method: "PATCH", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) }
      );
      return houseDocumentResponseSchema.parse(
        await parseApiResponse(response, "Could not update house document.")
      );
    },
    async listMaintenanceRecommendations(houseId, status = "pending") {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-recommendations?status=${status}`,
        { headers: authHeaders() }
      );

      return maintenanceRecommendationsResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance recommendations.")
      );
    },
    async listMaintenanceCatalog(houseId, scope = "all") {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-catalog?scope=${scope}`,
        { headers: authHeaders() }
      );
      return maintenanceCatalogResponseSchema.parse(
        await parseApiResponse(response, "Could not load maintenance catalog.")
      );
    },
    async getHouseFacts(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/house-facts`,
        { headers: authHeaders() }
      );
      return houseFactsResponseSchema.parse(
        await parseApiResponse(response, "Could not load house facts.")
      );
    },
    async upsertHouseFact(houseId, factKey, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/house-facts/facts/${encodeURIComponent(factKey)}`,
        { method: "PUT", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) }
      );
      return houseFactsResponseSchema.parse(
        await parseApiResponse(response, "Could not save house fact.")
      );
    },
    async upsertHouseComponent(houseId, componentKey, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/house-facts/components/${encodeURIComponent(componentKey)}`,
        { method: "PUT", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(input) }
      );
      return houseFactsResponseSchema.parse(
        await parseApiResponse(response, "Could not save house component.")
      );
    },
    async acceptMaintenanceRecommendation(houseId, recommendationId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-recommendations/${recommendationId}/accept`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return maintenanceTaskResponseSchema.parse(
        await parseApiResponse(response, "Could not accept maintenance recommendation.")
      );
    },
    async dismissMaintenanceRecommendation(houseId, recommendationId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-recommendations/${recommendationId}/dismiss`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input ?? {})
        }
      );

      return parseApiResponse(response, "Could not dismiss maintenance recommendation.");
    },
    async restoreMaintenanceRecommendation(houseId, recommendationId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/maintenance-recommendations/${recommendationId}/restore`,
        { method: "POST", headers: authHeaders() }
      );

      return dismissMaintenanceRecommendationResponseSchema.parse(
        await parseApiResponse(response, "Could not restore maintenance recommendation.")
      );
    },
    async listHouseImprovements(houseId) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/improvements`,
        { headers: authHeaders() }
      );

      return houseImprovementsResponseSchema.parse(
        await parseApiResponse(response, "Could not load house improvements.")
      );
    },
    async createHouseImprovement(houseId, input) {
      const response = await fetcher(
        `${normalizedBaseUrl}/v1/houses/${houseId}/improvements`,
        {
          method: "POST",
          headers: authHeaders({
            "content-type": "application/json"
          }),
          body: JSON.stringify(input)
        }
      );

      return houseImprovementResponseSchema.parse(
        await parseApiResponse(response, "Could not create house improvement.")
      );
    },
    async getHouseImprovement(houseId, improvementId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/improvements/${improvementId}`, { headers: authHeaders() });
      return houseImprovementResponseSchema.parse(await parseApiResponse(response, "Could not load improvement."));
    },
    async updateHouseImprovement(houseId, improvementId, input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/improvements/${improvementId}`, { method: "PATCH", headers: authHeaders({"content-type":"application/json"}), body: JSON.stringify(input) });
      return houseImprovementResponseSchema.parse(await parseApiResponse(response, "Could not update improvement."));
    },
    async deleteHouseImprovement(houseId, improvementId) { const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/improvements/${improvementId}`, {method:"DELETE",headers:authHeaders()}); return parseApiResponse(response,"Could not delete improvement."); },
    async attachHouseImprovementDocument(houseId, improvementId, input) { const response=await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/improvements/${improvementId}/documents`,{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify(input)});return houseImprovementResponseSchema.parse(await parseApiResponse(response,"Could not link improvement document.")); },
    async detachHouseImprovementDocument(houseId, improvementId, documentId) { const response=await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/improvements/${improvementId}/documents/${documentId}`,{method:"DELETE",headers:authHeaders()});return parseApiResponse(response,"Could not unlink improvement document."); },
    async getHousePhoto(houseId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/photo`, {
        headers: authHeaders()
      });

      return housePhotoResponseSchema.parse(
        await parseApiResponse(response, "Could not load house photo.")
      );
    },
    async setHousePhoto(houseId, input) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/photo`, {
        method: "PUT",
        headers: authHeaders({
          "content-type": "application/json"
        }),
        body: JSON.stringify(input)
      });

      return housePhotoResponseSchema.parse(
        await parseApiResponse(response, "Could not upload house photo.")
      );
    },
    async removeHousePhoto(houseId) {
      const response = await fetcher(`${normalizedBaseUrl}/v1/houses/${houseId}/photo`, {
        method: "DELETE",
        headers: authHeaders()
      });

      return housePhotoResponseSchema.parse(
        await parseApiResponse(response, "Could not remove house photo.")
      );
    }
  };
}
