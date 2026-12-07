import { StatusBar } from "expo-status-bar";

import { createThemedStyles } from "./useTheme";
import { InlineMessage } from "./components/InlineMessage";
import { confirmDiscardChanges } from "./components/DiscardChanges";
import {
  createContext,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  ActivityIndicator,
  Alert,
  findNodeHandle,
  Image,
  type ImageURISource,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  StatusBar as NativeStatusBar,
  Text,
  TextInput as NativeTextInput,
  type TextInputProps,
  useWindowDimensions,
  View
} from "react-native";

import DateTimePicker, {
  type DateTimePickerEvent
} from "@react-native-community/datetimepicker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { WebView } from "react-native-webview";
import { createMatrivaApiClient, MatrivaApiError } from "@matriva/api-client";
import {
  type AddressSuggestion,
  type AppBootstrapResponse,
  type CreateHouseImprovementRequest,
  type UpdateHouseImprovementRequest,
  type AttachHouseImprovementDocumentRequest,
  type CreateMaintenanceTaskRequest,
  type CurrentUser,
  type HouseId,
  type HouseMembership,
  type HouseInvitation,
  type HouseDocument,
  type HouseDocumentCategory,
  type HouseDocumentType,
  type UploadHouseDocumentRequest,
  type HouseImprovement,
  type HouseImprovementDetail,
  type HouseImprovementCategory,
  type HouseMedia,
  type HousePublicDataProfileFact,
  type HousePublicDataProfileV1,
  type HousePublicDataWithProfileResponseV1,
  type HousePublicDataSummary,
  type HousePublicDataSummaryField,
  type HousePublicDataSummaryValue,
  type MaintenanceHistoryEntry,
  type MaintenanceHistoryDetail,
  type MaintenanceRecommendation,
  type MaintenanceCatalogItem,
  type HouseFactsResponse,
  type MaintenanceTask,
  formatDkkPrice,
  maintenanceTaskMatchesSeason,
  maintenanceTaskSeason,
  parseDanishPriceInput,
  type SavedHouse,
  type SelectedAddressInput,
  type SessionTokens,
  type TaskId,
  type UserProfile,
  type GuideResponse
  ,type Notification as MatrivaNotification
  ,type NotificationPreferencesResponse
  ,type NotificationCategory
} from "@matriva/shared";
import { LEGACY_COMPOSITE_COMPONENT_KEY, guideSectionImages, guideSectionLabel, guideSectionTitle, houseDocumentCategoryForType, presentGuideSection } from "@matriva/shared";

import { matrivaApiConfig } from "./config/api";
import { formatAppVersionLabel } from "./config/appIdentity";
import { clearStoredSession, readStoredSession, writeStoredSession } from "./auth/sessionStorage";
import { getNotificationDeviceId, getOrCreateNotificationDeviceId } from "./storage/notificationDeviceStorage";
import { NotificationSwipeableRow } from "./components/NotificationSwipeableRow";
import { SwipeActionRow } from "./components/SwipeActionRow";
import { GuideIllustration } from "./components/GuideIllustration";
import { AppleSubscriptionScreen } from "./screens/AppleSubscriptionScreen";
import {
  markMaintenanceSwipeHintSeen,
  readMaintenanceSwipeHintSeen,
  markNotificationSwipeHintSeen,
  readNotificationSwipeHintSeen
} from "./storage/uiPreferencesStorage";

type TabKey = "dashboard" | "house" | "maintenance" | "documents" | "more";
type LoadingAction = "app" | "auth" | "profile" | "address" | "house" | "task" | "publicData" | "improvement" | "improvementProject" | "improvementItem" | "improvementExpense" | "improvementDocument" | "photo" | "recommendation" | "logout";
type MaintenanceFilter = "current" | "spring" | "summer" | "autumn" | "winter" | "all";
type MaintenanceView = "main" | "history" | "historyDetail" | "taskDetail" | "catalog" | "recommendationDetail";
type AuthStatus = "restoring" | "anonymous" | "authenticated";
type AppCompatibilityState = "unknown" | "supported" | "upgrade_required";
type MoreView = "menu" | "profile" | "settings" | "sharing" | "subscription" | "guides" | "about";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});
type HouseView = "overview" | "details" | "improvements" | "improvementDetail" | "addImprovement";
type GuideReturnLocation = "maintenance" | "more";
type UnauthenticatedStep = "welcome" | "create" | "login";
type HouseOnboardingStep = "search" | "confirm" | "progress" | "publicDataIssue";
type PublicDataRefreshMessage = {
  tone: "success" | "warning";
  text: string;
};

type Tab = {
  key: TabKey;
  label: string;
  icon: "view-dashboard-outline" | "calendar-check-outline" | "folder-outline" | "dots-horizontal";
};

function splitDisplayName(value: string | null | undefined) {
  const parts = (value ?? "").trim().split(/\s+/).filter(Boolean);
  const splitAt = parts.length > 2 && parts.length % 2 === 0 ? parts.length / 2 : 1;
  return {
    firstName: parts.slice(0, splitAt).join(" "),
    lastName: parts.slice(splitAt).join(" ")
  };
}

const journalSerif = Platform.OS === "ios" ? "Georgia" : "serif";

const tabs: Tab[] = [
  { key: "dashboard", icon: "view-dashboard-outline", label: "Overblik" },
  { key: "house", icon: "view-dashboard-outline", label: "Mit hus" },
  { key: "maintenance", icon: "calendar-check-outline", label: "Vedligehold" },
  { key: "documents", icon: "folder-outline", label: "Dokumenter" },
  { key: "more", icon: "dots-horizontal", label: "Mere" }
];

const houseHeroPlaceholder = require("../assets/onboarding/house-hero-placeholder.png");
const welcomeHeroImage = require("../assets/onboarding/welcome-hero.png");
const welcomeBottomFadeImage = require("../assets/onboarding/welcome-bottom-fade.png");
const matrivaSymbol = require("../assets/onboarding/matriva-symbol.png");
const numericKeyboardAccessoryId = "matriva-numeric-keyboard";
const keyboardInputVisibilityOffset = 96;
type NavigationGuard = { dirty: boolean; busy: boolean };
const NavigationGuardContext = createContext<RefObject<NavigationGuard> | null>(null);

function useNavigationGuard(dirty: boolean, busy: boolean) {
  const guard = useContext(NavigationGuardContext);
  useEffect(() => {
    if (!guard) return;
    const state = { dirty, busy };
    guard.current = state;
    return () => { if (guard.current === state) guard.current = { dirty: false, busy: false }; };
  }, [guard, dirty, busy]);
}

const KeyboardAwareScrollContext = createContext<RefObject<ScrollView | null> | null>(null);

function TextInput(props: TextInputProps) {
  const scrollRef = useContext(KeyboardAwareScrollContext);
  const inputRef = useRef<NativeTextInput | null>(null);

  const scrollFocusedInputIntoView = () => {
    if (Platform.OS !== "ios" || !scrollRef?.current || !inputRef.current) {
      return;
    }

    const inputHandle = findNodeHandle(inputRef.current);
    if (inputHandle === null) {
      return;
    }

    scrollRef.current
      .getScrollResponder()
      .scrollResponderScrollNativeHandleToKeyboard(
        inputHandle,
        keyboardInputVisibilityOffset,
        true
      );
  };

  return (
    <NativeTextInput
      {...props}
      onContentSizeChange={(event) => {
        props.onContentSizeChange?.(event);
        if (props.multiline) {
          requestAnimationFrame(scrollFocusedInputIntoView);
        }
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        requestAnimationFrame(scrollFocusedInputIntoView);
      }}
      ref={inputRef}
    />
  );
}

function selectedAddressInput(
  suggestion: AddressSuggestion
): SelectedAddressInput {
  return {
    source: suggestion.source,
    sourceAddressId: suggestion.sourceAddressId,
    sourceAccessAddressId: suggestion.sourceAccessAddressId,
    label: suggestion.label
  };
}

function userFacingError(error: unknown): string {
  if (error instanceof MatrivaApiError) {
    if (error.code === "app_update_required") {
      return "Denne version af Matriva er ikke længere understøttet. Opdatér appen for at fortsætte.";
    }

    if (error.code === "entitlement_feature_not_included") {
      return "Denne funktion er ikke inkluderet i din aktuelle adgang.";
    }
    if (error.code === "entitlement_unavailable") {
      return "Din adgang kunne ikke bekræftes lige nu. Prøv igen om lidt.";
    }
    if (error.code?.includes("limit_reached")) {
      return `${error.message} Du kan stadig se dine eksisterende data.`;
    }
  }

  if (!(error instanceof Error)) {
    return "Matriva kunne ikke gennemføre handlingen. Prøv igen om lidt.";
  }

  const message = error.message.toLowerCase();

  if (/timed? out|timeout/.test(message)) {
    return "Matriva svarede ikke i tide. Tjek forbindelsen, og prøv igen.";
  }

  if (
    message.includes("network") ||
    message.includes("failed to fetch") ||
    message.includes("load failed")
  ) {
    return "Matriva kunne ikke få forbindelse. Tjek at forbindelsen er aktiv, og prøv igen.";
  }

  return error.message;
}

function publicDataIsUsableAfterOnboarding(
  publicData: HousePublicDataWithProfileResponseV1
) {
  return (
    publicData.status === "success" ||
    publicData.status === "partial" ||
    publicData.status === "ambiguous"
  );
}

function publicDataIssueMessage(
  status: HousePublicDataWithProfileResponseV1["status"]
) {
  if (status === "not_found") {
    return "Boligen er gemt, men BBR fandt ikke oplysninger for adressen.";
  }

  if (status === "temporarily_unavailable") {
    return "Boligen er gemt, men vi kunne ikke hente BBR-oplysningerne lige nu.";
  }

  return "Boligen er gemt, men BBR-oplysningerne kunne ikke hentes lige nu.";
}

function formatHouseAddressLabel(address: string) {
  const normalized = address.replace(/,\s*/g, " ").trim();
  const match = normalized.match(/^(.+?\s+\d+[A-Za-z]?)\s+(\d{4}\s+.+)$/);
  return match ? `${match[1]}\n${match[2]}` : address.replace(/,\s*/, "\n");
}

function priceInputErrorMessage(code: "negative" | "invalid" | "too_many_decimals" | "too_large") {
  if (code === "negative") {
    return "Prisen må ikke være negativ.";
  }

  if (code === "too_many_decimals") {
    return "Prisen må højst have to decimaler.";
  }

  if (code === "too_large") {
    return "Prisen er for høj.";
  }

  return "Indtast en gyldig pris.";
}

function editablePriceValue(amountMinor: number | null) {
  return amountMinor !== null ? formatDkkPrice(amountMinor).replace(/\s?kr\.$/, "") : "";
}

function showDocumentSourcePicker(onPick: (source: "camera" | "library" | "file") => void, onCancel?: () => void) {
  Alert.alert("Tilføj dokument", "Vælg kilde", [
    { text: "Tag billede", onPress: () => onPick("camera") },
    { text: "Vælg fra billedbibliotek", onPress: () => onPick("library") },
    { text: "Vælg PDF", onPress: () => onPick("file") },
    { text: "Annuller", style: "cancel", onPress: onCancel }
  ]);
}

function formatStatus(status: MaintenanceTask["status"]) {
  const labels: Record<MaintenanceTask["status"], string> = {
    suggested: "Forslag",
    planned: "Planlagt",
    due: "Forfalder",
    overdue: "Overskredet",
    done: "Udført",
    dismissed: "Skjult",
    rescheduled: "Flyttet"
  };

  return labels[status];
}

function formatSource(task: MaintenanceTask, currentUserId: string | null) {
  if (task.source === "user_created") {
    if (task.createdByUserId === currentUserId) return "Oprettet af dig";
    if (task.createdByDisplayName) return `Oprettet af ${task.createdByDisplayName}`;
    return "Oprettet af en anden bruger";
  }

  return "Anbefalet";
}

function isActiveMaintenanceTask(task: MaintenanceTask) {
  return task.status !== "done" && task.status !== "dismissed";
}

function activeTaskForCatalogItem(
  tasks: MaintenanceTask[],
  item: MaintenanceCatalogItem
) {
  return tasks.find(
    (task) =>
      isActiveMaintenanceTask(task) &&
      task.originCatalogKey === item.catalogKey &&
      task.originCatalogVersion === item.catalogVersion
  ) ?? null;
}

function isTaskOverdueForDisplay(task: MaintenanceTask) {
  if (task.status === "overdue" || !!task.timing.daysOverdue) {
    return true;
  }

  return (
    isActiveMaintenanceTask(task) &&
    task.timing.type === "specific_deadline" &&
    !!task.timing.dueDate &&
    task.timing.dueDate < todayDateOnly()
  );
}

function maintenanceTaskDueDate(task: MaintenanceTask) {
  return task.timing.type === "specific_deadline" ? task.timing.dueDate ?? null : null;
}

function compareMaintenanceTasksByDueDate(a: MaintenanceTask, b: MaintenanceTask) {
  const aDueDate = maintenanceTaskDueDate(a);
  const bDueDate = maintenanceTaskDueDate(b);

  if (aDueDate && bDueDate && aDueDate !== bDueDate) {
    return aDueDate.localeCompare(bDueDate);
  }

  if (!aDueDate && bDueDate) {
    return -1;
  }

  if (aDueDate && !bDueDate) {
    return 1;
  }

  return a.title.localeCompare(b.title, "da");
}

function formatTiming(task: MaintenanceTask) {
  if (task.timing.type === "seasonal_window" && task.timing.season) {
    const seasonLabels: Record<NonNullable<MaintenanceTask["timing"]["season"]>, string> = {
      spring: "Forår",
      summer: "Sommer",
      autumn: "Efterår",
      winter: "Vinter",
      all_year: "Hele året"
    };

    return seasonLabels[task.timing.season];
  }

  if (task.timing.type !== "specific_deadline" || !task.timing.dueDate) {
    return "Ingen deadline";
  }

  const dueDate = formatDisplayDate(task.timing.dueDate);

  if (task.timing.daysOverdue) {
    return `Deadline ${dueDate} · overskredet med ${task.timing.daysOverdue} dage`;
  }

  if (task.timing.daysUntilDue === 0) {
    return `Deadline ${dueDate} · i dag`;
  }

  if (task.timing.daysUntilDue !== undefined) {
    return `Deadline ${dueDate} · om ${task.timing.daysUntilDue} dage`;
  }

  return `Deadline ${dueDate}`;
}

function visibleTaskDescription(task: MaintenanceTask) {
  if (!task.description) {
    return null;
  }

  const lowerDescription = task.description.toLowerCase();

  if (lowerDescription.includes("persisted smoke")) {
    return null;
  }

  return task.description;
}

function validDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const danishMonthNames = [
  "januar",
  "februar",
  "marts",
  "april",
  "maj",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "december"
];

function todayDateOnly() {
  return dateOnlyFromDate(new Date());
}

function dateOnlyFromDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function datePartsFromDateOnly(dateOnly: string) {
  const [yearPart = "0", monthPart = "1", dayPart = "1"] = dateOnly.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);

  return {
    day,
    monthIndex: month - 1,
    year
  };
}

function dateFromDateOnly(dateOnly: string) {
  const { day, monthIndex, year } = datePartsFromDateOnly(dateOnly);

  return new Date(year, monthIndex, day);
}

function formatDisplayDate(dateOnly: string) {
  if (!validDateOnly(dateOnly)) {
    return "";
  }

  const { day, monthIndex, year } = datePartsFromDateOnly(dateOnly);
  const displayDay = `${day}`.padStart(2, "0");
  const displayMonth = `${monthIndex + 1}`.padStart(2, "0");

  return `${displayDay}-${displayMonth}-${year}`;
}

function SectionHeader({
  title,
  eyebrow,
  subtitle
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
}) {
  const { styles } = useStyles();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[styles.sectionHeader, fontScale > 1.3 ? { width: "100%", flexGrow: 0, flexShrink: 0, flexBasis: "auto" } : null]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function Card({
  children,
  variant = "default"
}: {
  children: React.ReactNode;
  variant?: "default" | "soft" | "plain";
}) {
  const { styles } = useStyles();
  return (
    <View
      style={[
        styles.card,
        variant === "soft" ? styles.softCard : null,
        variant === "plain" ? styles.plainCard : null
      ]}
    >
      {children}
    </View>
  );
}

function PrimaryButton({
  label,
  loading,
  disabled,
  compact,
  onPress
}: {
  label: string;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const { theme, styles } = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      hitSlop={compact ? 4 : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        compact ? styles.compactFormButton : null,
        pressed && !disabled && !loading ? styles.primaryButtonPressed : null,
        disabled || loading ? styles.disabled : null
      ]}
    >
      {loading ? <ActivityIndicator color={theme.onPrimary} /> : null}
      <Text style={[styles.primaryButtonText, compact ? styles.compactFormButtonText : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

function SecondaryButton({
  label,
  disabled,
  compact,
  onPress
}: {
  label: string;
  disabled?: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const { styles } = useStyles();
  if (label === "Tilbage" || label === "‹ Tilbage") {
    return <View style={styles.backLine}><Pressable accessibilityRole="button" accessibilityLabel="Tilbage" disabled={disabled}
      onPress={onPress} style={styles.backAction}>
      <Text style={styles.backLabel}>‹  Tilbage</Text>
    </Pressable></View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={compact ? 4 : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryButton,
        compact ? styles.compactFormButton : null,
        pressed && !disabled ? styles.secondaryButtonPressed : null,
        disabled ? styles.disabled : null
      ]}
    >
      <Text style={[styles.secondaryButtonText, compact ? styles.compactFormButtonText : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

function NumericKeyboardAccessory() {
  const { theme, styles } = useStyles();
  if (Platform.OS !== "ios") {
    return null;
  }

  return (
    <InputAccessoryView
      backgroundColor={theme.surface}
      nativeID={numericKeyboardAccessoryId}
    >
      <View style={styles.numericKeyboardAccessory}>
        <Pressable
          accessibilityRole="button"
          onPress={() => Keyboard.dismiss()}
          style={styles.numericKeyboardDoneButton}
        >
          <Text style={styles.numericKeyboardDoneText}>Færdig</Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

function DeadlineDatePicker({
  visible,
  selectedDate,
  title,
  onClose,
  onClear,
  onSelect
}: {
  visible: boolean;
  selectedDate: string;
  title?: string;
  onClose: () => void;
  onClear: () => void;
  onSelect: (dateOnly: string) => void;
}) {
  const { styles, isDark } = useStyles();
  const [draftDate, setDraftDate] = useState(selectedDate || todayDateOnly());

  useEffect(() => {
    if (visible) {
      setDraftDate(selectedDate || todayDateOnly());
    }
  }, [selectedDate, visible]);

  if (!visible) {
    return null;
  }

  const pickerValue = dateFromDateOnly(draftDate);
  const isIos = Platform.OS === "ios";

  function handleDateChange(event: DateTimePickerEvent, date?: Date) {
    if (event.type === "dismissed") {
      onClose();
      return;
    }

    if (date) {
      const nextDate = dateOnlyFromDate(date);
      setDraftDate(nextDate);

      if (!isIos) {
        onSelect(nextDate);
      }
    }

    if (!isIos) {
      onClose();
    }
  }

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.datePickerBackdrop}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.datePickerDismissArea}
        />
        <View style={styles.nativeDatePickerPanel}>
          <View style={styles.datePickerHeader}>
            <View>
              <Text accessibilityRole="header" style={styles.cardTitle}>{title ?? "Vælg deadline"}</Text>
              <Text style={styles.compactBodyText}>
                {selectedDate ? formatDisplayDate(selectedDate) : "Ingen dato valgt"}
              </Text>
            </View>
            {isIos ? <SecondaryButton label="Luk" onPress={onClose} /> : null}
          </View>

          <DateTimePicker
            display={isIos ? "inline" : "default"}
            locale="da-DK"
            mode="date"
            onChange={handleDateChange}
            themeVariant={isIos ? (isDark ? "dark" : "light") : undefined!}
            value={pickerValue}
          />

          {isIos ? (
            <View style={styles.datePickerFooter}>
              <SecondaryButton label="Fjern dato" disabled={!selectedDate} onPress={onClear} />
              <PrimaryButton label="Vælg dato" onPress={() => { onSelect(draftDate); onClose(); }} />
            </View>
          ) : (
            <View style={styles.datePickerFooter}>
              <SecondaryButton label="Fjern dato" disabled={!selectedDate} onPress={onClear} />
              <SecondaryButton label="Luk" onPress={onClose} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

function CompletionNoteModal({
  visible,
  note,
  doNotAskAgain,
  taskTitle,
  isSaving,
  error,
  onNoteChange,
  onDoNotAskAgainChange,
  onCancel,
  onSave
}: {
  visible: boolean;
  note: string;
  taskTitle?: string | undefined;
  doNotAskAgain: boolean;
  isSaving: boolean;
  error: string | null;
  onNoteChange: (value: string) => void;
  onDoNotAskAgainChange: (value: boolean) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { theme, styles } = useStyles();
  const noteScrollRef = useRef<ScrollView | null>(null);
  const requestClose = () => {
    if (!isSaving) confirmDiscardChanges(Boolean(note.trim() || doNotAskAgain), onCancel);
  };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={requestClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.datePickerBackdrop}>
        <Pressable accessible={false} onPress={requestClose} style={styles.datePickerDismissArea} />
        <KeyboardAwareScrollContext.Provider value={noteScrollRef}>
        <ScrollView ref={noteScrollRef} accessibilityViewIsModal onAccessibilityEscape={requestClose} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS === "ios"} style={[styles.nativeDatePickerPanel, { maxHeight: "90%", flexGrow: 0 }]} contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Markér opgaven som udført</Text>
          {taskTitle ? <Text style={styles.sectionEyebrow}>{taskTitle}</Text> : null}
          <Text style={styles.compactBodyText}>Vil du tilføje en note om arbejdet?</Text>
          <TextInput
            editable={!isSaving}
            accessibilityLabel="Note om arbejdet"
            multiline
            maxLength={1200}
            onChangeText={onNoteChange}
            placeholder="Fx hvad der blev gjort, observationer eller materialer"
            placeholderTextColor={theme.muted}
            style={[styles.input, styles.textArea]}
            value={note}
          />
          <View style={styles.settingsRow}>
            <View style={styles.settingsTextGroup}>
              <Text style={styles.menuText}>Vis ikke dette spørgsmål fremover</Text>
            </View>
            <Switch
              disabled={isSaving}
              accessibilityLabel="Vis ikke spørgsmål om note fremover"
              onValueChange={onDoNotAskAgainChange}
              trackColor={{ false: theme.border, true: theme.primarySoft }}
              thumbColor={doNotAskAgain ? theme.primary : theme.muted}
              value={doNotAskAgain}
            />
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.buttonRow}>
            <SecondaryButton disabled={isSaving} label="Annuller" onPress={requestClose} />
            <PrimaryButton loading={isSaving} label="Gem som udført" onPress={onSave} />
          </View>
        </ScrollView>
        </KeyboardAwareScrollContext.Provider>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ReverseMaintenanceModal({
  visible,
  recurring,
  note,
  noteHandling,
  isSaving,
  error,
  onNoteHandlingChange,
  onCancel,
  onSave
}: {
  visible: boolean;
  recurring: boolean;
  note: string | null;
  noteHandling: "keep_as_draft" | "discard";
  isSaving: boolean;
  error: string | null;
  onNoteHandlingChange: (value: "keep_as_draft" | "discard") => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { styles } = useStyles();
  const hasNote = Boolean(note?.trim());

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onCancel}>
      <View style={styles.datePickerBackdrop}>
        <Pressable onPress={onCancel} style={styles.datePickerDismissArea} />
        <View style={styles.reverseModalPanel}>
          <View style={styles.reverseModalHeader}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Læg opgaven tilbage?</Text>
            <Text style={styles.compactBodyText}>
            {recurring
              ? "Opgaven bliver aktiv igen. Den næste automatisk oprettede opgave fjernes samtidig, hvis den stadig er urørt."
              : "Opgaven bliver aktiv igen."}
            </Text>
          </View>
          {hasNote ? (
            <View style={styles.reverseNoteCard}>
              <Text style={styles.sectionEyebrow}>Note fra udførelsen</Text>
              <Text numberOfLines={4} style={styles.reverseNoteText}>{note}</Text>
              {([[
                "keep_as_draft",
                "Behold som kladde",
                "Noten kan bruges, når opgaven fuldføres igen."
              ], ["discard", "Fjern note", "Noten gemmes stadig i audit-historikken."]] as const).map(([value, label, detail]) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: noteHandling === value }}
                  key={value}
                  onPress={() => onNoteHandlingChange(value)}
                  style={({ pressed }) => [
                    styles.reverseNoteOption,
                    noteHandling === value ? styles.reverseNoteOptionSelected : null,
                    pressed ? styles.reverseNoteOptionPressed : null
                  ]}
                >
                  <View style={styles.reverseNoteOptionCopy}>
                    <Text style={styles.reverseNoteOptionTitle}>{label}</Text>
                    <Text style={styles.reverseNoteOptionDetail}>{detail}</Text>
                  </View>
                  <View style={[styles.reverseRadio, noteHandling === value ? styles.reverseRadioSelected : null]}>
                    {noteHandling === value ? <Text style={styles.reverseRadioCheck}>✓</Text> : null}
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.buttonRow}>
            <SecondaryButton disabled={isSaving} label="Annuller" onPress={onCancel} />
            <PrimaryButton loading={isSaving} label="Læg tilbage" onPress={onSave} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Pill({ children, tone = "default" }: { children: string; tone?: "default" | "warning" }) {
  const { styles } = useStyles();
  return (
    <View style={[styles.pill, tone === "warning" ? styles.warningPill : null]}>
      <Text style={[styles.pillText, tone === "warning" ? styles.warningPillText : null]}>
        {children}
      </Text>
    </View>
  );
}

function EmptyState({
  title,
  body,
  compact = false
}: {
  title: string;
  body: string;
  compact?: boolean;
}) {
  const { styles } = useStyles();
  return (
    <Card variant="soft">
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={compact ? styles.compactBodyText : styles.bodyText}>{body}</Text>
    </Card>
  );
}

function HousePortrait({ address, detail, photo }: {
  address: string;
  detail: string;
  photo: ImageURISource | undefined;
}) {
  const { styles } = useStyles();
  return <View style={[styles.housePortrait, photo ? styles.housePortraitWithPhoto : null]}>
    {photo ? <Image accessible={false} accessibilityIgnoresInvertColors resizeMode="cover" source={photo} style={styles.photoLayer} /> : null}
    <View style={[styles.portraitCaption, photo ? styles.portraitPhotoCaption : null]}>
      <Text style={styles.portraitLabel}>MIT HUS</Text>
      <Text accessibilityRole="header" style={styles.portraitTitle}>{formatHouseAddressLabel(address)}</Text>
      <Text style={styles.portraitDetail}>{detail}</Text>
    </View>
  </View>;
}

function JournalDate({ value }: { value: string | null | undefined }) {
  const { styles } = useStyles();
  if (!value || !validDateOnly(value)) return null;
  const { day, monthIndex } = datePartsFromDateOnly(value);
  return <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.dateMargin}>
    <Text style={styles.dateDay}>{day.toString().padStart(2, "0")}</Text>
    <Text style={styles.dateMonth}>{danishMonthNames[monthIndex]?.slice(0, 3).toUpperCase()}</Text>
  </View>;
}

function PublicDataSummaryPanel({
  summary,
  profile,
  isRefreshing,
  refreshMessage,
  onRefresh
}: {
  summary: HousePublicDataSummary | null;
  profile: HousePublicDataProfileV1 | null;
  isRefreshing: boolean;
  refreshMessage: PublicDataRefreshMessage | null;
  onRefresh: () => void;
}) {
  const { styles } = useStyles();
  const refreshButtonLabel = isRefreshing ? "Opdaterer..." : "Opdater BBR";
  const refreshMessageStyle =
    refreshMessage?.tone === "success" ? styles.successText : styles.refreshWarningText;

  if (!summary || summary.status === "not_started" || summary.status === "loading") {
    return (
      <Card>
        <Text accessibilityRole="header" style={styles.cardTitle}>BBR-oplysninger</Text>
        <Text style={styles.bodyText}>
          Matriva henter offentlige oplysninger automatisk efter huset er gemt.
        </Text>
        <Text style={styles.metaText}>Registreret i BBR</Text>
        <View style={styles.summaryActions}>
          <SecondaryButton
            label={refreshButtonLabel}
            disabled={isRefreshing}
            onPress={onRefresh}
          />
        </View>
        {refreshMessage ? (
          <Text style={[styles.refreshMessageText, refreshMessageStyle]}>
            {refreshMessage.text}
          </Text>
        ) : null}
      </Card>
    );
  }

  if (
    summary.status === "not_found" ||
    summary.status === "temporarily_unavailable" ||
    summary.status === "failed"
  ) {
    return (
      <Card>
        <Text accessibilityRole="header" style={styles.cardTitle}>BBR-oplysninger</Text>
        <Text style={styles.bodyText}>
          Matriva kunne ikke hente offentlige oplysninger lige nu. Dit gemte hus er
          stadig oprettet.
        </Text>
        <Text style={styles.metaText}>Registreret i BBR</Text>
        <View style={styles.summaryActions}>
          <SecondaryButton
            label={refreshButtonLabel}
            disabled={isRefreshing}
            onPress={onRefresh}
          />
        </View>
        {refreshMessage ? (
          <Text style={[styles.refreshMessageText, refreshMessageStyle]}>
            {refreshMessage.text}
          </Text>
        ) : null}
      </Card>
    );
  }

  if (profile) {
    return (
      <Card>
        <View style={styles.cardHeaderRow}>
          <View style={styles.taskTitleGroup}>
            <Text accessibilityRole="header" style={styles.cardTitle}>{profile.title}</Text>
            {profile.subtitle ? (
              <Text style={styles.metaText}>{profile.subtitle}</Text>
            ) : null}
            <Text style={styles.metaText}>
              {profile.sourceLabel}
              {profile.fetchedAt ? ` · ${new Date(profile.fetchedAt).toLocaleDateString("da-DK")}` : ""}
            </Text>
          </View>
          {profile.status === "partial" || profile.status === "ambiguous" ? (
            <Pill tone="warning">
              {profile.status === "ambiguous" ? "Kræver afklaring" : "Delvist opslag"}
            </Pill>
          ) : null}
        </View>

        <ProfileFactGrid facts={profile.topFacts} />

        <View style={styles.summaryActions}>
          <SecondaryButton
            label={refreshButtonLabel}
            disabled={isRefreshing}
            onPress={onRefresh}
          />
        </View>
        {refreshMessage ? (
          <Text style={[styles.refreshMessageText, refreshMessageStyle]}>
            {refreshMessage.text}
          </Text>
        ) : null}

        {profile.sections.map((section, index) => (
          <ProfileSection
            key={section.key}
            section={section}
            defaultExpanded={index < 2}
          />
        ))}
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.cardHeaderRow}>
        <View style={styles.taskTitleGroup}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Husprofil</Text>
          <Text style={styles.metaText}>{summary.sourceLabel}</Text>
        </View>
        {summary.status === "partial" || summary.status === "ambiguous" ? (
          <Pill tone="warning">
            {summary.status === "ambiguous" ? "Kræver afklaring" : "Delvist opslag"}
          </Pill>
        ) : null}
      </View>

      {summary.primary.title ? (
        <Text style={styles.publicDataTitle}>{summary.primary.title}</Text>
      ) : null}

      {summary.primary.values.length > 0 ? (
        <View style={styles.infoList}>
          {summary.primary.values.map((item) => (
            <InfoRow
              key={item.key}
              label={publicDataFieldLabels[item.key]}
              value={formatPublicDataValue(item)}
            />
          ))}
        </View>
      ) : null}

      {summary.existingOtherBuildingCount > 0 ? (
        <View style={styles.detailGroup}>
          <Text style={styles.detailTitle}>
            Øvrige bygninger registreret i BBR
          </Text>
          {summary.otherBuildings.map((building) => (
            <View key={building.bbrBuildingId} style={styles.publicBuildingRow}>
              <Text style={styles.taskRowTitle}>{building.title}</Text>
              {building.values.map((item) => (
                <Text key={item.key} style={styles.metaText}>
                  {publicDataFieldLabels[item.key]}: {formatPublicDataValue(item)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      ) : null}

      {summary.projectedBuildingCount > 0 ? (
        <Text style={styles.metaText}>
          Der findes også {summary.projectedBuildingCount} projekterede bygninger
          registreret i BBR.
        </Text>
      ) : null}

      {summary.missingDataNotice ? (
        <Text style={styles.metaText}>{summary.missingDataNotice}</Text>
      ) : null}

      <View style={styles.summaryActions}>
        <SecondaryButton
          label={refreshButtonLabel}
          disabled={isRefreshing}
          onPress={onRefresh}
        />
      </View>
      {refreshMessage ? (
        <Text style={[styles.refreshMessageText, refreshMessageStyle]}>
          {refreshMessage.text}
        </Text>
      ) : null}
    </Card>
  );
}

function MaintenanceSummary({
  activeTasks,
  overdueTasks,
  upcomingTasks,
  onCreateTask,
  onOpenTasks,
  onOpenTask,
  onOpenFindTasks
}: {
  activeTasks: MaintenanceTask[];
  overdueTasks: MaintenanceTask[];
  upcomingTasks: MaintenanceTask[];
  onCreateTask: () => void;
  onOpenTasks: () => void;
  onOpenTask: (task: MaintenanceTask) => void;
  onOpenFindTasks: () => void;
}) {
  const { styles } = useStyles();
  const dashboardTasks = [
    ...[...overdueTasks].sort(compareMaintenanceTasksByDueDate),
    ...[...upcomingTasks].sort(compareMaintenanceTasksByDueDate),
    ...[...activeTasks].filter(
      (task) => !overdueTasks.includes(task) && !upcomingTasks.includes(task)
    ).sort(compareMaintenanceTasksByDueDate)
  ].slice(0, 2);

  return (
    <Card>
      <View style={styles.summaryHeader}>
        <View style={styles.summaryTitleGroup}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Det næste i dit hus</Text>
          <Text style={styles.compactBodyText}>
            {activeTasks.length === 0
              ? "Ingen aktive opgaver lige nu."
              : overdueTasks.length > 0
                ? `${overdueTasks.length} kræver opmærksomhed.`
                : `${activeTasks.length} aktive opgaver.`
            }
          </Text>
        </View>
        <SecondaryButton label="Se opgaver" onPress={onOpenTasks} />
      </View>

      {dashboardTasks.length > 0 ? (
        <View style={styles.summaryTaskList}>
          {dashboardTasks.map((task) => {
            const taskIsOverdue = isTaskOverdueForDisplay(task);

            return (
              <Pressable
                accessibilityLabel={`Åbn opgave: ${task.title}`}
                accessibilityRole="button"
                key={task.id}
                onPress={() => onOpenTask(task)}
                style={({ pressed }) => [
                  styles.summaryTaskPreview,
                  pressed ? styles.summaryTaskPreviewPressed : null
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <JournalDate value={task.timing.dueDate} />
                  <View style={styles.taskTitleGroup}>
                    <Text accessibilityRole="header" style={styles.cardTitle}>{task.title}</Text>
                    <Text style={styles.taskTiming}>{formatTiming(task)}</Text>
                  </View>
                  <Pill tone={taskIsOverdue ? "warning" : "default"}>
                    {formatStatus(taskIsOverdue ? "overdue" : task.status)}
                  </Pill>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.summaryEmpty}>
          <Text style={styles.emptyTitle}>Ingen opgaver kræver opmærksomhed</Text>
          <Text style={styles.compactBodyText}>
            Du kan oprette en opgave, når noget skal planlægges.
          </Text>
        </View>
      )}

      <FindTasksLinkRow onPress={onOpenFindTasks} />
      <View style={styles.summaryActions}>
        <SecondaryButton compact label="Opret opgave" onPress={onCreateTask} />
      </View>
    </Card>
  );
}

function FindTasksLinkRow({ onPress }: { onPress: () => void }) {
  const { styles } = useStyles();
  return (
    <Pressable
      accessibilityLabel="Find opgaver"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, pressed ? styles.linkRowPressed : null]}
    >
      <View style={styles.taskRowBody}>
        <Text style={styles.linkRowText}>Find opgaver</Text>
        <Text style={styles.metaText}>Anbefalinger til dit hus og hele kataloget</Text>
      </View>
      <Text style={styles.linkRowIcon}>›</Text>
    </Pressable>
  );
}

function InfoRow({
  label,
  value
}: {
  label: string;
  value: string;
}) {
  const { styles } = useStyles();
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const publicDataFieldLabels: Record<HousePublicDataSummaryField, string> = {
  use: "Anvendelse",
  residential_area_m2: "Boligareal",
  construction_year: "Opførelsesår",
  room_count: "Værelser",
  bathroom_count: "Badeværelser",
  basement_area_m2: "Kælderareal",
  heating_installation: "Varmeinstallation",
  heating_source: "Opvarmningsmiddel",
  supplementary_heating: "Supplerende varme",
  other_existing_building_count: "Øvrige bygninger",
  area_m2: "Areal"
};

function formatPublicDataValue(item: HousePublicDataSummaryValue) {
  return item.unit === "m2" ? `${item.value} m²` : `${item.value}`;
}

const improvementCategoryLabels: Record<HouseImprovementCategory, string> = {
  windows_doors: "Vinduer og døre",
  roof: "Tag",
  heating_energy: "Varme og energi",
  kitchen: "Køkken",
  bathroom: "Badeværelse",
  installations: "Installationer",
  extension: "Tilbygning",
  outdoor: "Udendørs",
  other: "Andet"
};

const improvementCategories = Object.entries(improvementCategoryLabels) as Array<
  [HouseImprovementCategory, string]
>;
const improvementStatusLabels = { planned: "Planlagt", in_progress: "I gang", completed: "Afsluttet", cancelled: "Annulleret" } as const;
const expenseTypeLabels = { materials: "Materialer", labour: "Arbejdsløn", equipment: "Udstyr", transport: "Transport", fees: "Gebyrer", other: "Andet" } as const;

function compactHouseType(value: string) {
  const lower = value.toLowerCase();

  if (lower.includes("fritliggende") || lower.includes("enfamiliehus")) {
    return "Villa";
  }

  if (lower.includes("række") || lower.includes("kæde")) {
    return "Rækkehus";
  }

  if (lower.includes("ejerlejlighed")) {
    return "Ejerlejlighed";
  }

  if (lower.includes("etagebolig") || lower.includes("flerfamiliehus")) {
    return "Lejlighed";
  }

  if (lower.includes("egentlig beboelseslejlighed")) {
    return "Bolig";
  }

  if (lower.includes("lejlighed")) {
    return "Lejlighed";
  }

  if (lower.includes("sommer")) {
    return "Sommerhus";
  }

  return value.length > 28 ? value.slice(0, 25).trimEnd() + "..." : value;
}

function compactHeating(value: string) {
  const lower = value.toLowerCase();

  if (lower.includes("fjernvarme")) {
    return "Fjernvarme";
  }

  if (lower.includes("varmepumpe")) {
    return "Varmepumpe";
  }

  if (lower.includes("centralvarme")) {
    return "Centralvarme";
  }

  return value.length > 28 ? value.slice(0, 25).trimEnd() + "..." : value;
}

function productFactValue(fact: HousePublicDataProfileFact | undefined) {
  if (!fact || fact.availability !== "value") {
    return "Ikke registreret";
  }

  const formatted = formatProfileFact(fact);

  if (!formatted) {
    return "Ikke registreret";
  }

  if (fact.key === "housing_type") {
    return compactHouseType(formatted);
  }

  if (fact.key === "heating") {
    return compactHeating(formatted);
  }

  return formatted;
}

function productHouseTypeValue(
  unitHousingFact: HousePublicDataProfileFact | undefined,
  buildingUseFact: HousePublicDataProfileFact | undefined
) {
  const preferredFact =
    buildingUseFact?.availability === "value" ? buildingUseFact : unitHousingFact;

  if (!preferredFact || preferredFact.availability !== "value") {
    return "Ikke registreret";
  }

  const formatted = formatProfileFact(preferredFact);
  return formatted ? compactHouseType(formatted) : "Ikke registreret";
}

function productHeatingValue(
  installationFact: HousePublicDataProfileFact | undefined,
  sourceFact: HousePublicDataProfileFact | undefined
) {
  const installation = productFactValue(installationFact);
  const source =
    sourceFact?.availability === "value" ? formatProfileFact(sourceFact) : null;

  if (!source) {
    return installation;
  }

  return installation === "Ikke registreret" ? source : `${installation} · ${source}`;
}

function numericProfileFactValue(fact: HousePublicDataProfileFact | undefined) {
  return fact?.availability === "value" && typeof fact.value === "number"
    ? fact.value
    : null;
}

function productTotalAreaValue(
  residentialAreaFact: HousePublicDataProfileFact | undefined
) {
  const mainArea = numericProfileFactValue(residentialAreaFact);

  if (mainArea === null) {
    return "Ikke registreret";
  }

  return `${mainArea} m²`;
}

function updatedAtLabel(value: string | null | undefined) {
  if (!value) {
    return "Ikke opdateret endnu";
  }

  return `Opdateret ${new Date(value).toLocaleDateString("da-DK")}`;
}

function improvementDateLabel(improvement: HouseImprovement) {
  return formatDisplayDate(improvement.completedDate);
}

function improvementMeta(improvement: HouseImprovement) {
  const parts = [improvementDateLabel(improvement)];

  if (improvement.documentCount > 0) {
    parts.push(`${improvement.documentCount} dokumenter`);
  }

  if (improvement.totalAmountMinor !== null) {
    parts.push(
      new Intl.NumberFormat("da-DK", {
        style: "currency",
        currency: improvement.currency
      }).format(improvement.totalAmountMinor / 100)
    );
  }

  return parts.join(" · ");
}

function formatProfileFact(fact: HousePublicDataProfileFact) {
  if (fact.availability === "not_relevant") {
    return null;
  }

  if (fact.value !== null && fact.value !== undefined) {
    return fact.unit === "m2" ? `${fact.value} m²` : `${fact.value}`;
  }

  if (fact.availability === "source_unavailable") {
    return "Ikke tilgængeligt fra datakilden";
  }

  if (fact.availability === "fetch_failed") {
    return "Kunne ikke hentes ved seneste opdatering";
  }

  return "Ikke registreret i BBR";
}

function visibleProfileFacts(facts: HousePublicDataProfileFact[]) {
  return facts.filter((fact) => fact.availability !== "not_relevant");
}

function ProfileFactList({ facts }: { facts: HousePublicDataProfileFact[] }) {
  const { styles } = useStyles();
  const visibleFacts = visibleProfileFacts(facts);

  if (visibleFacts.length === 0) {
    return null;
  }

  return (
    <View style={styles.infoList}>
      {visibleFacts.map((fact) => {
        const value = formatProfileFact(fact);

        return value ? (
          <InfoRow key={fact.key} label={fact.label} value={value} />
        ) : null;
      })}
    </View>
  );
}

function ProfileFactGrid({ facts }: { facts: HousePublicDataProfileFact[] }) {
  const { styles } = useStyles();
  const visibleFacts = visibleProfileFacts(facts).filter(
    (fact) => fact.availability === "value"
  );

  if (visibleFacts.length === 0) {
    return null;
  }

  return (
    <View style={styles.profileFactGrid}>
      {visibleFacts.slice(0, 6).map((fact) => (
        <View key={fact.key} style={styles.profileFactCard}>
          <Text style={styles.profileFactIcon}>⌂</Text>
          <Text style={styles.profileFactLabel}>{fact.label}</Text>
          <Text style={styles.profileFactValue}>{formatProfileFact(fact)}</Text>
        </View>
      ))}
    </View>
  );
}

function ProfileSection({
  section,
  defaultExpanded = false
}: {
  section: HousePublicDataProfileV1["sections"][number];
  defaultExpanded?: boolean;
}) {
  const { styles } = useStyles();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const visibleFacts = visibleProfileFacts(section.facts);
  const buildingCount = section.buildings?.length ?? 0;

  if (visibleFacts.length === 0 && buildingCount === 0) {
    return null;
  }

  return (
    <View style={styles.profileSection}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={({ pressed }) => [
          styles.profileSectionHeader,
          pressed ? styles.profileSectionHeaderPressed : null
        ]}
      >
        <Text style={styles.detailTitle}>{section.title}</Text>
        <Text style={styles.profileSectionIcon}>{expanded ? "−" : "+"}</Text>
      </Pressable>
      {expanded ? (
        <View style={styles.profileSectionBody}>
          <ProfileFactList facts={section.facts} />
          {section.buildings?.map((building) => (
            <View key={building.bbrBuildingId} style={styles.publicBuildingRow}>
              <Text style={styles.taskRowTitle}>{building.title}</Text>
              <ProfileFactList facts={building.facts} />
              {building.units.map((unit) => (
                <View key={unit.bbrUnitId} style={styles.profileNestedBlock}>
                  <Text style={styles.detailTitle}>{unit.title}</Text>
                  <ProfileFactList facts={unit.facts} />
                </View>
              ))}
              {building.floors.map((floor) => (
                <View key={floor.bbrFloorId} style={styles.profileNestedBlock}>
                  <Text style={styles.detailTitle}>{floor.title}</Text>
                  <ProfileFactList facts={floor.facts} />
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function TaskRow({
  task,
  currentUserId,
  completing,
  onComplete,
  onOpen,
  onEdit,
  onDelete,
  openRowId,
  onSwipeOpen
}: {
  task: MaintenanceTask;
  currentUserId: string | null;
  completing: boolean;
  onComplete: (task: MaintenanceTask) => void;
  onOpen: (task: MaintenanceTask) => void;
  onEdit: (task: MaintenanceTask) => void;
  onDelete: (task: MaintenanceTask) => void;
  openRowId: string | null;
  onSwipeOpen: (rowId: string) => void;
}) {
  const { theme, styles } = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const compactLayout = width < 360 || fontScale > 1.3;
  const isOverdue = isTaskOverdueForDisplay(task);
  const displayStatus: MaintenanceTask["status"] = isOverdue ? "overdue" : task.status;
  const description = visibleTaskDescription(task);
  const priceText =
    task.priceAmountMinor !== null ? formatDkkPrice(task.priceAmountMinor, task.priceCurrency) : null;

  return (
    <SwipeActionRow
      actionWidth={88}
      openRowId={openRowId}
      onOpened={onSwipeOpen}
      onLongSwipeLeft={() => onDelete(task)}
      onLongSwipeRight={() => onComplete(task)}
      rowId={`task:${task.id}`}
      swipeLeftActions={[
        {
          accessibilityLabel: `Rediger ${task.title}`,
          icon: "✎",
          label: "Rediger",
          tone: "neutral",
          onPress: () => onEdit(task)
        },
        {
          accessibilityLabel: `Slet ${task.title}`,
          icon: "×",
          label: "Slet",
          tone: "destructive",
          onPress: () => onDelete(task)
        }
      ]}
      swipeRightAction={{
        accessibilityLabel: `Fuldfør ${task.title}`,
        icon: "✓",
        label: "Fuldfør",
        onPress: () => onComplete(task)
      }}
      disabled={completing}
    >
      <View style={styles.taskRow}>
        {!compactLayout ? <JournalDate value={task.timing.dueDate} /> : null}
        <Pressable
          accessibilityLabel={`Markér ${task.title} som udført`}
          accessibilityRole="button"
          disabled={completing}
          onPress={() => onComplete(task)}
          style={({ pressed }) => [
            styles.completeControl,
            pressed && !completing ? styles.completeControlPressed : null,
            completing ? styles.disabled : null
          ]}
        >
          <View style={styles.completeIndicator}>{completing ? <ActivityIndicator color={theme.primary} size="small" /> : null}</View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onOpen(task)}
          style={styles.taskRowBody}
        >
          <Text style={styles.taskRowTitle}>{task.title}</Text>
          <Text style={[styles.taskTiming, isOverdue ? styles.warningText : null]}>
            {formatTiming(task)}
          </Text>
          {compactLayout ? <Text style={styles.metaText}>{formatStatus(displayStatus)}</Text> : null}
          {description ? <Text style={styles.compactBodyText}>{description}</Text> : null}
          {priceText ? <Text style={styles.metaText}>Pris · {priceText}</Text> : null}
          <Text style={styles.metaText}>{formatSource(task, currentUserId)}</Text>
        </Pressable>
        {!compactLayout ? <Pill tone={isOverdue ? "warning" : "default"}>{formatStatus(displayStatus)}</Pill> : null}
      </View>
    </SwipeActionRow>
  );
}

function HouseOnboarding({
  isAddHouse,
  step,
  query,
  suggestions,
  selectedAddress,
  hasAddressSearched,
  isSearching,
  isSaving,
  progressText,
  publicDataIssueText,
  onQueryChange,
  onSearch,
  onSelect,
  onSave,
  onChooseAnotherAddress,
  onRetryPublicData,
  onContinueWithoutPublicData,
  onRequestAccess,
  canRequestAccess,
  onStopSession,
  onCancel,
  pendingClaimNotice,
  pendingHouseInvitations,
  onAcceptInvitation
}: {
  isAddHouse?: boolean;
  step: HouseOnboardingStep;
  query: string;
  suggestions: AddressSuggestion[];
  selectedAddress: AddressSuggestion | null;
  hasAddressSearched: boolean;
  isSearching: boolean;
  isSaving: boolean;
  progressText: string | null;
  publicDataIssueText: string | null;
  onQueryChange: (query: string) => void;
  onSearch: () => void;
  onSelect: (suggestion: AddressSuggestion) => void;
  onSave: () => void;
  onChooseAnotherAddress: () => void;
  onRetryPublicData: () => void;
  onContinueWithoutPublicData: () => void;
  onRequestAccess: () => void;
  canRequestAccess: boolean;
  onStopSession: () => void;
  onCancel?: () => void;
  pendingClaimNotice: string | null;
  pendingHouseInvitations: AppBootstrapResponse["pendingHouseInvitations"];
  onAcceptInvitation: (invitationId: string) => void;
}) {
  const { theme, styles } = useStyles();
  if (step === "progress") {
    return (
      <View style={styles.stack}>
        <Card>
          <View style={styles.loadingState}>
            <ActivityIndicator color={theme.primary} />
            <Text style={styles.emptyTitle}>
              {progressText ?? "Vi henter boligoplysninger fra BBR"}
            </Text>
            <Text style={styles.bodyText}>
              Bliv her et øjeblik, mens Matriva gemmer boligen og gør
              boligoversigten klar.
            </Text>
          </View>
        </Card>
      </View>
    );
  }

  if (step === "publicDataIssue") {
    return (
      <View style={styles.stack}>
        <Card>
          <Text style={styles.emptyTitle}>{canRequestAccess ? "Adgang til boligen kræver godkendelse" : "BBR-oplysninger mangler"}</Text>
          <Text style={styles.bodyText}>
            {publicDataIssueText ??
              "Boligen er gemt, men vi kunne ikke hente BBR-oplysningerne lige nu."}
          </Text>
          <View style={styles.stack}>
            {canRequestAccess ? <PrimaryButton label="Anmod om adgang" loading={isSaving} onPress={onRequestAccess} /> : <>
              <PrimaryButton label="Prøv igen" loading={isSaving} onPress={onRetryPublicData} />
              <SecondaryButton label="Fortsæt uden BBR-oplysninger" disabled={isSaving} onPress={onContinueWithoutPublicData} />
            </>}
            <SecondaryButton label="Log ud og start forfra" disabled={isSaving} onPress={onStopSession} />
          </View>
        </Card>
      </View>
    );
  }

  if (step === "confirm" && selectedAddress) {
    return (
      <View style={styles.stack}>
        <Card>
          <Text style={styles.emptyTitle}>Bekræft din bolig</Text>
          <View style={styles.infoList}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Adresse</Text>
              <Text style={styles.infoValue}>{selectedAddress.label}</Text>
            </View>
          </View>
          <Text style={styles.bodyText}>
            Matriva henter offentlige boligoplysninger fra BBR, så dit overblik
            kan starte med de oplysninger, der er registreret om boligen.
          </Text>
          <View style={styles.stack}>
            <PrimaryButton
              label="Gem bolig og hent BBR-oplysninger"
              loading={isSaving}
              onPress={onSave}
            />
            <SecondaryButton
              label="Vælg en anden adresse"
              disabled={isSaving}
              onPress={onChooseAnotherAddress}
            />
          </View>
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      {pendingHouseInvitations.length > 0 ? <Card variant="soft"><Text style={styles.eyebrow}>DU ER INVITERET</Text><Text accessibilityRole="header" style={styles.cardTitle}>Du har adgang til invitationer</Text><Text style={styles.bodyText}>Du behøver ikke oprette en bolig selv. Accepter en invitation for at få huset tilføjet.</Text>{pendingHouseInvitations.map((invitation) => <View key={invitation.id} style={styles.invitationCard}><View style={styles.invitationText}><Text style={styles.menuText}>{invitation.addressLabel}</Text><Text style={styles.menuMeta}>Inviteret af {invitation.inviterName}</Text></View><PrimaryButton compact label="Accepter" onPress={() => onAcceptInvitation(invitation.id)} /></View>)}</Card> : null}
      {pendingClaimNotice ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Adgangsanmodning afventer</Text><Text style={styles.bodyText}>{pendingClaimNotice}</Text></Card> : null}
      <Card>
        <Text style={styles.emptyTitle}>{isAddHouse ? "Tilføj bolig" : "Hvor bor du?"}</Text>
        <Text style={styles.bodyText}>
          {isAddHouse
            ? "Find en adresse for at tilføje endnu en bolig til din profil."
            : "Find din adresse og gem huset, så Matriva kan samle dit overblik og dine vedligeholdelsesopgaver."}
        </Text>
      </Card>

      <View style={styles.formSection}>
        <Text style={styles.label}>Adresse</Text>
        <TextInput
          accessibilityLabel="Adresse"
          autoCapitalize="words"
          autoCorrect={false}
          editable={!isSearching && !isSaving}
          onChangeText={onQueryChange}
          onSubmitEditing={onSearch}
          placeholder="Skriv vejnavn og nummer"
          placeholderTextColor={theme.muted}
          returnKeyType="search"
          style={styles.input}
          value={query}
        />
        <PrimaryButton
          label="Søg adresse"
          loading={isSearching}
          disabled={query.trim().length < 2 || isSaving}
          onPress={onSearch}
        />
      </View>

      {hasAddressSearched && suggestions.length === 0 && !isSearching ? (
        <EmptyState
          title="Ingen adresser fundet"
          body="Prøv med vejnavn, husnummer og eventuelt by."
        />
      ) : null}

      {suggestions.length > 0 ? (
        <View style={styles.stack}>
          <Text style={styles.label}>Vælg adresse</Text>
          {suggestions.map((suggestion) => {
            const isSelected = selectedAddress?.id === suggestion.id;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                key={suggestion.id}
                onPress={() => onSelect(suggestion)}
                style={({ pressed }) => [
                  styles.addressOption,
                  isSelected ? styles.addressOptionSelected : null,
                  pressed ? styles.addressOptionPressed : null
                ]}
              >
                <Text accessibilityRole="header" style={styles.cardTitle}>{suggestion.label}</Text>
              </Pressable>
            );
          })}
          <PrimaryButton
            label="Fortsæt"
            loading={isSaving}
            disabled={!selectedAddress || isSearching}
            onPress={onSave}
          />
        </View>
      ) : null}

      <SecondaryButton
        label={isAddHouse ? "Annuller" : "Log ud og start forfra"}
        disabled={isSearching || isSaving}
        onPress={isAddHouse ? (onCancel ?? onStopSession) : onStopSession}
      />
    </View>
  );
}

function DashboardScreen({
  house,
  houses,
  photo,
  publicDataSummary,
  tasks,
  onboarding,
  onSelectHouse,
  onAddHouse,
  onCreateTask,
  onOpenTasks,
  onOpenTask,
  onOpenFindTasks
}: {
  house: SavedHouse | null;
  houses: SavedHouse[];
  photo: ImageURISource | undefined;
  publicDataSummary: HousePublicDataSummary | null;
  tasks: MaintenanceTask[];
  onboarding: React.ComponentProps<typeof HouseOnboarding>;
  onCreateTask: () => void;
  onOpenTasks: () => void;
  onOpenTask: (task: MaintenanceTask) => void;
  onOpenFindTasks: () => void;
  onSelectHouse: (houseId: HouseId) => void;
  onAddHouse: () => void;
}) {
  const { styles } = useStyles();
  if (!house || onboarding.step === "progress" || onboarding.step === "publicDataIssue") {
    return (
      <View style={styles.stack}>
        <SectionHeader
          title="Overblik"
          eyebrow="Matriva"
          subtitle="Tilføj din adresse for at starte dit husoverblik."
        />
        <HouseOnboarding {...onboarding} />
      </View>
    );
  }

  const activeTasks = tasks.filter(isActiveMaintenanceTask);
  const overdueTasks = activeTasks.filter(isTaskOverdueForDisplay);
  const upcomingTasks = activeTasks.filter(
    (task) =>
      !isTaskOverdueForDisplay(task) &&
      task.timing.daysUntilDue !== undefined &&
      task.timing.daysUntilDue <= 30
  );

  return (
    <View style={styles.stack}>
      <View style={styles.dashboardHeaderRow}>
        <Text accessibilityRole="header" style={styles.cardTitle}>Overblik</Text>
        <HouseSelector compact houses={houses} selectedHouse={house} onSelectHouse={onSelectHouse} onAddHouse={onAddHouse} />
      </View>

      <HousePortrait address={house.addressLabel} photo={photo}
        detail={publicDataSummary?.status === "available" ? publicDataSummary.primary.title ?? "BBR-oplysninger hentet" :
          publicDataSummary?.status === "partial" ? "Delvise BBR-oplysninger" :
          publicDataSummary?.status === "ambiguous" ? "BBR kræver afklaring" : "BBR-oplysninger mangler"} />

      <MaintenanceSummary
        activeTasks={activeTasks}
        overdueTasks={overdueTasks}
        upcomingTasks={upcomingTasks}
        onCreateTask={onCreateTask}
        onOpenTasks={onOpenTasks}
        onOpenTask={onOpenTask}
        onOpenFindTasks={onOpenFindTasks}
      />
    </View>
  );
}


function SubscriptionScreen({ entitlements, apiClient, onBack, onEntitlementsChanged }: { entitlements: AppBootstrapResponse["entitlements"]; apiClient: ReturnType<typeof createMatrivaApiClient>; onBack: () => void; onEntitlementsChanged: (value: AppBootstrapResponse["entitlements"]) => void }) {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <AppleSubscriptionScreen entitlements={entitlements} apiClient={apiClient} onBack={onBack} onEntitlementsChanged={onEntitlementsChanged} />
    </View>
  );
}

function HouseSelector({ houses, selectedHouse, onSelectHouse, onAddHouse, compact = false }: { houses: SavedHouse[]; selectedHouse: SavedHouse | null; onSelectHouse: (houseId: HouseId) => void; onAddHouse: () => void; compact?: boolean }) {
  const { styles } = useStyles();
  const [visible, setVisible] = useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Vælg aktiv bolig" onPress={() => setVisible(true)} style={({ pressed }) => [styles.houseSelector, compact ? styles.houseSelectorCompact : null, pressed ? styles.secondaryButtonPressed : null]}>
      <View style={styles.houseSelectorText}>{compact ? <Text style={styles.houseSelectorCompactValue}>Skift bolig</Text> : <><Text style={styles.houseSelectorLabel}>AKTIV BOLIG</Text><Text numberOfLines={1} style={styles.houseSelectorValue}>{selectedHouse?.addressLabel ?? "Vælg bolig"}</Text></>}</View>
      <Text style={[styles.houseSelectorChevron, compact ? styles.houseSelectorChevronCompact : null]}>⌄</Text>
    </Pressable>
    <Modal animationType="fade" transparent visible={visible} onRequestClose={() => setVisible(false)}>
      <Pressable style={styles.houseSelectorBackdrop} onPress={() => setVisible(false)}>
        <Pressable style={styles.houseSelectorModal} onPress={(event) => event.stopPropagation()}>
          <View style={styles.houseSelectorModalHeader}><Text accessibilityRole="header" style={styles.ownerClaimTitle}>Vælg bolig</Text><Pressable accessibilityRole="button" accessibilityLabel="Luk boligvælger" style={styles.textAction} onPress={() => setVisible(false)}><Text style={styles.houseSelectorClose}>Luk</Text></Pressable></View>
          {houses.map((house) => <Pressable key={house.id} accessibilityRole="button" onPress={() => { setVisible(false); onSelectHouse(house.id); }} style={({ pressed }) => [styles.houseOption, house.id === selectedHouse?.id ? styles.houseOptionSelected : null, pressed ? styles.secondaryButtonPressed : null]}><View style={styles.houseSelectorText}><Text style={styles.houseOptionAddress}>{house.addressLabel}</Text><Text style={styles.menuMeta}>{house.bfeNumber ? `BFE ${house.bfeNumber}` : "BFE ikke registreret"}</Text></View>{house.id === selectedHouse?.id ? <Text style={styles.houseOptionCheck}>✓</Text> : null}</Pressable>)}
          <Pressable accessibilityRole="button" onPress={() => { setVisible(false); onAddHouse(); }} style={({ pressed }) => [styles.houseOption, styles.houseOptionAdd, pressed ? styles.secondaryButtonPressed : null]}><Text style={styles.houseOptionAddText}>Tilføj bolig</Text><Text style={styles.menuMeta}>Søg efter en ny adresse</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}

function HouseDefaultCheckbox({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  const { styles } = useStyles();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel="Brug som standardbolig" onPress={(event) => { event.stopPropagation(); onPress(); }} style={styles.defaultHouseCheckbox}>
    <View style={[styles.defaultHouseCheckboxVisual, checked ? styles.defaultHouseCheckboxChecked : null]}>{checked ? <Text style={styles.defaultHouseCheckboxMark}>✓</Text> : null}</View>
  </Pressable>;
}

function LoginHouseSelectionModal({ houses, onSelect }: { houses: SavedHouse[]; onSelect: (houseId: HouseId, useAsDefault: boolean) => void }) {
  const { styles } = useStyles();
  const [defaultHouseId, setDefaultHouseId] = useState<HouseId | null>(null);
  return <Modal animationType="fade" transparent visible onRequestClose={() => undefined}>
    <View style={styles.ownerClaimBackdrop}>
      <View style={styles.ownerClaimModal}>
        <Text style={styles.eyebrow}>VÆLG BOLIG</Text>
        <Text accessibilityRole="header" style={styles.ownerClaimTitle}>Hvilken bolig vil du bruge?</Text>
        <Text style={styles.compactBodyText}>Vælg en bolig for at fortsætte.</Text>
        {houses.map((house) => <Pressable key={house.id} accessibilityRole="button" onPress={() => onSelect(house.id, defaultHouseId === house.id)} style={styles.houseOption}><View style={styles.houseSelectorText}><Text style={styles.houseOptionAddress}>{house.addressLabel}</Text><Text style={styles.menuMeta}>{house.bfeNumber ? `BFE ${house.bfeNumber}` : "BFE ikke registreret"}</Text></View><View style={styles.houseDefaultChoice}><HouseDefaultCheckbox checked={defaultHouseId === house.id} onPress={() => setDefaultHouseId((current) => current === house.id ? null : house.id)} /><Text style={styles.houseSelectorChevron}>›</Text></View></Pressable>)}
        <Text style={styles.compactBodyText}>Markér checkboxen ud for en bolig, hvis den skal bruges som standard næste gang.</Text>
      </View>
    </View>
  </Modal>;
}

function OwnerClaimInbox({ claims, onResolve }: { claims: AppBootstrapResponse["ownerPendingHouseClaims"]; onResolve: (claimId: string, decision: "approve" | "reject") => void }) {
  const { styles } = useStyles();
  return <Card variant="soft">
    <Text style={styles.eyebrow}>NY ADGANGSANMODNING</Text>
    <Text accessibilityRole="header" style={styles.cardTitle}>{claims.length === 1 ? "En bruger vil have adgang" : `${claims.length} brugere vil have adgang`}</Text>
    {claims.map((claim) => <View key={claim.id} style={styles.stack}>
      <Text style={styles.bodyText}><Text accessibilityRole="header" style={styles.cardTitle}>{claim.requesterName}</Text> ønsker adgang til {claim.addressLabel}.</Text>
      <Text style={styles.metaText}>Matrikel/BFE: {claim.bfeNumber ?? "Ikke registreret"}</Text>
      <View style={styles.inlineActions}>
        <PrimaryButton compact label="Giv adgang" onPress={() => onResolve(claim.id, "approve")} />
        <SecondaryButton compact label="Afvis" onPress={() => onResolve(claim.id, "reject")} />
      </View>
    </View>)}
  </Card>;
}

function OwnerClaimModal({ claims, onResolve, onDefer }: { claims: AppBootstrapResponse["ownerPendingHouseClaims"]; onResolve: (claimId: string, decision: "approve" | "reject") => void; onDefer: (claimId: string) => void }) {
  const { styles } = useStyles();
  const claim = claims[0];
  return <Modal animationType="fade" transparent visible={Boolean(claim)} onRequestClose={() => claim && onDefer(claim.id)}>
    <View style={styles.ownerClaimBackdrop}>
      <View style={styles.ownerClaimModal}>
        <Text style={styles.eyebrow}>NY ADGANGSANMODNING</Text>
        <Text accessibilityRole="header" style={styles.ownerClaimTitle}>En bruger ønsker adgang</Text>
        {claim ? <>
          <Text style={styles.bodyText}><Text accessibilityRole="header" style={styles.cardTitle}>{claim.requesterName}</Text> ønsker adgang til:</Text>
          <View style={styles.ownerClaimAddress}><Text style={styles.ownerClaimAddressText}>{claim.addressLabel}</Text><Text style={styles.metaText}>Matrikel/BFE · {claim.bfeNumber ?? "Ikke registreret"}</Text></View>
          <Text style={styles.compactBodyText}>Du kan give adgang nu eller finde anmodningen senere under Mere → Deling & adgang.</Text>
          <View style={styles.ownerClaimActions}>
            <SecondaryButton compact label="Senere" onPress={() => onDefer(claim.id)} />
            <SecondaryButton compact label="Afvis" onPress={() => onResolve(claim.id, "reject")} />
            <PrimaryButton compact label="Giv adgang" onPress={() => onResolve(claim.id, "approve")} />
          </View>
        </> : null}
      </View>
    </View>
  </Modal>;
}

function ImprovementDetailPanel({
  project, documents, busyAction, error, onUpdateProject, onCreateItem, onUpdateItem, onDeleteItem,
  onCreateExpense, onUpdateExpense, onDeleteExpense, onLinkDocument, onUnlinkDocument, onArchive
}: {
  project: any;
  documents: HouseDocument[];
  busyAction: LoadingAction | null;
  error: string | null;
  onUpdateProject: (input: any) => void;
  onCreateItem: (input: any) => void;
  onUpdateItem: (id: string, input: any) => void;
  onDeleteItem: (id: string) => void;
  onCreateExpense: (input: any) => void;
  onUpdateExpense: (id: string, input: any) => void;
  onDeleteExpense: (id: string) => void;
  onLinkDocument: (input: any) => void;
  onUnlinkDocument: (id: string) => void;
  onArchive: () => void;
}) {
  const { styles } = useStyles();
  return null; /*
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description ?? "");
  const [status, setStatus] = useState(project.status);
  const [category, setCategory] = useState<HouseImprovementCategory | null>(project.category);
  const [startDate, setStartDate] = useState(project.startDate ?? "");
  const [datePrecision, setDatePrecision] = useState(project.datePrecision);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [budget, setBudget] = useState(project.budgetAmountMinor === null ? "" : formatDkkPrice(project.budgetAmountMinor).replace(/\s?kr\.$/, ""));
  const [itemTitle, setItemTitle] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemStartDate, setItemStartDate] = useState("");
  const [itemCompletedDate, setItemCompletedDate] = useState("");
  const [itemDateTarget, setItemDateTarget] = useState<"start" | "completed" | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseSupplier, setExpenseSupplier] = useState("");
  const [expenseNote, setExpenseNote] = useState("");
  const [expenseItemId, setExpenseItemId] = useState<string | null>(null);
  const [showExpenseDatePicker, setShowExpenseDatePicker] = useState(false);
  const [expenseType, setExpenseType] = useState<keyof typeof expenseTypeLabels>("materials");
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [relationTarget, setRelationTarget] = useState<{ improvementItemId?: string; expenseId?: string }>({});
  const saving = busyAction !== null;
  const saveProject = () => {
    const parsed = parseDanishPriceInput(budget);
    if (!parsed.ok) return;
    onUpdateProject({ title: title.trim(), description: description.trim() || null, category, status, startDate: startDate || null, datePrecision, budgetAmountMinor: parsed.amountMinor });
  };
  const saveItem = () => {
    if (!itemTitle.trim()) return;
    if (editingItemId) onUpdateItem(editingItemId, { title: itemTitle.trim(), description: itemDescription.trim() || null, startDate: itemStartDate || null, completedDate: itemCompletedDate || null });
    else onCreateItem({ title: itemTitle.trim(), description: itemDescription.trim() || undefined, startDate: itemStartDate || null, completedDate: itemCompletedDate || null });
    setItemTitle(""); setItemDescription(""); setItemStartDate(""); setItemCompletedDate(""); setEditingItemId(null);
  };
  const saveExpense = () => {
    const parsed = parseDanishPriceInput(expenseAmount);
    if (!parsed.ok || parsed.amountMinor === null || !expenseDescription.trim()) return;
    const input = { description: expenseDescription.trim(), expenseType, amountMinor: parsed.amountMinor, expenseDate: expenseDate || null, supplier: expenseSupplier.trim() || null, note: expenseNote.trim() || null, improvementItemId: expenseItemId };
    if (editingExpenseId) onUpdateExpense(editingExpenseId, input);
    else onCreateExpense(input);
    setExpenseDescription(""); setExpenseAmount(""); setExpenseDate(""); setExpenseSupplier(""); setExpenseNote(""); setExpenseItemId(null); setEditingExpenseId(null);
  };
  return <View style={styles.stack}>
    <Card><Text style={styles.cardTitle}>Overblik</Text>
      <Text style={styles.label}>Titel</Text><TextInput editable={!saving} value={title} onChangeText={setTitle} style={styles.input} />
      <Text style={styles.label}>Beskrivelse</Text><TextInput editable={!saving} value={description} onChangeText={setDescription} multiline style={[styles.input, styles.textArea]} />
      <Text style={styles.label}>Status</Text><View style={styles.choiceWrap}>{(Object.keys(improvementStatusLabels) as Array<keyof typeof improvementStatusLabels>).map((key) => <Pressable key={key} onPress={() => setStatus(key)} style={[styles.choiceChip, status === key ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>{improvementStatusLabels[key]}</Text></Pressable>)}</View>
      <Text style={styles.label}>Kategori</Text><View style={styles.choiceWrap}>{improvementCategories.map(([key, label]) => <Pressable key={key} onPress={() => setCategory(category === key ? null : key)} style={[styles.choiceChip, category === key ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>{label}</Text></Pressable>)}</View>
      <Text style={styles.label}>Periode</Text><View style={styles.choiceWrap}><Pressable onPress={() => setDatePrecision("year")} style={[styles.choiceChip, datePrecision === "year" ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>År</Text></Pressable><Pressable onPress={() => setDatePrecision("exact")} style={[styles.choiceChip, datePrecision === "exact" ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>Eksakt dato</Text></Pressable></View>{datePrecision === "year" ? <TextInput value={startDate.slice(0, 4)} onChangeText={(value) => setStartDate(`${value}-01-01`)} keyboardType="number-pad" inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined} maxLength={4} placeholder="År" style={styles.input} /> : <><SecondaryButton label={startDate || "Vælg startdato"} onPress={() => setShowDatePicker(true)} />{showDatePicker ? <DateTimePicker value={startDate ? new Date(`${startDate}T12:00:00`) : new Date()} mode="date" onChange={(event, date) => { if (date) setStartDate(date.toISOString().slice(0, 10)); setShowDatePicker(false); }} /> : null}</>}
      <Text style={styles.label}>Budget (DKK)</Text><TextInput editable={!saving} value={budget} onChangeText={setBudget} keyboardType="decimal-pad" inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined} placeholder="Valgfrit budget" style={styles.input} />
      <PrimaryButton label={busyAction === "improvementProject" ? "Gemmer..." : "Gem projekt"} disabled={saving} onPress={saveProject} />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </Card>
    <Card><Text style={styles.cardTitle}>Opgaver</Text>
      {project.items.map((item: any) => <View key={item.id} style={styles.improvementCard}><Text style={styles.taskRowTitle}>{item.title}</Text><Text style={styles.metaText}>{improvementStatusLabels[item.status as keyof typeof improvementStatusLabels]}</Text><View style={styles.summaryActions}><SecondaryButton label="Rediger" onPress={() => { setEditingItemId(item.id); setItemTitle(item.title); setItemDescription(item.description ?? ""); setItemStartDate(item.startDate ?? ""); setItemCompletedDate(item.completedDate ?? ""); }} /><SecondaryButton label={item.status === "completed" ? "Genåbn" : "Markér færdig"} onPress={() => onUpdateItem(item.id, { status: item.status === "completed" ? "in_progress" : "completed" })} /><SecondaryButton label="Slet" onPress={() => Alert.alert("Slet underopgave?", "Underopgaven arkiveres.", [{ text: "Annuller", style: "cancel" }, { text: "Slet", style: "destructive", onPress: () => onDeleteItem(item.id) }])} /></View></View>)}
      <TextInput placeholder="Ny underopgave" value={itemTitle} onChangeText={setItemTitle} style={styles.input} /><TextInput placeholder="Beskrivelse" value={itemDescription} onChangeText={setItemDescription} style={styles.input} /><SecondaryButton label={itemStartDate || "Startdato"} onPress={() => setItemDateTarget("start")} /><SecondaryButton label={itemCompletedDate || "Færdigdato"} onPress={() => setItemDateTarget("completed")} />{itemDateTarget ? <DateTimePicker value={(itemDateTarget === "start" ? itemStartDate : itemCompletedDate) ? new Date(`${itemDateTarget === "start" ? itemStartDate : itemCompletedDate}T12:00:00`) : new Date()} mode="date" onChange={(event, date) => { if (date) (itemDateTarget === "start" ? setItemStartDate : setItemCompletedDate)(date.toISOString().slice(0, 10)); setItemDateTarget(null); }} /> : null}<PrimaryButton label={editingItemId ? "Gem underopgave" : "Opret underopgave"} disabled={saving} onPress={saveItem} />
    </Card>
    <Card><Text style={styles.cardTitle}>Udgifter</Text>
      {project.expenses.map((expense: any) => <View key={expense.id} style={styles.improvementCard}><Text style={styles.taskRowTitle}>{expense.description}</Text><Text style={styles.metaText}>{expenseTypeLabels[expense.expenseType as keyof typeof expenseTypeLabels]} · {formatDkkPrice(expense.amountMinor)}</Text><View style={styles.summaryActions}><SecondaryButton label="Rediger" onPress={() => { setEditingExpenseId(expense.id); setExpenseDescription(expense.description); setExpenseAmount(formatDkkPrice(expense.amountMinor).replace(/\s?kr\.$/, "")); setExpenseType(expense.expenseType); setExpenseDate(expense.expenseDate ?? ""); setExpenseSupplier(expense.supplier ?? ""); setExpenseNote(expense.note ?? ""); setExpenseItemId(expense.improvementItemId); }} /><SecondaryButton label="Slet" onPress={() => Alert.alert("Slet udgift?", "Udgiften arkiveres.", [{ text: "Annuller", style: "cancel" }, { text: "Slet", style: "destructive", onPress: () => onDeleteExpense(expense.id) }])} /></View></View>)}
      <SecondaryButton label={expenseDate || "Vælg dato"} onPress={() => setShowExpenseDatePicker(true)} />{showExpenseDatePicker ? <DateTimePicker value={expenseDate ? new Date(`${expenseDate}T12:00:00`) : new Date()} mode="date" onChange={(event, date) => { if (date) setExpenseDate(date.toISOString().slice(0, 10)); setShowExpenseDatePicker(false); }} /> : null}
      <TextInput placeholder="Beskrivelse" value={expenseDescription} onChangeText={setExpenseDescription} style={styles.input} /><TextInput placeholder="Leverandør (valgfrit)" value={expenseSupplier} onChangeText={setExpenseSupplier} style={styles.input} /><TextInput placeholder="Beløb i DKK" value={expenseAmount} onChangeText={setExpenseAmount} keyboardType="decimal-pad" inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined} style={styles.input} /><TextInput placeholder="Note (valgfrit)" value={expenseNote} onChangeText={setExpenseNote} multiline style={[styles.input, styles.textArea]} /><Text style={styles.label}>Underopgave (valgfrit)</Text><View style={styles.choiceWrap}><Pressable onPress={() => setExpenseItemId(null)} style={[styles.choiceChip, expenseItemId === null ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>Projekt</Text></Pressable>{project.items.map((item: any) => <Pressable key={item.id} onPress={() => setExpenseItemId(item.id)} style={[styles.choiceChip, expenseItemId === item.id ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>{item.title}</Text></Pressable>)}</View><View style={styles.choiceWrap}>{(Object.keys(expenseTypeLabels) as Array<keyof typeof expenseTypeLabels>).map((key) => <Pressable key={key} onPress={() => setExpenseType(key)} style={[styles.choiceChip, expenseType === key ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>{expenseTypeLabels[key]}</Text></Pressable>)}</View><PrimaryButton label={editingExpenseId ? "Gem udgift" : "Registrer udgift"} disabled={saving} onPress={saveExpense} />
    </Card>
    <Card><Text style={styles.cardTitle}>Dokumenter</Text>{project.documents.map((relation) => <View key={`${relation.documentId}-${relation.relationType}`} style={styles.summaryActions}><Text style={styles.compactBodyText}>{relation.documentId} · {relation.relationType === "project" ? "Projekt" : relation.relationType === "item" ? "Underopgave" : "Udgift"}</Text><SecondaryButton label="Fjern" onPress={() => Alert.alert("Fjern dokumentrelation?", "Dokumentet slettes ikke.", [{ text: "Annuller", style: "cancel" }, { text: "Fjern", style: "destructive", onPress: () => onUnlinkDocument(relation.documentId) }])} /></View>)}<Text style={styles.label}>Tilknytning</Text><View style={styles.choiceWrap}><Pressable onPress={() => setRelationTarget({})} style={[styles.choiceChip, !relationTarget.improvementItemId && !relationTarget.expenseId ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>Projekt</Text></Pressable>{project.items.map((item) => <Pressable key={item.id} onPress={() => setRelationTarget({ improvementItemId: item.id })} style={[styles.choiceChip, relationTarget.improvementItemId === item.id ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>Opgave: {item.title}</Text></Pressable>)}{project.expenses.map((expense) => <Pressable key={expense.id} onPress={() => setRelationTarget({ expenseId: expense.id })} style={[styles.choiceChip, relationTarget.expenseId === expense.id ? styles.choiceChipSelected : null]}><Text style={styles.choiceChipText}>Udgift: {expense.description}</Text></Pressable>)}</View>{documents.filter((doc) => !project.documents.some((relation) => relation.documentId === doc.id)).slice(0, 8).map((doc) => <SecondaryButton key={doc.id} label={`Tilknyt ${doc.title ?? doc.originalFilename}`} disabled={saving} onPress={() => onLinkDocument({ documentId: doc.id, ...relationTarget })} />)}<Text style={styles.metaText}>Dokumenter uploades fortsat via dokumentarkivet.</Text></Card>
    <SecondaryButton label="Arkivér projekt" onPress={onArchive} />
  </View>;
*/
}

function SimpleImprovementDetail({ project, documents, onUpdate, onDelete, onAttach, onDetach, pendingDocumentName, pendingDocumentMimeType, onRemovePending, onPickDocument, onStartAddDocument, onUploadPending }: { project: any; documents: HouseDocument[]; onUpdate: (input: any) => void; onDelete: () => void; onAttach: (documentId: any) => void; onDetach: (documentId: any) => void; pendingDocumentName: string | null; pendingDocumentMimeType: HouseDocument["mimeType"] | null; onRemovePending: () => void; onPickDocument: (source: "camera" | "library" | "file") => void; onStartAddDocument: (pendingCount?: number) => boolean; onUploadPending: () => void }) {
  const { theme, styles } = useStyles();
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description ?? "");
  const [amount, setAmount] = useState(project.totalAmountMinor === null ? "" : formatDkkPrice(project.totalAmountMinor).replace(/\s?kr\.$/, ""));
  const [completedDate, setCompletedDate] = useState(project.completedDate);
  const [showCompletedDatePicker, setShowCompletedDatePicker] = useState(false);
  const [category, setCategory] = useState(project.category);
  return <View style={styles.stack}>
    <Card>
      <Text accessibilityRole="header" style={styles.cardTitle}>Forbedring</Text>
      <Text style={styles.label}>Titel</Text>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} />
      <Text style={styles.label}>Afsluttet dato</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Afsluttet dato" onPress={() => setShowCompletedDatePicker(true)} style={styles.dateField}>
        <Text style={completedDate ? styles.dateFieldValue : styles.dateFieldPlaceholder}>{completedDate ? formatDisplayDate(completedDate) : "Vælg dato"}</Text>
        <Text style={styles.dateFieldIcon}>⌄</Text>
      </Pressable>
      <DeadlineDatePicker title="Vælg afsluttet dato" visible={showCompletedDatePicker} selectedDate={completedDate} onClose={() => setShowCompletedDatePicker(false)} onClear={() => { setCompletedDate(""); setShowCompletedDatePicker(false); }} onSelect={(value) => { setCompletedDate(value); setShowCompletedDatePicker(false); }} />
      <Text style={styles.label}>Kategori</Text>
      <View style={styles.choiceWrap}>
        {improvementCategories.map(([key, label]) => <Pressable key={key} onPress={() => setCategory(key)} style={[styles.choiceChip, category === key ? styles.choiceChipSelected : null]}><Text style={[styles.choiceChipText, category === key ? styles.choiceChipTextSelected : null]}>{label}</Text></Pressable>)}
      </View>
      <Text style={styles.label}>Beskrivelse</Text>
      <TextInput value={description} onChangeText={setDescription} placeholder="Valgfrit" placeholderTextColor={theme.muted} multiline style={[styles.input, styles.textArea]} />
      <Text style={styles.label}>Beløb i DKK</Text>
      <TextInput accessibilityLabel="Beløb i DKK" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined} placeholder="0,00" placeholderTextColor={theme.subtle} style={styles.input} />
      <PrimaryButton label="Gem ændringer" onPress={() => { const parsed = parseDanishPriceInput(amount); if (parsed.ok && completedDate) onUpdate({ title: title.trim(), completedDate, description: description.trim() || null, category, totalAmountMinor: parsed.amountMinor }); }} />
    </Card>
    <Card>
      <Text accessibilityRole="header" style={styles.cardTitle}>Dokumenter</Text>
      {project.documents.map((doc: HouseDocument) => <PendingDocumentRow key={doc.id} fileName={doc.title ?? doc.originalFilename} mimeType={doc.mimeType} statusText={doc.documentType ?? "Dokument"} onRemove={() => onDetach(doc.id)} />)}
      {pendingDocumentName && pendingDocumentMimeType ? <><PendingDocumentRow fileName={pendingDocumentName} mimeType={pendingDocumentMimeType} onRemove={onRemovePending} /><PrimaryButton label="Upload og tilknyt" onPress={onUploadPending} /></> : null}
      <SecondaryButton label="Tilføj dokument" onPress={() => { if (onStartAddDocument(pendingDocumentName ? 1 : 0)) showDocumentSourcePicker(onPickDocument); }} />
    </Card>
    <SecondaryButton label="Arkivér forbedring" onPress={() => Alert.alert("Arkivér forbedring?", "Forbedringen skjules fra listen.", [{ text: "Annuller", style: "cancel" }, { text: "Arkivér", style: "destructive", onPress: onDelete }])} />
  </View>;
}

function HouseScreen({
  house,
  publicDataSummary,
  publicDataProfile,
  improvements,
  houseDocuments,
  housePhoto,
  photoSource,
  onboarding,
  houseView,
  improvementTitle,
  improvementYear,
  improvementDate,
  improvementDatePrecision,
  improvementStatus,
  showImprovementDatePicker,
  improvementDescription,
  improvementCategory,
  improvementCost,
  improvementFormError,
  photoError,
  isRefreshingPublicData,
  isLoadingImprovements,
  isSavingImprovement,
  isUploadingPhoto,
  publicDataRefreshMessage,
  onOpenDetails,
  onOpenImprovements,
  onOpenAddImprovement,
  selectedImprovement,
  onOpenImprovement,
  onDeleteImprovement,
  onUpdateProject,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
  onLinkDocument,
  onUnlinkDocument,
  improvementActionError,
  onBackToHouse,
  onRefreshPublicData,
  onOpenDocuments,
  onAddHousePhoto,
  onTakeHousePhoto,
  onRemoveHousePhoto,
  onImprovementTitleChange,
  onImprovementYearChange,
  onImprovementDateChange,
  onImprovementDatePrecisionChange,
  onImprovementStatusChange,
  onToggleImprovementDatePicker,
  onImprovementDescriptionChange,
  onImprovementCategoryChange,
  onImprovementCostChange,
  onSaveImprovement
  ,pendingDocumentName,
  pendingDocumentMimeType,
  pendingImprovementDocuments,
  onRemovePendingDocument,
  onPickImprovementDocument,
  onStartAddDocument,
  onRemoveImprovementDocument
  ,onUploadImprovementDocument
}: {
  house: SavedHouse | null;
  publicDataSummary: HousePublicDataSummary | null;
  publicDataProfile: HousePublicDataProfileV1 | null;
  improvements: HouseImprovement[];
  houseDocuments: HouseDocument[];
  housePhoto: HouseMedia | null;
  photoSource: ImageURISource | undefined;
  onboarding: React.ComponentProps<typeof HouseOnboarding>;
  houseView: HouseView;
  improvementTitle: string;
  improvementYear: string;
  improvementDate: string;
  improvementDatePrecision: "exact" | "month" | "year" | "unknown";
  improvementStatus: keyof typeof improvementStatusLabels;
  showImprovementDatePicker: boolean;
  improvementDescription: string;
  improvementCategory: HouseImprovementCategory | "";
  improvementCost: string;
  improvementFormError: string | null;
  photoError: string | null;
  isRefreshingPublicData: boolean;
  isLoadingImprovements: boolean;
  isSavingImprovement: boolean;
  isUploadingPhoto: boolean;
  publicDataRefreshMessage: PublicDataRefreshMessage | null;
  onOpenDetails: () => void;
  onOpenImprovements: () => void;
  onOpenAddImprovement: () => void;
  selectedImprovement: HouseImprovementDetail | null;
  onOpenImprovement: (improvement: HouseImprovement) => void;
  onDeleteImprovement: () => void;
  onUpdateProject: (input: any) => void;
  onCreateItem: (input: any) => void;
  onUpdateItem: (id: string, input: any) => void;
  onDeleteItem: (id: string) => void;
  onCreateExpense: (input: any) => void;
  onUpdateExpense: (id: string, input: any) => void;
  onDeleteExpense: (id: string) => void;
  onLinkDocument: (input: any) => void;
  onUnlinkDocument: (id: string) => void;
  improvementActionError: string | null;
  onBackToHouse: () => void;
  onRefreshPublicData: () => void;
  onOpenDocuments: () => void;
  onAddHousePhoto: () => void;
  onTakeHousePhoto: () => void;
  onRemoveHousePhoto: () => void;
  onImprovementTitleChange: (value: string) => void;
  onImprovementYearChange: (value: string) => void;
  onImprovementDateChange: (value: string) => void;
  onImprovementDatePrecisionChange: (value: "exact" | "month" | "year" | "unknown") => void;
  onImprovementStatusChange: (value: keyof typeof improvementStatusLabels) => void;
  onToggleImprovementDatePicker: () => void;
  onImprovementDescriptionChange: (value: string) => void;
  onImprovementCategoryChange: (value: HouseImprovementCategory | "") => void;
  onImprovementCostChange: (value: string) => void;
  onSaveImprovement: () => void;
  pendingDocumentName: string | null;
  pendingDocumentMimeType: HouseDocument["mimeType"] | null;
  pendingImprovementDocuments: Array<Pick<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64">>;
  onRemovePendingDocument: () => void;
  onPickImprovementDocument: (source: "camera" | "library" | "file") => void;
  onStartAddDocument: (pendingCount?: number) => boolean;
  onRemoveImprovementDocument: (index: number) => void;
  onUploadImprovementDocument: () => void;
}) {
  const { theme, styles } = useStyles();
  if (!house) {
    return <HouseOnboarding {...onboarding} />;
  }

  if (houseView === "details") {
    return (
      <View style={styles.stack}>
        <View style={styles.screenTitleRow}>
          <SectionHeader title="Boligoplysninger" subtitle="Detaljer fra BBR." />
          <View style={styles.houseMenuInline}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Opdater BBR"
              disabled={isRefreshingPublicData}
              onPress={onRefreshPublicData}
              style={({ pressed }) => [
                styles.iconAction,
                pressed && !isRefreshingPublicData ? styles.secondaryButtonPressed : null,
                isRefreshingPublicData ? styles.disabled : null
              ]}
            >
              <MaterialCommunityIcons color={theme.primary} name="refresh" size={22} />
            </Pressable>
            <SecondaryButton label="‹ Tilbage" onPress={onBackToHouse} />
          </View>
        </View>
        <Card>
          {publicDataProfile ? (
            <>
              <Text accessibilityRole="header" style={styles.cardTitle}>{publicDataProfile.title}</Text>
              {publicDataProfile.subtitle ? (
                <Text style={styles.compactBodyText}>{publicDataProfile.subtitle}</Text>
              ) : null}
              <Text style={styles.metaText}>
                {publicDataProfile.sourceLabel} · {updatedAtLabel(publicDataProfile.fetchedAt)}
              </Text>
              {publicDataProfile.sections.map((section, index) => (
                <ProfileSection
                  key={section.key}
                  section={section}
                  defaultExpanded={index < 2}
                />
              ))}
              {publicDataRefreshMessage ? (
                <Text
                  style={[
                    styles.refreshMessageText,
                    publicDataRefreshMessage.tone === "success"
                      ? styles.successText
                      : styles.refreshWarningText
                  ]}
                >
                  {publicDataRefreshMessage.text}
                </Text>
              ) : null}
            </>
          ) : (
            <EmptyState
              compact
              title="Boligoplysninger hentes"
              body="Matriva viser detaljerne her, når BBR-profilen er klar."
            />
          )}
        </Card>
      </View>
    );
  }

  if (houseView === "improvements") {
    return (
      <View style={styles.stack}>
        <View style={styles.screenTitleRow}>
          <SecondaryButton label="‹ Tilbage" onPress={onBackToHouse} />
          <SectionHeader title="Forbedringer" subtitle="Husets historik, nyeste først." />
        </View>
        <PrimaryButton label="+ Tilføj forbedring" onPress={onOpenAddImprovement} />
        {isLoadingImprovements ? (
          <Card>
            <ActivityIndicator color={theme.primary} />
            <Text style={styles.compactBodyText}>Henter forbedringer...</Text>
          </Card>
        ) : improvements.length === 0 ? (
          <EmptyState
            title="Ingen forbedringer registreret endnu."
            body="Tilføj renoveringer og større ændringer, så husets historik følger med."
          />
        ) : (
          <View style={styles.taskList}>
            {[...improvements]
              .sort((a, b) => b.completedDate.localeCompare(a.completedDate) || b.createdAt.localeCompare(a.createdAt))
              .map((improvement) => (
              <ImprovementCard key={improvement.id} improvement={improvement} onPress={() => onOpenImprovement(improvement)} />
              ))}
          </View>
        )}
      </View>
    );
  }

  if (houseView === "improvementDetail") {
    const project = selectedImprovement;
    return <View style={styles.stack}><View style={styles.screenTitleRow}><SecondaryButton label="‹ Tilbage" onPress={onBackToHouse} /><SectionHeader title={project?.title ?? "Forbedring"} subtitle="Afsluttet forbedring" /></View>{project ? <SimpleImprovementDetail project={project} documents={houseDocuments} onUpdate={onUpdateProject} onDelete={onDeleteImprovement} onAttach={(documentId) => onLinkDocument({ documentId })} onDetach={onUnlinkDocument} pendingDocumentName={pendingDocumentName} pendingDocumentMimeType={pendingDocumentMimeType} onRemovePending={onRemovePendingDocument} onPickDocument={onPickImprovementDocument} onStartAddDocument={onStartAddDocument} onUploadPending={onUploadImprovementDocument} /> : <ActivityIndicator color={theme.primary} />}</View>;
  }

  if (houseView === "addImprovement") {
    return (
      <View style={styles.stack}>
        <View style={styles.screenTitleRow}>
          <SecondaryButton label="Tilbage" disabled={isSavingImprovement} onPress={onBackToHouse} />
          <SectionHeader title="Tilføj forbedring" subtitle="Gem en renovering eller større ændring." />
        </View>
        <Card variant="plain">
          <View style={styles.formSection}>
            <Text style={styles.label}>Titel</Text>
            <TextInput
              accessibilityLabel="Titel på forbedring"
              editable={!isSavingImprovement}
              onChangeText={onImprovementTitleChange}
              placeholder="Fx Nye vinduer"
              placeholderTextColor={theme.subtle}
              style={styles.input}
              value={improvementTitle}
            />
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Afsluttet dato</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Afsluttet dato"
              disabled={isSavingImprovement}
              onPress={onToggleImprovementDatePicker}
              style={styles.dateField}
            >
              <Text style={improvementDate ? styles.dateFieldValue : styles.dateFieldPlaceholder}>
                {improvementDate ? formatDisplayDate(improvementDate) : "Vælg dato"}
              </Text>
              <Text style={styles.dateFieldIcon}>⌄</Text>
            </Pressable>
            <DeadlineDatePicker
              title="Vælg afsluttet dato"
              visible={showImprovementDatePicker}
              selectedDate={improvementDate}
              onClose={onToggleImprovementDatePicker}
              onClear={() => {
                onImprovementDateChange("");
                onToggleImprovementDatePicker();
              }}
              onSelect={(value) => {
                onImprovementDateChange(value);
              }}
            />
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Kategori</Text>
            <View style={styles.choiceWrap}>
              {improvementCategories.map(([key, label]) => {
                const selected = improvementCategory === key;

                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={key}
                    disabled={isSavingImprovement}
                    onPress={() => onImprovementCategoryChange(selected ? "" : key)}
                    style={({ pressed }) => [
                      styles.choiceChip,
                      selected ? styles.choiceChipSelected : null,
                      pressed && !isSavingImprovement ? styles.choiceChipPressed : null
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected ? styles.choiceChipTextSelected : null
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Beskrivelse</Text>
            <TextInput
              accessibilityLabel="Beskrivelse af forbedring"
              editable={!isSavingImprovement}
              multiline
              onChangeText={onImprovementDescriptionChange}
              placeholder="Valgfrit"
              placeholderTextColor={theme.muted}
              style={[styles.input, styles.textArea]}
              value={improvementDescription}
            />
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Beløb i DKK</Text>
            <TextInput
              accessibilityLabel="Beløb i DKK"
              editable={!isSavingImprovement}
              keyboardType="decimal-pad"
              inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined}
              onChangeText={onImprovementCostChange}
              placeholder="0,00"
              placeholderTextColor={theme.subtle}
              style={styles.input}
              value={improvementCost}
            />
          </View>
          <View style={styles.formSection}><Text style={styles.label}>Dokumenter</Text>{pendingImprovementDocuments.map((document, index) => <PendingDocumentRow key={`${document.fileName}-${index}`} fileName={document.fileName} mimeType={document.mimeType === "application/pdf" ? "application/pdf" : "image/jpeg"} onRemove={() => onRemoveImprovementDocument(index)} />)}<SecondaryButton label="Tilføj dokument" disabled={isSavingImprovement} onPress={() => { if (onStartAddDocument(pendingImprovementDocuments.length)) showDocumentSourcePicker(onPickImprovementDocument); }} /><Text style={styles.metaText}>Dokumenttype: Forbedringsdokument</Text></View>
          {improvementFormError ? (
            <Text style={styles.errorText}>{improvementFormError}</Text>
          ) : null}
          <PrimaryButton
            label="Gem forbedring"
            loading={isSavingImprovement}
            disabled={isSavingImprovement}
            onPress={onSaveImprovement}
          />
        </Card>
      </View>
    );
  }

  const factMap = new Map(publicDataProfile?.topFacts.map((fact) => [fact.key, fact]));
  const buildingUseFact = publicDataProfile?.sections
    .find((section) => section.key === "primaryBuilding")
    ?.facts.find((fact) => fact.key === "use");
  const heatingSourceFact = publicDataProfile?.sections
    .find((section) => section.key === "heating")
    ?.facts.find((fact) => fact.key === "source");
  const latestImprovements = [...improvements]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const houseTypeValue = productHouseTypeValue(
    factMap.get("housing_type"),
    buildingUseFact
  );
  const totalAreaValue = productTotalAreaValue(
    factMap.get("residential_area")
  );
  const identityType =
    houseTypeValue !== "Ikke registreret"
      ? houseTypeValue
      : publicDataSummary?.primary.title ?? "Hus";

  return (
    <View style={styles.stack}>
      <View style={styles.houseDashboardHeader}>
        <View style={styles.screenTitleRow}>
          <SectionHeader title="Mit hus" />
          <HousePhotoMenu
            hasPhoto={!!housePhoto}
            isUploading={isUploadingPhoto}
            onAddPhoto={onAddHousePhoto}
            onTakePhoto={onTakeHousePhoto}
            onRemovePhoto={onRemoveHousePhoto}
            onRefreshPublicData={onRefreshPublicData}
          />
        </View>
        <HousePortrait address={house.addressLabel}
          photo={photoSource}
          detail={`${identityType} · ${updatedAtLabel(publicDataProfile?.fetchedAt ?? publicDataSummary?.fetchedAt)}`} />
        <View style={styles.houseIdentity}>
          {publicDataProfile?.status === "partial" || publicDataProfile?.status === "ambiguous" ? (
            <Text style={styles.houseStatusMeta}>
              {publicDataProfile.status === "ambiguous" ? "BBR kræver afklaring" : "Delvist BBR-opslag"}
            </Text>
          ) : null}
          {photoError ? <Text style={styles.errorText}>{photoError}</Text> : null}
        </View>
      </View>

      <View style={styles.overviewGrid}>
        {[
          ["Samlet areal", totalAreaValue],
          ["Byggeår", productFactValue(factMap.get("construction_year"))],
          ["Værelser", productFactValue(factMap.get("rooms"))]
        ].map(([label, value]) => <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.overviewFactCard}>
          <Text style={styles.overviewFactValue}>{value}</Text>
          <Text style={styles.metaText}>{label}</Text>
        </View>)}
      </View>
      <View>
        <InfoRow label="Varme" value={productHeatingValue(factMap.get("heating"), heatingSourceFact)} />
        <InfoRow label="Matrikel" value={productFactValue(factMap.get("cadastral_number"))} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Se alle boligoplysninger"
        onPress={onOpenDetails}
        style={({ pressed }) => [styles.linkRow, pressed ? styles.linkRowPressed : null]}
      >
        <Text style={styles.linkRowText}>Se alle boligoplysninger</Text>
        <Text style={styles.linkRowIcon}>›</Text>
      </Pressable>

      <View style={styles.sectionBlock}>
        <View style={styles.inlineSectionHeader}>
          <Text accessibilityRole="header" style={styles.inlineSectionTitle}>Forbedringer</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Se alle forbedringer"
            onPress={onOpenImprovements}
            style={({ pressed }) => [styles.textLinkButton, pressed ? styles.loginTextActionPressed : null]}
          >
            <Text style={styles.textLink}>Se alle</Text>
          </Pressable>
        </View>
        {isLoadingImprovements ? (
          <Card>
            <ActivityIndicator color={theme.primary} />
            <Text style={styles.compactBodyText}>Henter forbedringer...</Text>
          </Card>
        ) : latestImprovements.length > 0 ? (
          latestImprovements.map((improvement) => (
            <ImprovementCard key={improvement.id} improvement={improvement} onPress={() => onOpenImprovement(improvement)} />
          ))
        ) : (
          <EmptyState
            compact
            title="Ingen forbedringer registreret endnu."
            body="Tilføj renoveringer og større ændringer, så husets historik følger med."
          />
        )}
        <SecondaryButton label="+ Tilføj forbedring" onPress={onOpenAddImprovement} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Åbn dokumentarkiv"
        onPress={onOpenDocuments}
        style={({ pressed }) => [styles.documentArchiveRow, pressed ? styles.linkRowPressed : null]}
      >
        <View style={styles.taskTitleGroup}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Dokumentarkiv</Text>
          <Text style={styles.compactBodyText}>
            Se boligpapirer, kvitteringer og dokumentation
          </Text>
        </View>
        <Text style={styles.linkRowIcon}>›</Text>
      </Pressable>
    </View>
  );
}

function HousePhotoMenu({
  hasPhoto,
  isUploading,
  onAddPhoto,
  onTakePhoto,
  onRemovePhoto,
  onRefreshPublicData
}: {
  hasPhoto: boolean;
  isUploading: boolean;
  onAddPhoto: () => void;
  onTakePhoto: () => void;
  onRemovePhoto: () => void;
  onRefreshPublicData: () => void;
}) {
  const { theme, styles } = useStyles();
  const [expanded, setExpanded] = useState(false);
  const items = [
    { label: hasPhoto ? "Skift husfoto" : "Vælg husfoto", action: onAddPhoto },
    { label: "Tag husfoto", action: onTakePhoto },
    { label: "Opdatér BBR", action: onRefreshPublicData },
    ...(hasPhoto ? [{ label: "Fjern husfoto", action: onRemovePhoto }] : [])
  ];
  return <View style={styles.houseMenu}>
    <Pressable accessibilityRole="button" accessibilityLabel="Handlinger for huset"
      accessibilityState={{ expanded, disabled: isUploading }} disabled={isUploading}
      onPress={() => setExpanded(!expanded)} style={styles.iconAction}>
      {isUploading ? <ActivityIndicator color={theme.primary} /> :
        <MaterialCommunityIcons color={theme.primary} name="dots-horizontal" size={23} />}
    </Pressable>
    {expanded ? items.map(item =>
      <SecondaryButton compact key={item.label} label={item.label}
        onPress={() => { setExpanded(false); item.action(); }} />
    ) : null}
  </View>;
}

function ImprovementCard({ improvement, onPress = () => undefined }: { improvement: HouseImprovement; onPress?: () => void }) {
  const { styles } = useStyles();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.improvementCard}>
      <View style={styles.journalRow}>
        <JournalDate value={improvement.completedDate} />
        <View style={styles.taskTitleGroup}>
          <Text style={styles.taskRowTitle}>{improvement.title}</Text>
          <Text style={styles.metaText}>{improvementMeta(improvement)}</Text>
        </View>
        {improvement.category ? (
          <Pill>{improvementCategoryLabels[improvement.category]}</Pill>
        ) : null}
      </View>
    </Pressable>
  );
}

const maintenanceFilters: Array<{ key: MaintenanceFilter; label: string }> = [
  { key: "current", label: "Aktuelt" },
  { key: "spring", label: "Forår" },
  { key: "summer", label: "Sommer" },
  { key: "autumn", label: "Efterår" },
  { key: "winter", label: "Vinter" },
  { key: "all", label: "Alle" }
];

function taskMatchesFilter(task: MaintenanceTask, filter: MaintenanceFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "current") {
    const season = maintenanceTaskSeason(task);
    return (
      task.status === "overdue" ||
      task.status === "due" ||
      !!task.timing.daysOverdue ||
      (task.timing.daysUntilDue !== undefined && task.timing.daysUntilDue <= 30) ||
      isTaskInCurrentSeason(task) ||
      season === "all_year"
    );
  }

  return maintenanceTaskMatchesSeason(task, filter);
}

function currentMaintenanceSeason() {
  const month = new Date().getMonth() + 1;

  if (month === 12 || month <= 2) {
    return "winter";
  }

  if (month <= 5) {
    return "spring";
  }

  if (month <= 8) {
    return "summer";
  }

  return "autumn";
}

function isTaskInCurrentSeason(task: MaintenanceTask) {
  if (maintenanceTaskSeason(task) !== currentMaintenanceSeason()) {
    return false;
  }

  if (task.timing.type === "specific_deadline" && task.timing.dueDate) {
    return task.timing.dueDate.slice(0, 4) === todayDateOnly().slice(0, 4);
  }

  return true;
}

function isTaskInCurrentYear(task: MaintenanceTask) {
  if (task.timing.type !== "specific_deadline" || !task.timing.dueDate) {
    return true;
  }

  return task.timing.dueDate.slice(0, 4) === todayDateOnly().slice(0, 4);
}

function MaintenanceHistoryRow({
  entry,
  onPress
}: {
  entry: MaintenanceHistoryEntry;
  onPress?: () => void;
}) {
  const { styles } = useStyles();
  const meta = [
    formatDisplayDate(entry.completedDate),
    entry.priceAmountMinor !== null
      ? formatDkkPrice(entry.priceAmountMinor, entry.priceCurrency)
      : null,
    entry.note ? "Note tilføjet" : null
  ].filter(Boolean);

  const content = (
    <View style={styles.journalRow}>
      <JournalDate value={entry.completedDate} />
      <View style={styles.taskTitleGroup}>
        <Text style={styles.taskRowTitle}>{entry.title}</Text>
        <Text style={styles.metaText}>{meta.join(" · ")}</Text>
      </View>
    </View>
  );

  return onPress ? (
    <Pressable
      accessibilityLabel={`Åbn historik: ${entry.title}`}
      accessibilityRole="button"
      onPress={onPress}
    >
      {content}
    </Pressable>
  ) : (
    content
  );
}

type MaintenanceRecurrenceInterval = NonNullable<
  MaintenanceTask["recurrence"]
>["interval"];

const maintenanceRecurrenceOptions: ReadonlyArray<{
  key: MaintenanceRecurrenceInterval | "";
  label: string;
  detailLabel: string | null;
}> = [
  { key: "", label: "Gentages ikke", detailLabel: null },
  { key: "weekly", label: "Ugentlig", detailLabel: "Gentages ugentligt" },
  { key: "monthly", label: "Månedligt", detailLabel: "Gentages månedligt" },
  { key: "quarterly", label: "Hver 3. måned", detailLabel: "Gentages hver 3. måned" },
  { key: "half_yearly", label: "Hvert halve år", detailLabel: "Gentages hvert halve år" },
  { key: "yearly", label: "Årligt", detailLabel: "Gentages årligt" },
  { key: "every_2_years", label: "Hvert 2. år", detailLabel: "Gentages hvert 2. år" },
  { key: "every_3_years", label: "Hvert 3. år", detailLabel: "Gentages hvert 3. år" },
  { key: "every_5_years", label: "Hvert 5. år", detailLabel: "Gentages hvert 5. år" },
  { key: "every_10_years", label: "Hvert 10. år", detailLabel: "Gentages hvert 10. år" }
];

function recurrenceForInterval(
  interval: MaintenanceRecurrenceInterval | ""
): MaintenanceTask["recurrence"] {
  return interval ? { interval, anchor: "completed_date" } : null;
}

function recurrenceLabel(recurrence: MaintenanceTask["recurrence"]) {
  if (!recurrence) {
    return null;
  }

  return (
    maintenanceRecurrenceOptions.find((option) => option.key === recurrence.interval)
      ?.detailLabel ?? null
  );
}

function sourceLabel(source: MaintenanceTask["source"]) {
  if (source === "recommendation_accepted") {
    return "Oprettet ud fra Matrivas anbefaling";
  }

  if (source === "user_created") {
    return "Oprettet af dig";
  }

  return null;
}

function catalogPeriodLabel(item: MaintenanceCatalogItem) {
  if (item.recommendedPeriod.type === "all_year") {
    return "Hele året";
  }

  if (item.recommendedPeriod.type === "season") {
    return item.recommendedPeriod.season === "spring" ? "Forår" : "Efterår";
  }

  const monthNames = [
    "januar", "februar", "marts", "april", "maj", "juni",
    "juli", "august", "september", "oktober", "november", "december"
  ];

  return `${monthNames[item.recommendedPeriod.startMonth - 1]}-${monthNames[item.recommendedPeriod.endMonth - 1]}`;
}

function catalogRecurrenceLabel(item: MaintenanceCatalogItem) {
  return maintenanceRecurrenceOptions.find(
    (option) => option.key === item.defaultRecurrence.interval
  )?.label ?? "Efter behov";
}

const houseFactLabels: Record<string, string> = {
  "gutters.material": "Materiale på tagrender",
  "bbr.roof.material_code": "Tagmateriale",
  "bbr.facade.material_code": "Facademateriale",
  "bbr.ground.sewer": "Kloakforhold",
  "bbr.heating.type": "Varmeinstallation"
};

const houseComponentLabels: Record<string, string> = {
  basement: "Kælder eller krybekælder",
  drainage: "Dræn",
  facade: "Facade",
  heating_system: "Varmeanlæg",
  central_heating: "Centralvarme",
  district_heating: "Fjernvarmeunit",
  gas_boiler: "Gasfyr",
  oil_boiler: "Oliefyr",
  heat_pump: "Varmepumpe",
  mechanical_ventilation: "Mekanisk ventilation",
  ventilation: "Ventilationsanlæg",
  basement_ventilation: "Ventilation i kælder",
  heat_recovery: "Varmegenvinding",
  chimney: "Skorsten eller brændeovn",
  wood_stove: "Brændeovn",
  fireplace: "Pejs",
  roof: "Tag",
  solar_panels: "Solceller",
  wetroom: "Vådrum"
};

function houseFactLabel(factKey: string) {
  return houseFactLabels[factKey] ?? "Husoplysning";
}

function houseComponentLabel(componentKey: string) {
  return houseComponentLabels[componentKey] ?? "Husets installation";
}

function houseValueLabel(value: unknown) {
  if (value === undefined || value === null || value === "" || value === "unknown") {
    return "Ikke angivet";
  }

  if (typeof value === "boolean") {
    return value ? "Ja" : "Nej";
  }

  return String(value);
}

function houseFactValueLabel(factKey: string, value: unknown) {
  const labels: Record<string, string> = {
    copper: "Kobber",
    zinc: "Zink",
    plastic: "Plast",
    other: "Andet",
    unknown: "Ikke angivet"
  };

  if (factKey === "gutters.material" && typeof value === "string") {
    return labels[value] ?? value;
  }

  return houseValueLabel(value);
}

function componentStatusLabel(status: "present" | "absent" | "unknown" | undefined) {
  if (status === "present") return "Ja";
  if (status === "absent") return "Nej";
  return "Ikke angivet";
}

function HouseEnrichmentCard({
  catalogItem,
  houseFacts,
  isSaving,
  onSaveEnrichment
}: {
  catalogItem: MaintenanceCatalogItem;
  houseFacts: HouseFactsResponse | null;
  isSaving: boolean;
  onSaveEnrichment: (input: {
    kind: "fact" | "component";
    key: string;
    value?: string;
    status?: "present" | "absent" | "unknown";
  }) => void;
}) {
  const { theme, styles } = useStyles();
  const [enrichmentField, setEnrichmentField] = useState<string | null>(null);
  const [enrichmentValue, setEnrichmentValue] = useState("");

  useEffect(() => {
    setEnrichmentField(null);
    setEnrichmentValue("");
  }, [catalogItem.catalogKey, catalogItem.catalogVersion]);

  const componentKeys = catalogItem.applicability.type === "REQUIRES_COMPONENT"
    ? [
        ...(catalogItem.applicability.componentKey && catalogItem.applicability.componentKey !== LEGACY_COMPOSITE_COMPONENT_KEY
          ? [catalogItem.applicability.componentKey]
          : []),
        ...(catalogItem.applicability.requiresAll ?? []),
        ...(catalogItem.applicability.requiresAny ?? [])
      ].filter((key, index, keys) => keys.indexOf(key) === index)
    : catalogItem.applicability.type === "EXCLUDES_COMPONENT"
      ? [catalogItem.applicability.componentKey]
      : [];
  const enrichmentFields = catalogItem.applicability.type === "ENRICHED_BY_FACTS"
    ? catalogItem.applicability.factKeys.map((key) => ({ kind: "fact" as const, key }))
    : componentKeys.length > 0
      ? componentKeys.map((key) => ({ kind: "component" as const, key }))
      : [];

  if (enrichmentFields.length === 0) return null;

  const componentOptions: Array<{ label: string; status: "present" | "absent" | "unknown" }> = [
    { label: "Ja", status: "present" },
    { label: "Nej", status: "absent" },
    { label: "Ved ikke", status: "unknown" }
  ];
  const factOptions = enrichmentField === "gutters.material"
    ? ["Zink", "Plast", "Kobber", "Andet", "Ved ikke"]
    : [];

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.cardTitle}>Om dit hus</Text>
      <Text style={styles.compactBodyText}>
        Nu hvor opgaven er tilføjet, kan du udfylde oplysninger om dit hus. Det er frivilligt, og du kan altid fortsætte.
      </Text>
      <View style={styles.infoList}>
        {enrichmentFields.map((field) => {
          const fact = field.kind === "fact" ? houseFacts?.facts.find((candidate) => candidate.factKey === field.key) : null;
          const component = field.kind === "component" ? houseFacts?.components.find((candidate) => candidate.componentKey === field.key) : null;
          const value = field.kind === "fact"
            ? houseFactValueLabel(field.key, fact?.value)
            : componentStatusLabel(component?.status);
          const isOpen = enrichmentField === field.key;

          return (
            <View key={`${field.kind}:${field.key}`}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Rediger ${field.kind === "fact" ? houseFactLabel(field.key) : houseComponentLabel(field.key)}`}
                onPress={() => {
                  setEnrichmentField(isOpen ? null : field.key);
                  setEnrichmentValue(field.kind === "fact" ? houseFactValueLabel(field.key, fact?.value) : "");
                }}
                style={({ pressed }) => [styles.infoRow, pressed ? styles.linkRowPressed : null]}
              >
                <Text style={styles.infoLabel}>{field.kind === "fact" ? houseFactLabel(field.key) : houseComponentLabel(field.key)}</Text>
                <View style={styles.infoValueRow}>
                  <Text style={styles.infoValue}>{value}</Text>
                  <Text style={styles.linkRowIcon}>›</Text>
                </View>
              </Pressable>
              {isOpen ? (
                <View style={styles.enrichmentEditor}>
                  {field.kind === "component" ? (
                    <View style={styles.choiceWrap}>
                      {componentOptions.map((option) => (
                        <Pressable
                          accessibilityRole="button"
                          key={option.status}
                          disabled={isSaving}
                          onPress={() => onSaveEnrichment({ kind: "component", key: field.key, status: option.status })}
                          style={[styles.choiceChip, component?.status === option.status ? styles.choiceChipSelected : null]}
                        >
                          <Text style={[styles.choiceChipText, component?.status === option.status ? styles.choiceChipTextSelected : null]}>{option.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : factOptions.length > 0 ? (
                    <View style={styles.choiceWrap}>
                      {factOptions.map((option) => (
                        <Pressable
                          accessibilityRole="button"
                          key={option}
                          disabled={isSaving}
                          onPress={() => {
                            setEnrichmentValue(option);
                            onSaveEnrichment({ kind: "fact", key: field.key, value: option === "Ved ikke" ? "unknown" : option.toLowerCase() });
                          }}
                          style={[styles.choiceChip, enrichmentValue === option ? styles.choiceChipSelected : null]}
                        >
                          <Text style={[styles.choiceChipText, enrichmentValue === option ? styles.choiceChipTextSelected : null]}>{option}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.enrichmentInputRow}>
                      <TextInput
                        accessibilityLabel="Husoplysning"
                        editable={!isSaving}
                        onChangeText={setEnrichmentValue}
                        placeholder="Skriv det, du ved"
                        placeholderTextColor={theme.muted}
                        style={[styles.input, styles.enrichmentInput]}
                        value={enrichmentValue === "Ikke angivet" ? "" : enrichmentValue}
                      />
                      <SecondaryButton compact label="Gem" disabled={!enrichmentValue.trim() || isSaving} onPress={() => onSaveEnrichment({ kind: "fact", key: field.key, value: enrichmentValue.trim() })} />
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function MaintenanceCatalogScreen({
  items,
  tasks,
  onBack,
  onOpenItem
}: {
  items: MaintenanceCatalogItem[];
  tasks: MaintenanceTask[];
  onBack: () => void;
  onOpenItem: (item: MaintenanceCatalogItem) => void;
}) {
  const { theme, styles } = useStyles();
  const [scope, setScope] = useState<"recommended" | "all">("recommended");
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const scopedItems = scope === "recommended"
    ? items.filter((item) => item.relevance === "relevant" && !activeTaskForCatalogItem(tasks, item))
    : items;
  const searchedItems = normalizedSearchQuery
    ? scopedItems.filter((item) =>
        `${item.title} ${item.shortDescription}`.toLowerCase().includes(normalizedSearchQuery)
      )
    : scopedItems;
  const visibleItems = searchedItems;
  const relevanceLabel = (item: MaintenanceCatalogItem) =>
    item.relevance === "relevant"
      ? "Relevant for dit hus"
      : item.relevance === "possible"
        ? "Muligvis relevant"
        : "Ikke relevant ud fra dine husdata";

  const groupedItems = visibleItems.reduce<Record<string, MaintenanceCatalogItem[]>>((groups, item) => {
    const group = item.season === "all_year" ? "Hele året" : item.season === "spring" ? "Forår" : item.season === "autumn" ? "Efterår" : "Sommer";
    (groups[group] ??= []).push(item);
    return groups;
  }, {});

  return (
    <View style={styles.stack}>
      <SecondaryButton label="‹ Tilbage" onPress={onBack} />
      <SectionHeader title="Find opgaver" subtitle="Se vedligehold, der passer til dit hus." />
      <View style={styles.catalogSearchRow}>
        <TextInput
          accessibilityLabel="Søg efter opgave"
          onChangeText={setSearchQuery}
          placeholder="Søg efter opgave"
          placeholderTextColor={theme.muted}
          returnKeyType="search"
          style={[styles.input, styles.catalogSearchInput]}
          value={searchQuery}
        />
        {searchQuery ? (
          <SecondaryButton compact label="Ryd" onPress={() => setSearchQuery("")} />
        ) : null}
      </View>
      <View style={styles.maintenanceFilterGrid}>
        {(["recommended", "all"] as const).map((nextScope) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: scope === nextScope }}
            key={nextScope}
            onPress={() => setScope(nextScope)}
            style={[styles.filterChip, scope === nextScope ? styles.filterChipSelected : null]}
          >
            <Text style={[styles.filterChipText, scope === nextScope ? styles.filterChipTextSelected : null]}>
              {nextScope === "recommended" ? "Anbefalet til dit hus" : "Alle anbefalinger"}
            </Text>
          </Pressable>
        ))}
      </View>
      {visibleItems.length === 0 ? (
        <EmptyState
          title={normalizedSearchQuery ? "Ingen opgaver fundet" : "Ingen sikre match endnu"}
          body={normalizedSearchQuery ? "Prøv et andet søgeord eller vælg Alle anbefalinger." : "Hele kataloget er stadig tilgængeligt under Alle anbefalinger."}
        />
      ) : (
        <View style={styles.stack}>
          {Object.entries(groupedItems).map(([group, groupItems]) => (
            <View key={group} style={styles.taskList}>
              <Text style={styles.sectionEyebrow}>{group}</Text>
              {groupItems.map((item) => (
                (() => {
                  const activeTask = activeTaskForCatalogItem(tasks, item);

                  return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Åbn opgave: ${item.title}`}
                  key={`${item.catalogKey}:${item.catalogVersion}`}
                  onPress={() => onOpenItem(item)}
                  style={({ pressed }) => [styles.catalogRow, pressed ? styles.linkRowPressed : null]}
                >
                  <View style={styles.taskRowBody}>
                    <Text style={styles.taskRowTitle}>{item.title}</Text>
                    <Text style={styles.compactBodyText}>{item.shortDescription}</Text>
                    <Text style={styles.metaText}>{catalogRecurrenceLabel(item)} · {item.season === "all_year" ? "Hele året" : catalogPeriodLabel(item)}</Text>
                    <Text style={[styles.metaText, activeTask ? styles.successText : null]}>{activeTask ? "Allerede tilføjet til Mine opgaver" : relevanceLabel(item)}</Text>
                  </View>
                  <Text style={styles.linkRowIcon}>›</Text>
                </Pressable>
                  );
                })()
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function MaintenanceNavigation({ history, onSwitch }: { history: boolean; onSwitch: () => void }) {
  const { styles } = useStyles();
  return <View style={styles.maintenanceNavigation}>
    {["Aktive", "Historik"].map((label, index) => {
      const selected = history === (index === 1);
      return <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected }}
        onPress={selected ? undefined : onSwitch} style={[styles.maintenanceTab, selected ? styles.maintenanceTabSelected : null]}>
        <Text style={styles.menuText}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

function MaintenanceScreen({
  house,
  currentUserId,
  tasks,
  history,
  historyDetail,
  selectedTask,
  recommendations,
  filter,
  historyYearFilter,
  view,
  onFilterChange,
  onHistoryYearFilterChange,
  onOpenFullHistory,
  onOpenAllRecommendations,
  selectedRecommendation,
  catalogItems,
  selectedCatalogItem,
  houseFacts,
  onOpenCatalogItem,
  onSaveEnrichment,
  onOpenGuideForRecommendation,
  onOpenGuideForCatalogItem,
  onOpenGuideForTask,
  onBackToMaintenance,
  onOpenTaskDetail,
  onOpenHistoryDetail,
  onReverseHistory,
  isReversingHistory,
  historyReversalError,
  onUpdateTask,
  onDeleteTask,
  showForm,
  showDeadlinePicker,
  completingTaskId,
  title,
  description,
  deadline,
  price,
  recurrenceInterval,
  formError,
  isSaving,
  onShowForm,
  onCancelForm,
  onShowDeadlinePicker,
  onHideDeadlinePicker,
  onTitleChange,
  onDescriptionChange,
  onPriceChange,
  onRecurrenceIntervalChange,
  onDeadlineSelect,
  onDeadlineClear,
  onCompleteTask,
  onAcceptRecommendation,
  swipeHintSeen,
  onDismissSwipeHint,
  onSave,
  isEnrichmentSaving,
  onboarding,
  completionNoteTask,
  completionNote,
  completionDoNotAskAgain,
  completionModalError,
  onCompletionNoteChange,
  onCompletionDoNotAskAgainChange,
  onCancelCompletion,
  onSaveCompletion
}: {
  house: SavedHouse | null;
  currentUserId: string | null;
  tasks: MaintenanceTask[];
  history: MaintenanceHistoryEntry[];
  historyDetail: MaintenanceHistoryDetail | null;
  selectedTask: MaintenanceTask | null;
  recommendations: MaintenanceRecommendation[];
  filter: MaintenanceFilter;
  historyYearFilter: number | null;
  view: MaintenanceView;
  onFilterChange: (filter: MaintenanceFilter) => void;
  onHistoryYearFilterChange: (year: number | null) => void;
  onOpenFullHistory: () => void;
  onOpenAllRecommendations: () => void;
  selectedRecommendation: MaintenanceRecommendation | null;
  catalogItems: MaintenanceCatalogItem[];
  selectedCatalogItem: MaintenanceCatalogItem | null;
  houseFacts: HouseFactsResponse | null;
  onOpenCatalogItem: (item: MaintenanceCatalogItem) => void;
  onSaveEnrichment: (input: {
    kind: "fact" | "component";
    key: string;
    value?: string;
    status?: "present" | "absent" | "unknown";
  }) => void;
  onOpenGuideForRecommendation: (recommendation: MaintenanceRecommendation) => void;
  onOpenGuideForCatalogItem: (item: MaintenanceCatalogItem) => void;
  onOpenGuideForTask: (task: MaintenanceTask) => void;
  onBackToMaintenance: () => void;
  onOpenTaskDetail: (task: MaintenanceTask) => void;
  onOpenHistoryDetail: (entry: MaintenanceHistoryEntry) => void;
  onReverseHistory: (noteHandling: "keep_as_draft" | "discard") => void;
  isReversingHistory: boolean;
  historyReversalError: string | null;
  onUpdateTask: (task: MaintenanceTask, patch: { title?: string; description?: string | null; timing?: MaintenanceTask["timing"]; priceAmountMinor?: number | null; priceCurrency?: "DKK"; recurrence?: MaintenanceTask["recurrence"] }) => Promise<boolean>;
  onDeleteTask: (task: MaintenanceTask) => void;
  showForm: boolean;
  showDeadlinePicker: boolean;
  completingTaskId: TaskId | null;
  title: string;
  description: string;
  deadline: string;
  price: string;
  recurrenceInterval: MaintenanceRecurrenceInterval | "";
  formError: string | null;
  isSaving: boolean;
  onShowForm: () => void;
  onCancelForm: () => void;
  onShowDeadlinePicker: () => void;
  onHideDeadlinePicker: () => void;
  onTitleChange: (title: string) => void;
  onDescriptionChange: (description: string) => void;
  onPriceChange: (price: string) => void;
  onRecurrenceIntervalChange: (interval: MaintenanceRecurrenceInterval | "") => void;
  onDeadlineSelect: (deadline: string) => void;
  onDeadlineClear: () => void;
  onCompleteTask: (task: MaintenanceTask) => void;
  onAcceptRecommendation: (recommendation: MaintenanceRecommendation) => void;
  swipeHintSeen: boolean | null;
  onDismissSwipeHint: () => void;
  onSave: () => void;
  isEnrichmentSaving: boolean;
  onboarding: React.ComponentProps<typeof HouseOnboarding>;
  completionNoteTask: MaintenanceTask | null;
  completionNote: string;
  completionDoNotAskAgain: boolean;
  completionModalError: string | null;
  onCompletionNoteChange: (value: string) => void;
  onCompletionDoNotAskAgainChange: (value: boolean) => void;
  onCancelCompletion: () => void;
  onSaveCompletion: () => void;
}) {
  const { theme, styles } = useStyles();
  const [detailTitle, setDetailTitle] = useState("");
  const [detailDescription, setDetailDescription] = useState("");
  const [detailDeadline, setDetailDeadline] = useState("");
  const [detailPrice, setDetailPrice] = useState("");
  const [detailRecurrenceInterval, setDetailRecurrenceInterval] = useState<
    MaintenanceRecurrenceInterval | ""
  >("");
  const [showSeasonFilters, setShowSeasonFilters] = useState(false);
  const [isTaskEditing, setIsTaskEditing] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const detailChanged = Boolean(selectedTask && (
    detailTitle !== selectedTask.title || detailDescription !== (selectedTask.description ?? "") ||
    detailDeadline !== (selectedTask.timing.type === "specific_deadline" ? selectedTask.timing.dueDate ?? "" : "") ||
    detailPrice !== editablePriceValue(selectedTask.priceAmountMinor) || detailRecurrenceInterval !== (selectedTask.recurrence?.interval ?? "")
  ));
  const hasDraft = (isTaskEditing && detailChanged) || (showForm && Boolean(title.trim() || description.trim() || deadline || price || recurrenceInterval));
  useNavigationGuard(hasDraft, isSaving);
  const requestLeave = (leave: () => void) => { if (!isSaving) confirmDiscardChanges(hasDraft, leave); };
  const [showDetailDatePicker, setShowDetailDatePicker] = useState(false);
  const [openSwipeRowId, setOpenSwipeRowId] = useState<string | null>(null);
  const pendingEditTaskId = useRef<TaskId | null>(null);
  const [reverseModalVisible, setReverseModalVisible] = useState(false);
  const [reverseNoteHandling, setReverseNoteHandling] = useState<"keep_as_draft" | "discard">(
    historyDetail?.note?.trim() ? "keep_as_draft" : "discard"
  );

  useEffect(() => {
    if (view !== "main") {
      setOpenSwipeRowId(null);
    }
  }, [view]);

  function handleSwipeOpened(rowId: string) {
    setOpenSwipeRowId(rowId);
  }

  function openTaskForEditing(task: MaintenanceTask) {
    pendingEditTaskId.current = task.id;
    onOpenTaskDetail(task);
  }

  useEffect(() => {
    setDetailError(null);
    if (!selectedTask) {
      setDetailTitle("");
      setDetailDescription("");
      setDetailDeadline("");
      setDetailPrice("");
      setDetailRecurrenceInterval("");
      setIsTaskEditing(false);
      setShowDetailDatePicker(false);
      return;
    }

    setDetailTitle(selectedTask.title);
    setDetailDescription(selectedTask.description ?? "");
    setDetailDeadline(
      selectedTask.timing.type === "specific_deadline" ? selectedTask.timing.dueDate ?? "" : ""
    );
    setDetailPrice(editablePriceValue(selectedTask.priceAmountMinor));
    setDetailRecurrenceInterval(selectedTask.recurrence?.interval ?? "");
    setIsTaskEditing(pendingEditTaskId.current === selectedTask.id);
    pendingEditTaskId.current = null;
    setShowDetailDatePicker(false);
  }, [selectedTask?.id]);

  if (!house) {
    return (
      <View style={styles.stack}>
        <SectionHeader title="Vedligeholdelse" />
        <EmptyState
          title="Tilføj et hus først"
          body="Gem din adresse, før du opretter vedligeholdelsesopgaver."
        />
        <HouseOnboarding {...onboarding} />
      </View>
    );
  }

  const years = Array.from(
    new Set(history.map((entry) => Number(entry.completedDate.slice(0, 4))))
  ).sort((a, b) => b - a);
  const filteredHistory = history.filter(entry => !historyYearFilter || Number(entry.completedDate.slice(0, 4)) === historyYearFilter)
    .sort((a, b) => b.completedDate.localeCompare(a.completedDate));

  const completionSheet = (
    <CompletionNoteModal
        taskTitle={completionNoteTask?.title}
        doNotAskAgain={completionDoNotAskAgain}
        error={completionModalError}
        isSaving={completingTaskId !== null && completionNoteTask !== null}
        note={completionNote}
        onCancel={onCancelCompletion}
        onDoNotAskAgainChange={onCompletionDoNotAskAgainChange}
        onNoteChange={onCompletionNoteChange}
        onSave={onSaveCompletion}
        visible={!!completionNoteTask}
      />
  );

  if (view === "taskDetail" && selectedTask) {
    const taskCatalogItem = selectedTask.originCatalogKey
      ? catalogItems.find((item) =>
          item.catalogKey === selectedTask.originCatalogKey &&
          (!selectedTask.originCatalogVersion || item.catalogVersion === selectedTask.originCatalogVersion)
        ) ?? catalogItems.find((item) => item.catalogKey === selectedTask.originCatalogKey)
      : null;
    const recurrenceText = recurrenceLabel(selectedTask.recurrence);
    const sourceText = selectedTask.source === "user_created"
      ? formatSource(selectedTask, currentUserId)
      : sourceLabel(selectedTask.source);
    const dateText =
      selectedTask.timing.type === "specific_deadline" && selectedTask.timing.dueDate
        ? formatDisplayDate(selectedTask.timing.dueDate)
        : "Ingen dato";
    const priceText =
      selectedTask.priceAmountMinor !== null
        ? formatDkkPrice(selectedTask.priceAmountMinor, selectedTask.priceCurrency)
        : null;

    return (
      <View style={styles.stack}>
        {completionSheet}
        <SecondaryButton label="Tilbage" disabled={isSaving} onPress={() => requestLeave(onBackToMaintenance)} />
        {isTaskEditing ? (
          <View style={styles.taskList}>
            <Text style={styles.label}>Titel</Text>
            <TextInput
              editable={!isSaving} accessibilityLabel="Titel"
              onChangeText={setDetailTitle}
              style={styles.input}
              value={detailTitle}
            />
            <Text style={styles.label}>Note</Text>
            <TextInput
              editable={!isSaving} accessibilityLabel="Note"
              multiline
              onChangeText={setDetailDescription}
              style={[styles.input, styles.textArea]}
              value={detailDescription}
            />
            <Text style={styles.label}>Pris</Text>
            <View style={styles.priceInputRow}>
              <TextInput
                editable={!isSaving} accessibilityLabel="Pris"
                keyboardType="decimal-pad"
                inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined}
                onChangeText={setDetailPrice}
                placeholder="0,00"
                placeholderTextColor={theme.muted}
                style={[styles.input, styles.priceInput]}
                value={detailPrice}
              />
              <Text style={styles.metaText}>kr.</Text>
            </View>
            <Text style={styles.label}>Gentagelse</Text>
            <View style={styles.choiceWrap}>
              {maintenanceRecurrenceOptions.map((option) => {
                const selected = detailRecurrenceInterval === option.key;

                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    key={option.key || "none"}
                    disabled={isSaving} onPress={() => setDetailRecurrenceInterval(option.key)}
                    style={[styles.choiceChip, selected ? styles.choiceChipSelected : null]}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected ? styles.choiceChipTextSelected : null
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.label}>Deadline</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving} onPress={() => setShowDetailDatePicker(true)}
              style={styles.dateField}
            >
              <Text style={detailDeadline ? styles.dateFieldValue : styles.dateFieldPlaceholder}>
                {detailDeadline ? formatDisplayDate(detailDeadline) : "Vælg dato"}
              </Text>
              <Text style={styles.dateFieldIcon}>⌄</Text>
            </Pressable>
            <DeadlineDatePicker
              visible={showDetailDatePicker}
              selectedDate={detailDeadline}
              onClose={() => setShowDetailDatePicker(false)}
              onClear={() => {
                setDetailDeadline("");
                setShowDetailDatePicker(false);
              }}
              onSelect={(value) => {
                setDetailDeadline(value);
                setShowDetailDatePicker(false);
              }}
            />
            {detailError ? <InlineMessage message={detailError} tone="error" /> : null}
            <View style={[styles.buttonRow, styles.compactFormActions]}>
              <PrimaryButton
                compact
                label="Gem"
                loading={isSaving}
                onPress={async () => {
                  const parsedPrice = parseDanishPriceInput(detailPrice);

                  if (!parsedPrice.ok) {
                    Alert.alert("Pris", priceInputErrorMessage(parsedPrice.code));
                    return;
                  }

                  setDetailError(null);
                  const saved = await onUpdateTask(selectedTask, {
                    title: detailTitle,
                    description: detailDescription.trim() ? detailDescription : null,
                    timing: detailDeadline
                      ? { type: "specific_deadline", dueDate: detailDeadline }
                      : { type: "none" },
                    priceAmountMinor: parsedPrice.amountMinor,
                    priceCurrency: "DKK",
                    recurrence: recurrenceForInterval(detailRecurrenceInterval)
                  });
                  if (saved) setIsTaskEditing(false);
                  else setDetailError("Opgaven blev ikke gemt. Dine ændringer er bevaret. Prøv at gemme igen.");
                }}
              />
              <SecondaryButton
                compact
                label="Annuller"
                disabled={isSaving}
                onPress={() => confirmDiscardChanges(detailChanged, () => {
                  setDetailTitle(selectedTask.title);
                  setDetailDescription(selectedTask.description ?? "");
                  setDetailDeadline(
                    selectedTask.timing.type === "specific_deadline"
                      ? selectedTask.timing.dueDate ?? ""
                      : ""
                  );
                  setDetailPrice(editablePriceValue(selectedTask.priceAmountMinor));
                  setDetailRecurrenceInterval(selectedTask.recurrence?.interval ?? "");
                  setIsTaskEditing(false);
                  setDetailError(null);
                })}
              />
            </View>
          </View>
        ) : (
          <View style={styles.taskDetailCard}>
            <View style={styles.taskDetailHeader}>
              <Text accessibilityRole="header" style={[styles.detailTitle, styles.taskDetailTitle]}>
                {selectedTask.title}
              </Text>
              <Pill>{formatStatus(selectedTask.status)}</Pill>
            </View>
            {sourceText ? <Text style={styles.taskTiming}>{sourceText}</Text> : null}
            <InfoRow label="Frist" value={dateText} />
            {selectedTask.description ? (
              <Text style={styles.compactBodyText}>{selectedTask.description}</Text>
            ) : null}
            {selectedTask.guideVersionId ? <SecondaryButton label="Læs vejledning" onPress={() => onOpenGuideForTask(selectedTask)} /> : null}
            {priceText ? <Text style={styles.metaText}>Pris · {priceText}</Text> : null}
            {recurrenceText ? (
              <View style={styles.pillRow}>
                <Text style={styles.compactBodyText}>{recurrenceText}</Text>
              </View>
            ) : null}
            {isActiveMaintenanceTask(selectedTask) ? <PrimaryButton label="Markér som udført"
              disabled={isSaving || !!completingTaskId} onPress={() => onCompleteTask(selectedTask)} /> : null}
          </View>
        )}
        {taskCatalogItem ? (
          <HouseEnrichmentCard
            catalogItem={taskCatalogItem}
            houseFacts={houseFacts}
            isSaving={isEnrichmentSaving}
            onSaveEnrichment={onSaveEnrichment}
          />
        ) : null}
        {!isTaskEditing ? (
          <View style={styles.compactActionRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setIsTaskEditing(true)}
              style={({ pressed }) => [
                styles.compactActionButton,
                pressed ? styles.secondaryButtonPressed : null
              ]}
            >
              <Text style={styles.compactActionText}>Rediger</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onDeleteTask(selectedTask)}
              style={({ pressed }) => [
                styles.compactActionButton,
                styles.compactDangerButton,
                pressed ? styles.compactDangerButtonPressed : null
              ]}
            >
              <Text style={[styles.compactActionText, styles.compactDangerText]}>
                Slet opgave
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  }

  if (view === "recommendationDetail") {
    const catalogItem = selectedCatalogItem ?? (selectedRecommendation
      ? catalogItems.find((item) => item.catalogKey === selectedRecommendation.catalogKey)
      : null);
    const matchingRecommendation = selectedRecommendation ?? (catalogItem
      ? recommendations.find((recommendation) => recommendation.catalogKey === catalogItem.catalogKey)
      : null);
    const activeTask = catalogItem ? activeTaskForCatalogItem(tasks, catalogItem) : null;

    if (!catalogItem && !selectedRecommendation) {
      return (
        <View style={styles.stack}>
          <SecondaryButton label="Tilbage" disabled={isSaving} onPress={() => requestLeave(onBackToMaintenance)} />
          <EmptyState title="Opgaven blev ikke fundet" body="Prøv at åbne kataloget igen." />
        </View>
      );
    }

    const title = catalogItem?.title ?? selectedRecommendation?.title ?? "Vedligehold";
    const description = catalogItem?.shortDescription ?? selectedRecommendation?.description ?? "";
    const timingLabel = catalogItem
      ? `${catalogRecurrenceLabel(catalogItem)} · ${catalogPeriodLabel(catalogItem)}`
      : selectedRecommendation?.recommendedTimingLabel ?? "";
    const relevance = catalogItem?.relevance ?? "relevant";
    const relevanceText = relevance === "relevant"
      ? "Relevant for dit hus"
      : relevance === "possible"
        ? "Muligvis relevant"
        : "Ikke relevant ud fra dine husoplysninger";
    return (
      <View style={styles.stack}>
        <SecondaryButton label="Tilbage" disabled={isSaving} onPress={() => requestLeave(onBackToMaintenance)} />
        <SectionHeader title={title} subtitle="Vedligehold for dit hus" />
        <Card>
          <Text style={styles.detailTitle}>{title}</Text>
          <Text style={styles.compactBodyText}>{description}</Text>
          <View style={styles.infoList}>
            <InfoRow label="Anbefalet interval" value={timingLabel} />
            <InfoRow label="Vurdering" value={activeTask ? "Allerede tilføjet til Mine opgaver" : relevanceText} />
          </View>
          {selectedRecommendation?.why ? <Text style={styles.metaText}>{selectedRecommendation.why}</Text> : null}
        </Card>
        {catalogItem?.guideTemplateId ? (
          <SecondaryButton
            label="Læs vejledning"
            onPress={() => matchingRecommendation
              ? onOpenGuideForRecommendation(matchingRecommendation)
              : onOpenGuideForCatalogItem(catalogItem)}
          />
        ) : null}
        {activeTask ? (
          <SecondaryButton compact label="Åbn i Mine opgaver" onPress={() => onOpenTaskDetail(activeTask)} />
        ) : relevance === "not_relevant" ? (
          <Text style={styles.metaText}>Oplysningerne kan ændres ovenfor, hvis Matriva tager fejl.</Text>
        ) : matchingRecommendation ? (
          <PrimaryButton compact label="Føj til Mine opgaver" loading={isSaving} onPress={() => onAcceptRecommendation(matchingRecommendation)} />
        ) : (
          <Text style={styles.metaText}>Denne anbefaling kan føjes til dine opgaver, når den er relevant for huset.</Text>
        )}
      </View>
    );
  }

  if (view === "catalog") {
    return <MaintenanceCatalogScreen items={catalogItems} tasks={tasks} onBack={onBackToMaintenance} onOpenItem={onOpenCatalogItem} />;
  }

  if (view === "historyDetail" && historyDetail) {
    const detailMeta = [
      historyDetail.note,
      historyDetail.priceAmountMinor !== null
        ? `Pris · ${formatDkkPrice(historyDetail.priceAmountMinor, historyDetail.priceCurrency)}`
        : null
    ].filter(Boolean);
    const recurrenceText = recurrenceLabel(historyDetail.recurrence);
    const sourceText = sourceLabel(historyDetail.source);

    return (
      <View style={styles.stack}>
        <ReverseMaintenanceModal
          error={historyReversalError}
          isSaving={isReversingHistory}
          note={historyDetail.note}
          noteHandling={reverseNoteHandling}
          onCancel={() => {
            if (!isReversingHistory) {
              setReverseModalVisible(false);
            }
          }}
          onNoteHandlingChange={setReverseNoteHandling}
          onSave={() => onReverseHistory(reverseNoteHandling)}
          recurring={historyDetail.recurrence !== null}
          visible={reverseModalVisible}
        />
        <SecondaryButton label="Tilbage" disabled={isSaving} onPress={() => requestLeave(onBackToMaintenance)} />
        <SectionHeader title={historyDetail.title} subtitle={formatDisplayDate(historyDetail.completedDate)} />
        {detailMeta.length > 0 ? (
          <View style={styles.taskList}>
            <Text style={styles.sectionEyebrow}>Detaljer</Text>
            {detailMeta.map((item) => (
              <Text key={item} style={styles.compactBodyText}>
                {item}
              </Text>
            ))}
          </View>
        ) : null}
        {recurrenceText ? (
          <View style={styles.taskList}>
            <Text style={styles.sectionEyebrow}>Gentagelse</Text>
            <Text style={styles.compactBodyText}>{recurrenceText}</Text>
          </View>
        ) : null}
        {sourceText && historyDetail.source !== "user_created" ? (
          <View style={styles.taskList}>
            <Text style={styles.sectionEyebrow}>Kilde</Text>
            <Text style={styles.compactBodyText}>{sourceText}</Text>
          </View>
        ) : null}
        <PrimaryButton
          label="Læg opgaven tilbage"
          onPress={() => {
            setReverseNoteHandling(historyDetail.note?.trim() ? "keep_as_draft" : "discard");
            setReverseModalVisible(true);
          }}
        />
      </View>
    );
  }

  if (view === "history") {
    return (
      <View style={styles.stack}>
        <SectionHeader title="Vedligehold" />
        <MaintenanceNavigation history onSwitch={onBackToMaintenance} />
        <Text accessibilityRole="header" style={styles.cardTitle}>Historik</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <View style={styles.filterChipRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onHistoryYearFilterChange(null)}
              style={[styles.filterChip, historyYearFilter === null ? styles.filterChipSelected : null]}
            >
              <Text style={[styles.filterChipText, historyYearFilter === null ? styles.filterChipTextSelected : null]}>
                Alle år
              </Text>
            </Pressable>
            {years.map((year) => (
              <Pressable
                accessibilityRole="button"
                key={year}
                onPress={() => onHistoryYearFilterChange(year)}
                style={[styles.filterChip, historyYearFilter === year ? styles.filterChipSelected : null]}
              >
                <Text style={[styles.filterChipText, historyYearFilter === year ? styles.filterChipTextSelected : null]}>
                  {year}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <View style={styles.taskList}>
          {filteredHistory.length > 0 ? (
            filteredHistory.map((entry, index) => {
              const month = entry.completedDate.slice(0, 7);
              const startsMonth = filteredHistory[index - 1]?.completedDate.slice(0, 7) !== month;
              return <View key={entry.id}>
                {startsMonth ? <Text accessibilityRole="header" style={styles.sectionEyebrow}>
                  {dateFromDateOnly(entry.completedDate).toLocaleDateString("da-DK", { month: "long", year: "numeric" })}
                </Text> : null}
                <MaintenanceHistoryRow entry={entry} onPress={() => onOpenHistoryDetail(entry)} />
              </View>;
            })
          ) : (
            <EmptyState
              title="Ingen historik matcher filteret"
              body="Vælg et andet år."
            />
          )}
        </View>
      </View>
    );
  }

  const activeTasks = tasks.filter(isActiveMaintenanceTask);
  const filteredTasks = activeTasks.filter((task) => taskMatchesFilter(task, filter));
  const seenTaskIds = new Set<TaskId>();
  const takeSectionTasks = (sectionTasks: MaintenanceTask[]) =>
    sectionTasks.filter((task) => {
      if (seenTaskIds.has(task.id)) {
        return false;
      }

      seenTaskIds.add(task.id);
      return true;
    });
  const overdueTasks = takeSectionTasks(
    activeTasks.filter(isTaskOverdueForDisplay).sort(compareMaintenanceTasksByDueDate)
  );
  const soonTasks = takeSectionTasks(
    filteredTasks.filter(
      (task) =>
        task.timing.daysUntilDue !== undefined &&
        task.timing.daysUntilDue <= 30
    ).sort(compareMaintenanceTasksByDueDate)
  );
  const seasonalTasks = takeSectionTasks(
    filteredTasks.filter(
      (task) => {
        const season = maintenanceTaskSeason(task);

        if (filter === "current" || filter === "all") {
          return isTaskInCurrentSeason(task);
        }

        return season === filter && isTaskInCurrentYear(task);
      }
    ).sort(compareMaintenanceTasksByDueDate)
  );
  const laterTasks = takeSectionTasks(filteredTasks).sort(compareMaintenanceTasksByDueDate);


  return (
    <View style={styles.stack}>
      {completionSheet}
      <View style={styles.screenTitleRow}>
        <SectionHeader
          title="Vedligehold"
          subtitle={
            activeTasks.length === 1
              ? "1 opgave for dit hus."
              : `${activeTasks.length} opgaver for dit hus.`
          }
        />
        {!showForm ? <SecondaryButton label="Opret opgave" onPress={onShowForm} /> : null}
      </View>

      {!showForm ? <MaintenanceNavigation history={false} onSwitch={onOpenFullHistory} /> : null}

      {swipeHintSeen === false && activeTasks.length > 0 ? (
        <View
          accessibilityLabel="Swipe til højre for en positiv handling og til venstre for flere muligheder"
          style={styles.swipeHint}
        >
          <Text style={styles.swipeHintText}>
            Swipe til højre for en positiv handling og til venstre for flere muligheder.
          </Text>
          <Pressable
            accessibilityLabel="Luk swipe-tip"
            accessibilityRole="button"
            onPress={onDismissSwipeHint}
            style={({ pressed }) => [styles.swipeHintClose, pressed ? styles.swipeHintClosePressed : null]}
          >
            <Text style={styles.swipeHintCloseText}>Luk</Text>
          </Pressable>
        </View>
      ) : null}

      {!showForm ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSeasonFilters }}
        style={styles.seasonFilterButton} onPress={() => setShowSeasonFilters(!showSeasonFilters)}>
        <Text style={styles.textLink}>Periode · {maintenanceFilters.find(option => option.key === filter)?.label}</Text>
      </Pressable> : null}
      {!showForm && showSeasonFilters ? (
      <View style={styles.maintenanceFilterGrid}>
        {maintenanceFilters.map((item) => {
          const selected = item.key === filter;

          return (
            <Pressable
              accessibilityRole="button"
              key={item.key}
              accessibilityState={{ selected }}
              onPress={() => onFilterChange(item.key)}
              style={[styles.filterChip, selected ? styles.filterChipSelected : null]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selected ? styles.filterChipTextSelected : null
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      ) : null}

      {showForm ? (
        <Card variant="plain">
          <View style={styles.formHeader}>
            <View>
              <Text accessibilityRole="header" style={styles.cardTitle}>Ny vedligeholdelsesopgave</Text>
              <Text style={styles.compactBodyText}>
                Tilføj titel, eventuel note, pris, gentagelse og deadline.
              </Text>
            </View>
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Titel</Text>
            <TextInput
              accessibilityLabel="Titel"
              editable={!isSaving}
              onChangeText={onTitleChange}
              placeholder="Fx Rens tagrender"
              placeholderTextColor={theme.muted}
              style={styles.input}
              value={title}
            />
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Beskrivelse</Text>
            <TextInput
              accessibilityLabel="Beskrivelse"
              editable={!isSaving}
              multiline
              onChangeText={onDescriptionChange}
              placeholder="Valgfrit"
              placeholderTextColor={theme.muted}
              style={[styles.input, styles.textArea]}
              value={description}
            />
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Pris</Text>
            <View style={styles.priceInputRow}>
              <TextInput
                accessibilityLabel="Pris"
                editable={!isSaving}
                keyboardType="decimal-pad"
                inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined}
                onChangeText={onPriceChange}
                placeholder="0,00"
                placeholderTextColor={theme.muted}
                style={[styles.input, styles.priceInput]}
                value={price}
              />
              <Text style={styles.metaText}>kr.</Text>
            </View>
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Gentagelse</Text>
            <View style={styles.choiceWrap}>
              {maintenanceRecurrenceOptions.map((option) => {
                const selected = recurrenceInterval === option.key;

                return (
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    key={option.key || "none"}
                    onPress={() => onRecurrenceIntervalChange(option.key)}
                    style={[
                      styles.choiceChip,
                      selected ? styles.choiceChipSelected : null,
                      isSaving ? styles.disabled : null
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected ? styles.choiceChipTextSelected : null
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.formSection}>
            <Text style={styles.label}>Deadline</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={onShowDeadlinePicker}
              style={({ pressed }) => [
                styles.dateField,
                pressed && !isSaving ? styles.dateFieldPressed : null,
                isSaving ? styles.disabled : null
              ]}
            >
              <View style={styles.dateFieldTextGroup}>
                <Text style={deadline ? styles.dateFieldValue : styles.dateFieldPlaceholder}>
                  {deadline ? formatDisplayDate(deadline) : "Vælg dato"}
                </Text>
              </View>
              <Text style={styles.dateFieldIcon}>⌄</Text>
            </Pressable>
            {deadline ? (
              <Pressable
                accessibilityRole="button"
                disabled={isSaving}
                onPress={onDeadlineClear}
                style={({ pressed }) => [
                  styles.clearDateButton,
                  pressed && !isSaving ? styles.clearDateButtonPressed : null,
                  isSaving ? styles.disabled : null
                ]}
              >
                <Text style={styles.clearDateText}>Fjern dato</Text>
              </Pressable>
            ) : null}
          </View>
          {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
          <View style={[styles.buttonRow, styles.compactFormActions]}>
            <SecondaryButton
              compact
              label="Annuller"
              disabled={isSaving}
              onPress={() => requestLeave(onCancelForm)}
            />
            <PrimaryButton compact label="Gem opgave" loading={isSaving} onPress={onSave} />
          </View>
        </Card>
      ) : null}

      <DeadlineDatePicker
        visible={showDeadlinePicker}
        selectedDate={deadline}
        onClose={onHideDeadlinePicker}
        onClear={onDeadlineClear}
        onSelect={onDeadlineSelect}
      />

      {activeTasks.length === 0 ? (
        <EmptyState
          title="Ingen aktive opgaver"
          body="Dine kommende og forfaldne opgaver vises her. Du kan finde nye forslag under Find opgaver."
        />
      ) : (
        <View style={styles.stack}>
          {overdueTasks.length > 0 ? (
            <MaintenanceSection
              completingTaskId={completingTaskId}
              currentUserId={currentUserId}
              onCompleteTask={onCompleteTask}
              onDeleteTask={onDeleteTask}
              onEditTask={openTaskForEditing}
              onOpenTask={onOpenTaskDetail}
              onSwipeOpen={handleSwipeOpened}
              openSwipeRowId={openSwipeRowId}
              tasks={overdueTasks}
              title="Overskredne"
            />
          ) : null}
          {soonTasks.length > 0 ? (
            <MaintenanceSection
              completingTaskId={completingTaskId}
              currentUserId={currentUserId}
              onCompleteTask={onCompleteTask}
              onDeleteTask={onDeleteTask}
              onEditTask={openTaskForEditing}
              onOpenTask={onOpenTaskDetail}
              onSwipeOpen={handleSwipeOpened}
              openSwipeRowId={openSwipeRowId}
              tasks={soonTasks}
              title="Snart"
            />
          ) : null}
          {seasonalTasks.length > 0 ? (
            <MaintenanceSection
              completingTaskId={completingTaskId}
              currentUserId={currentUserId}
              onCompleteTask={onCompleteTask}
              onDeleteTask={onDeleteTask}
              onEditTask={openTaskForEditing}
              onOpenTask={onOpenTaskDetail}
              onSwipeOpen={handleSwipeOpened}
              openSwipeRowId={openSwipeRowId}
              tasks={seasonalTasks}
              title="Denne sæson"
            />
          ) : null}
          {laterTasks.length > 0 ? (
            <MaintenanceSection
              completingTaskId={completingTaskId}
              currentUserId={currentUserId}
              onCompleteTask={onCompleteTask}
              onDeleteTask={onDeleteTask}
              onEditTask={openTaskForEditing}
              onOpenTask={onOpenTaskDetail}
              onSwipeOpen={handleSwipeOpened}
              openSwipeRowId={openSwipeRowId}
              tasks={laterTasks}
              title="Senere"
            />
          ) : null}
        </View>
      )}

      <FindTasksLinkRow onPress={onOpenAllRecommendations} />
    </View>
  );
}

function MaintenanceSection({
  title,
  tasks,
  currentUserId,
  completingTaskId,
  onCompleteTask,
  onOpenTask,
  onEditTask,
  onDeleteTask,
  openSwipeRowId,
  onSwipeOpen
}: {
  title: string;
  tasks: MaintenanceTask[];
  currentUserId: string | null;
  completingTaskId: TaskId | null;
  onCompleteTask: (task: MaintenanceTask) => void;
  onOpenTask: (task: MaintenanceTask) => void;
  onEditTask: (task: MaintenanceTask) => void;
  onDeleteTask: (task: MaintenanceTask) => void;
  openSwipeRowId: string | null;
  onSwipeOpen: (rowId: string) => void;
}) {
  const { styles } = useStyles();
  return (
    <View style={styles.taskList}>
      <Text style={styles.sectionEyebrow}>{title}</Text>
      {tasks.map((task) => (
        <TaskRow
          completing={completingTaskId === task.id}
          currentUserId={currentUserId}
          key={task.id}
          onComplete={onCompleteTask}
          onDelete={onDeleteTask}
          onEdit={onEditTask}
          onOpen={onOpenTask}
          onSwipeOpen={onSwipeOpen}
          openRowId={openSwipeRowId}
          task={task}
        />
      ))}
    </View>
  );
}


function WelcomeScreen({
  onCreateProfile,
  onLogin
}: {
  onCreateProfile: () => void;
  onLogin: () => void;
}) {
  const { styles, isDark } = useStyles();
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const isCompact = windowHeight < 760;
  return (
    <View style={styles.welcomeBackground}>
      <Image accessible={false} blurRadius={20} source={welcomeHeroImage} resizeMode="cover" style={styles.photoLayer} />
      <Image accessibilityIgnoresInvertColors accessible={false} source={welcomeHeroImage} resizeMode="contain" style={styles.photoLayer} />
      {isDark ? <View pointerEvents="none" style={styles.welcomeNight} /> : null}
      <Image accessible={false} source={welcomeBottomFadeImage} resizeMode="stretch" style={styles.welcomeFade} />
      <SafeAreaView style={styles.welcomeSafeArea}>
        <ScrollView
          bounces={false}
          contentContainerStyle={[
            styles.welcomeContent,
            isCompact ? styles.welcomeContentCompact : null
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.welcomeBrand}>
            <Image
              accessibilityElementsHidden
              resizeMode="contain"
              source={matrivaSymbol}
              style={styles.welcomeHouseMark}
            />

            <Text style={styles.welcomeWordmark}>MATRIVA</Text>
            <Text accessibilityRole="header" style={styles.welcomeTagline}>Husets journal</Text>
          </View>

          <View style={styles.welcomeBottom}>
            <View style={styles.welcomeActions}>
              <Pressable
                accessibilityHint="Åbner login med din e-mailadresse"
                accessibilityRole="button"
                onPress={onLogin}
                style={({ pressed }) => [
                  styles.welcomePrimaryButton,
                  pressed ? styles.welcomePrimaryButtonPressed : null
                ]}
              >
                <View style={styles.welcomeButtonContent}>
                  <Text style={styles.welcomePrimaryButtonText}>Log ind</Text>
                </View>
              </Pressable>

              <Pressable
                accessibilityHint="Opretter en ny Matriva-profil"
                accessibilityRole="button"
                onPress={onCreateProfile}
                style={({ pressed }) => [
                  styles.welcomeSecondaryButton,
                  pressed ? styles.welcomeSecondaryButtonPressed : null
                ]}
              >
                <View style={styles.welcomeButtonContent}>
                  <Text style={styles.welcomeSecondaryButtonText}>Opret konto</Text>
                </View>
              </Pressable>

            </View>

            <View style={[styles.welcomeLegalContainer, fontScale > 1.3 || windowHeight < 540 ? styles.welcomeLegalBacking : null]}>
              <Text style={styles.welcomeLegal}>
                Ved at fortsætte accepterer du Matrivas{" "}
                <Text
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL("https://matriva.dk")}
                  style={styles.welcomeLegalLink}
                >
                  brugsvilkår
                </Text>{" "}og{" "}
                <Text
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL("https://matriva.dk")}
                  style={styles.welcomeLegalLink}
                >
                  privatlivspolitik
                </Text>.
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function LoginScreen({
  mode,
  error,
  email,
  message,
  devMagicLink,
  isLoading,
  onBack,
  onEmailChange,
  onRequestLink,
  onOpenDevLink
}: {
  error: string | null;
  mode: Exclude<UnauthenticatedStep, "welcome">;
  email: string;
  message: string | null;
  devMagicLink: string | null;
  isLoading: boolean;
  onBack: () => void;
  onEmailChange: (value: string) => void;
  onRequestLink: () => void;
  onOpenDevLink: (url: string) => void;
}) {
  const { styles, theme } = useStyles();
  const isCreateMode = mode === "create";

  return (
    <View style={styles.stack}>
      <View style={styles.emailHeader}>
        <SecondaryButton label="Tilbage" disabled={isLoading} onPress={onBack} />
        <View style={styles.authIcon}><MaterialCommunityIcons accessibilityElementsHidden color={theme.accent} size={29} name="email-outline" /></View>
        <SectionHeader
          title={isCreateMode ? "Opret din Matriva-profil" : "Log ind"}
          subtitle={
            isCreateMode
              ? "Indtast din e-mail. Vi sender dig et sikkert link – ingen adgangskode nødvendig."
              : "Vi sender et loginlink til den e-mail, du brugte, da du oprettede din profil."
          }
        />
      </View>
      <Card>
        <View style={styles.formSection}>
          <Text style={styles.label}>E-mail</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="email"
            keyboardType="email-address"
            onChangeText={onEmailChange}
            placeholder="dig@example.dk"
            style={styles.input}
            value={email}
          />
        </View>
        {error ? <InlineMessage title="Login kunne ikke gennemføres" message={error} tone="error" /> : null}
        <PrimaryButton
          label={isCreateMode ? "Send mig linket" : error ? "Send loginlink igen" : "Send loginlink"}
          loading={isLoading}
          disabled={isLoading}
          onPress={onRequestLink}
        />
        {message ? <Text style={styles.bodyText}>{message}</Text> : null}
        {devMagicLink ? (
          <SecondaryButton label="Åbn udviklingslink" onPress={() => onOpenDevLink(devMagicLink)} />
        ) : null}
        <Text style={styles.authVersion}>
          {formatAppVersionLabel(matrivaApiConfig.appVersion, matrivaApiConfig.appBuild)}
        </Text>
      </Card>
    </View>
  );
}

function ProfileOnboardingScreen({
  user,
  firstName,
  lastName,
  isSaving,
  onFirstNameChange,
  onLastNameChange,
  onSave
}: {
  user: CurrentUser;
  firstName: string;
  lastName: string;
  isSaving: boolean;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onSave: () => void;
}) {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <SectionHeader title="Din profil" subtitle="Fortæl Matriva, hvad vi skal kalde dig." />
      <Card>
        <InfoRow label="Email" value={user.email} />
        <View style={styles.formSection}>
          <Text style={styles.label}>Fornavn</Text>
          <TextInput
            autoCapitalize="words"
            autoComplete="given-name"
            onChangeText={onFirstNameChange}
            placeholder="Dit fornavn"
            style={styles.input}
            value={firstName}
          />
          <Text style={styles.label}>Efternavn</Text>
          <TextInput
            autoCapitalize="words"
            autoComplete="family-name"
            onChangeText={onLastNameChange}
            placeholder="Dit efternavn"
            style={styles.input}
            value={lastName}
          />
        </View>
        <PrimaryButton
          label="Fortsæt"
          loading={isSaving}
          disabled={isSaving || firstName.trim().length === 0 || lastName.trim().length === 0}
          onPress={onSave}
        />
      </Card>
    </View>
  );
}

function BootstrapRetryScreen({
  isLoading,
  onRetry
}: {
  isLoading: boolean;
  onRetry: () => void;
}) {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <SectionHeader
        title="Vi kunne ikke hente din appstatus"
        subtitle={
          "Du er stadig logget ind. Tjek forbindelsen, og prøv igen."
        }
      />
      <PrimaryButton
        label="Prøv igen"
        loading={isLoading}
        disabled={isLoading}
        onPress={onRetry}
      />
    </View>
  );
}

function UpgradeRequiredScreen() {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <SectionHeader
        title="Opdatér Matriva"
        subtitle={Platform.OS === "ios" ? "Hent den nyeste version fra App Store eller TestFlight for at fortsætte." : "Installér den nyeste tilgængelige Android-version af Matriva for at fortsætte."}
      />
    </View>
  );
}

const documentTypeGroups: Array<{ label: string; options: Array<[HouseDocumentType, string]> }> = [
  { label: "Rapporter", options: [["condition_report", "Tilstandsrapport"], ["energy_label", "Energimærke"]] },
  { label: "Officielle oplysninger", options: [["bbr_notice", "BBR-meddelelse"]] },
  { label: "Manualer og garantier", options: [["manual", "Brugermanual"], ["warranty", "Garantibevis"]] },
  { label: "Fakturaer og kvitteringer", options: [["invoice", "Faktura"], ["receipt", "Kvittering"]] },
  { label: "Aftaler", options: [["purchase_agreement", "Købsaftale"], ["insurance_policy", "Forsikringspolice"], ["service_agreement", "Serviceaftale"]] },
  { label: "Forbedringer", options: [["improvement_document", "Forbedringsdokument"]] },
  { label: "Andet", options: [["other", "Andet dokument"]] }
];

const documentTypesWithAmount: ReadonlySet<HouseDocumentType> = new Set([
  "invoice",
  "receipt",
  "purchase_agreement",
  "improvement_document"
]);

function documentTypeHasAmount(value: HouseDocumentType | null) {
  return value !== null && documentTypesWithAmount.has(value);
}

function documentTypeLabel(value: HouseDocumentType | null) {
  return documentTypeGroups.flatMap((group) => group.options).find(([key]) => key === value)?.[1] ?? "Vælg dokumenttype";
}

function documentCategoryLabel(value: HouseDocumentCategory | null) {
  return {
    reports: "Rapporter",
    official: "Officielle oplysninger",
    manuals_warranties: "Manualer og garantier",
    invoices_receipts: "Fakturaer og kvitteringer",
    improvements: "Forbedringer",
    insurance: "Forsikring",
    agreements: "Aftaler",
    other: "Andet"
  }[value ?? "other"] ?? "Mangler";
}

function documentMimeLabel(mimeType: HouseDocument["mimeType"]) {
  return mimeType === "application/pdf" ? "PDF-dokument" : "Billede";
}

function documentCreatedLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Oprettet: Ukendt dato";
  }

  return `Oprettet: ${date.getDate()}. ${danishMonthNames[date.getMonth()]}`;
}

function DocumentImageGlyph() {
  const { styles } = useStyles();
  return <View style={styles.documentImageGlyph}><View style={styles.documentImageGlyphSun} /><View style={styles.documentImageGlyphMountainLeft} /><View style={styles.documentImageGlyphMountainRight} /></View>;
}

function DocumentListIcon({ mimeType }: { mimeType: HouseDocument["mimeType"] }) {
  const { styles } = useStyles();
  if (mimeType === "application/pdf") {
    return <View style={[styles.documentListIcon, styles.documentPdfIcon]}><Text style={styles.documentPdfIconText}>PDF</Text></View>;
  }

  return <View style={[styles.documentListIcon, styles.documentImageIcon]}><DocumentImageGlyph /></View>;
}

function PendingDocumentRow({ fileName, mimeType, statusText = "Klar til at blive gemt", onRemove }: { fileName: string; mimeType: HouseDocument["mimeType"]; statusText?: string; onRemove: () => void }) {
  const { theme, styles } = useStyles();
  return (
    <View style={styles.pendingDocumentRow}>
      <DocumentListIcon mimeType={mimeType} />
      <View style={styles.fileTextGroup}>
        <Text numberOfLines={1} style={styles.taskRowTitle}>{fileName}</Text>
        <Text style={styles.metaText}>{statusText}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Fjern fil" hitSlop={8} onPress={onRemove} style={styles.pendingDocumentRemove}>
        <MaterialCommunityIcons color={theme.error} name="close-circle" size={28} />
      </Pressable>
    </View>
  );
}

function DocumentTypeSelector({
  disabled = false,
  value,
  onChange
}: {
  disabled?: boolean;
  value: HouseDocumentType | null;
  onChange: (value: HouseDocumentType) => void;
}) {
  const { styles } = useStyles();
  const [visible, setVisible] = useState(false);
  return (
    <>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Vælg dokumenttype"
        accessibilityHint="Åbner en liste over dokumenttyper"
        onPress={() => setVisible(true)}
        style={[styles.input, styles.selectorField]}
      >
        <Text style={value ? styles.dateFieldValue : styles.dateFieldPlaceholder}>{documentTypeLabel(value)}</Text>
        <Text style={styles.dateFieldIcon}>⌄</Text>
      </Pressable>
      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.selectorBackdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel="Luk dokumenttypevælger" onPress={() => setVisible(false)} style={styles.datePickerDismissArea} />
          <View style={styles.selectorPanel}>
            <View style={styles.screenTitleRow}><Text accessibilityRole="header" style={styles.modalTitle}>Vælg dokumenttype</Text><Pressable accessibilityRole="button" style={styles.textAction} onPress={() => setVisible(false)}><Text style={styles.cancelText}>Luk</Text></Pressable></View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {documentTypeGroups.map((group) => <View key={group.label} style={styles.selectorGroup}><Text style={styles.selectorGroupTitle}>{group.label}</Text>{group.options.map(([key, label]) => <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: value === key }} onPress={() => { onChange(key); setVisible(false); }} style={[styles.selectorOption, value === key && styles.selectorOptionSelected]}><Text style={[styles.selectorOptionText, value === key && styles.selectorOptionTextSelected]}>{label}</Text><Text style={styles.selectorCheck}>{value === key ? "✓" : ""}</Text></Pressable>)}</View>)}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function DocumentsScreen({
  error,
  documents,
  isSaving,
  onOpenDocument,
  onDeleteDocument,
  onPickSource,
  onStartAddDocument,
  onSaveDocument,
  onClearPickedFile,
  fileName,
  isPicking
}: {
  error: string | null;
  documents: HouseDocument[];
  isSaving: boolean;
  onOpenDocument: (document: HouseDocument) => void;
  onDeleteDocument: (document: HouseDocument) => void;
  onPickSource: (source: "camera" | "library" | "file") => void;
  onStartAddDocument: (pendingCount?: number) => boolean;
  onSaveDocument: (input: Omit<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64">) => Promise<boolean>;
  onClearPickedFile: () => void;
  fileName: string | null;
  isPicking: boolean;
}) {
  const { theme, styles } = useStyles();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "important" | "expiring">("all");
  const [categoryFilter, setCategoryFilter] = useState<HouseDocumentCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [documentType, setDocumentType] = useState<HouseDocumentType | null>(null);
  const [relatedParty, setRelatedParty] = useState("");
  const [amount, setAmount] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [note, setNote] = useState("");
  const [isImportant, setIsImportant] = useState(false);
  const [showDocumentDatePicker, setShowDocumentDatePicker] = useState(false);
  const [showExpiryDatePicker, setShowExpiryDatePicker] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<HouseDocument | null>(null);
  const [isDocumentNoteExpanded, setIsDocumentNoteExpanded] = useState(false);
  const documentFormScrollRef = useRef<ScrollView | null>(null);
  useEffect(() => {
    setIsDocumentNoteExpanded(false);
  }, [selectedDocument?.id]);
  useEffect(() => {
    if (fileName && !title) setTitle(fileName.replace(/\.[^.]+$/, ""));
  }, [fileName, title]);
  const now = new Date();
  const soon = new Date(now.getTime() + 90 * 86400000);
  const isMissing = (d: HouseDocument) => !d.title || !d.category || !d.documentType;
  const isExpiring = (d: HouseDocument) => Boolean(d.expiresAt && new Date(d.expiresAt) <= soon);
  const filtered = documents.filter((d) => {
    const matchesSearch = (d.title ?? d.originalFilename).toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === null || d.category === categoryFilter;
    return matchesSearch && matchesCategory && (filter === "all" || (filter === "important" && d.isImportant) || (filter === "expiring" && isExpiring(d)));
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [allFolders, setAllFolders] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const categories: HouseDocumentCategory[] = ["reports", "manuals_warranties", "official", "improvements",
    "invoices_receipts", "agreements", "insurance", "other"];
  const visibleFolders = allFolders ? categories : categories.filter((key, index) => index < 2 || key === categoryFilter);
  const resetForm = () => { setShowForm(false); setTitle(""); setDocumentDate(""); setDocumentType(null); setRelatedParty(""); setAmount(""); setExpiresAt(""); setNote(""); setIsImportant(false); setShowDocumentDatePicker(false); setShowExpiryDatePicker(false); onClearPickedFile(); };
  const { width: documentWidth, fontScale } = useWindowDimensions();
  const singleColumn = documentWidth < 350 || fontScale > 1.3;
  const requestCloseForm = () => {
    if (isSaving || isPicking) return;
    confirmDiscardChanges(Boolean(fileName || title.trim() || documentDate || documentType || amount || relatedParty || expiresAt || note.trim() || isImportant), resetForm);
  };
  const startAddingDocument = () => {
    if (!onStartAddDocument()) return;
    resetForm();
    setShowForm(true);
    requestAnimationFrame(() => showDocumentSourcePicker(onPickSource, resetForm));
  };
  const relatedPartyLabel = documentType === "invoice" || documentType === "receipt" ? "Virksomhed" : documentType === "warranty" ? "Producent eller leverandør" : documentType === "insurance_policy" ? "Forsikringsselskab" : documentType === "service_agreement" ? "Leverandør" : documentType === "purchase_agreement" ? "Relevant part" : null;
  const expiryLabel = documentType === "warranty" ? "Garanti til" : "Udløbsdato";
  const hasExpiry = documentType === "warranty" || documentType === "insurance_policy" || documentType === "service_agreement";
  return (
    <View style={styles.stack}>
      <View style={styles.screenTitleRow}><SectionHeader title="Dokumenter" /><Pressable accessibilityRole="button" accessibilityLabel="Tilføj dokument" onPress={startAddingDocument} style={styles.documentAddButton}><Text style={styles.documentAddButtonText}>+</Text></Pressable></View>
      <TextInput accessibilityLabel="Søg i dokumenter" value={search} onChangeText={setSearch} placeholder="⌕  Søg i dokumenter" placeholderTextColor={theme.subtle} style={styles.documentSearch} />
      {documents.length > 0 ? <>
        <View style={styles.inlineSectionHeader}>
          <Text accessibilityRole="header" style={styles.documentSectionTitle}>Mapper</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: allFolders }} onPress={() => setAllFolders(!allFolders)} style={styles.textAction}>
            <Text style={styles.textLink}>{allFolders ? "Vis færre" : "Vis alle"}</Text>
          </Pressable>
        </View>
        <View style={styles.categoryGrid}>{visibleFolders.map((key, index) => {
          const selected = categoryFilter === key;
          const count = documents.filter(document => document.category === key).length;
          return <Pressable accessibilityRole="button" accessibilityState={{ selected }} key={key}
            onPress={() => setCategoryFilter(selected ? null : key)}
            style={[styles.categoryCard, index % 2 ? styles.folderBlue : null, singleColumn ? { width: "100%" } : null, selected ? styles.categoryCardActive : null]}>
            <View style={[styles.folderTab, index % 2 ? styles.folderBlue : null]} />
            <Text style={styles.categoryTitle}>{documentCategoryLabel(key)}</Text>
            <Text style={styles.categoryCount}>{count} {count === 1 ? "dokument" : "dokumenter"}{selected ? " · Valgt" : ""}</Text>
          </Pressable>;
        })}</View>
        <View style={styles.inlineSectionHeader}>
          <Text accessibilityRole="header" style={styles.documentSectionTitle}>Senest tilføjet</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showFilters }} onPress={() => setShowFilters(!showFilters)} style={styles.textAction}>
            <Text style={styles.textLink}>{filter === "important" ? "Filtre · Vigtige" : filter === "expiring" ? "Filtre · Udløber snart" : "Filtre"}</Text>
          </Pressable>
        </View>
        {showFilters ? (<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.documentChips}>
        {([["all", "Alle"], ["important", "! Vigtige"], ["expiring", "Udløber snart"]] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: filter === key }} onPress={() => setFilter(key)} style={[styles.documentChip, filter === key && styles.documentChipActive]}><Text style={[styles.documentChipText, filter === key && styles.documentChipTextActive]}>{label}</Text></Pressable>)}
      </ScrollView>) : null}
      </> : null}
      {filtered.length ? filtered.map((document) => <Pressable key={document.id} style={styles.documentListRow} onPress={() => setSelectedDocument(document)}><DocumentListIcon mimeType={document.mimeType} /><View style={styles.fileTextGroup}><Text numberOfLines={fontScale > 1.3 ? undefined : 2} style={styles.taskRowTitle}>{document.title ?? document.originalFilename}</Text><Text style={styles.metaText}>{documentCreatedLabel(document.createdAt)} · {(document.sizeBytes / 1024 / 1024).toFixed(1)} MB</Text><View style={styles.documentMetaRow}><Text style={styles.documentTypeChip}>{document.documentType ? documentTypeLabel(document.documentType) : "Mangler type"}</Text>{isMissing(document) ? <Text style={styles.missingLabel}>MANGLER</Text> : null}</View></View><Text style={styles.documentChevron}>›</Text></Pressable>) : <View style={styles.stack}><EmptyState title={documents.length === 0 ? "Ingen dokumenter endnu" : "Ingen dokumenter matcher"} body={documents.length === 0 ? "Gem boligpapirer, kvitteringer og garantier her." : "Prøv et andet søgeord eller nulstil dine filtre."} />{documents.length === 0 ? <PrimaryButton label="Tilføj dit første dokument" onPress={startAddingDocument} /> : <SecondaryButton label="Nulstil søgning og filtre" onPress={() => { setSearch(""); setFilter("all"); setCategoryFilter(null); }} />}</View>}
      <Modal visible={showForm} animationType="slide" onRequestClose={requestCloseForm}>
        <SafeAreaView style={styles.modalSurface}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.keyboardFrame}>
            <NumericKeyboardAccessory />
            <KeyboardAwareScrollContext.Provider value={documentFormScrollRef}>
              <ScrollView
                automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
                contentContainerStyle={[styles.modalContent, styles.keyboardContent]}
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                keyboardShouldPersistTaps="handled"
                ref={documentFormScrollRef}
              >
                <View style={styles.screenTitleRow}><Text accessibilityRole="header" style={styles.modalTitle}>Tilføj dokument</Text><Pressable accessibilityRole="button" disabled={isSaving || isPicking} style={styles.textAction} onPress={requestCloseForm}><Text style={styles.cancelText}>Annuller</Text></Pressable></View>
                {error ? <InlineMessage message={error} tone="error" /> : null}
                {fileName ? <Text style={styles.selectedFile}>Valgt: {fileName}</Text> : null}
                <Text style={styles.label}>Titel</Text><TextInput editable={!isSaving} accessibilityLabel="Titel" value={title} onChangeText={setTitle} placeholder="F.eks. Købsaftale" placeholderTextColor={theme.subtle} style={styles.input} />
                <Text style={styles.label}>Dokumentdato</Text>
                <Pressable disabled={isSaving} accessibilityRole="button" accessibilityLabel="Dokumentdato" onPress={() => setShowDocumentDatePicker(true)} style={styles.dateField}><Text style={documentDate ? styles.dateFieldValue : styles.dateFieldPlaceholder}>{documentDate ? formatDisplayDate(documentDate) : "Vælg dato"}</Text><Text style={styles.dateFieldIcon}>⌄</Text></Pressable>
                {documentDate ? <Pressable accessibilityRole="button" onPress={() => setDocumentDate("")}><Text style={styles.clearDateText}>Fjern dato</Text></Pressable> : null}
                <DeadlineDatePicker title="Vælg dokumentdato" visible={showDocumentDatePicker} selectedDate={documentDate} onClose={() => setShowDocumentDatePicker(false)} onClear={() => { setDocumentDate(""); setShowDocumentDatePicker(false); }} onSelect={(value) => { setDocumentDate(value); setShowDocumentDatePicker(false); }} />
                <Text style={styles.label}>Dokumenttype</Text><DocumentTypeSelector disabled={isSaving} value={documentType} onChange={setDocumentType} />
                {documentTypeHasAmount(documentType) ? <><Text style={styles.label}>Beløb i DKK</Text><TextInput editable={!isSaving} accessibilityLabel="Beløb i DKK" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" inputAccessoryViewID={Platform.OS === "ios" ? numericKeyboardAccessoryId : undefined} placeholder="0,00" placeholderTextColor={theme.subtle} style={styles.input} /></> : null}
                {relatedPartyLabel ? <><Text style={styles.label}>{relatedPartyLabel}</Text><TextInput editable={!isSaving} accessibilityLabel={relatedPartyLabel} value={relatedParty} onChangeText={setRelatedParty} style={styles.input} /></> : null}
                {hasExpiry ? <><Text style={styles.label}>{expiryLabel}</Text><Pressable disabled={isSaving} accessibilityRole="button" accessibilityLabel={expiryLabel} onPress={() => setShowExpiryDatePicker(true)} style={styles.dateField}><Text style={expiresAt ? styles.dateFieldValue : styles.dateFieldPlaceholder}>{expiresAt ? formatDisplayDate(expiresAt) : "Vælg dato"}</Text><Text style={styles.dateFieldIcon}>⌄</Text></Pressable>{expiresAt ? <Pressable accessibilityRole="button" onPress={() => setExpiresAt("")}><Text style={styles.clearDateText}>Fjern dato</Text></Pressable> : null}<DeadlineDatePicker title={expiryLabel} visible={showExpiryDatePicker} selectedDate={expiresAt} onClose={() => setShowExpiryDatePicker(false)} onClear={() => { setExpiresAt(""); setShowExpiryDatePicker(false); }} onSelect={(value) => { setExpiresAt(value); setShowExpiryDatePicker(false); }} /></> : null}
                <View style={styles.switchRow}><Text style={styles.label}>Markér som vigtigt</Text><Switch disabled={isSaving} accessibilityLabel="Markér som vigtigt" value={isImportant} onValueChange={setIsImportant} trackColor={{ true: theme.primary }} /></View>
                <Text style={styles.label}>Notat</Text><TextInput editable={!isSaving} accessibilityLabel="Notat til dokument" value={note} onChangeText={setNote} multiline style={[styles.input, styles.textArea]} />
                <PrimaryButton
                  label="Gem"
                  disabled={!fileName || !title.trim() || !documentType || isSaving}
                  loading={isSaving}
                  onPress={async () => {
                    const saved = await onSaveDocument({
                      title: title.trim(),
                      documentDate: documentDate || null,
                      category: houseDocumentCategoryForType(documentType),
                      documentType,
                      relatedParty: relatedParty || null,
                      amountMinor: amount ? Math.round(Number(amount.replace(",", ".")) * 100) : null,
                      expiresAt: expiresAt || null,
                      isImportant,
                      note: note || null
                    });
                    if (saved) {
                      resetForm();
                    }
                  }}
                />
              </ScrollView>
            </KeyboardAwareScrollContext.Provider>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
      <Modal visible={Boolean(selectedDocument)} animationType="slide" onRequestClose={() => setSelectedDocument(null)}>
        <SafeAreaView style={styles.modalSurface}>
          <ScrollView contentContainerStyle={styles.documentDetailContent}>
            {error ? <InlineMessage message={error} tone="error" /> : null}
            {selectedDocument ? <>
              <View style={styles.documentDetailHeader}>
                <Pressable accessibilityRole="button" accessibilityLabel="Luk dokumentdetalje" onPress={() => setSelectedDocument(null)} style={styles.documentDetailBack}><Text style={styles.documentDetailBackText}>‹</Text></Pressable>
                <Text style={styles.documentDetailHeaderTitle}>Dokumentdetalje</Text>
                <View style={styles.documentDetailHeaderSpacer} />
              </View>
              <View style={styles.documentDetailPreview}>
                <Text style={[styles.documentDetailPreviewIcon, selectedDocument.mimeType === "application/pdf" && styles.pdfIcon]}>{selectedDocument.mimeType === "application/pdf" ? "PDF" : "▧"}</Text>
                <Text style={styles.documentDetailPreviewHint}>{documentMimeLabel(selectedDocument.mimeType)}</Text>
                <Text numberOfLines={2} style={styles.documentDetailPreviewName}>{selectedDocument.title ?? selectedDocument.originalFilename}</Text>
              </View>
              <Text style={styles.documentDetailTitle}>{selectedDocument.title ?? selectedDocument.originalFilename}</Text>
              <View style={styles.documentDetailCard}>
                <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Kategori</Text><Text style={styles.documentDetailValue}>{selectedDocument.category ? documentCategoryLabel(selectedDocument.category) : "Mangler"}</Text></View>
                <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Dokumenttype</Text><Text style={styles.documentDetailValue}>{selectedDocument.documentType ? documentTypeLabel(selectedDocument.documentType) : "Mangler"}</Text></View>
                <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Dokumentdato</Text><Text style={styles.documentDetailValue}>{selectedDocument.documentDate ? formatDisplayDate(selectedDocument.documentDate) : "Mangler"}</Text></View>
                {selectedDocument.relatedParty ? <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Relevant part</Text><Text style={styles.documentDetailValue}>{selectedDocument.relatedParty}</Text></View> : null}
                {selectedDocument.amountMinor !== null ? <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Beløb</Text><Text style={styles.documentDetailValue}>{(selectedDocument.amountMinor / 100).toLocaleString("da-DK", { minimumFractionDigits: 2 })} kr.</Text></View> : null}
                {selectedDocument.expiresAt ? <View style={styles.documentDetailRow}><Text style={styles.documentDetailLabel}>Garanti-/udløbsdato</Text><Text style={styles.documentDetailValue}>{formatDisplayDate(selectedDocument.expiresAt)}</Text></View> : null}
                {selectedDocument.note?.trim() ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isDocumentNoteExpanded }}
                      accessibilityLabel={isDocumentNoteExpanded ? "Skjul notat" : "Vis notat"}
                      onPress={() => setIsDocumentNoteExpanded((expanded) => !expanded)}
                      style={styles.documentNoteToggle}
                    >
                      <Text style={styles.documentDetailLabel}>Notat</Text>
                      <Text style={styles.documentDetailValue}>{isDocumentNoteExpanded ? "Skjul" : "Vis notat"}</Text>
                    </Pressable>
                    {isDocumentNoteExpanded ? <Text style={styles.documentNoteText}>{selectedDocument.note}</Text> : null}
                  </>
                ) : null}
              </View>
              <PrimaryButton label="Åbn dokument" onPress={() => { const documentToOpen = selectedDocument; setSelectedDocument(null); onOpenDocument(documentToOpen); }} />
              <SecondaryButton label="Fjern dokument" onPress={() => { setSelectedDocument(null); onDeleteDocument(selectedDocument); }} />
            </> : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function GuideLibraryScreen({ guides, selectedGuide, apiBaseUrl, accessToken, onOpen, onBack, onExit }: { guides: GuideResponse[]; selectedGuide: GuideResponse | null; apiBaseUrl: string; accessToken: string | null; onOpen: (guide: GuideResponse) => void; onBack: () => void; onExit: () => void }) {
  const { styles } = useStyles();
  const [visibleCount, setVisibleCount] = useState(8);
  if (selectedGuide) {
    const cover = selectedGuide.version.assets.find((asset) => asset.placement === "cover");
    const sectionImages = guideSectionImages(selectedGuide.version.sections, selectedGuide.version.assets);
    return <View style={styles.stack}><SecondaryButton label="‹ Tilbage" onPress={onBack} />
      <View style={styles.guideCover}>
        <Text style={styles.portraitLabel}>VEJLEDNING</Text>
        <Text accessibilityRole="header" style={styles.portraitTitle}>{selectedGuide.version.title}</Text>
        {selectedGuide.version.summary ? <Text style={styles.portraitDetail}>{selectedGuide.version.summary}</Text> : null}
      </View>{selectedGuide.version.publicationStatus === "draft" ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Kladde til gennemgang</Text><Text style={styles.bodyText}>Denne version afventer godkendelse. Brug den til at gennemgå tekst, billeder og kontrolpunkter.</Text></Card> : null}{cover ? <GuideIllustration asset={cover} apiBaseUrl={apiBaseUrl} accessToken={accessToken} previewDrafts={selectedGuide.version.publicationStatus === "draft"} showAnnotations={selectedGuide.key !== "tjek_fuger_vaadrum"} /> : null}<Card><Text accessibilityRole="header" style={styles.cardTitle}>Vejledning</Text>{selectedGuide.version.sections.map((section) => { const sectionAssets = sectionImages.get(section.id) ?? []; const blocks = presentGuideSection(section); if (blocks.length === 0) return null; return <View key={section.id} style={styles.guideSectionCard}><Text style={styles.sectionEyebrow}>{guideSectionLabel(section.sectionType, section.sectionKey)}</Text><Text accessibilityRole="header" style={styles.sectionTitle}>{guideSectionTitle({ ...section, title: section.title })}</Text>{blocks.map((block, index) => <Text key={index} style={styles.bodyText}>{block.kind === "bullet" ? `• ${block.text}` : block.kind === "label" ? `${block.label}: ${block.text}` : block.text}</Text>)}{sectionAssets.map(asset => <GuideIllustration key={asset.id} asset={asset} apiBaseUrl={apiBaseUrl} accessToken={accessToken} previewDrafts={selectedGuide.version.publicationStatus === "draft"} showAnnotations={selectedGuide.key !== "tjek_fuger_vaadrum"} />)}</View>; })}</Card></View>;
  }
  return <View style={styles.stack}><View style={styles.screenTitleRow}><SecondaryButton label="Tilbage" onPress={onExit} /><SectionHeader title="Vejledninger" subtitle="Praktiske trin til vedligeholdelse af dit hus." /></View>{guides.length === 0 ? <EmptyState title="Ingen vejledninger endnu" body="Der er ingen publicerede vejledninger tilgængelige." /> : guides.slice(0, visibleCount).map((guide) => {
    const cover = guide.version.assets.find(asset => asset.placement === "cover");
    return <Pressable accessibilityRole="button" key={guide.id} onPress={() => onOpen(guide)}><Card>
      {cover ? <Image accessible={false} resizeMode="cover" style={styles.guideHeroImage}
        source={{ uri: apiBaseUrl + cover.contentPath, headers: {
          ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
          ...(guide.version.publicationStatus === "draft" ? { "x-matriva-guide-preview": "true" } : {})
        } }} /> : null}<Text accessibilityRole="header" style={styles.cardTitle}>{guide.version.title}</Text><Text style={styles.bodyText}>{guide.version.summary}</Text><View style={styles.pillRow}><Pill>{guide.tags[0]?.label ?? "Vedligeholdelse"}</Pill><Text style={styles.metaText}>v{guide.version.versionNumber}{guide.version.publicationStatus === "draft" ? " · Kladde" : ""}</Text></View></Card></Pressable>; })}
    {visibleCount < guides.length ? <SecondaryButton label="Vis flere vejledninger" onPress={() => setVisibleCount(count => count + 8)} /> : null}
  </View>;
}

function MoreScreen({
  profileName,
  isLoggingOut,
  onOpenProfile,
  onOpenSettings,
  onOpenSharing,
  onOpenSubscription,
  onOpenGuides,
  onOpenAbout,
  attentionCount,
  sharingEnabled,
  onLogout
}: {
  profileName: string | null;
  isLoggingOut: boolean;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenSharing: () => void;
  onOpenSubscription: () => void;
  onOpenGuides: () => void;
  onOpenAbout: () => void;
  attentionCount: number;
  sharingEnabled: boolean;
  onLogout: () => void;
}) {
  const { styles, theme } = useStyles();
  const openHelp = () => {
    void Linking.openURL("mailto:hej@matriva.dk").catch(() =>
      Alert.alert("Kontakt Matriva", "Skriv til hej@matriva.dk.")
    );
  };
  const sections = [
    [
      { label: "Profil", icon: "account-outline", open: onOpenProfile },
      { label: "Deling & adgang", icon: "account-multiple-outline", open: onOpenSharing },
      { label: "Abonnement", icon: "card-account-details-outline", open: onOpenSubscription }
    ],
    [
      { label: "Vejledninger", icon: "book-open-page-variant-outline", open: onOpenGuides },
      { label: "Indstillinger", icon: "tune-variant", open: onOpenSettings },
      { label: "Hjælp", icon: "email-outline", open: openHelp },
      { label: "Om Matriva", icon: "information-outline", open: onOpenAbout }
    ]
  ] as const;

  return (
    <View>
      <Text accessibilityRole="header" style={styles.moreTitle}>Mere</Text>
      {sections.map((rows, groupIndex) => (
        <View key={rows[0].label} style={groupIndex > 0 ? styles.moreGroupGap : undefined}>
          {rows.map(row => {
            const detail = row.label === "Profil" ? profileName
              : row.label === "Deling & adgang" && !sharingEnabled && attentionCount === 0 ? "Om deling med PRO" : null;
            return (
              <Pressable key={row.label} accessibilityRole="button"
                onPress={row.open}
                style={({ pressed }) => [styles.moreRow, pressed && styles.secondaryButtonPressed]}>
                <MaterialCommunityIcons accessibilityElementsHidden importantForAccessibility="no"
                  name={row.icon} size={22} color={theme.accent} />
                <View style={styles.moreRowCopy}>
                  <Text style={styles.moreLabel}>{row.label}</Text>
                  {detail ? <Text style={styles.moreDetail}>{detail}</Text> : null}
                </View>
                {row.label === "Deling & adgang" && attentionCount > 0 ?
                  <View style={styles.attentionBadge}><Text style={styles.attentionBadgeText}>{attentionCount > 99 ? "99+" : attentionCount}</Text></View> : null}
                <MaterialCommunityIcons accessibilityElementsHidden importantForAccessibility="no"
                  name="chevron-right" size={22} color={theme.muted} />
              </Pressable>
            );
          })}
        </View>
      ))}
      <Pressable accessibilityRole="button" disabled={isLoggingOut}
        accessibilityState={{ disabled: isLoggingOut, busy: isLoggingOut }}
        onPress={onLogout} style={({ pressed }) => [styles.moreLogout, pressed && styles.secondaryButtonPressed]}>
        <Text style={styles.moreLogoutLabel}>{isLoggingOut ? "Logger ud…" : "Log ud"}</Text>
      </Pressable>
    </View>
  );
}

function AboutMatrivaScreen({ onBack }: { onBack: () => void }) {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <View style={styles.screenTitleRow}>
        <SecondaryButton label="‹ Tilbage" onPress={onBack} />
        <SectionHeader title="Om Matriva" subtitle="Version og oplysninger om appen." />
      </View>
      <Card>
        <InfoRow
          label="App-version"
          value={matrivaApiConfig.appVersion ?? "Ikke tilgængelig"}
        />
        <InfoRow
          label="Buildnummer"
          value={matrivaApiConfig.appBuild ?? "Ikke tilgængelig"}
        />
        {matrivaApiConfig.environmentLabel ? (
          <Text style={styles.metaText}>
            Miljø: {matrivaApiConfig.environmentLabel}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}

function SharingScreen({
  house,
  sharingEnabled,
  apiClient,
  onBack,
  ownerPendingClaims,
  onResolveOwnerClaim,
  pendingHouseInvitations,
  onAcceptInvitation
}: { sharingEnabled: boolean; house: SavedHouse | null; apiClient: ReturnType<typeof createMatrivaApiClient>; onBack: () => void; ownerPendingClaims: AppBootstrapResponse["ownerPendingHouseClaims"]; onResolveOwnerClaim: (claimId: string, decision: "approve" | "reject") => void; pendingHouseInvitations: AppBootstrapResponse["pendingHouseInvitations"]; onAcceptInvitation: (invitationId: string) => void }) {
  const { styles } = useStyles();
  const [members, setMembers] = useState<HouseMembership[]>([]);
  const [invitations, setInvitations] = useState<HouseInvitation[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function loadSharing() {
    if (!house) return;
    try { const result = await apiClient.listHouseMembers(house.id); setMembers(result.members); setInvitations(result.invitations); setCanManage(result.canManage); }
    catch { setMessage("Medlemmer kunne ikke indlæses."); }
  }
  useEffect(() => { void loadSharing(); }, [apiClient, house]);
  async function invite() {
    if (!sharingEnabled || !canManage || !house || !email.trim()) return;
    setBusy(true); setMessage(null);
    try { await apiClient.inviteHouseMember(house.id, { email: email.trim(), role: "member" }); setEmail(""); setMessage("Invitationen er oprettet."); await loadSharing(); }
    catch { setMessage("Invitationen kunne ikke oprettes."); }
    finally { setBusy(false); }
  }
  async function revoke(invitationId: string) {
    if (!house) return;
    setBusy(true); setMessage(null);
    try { await apiClient.revokeHouseInvitation(house.id, invitationId); setMessage("Invitationen er tilbagekaldt."); await loadSharing(); }
    catch { setMessage("Invitationen kunne ikke tilbagekaldes."); }
    finally { setBusy(false); }
  }
  function removeMember(member: HouseMembership) {
    if (!house || member.role === "owner") return;
    Alert.alert(
      "Fjern medlem?",
      `${member.displayName ?? "Medlemmet"} mister adgang til boligen. Husets data slettes ikke.`,
      [
        { text: "Annuller", style: "cancel" },
        {
          text: "Fjern medlem",
          style: "destructive",
          onPress: () => void (async () => {
            setBusy(true); setMessage(null);
            try { await apiClient.revokeHouseMembership(house.id, member.id); setMessage("Medlemmet er fjernet."); await loadSharing(); }
            catch { setMessage("Medlemmet kunne ikke fjernes."); }
            finally { setBusy(false); }
          })()
        }
      ]
    );
  }
  return <View style={styles.stack}>
    <SecondaryButton label="‹ Tilbage" onPress={onBack} />
    <SectionHeader title="Deling & adgang" {...(house ? { subtitle: house.addressLabel } : {})} />
    {ownerPendingClaims.length > 0 ? <OwnerClaimInbox claims={ownerPendingClaims} onResolve={onResolveOwnerClaim} /> : null}
    {pendingHouseInvitations.length > 0 ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Dine invitationer</Text><Text style={styles.compactBodyText}>Du kan få adgang til flere huse uden at oprette en ny bolig.</Text>{pendingHouseInvitations.map((invitation) => <View key={invitation.id} style={styles.invitationCard}><View style={styles.invitationText}><Text style={styles.menuText}>{invitation.addressLabel}</Text><Text style={styles.menuMeta}>Inviteret af {invitation.inviterName}</Text></View><PrimaryButton compact label="Accepter" onPress={() => onAcceptInvitation(invitation.id)} /></View>)}</Card> : null}
    {!sharingEnabled ? (
      <Card variant="soft">
        <Text accessibilityRole="header" style={styles.cardTitle}>Del boligen med PRO</Text>
        <Text style={styles.bodyText}>Som ejer kan du invitere andre via e-mail, så I kan se boligens dokumenter og følge vedligeholdelsen sammen.</Text>
        <Text style={styles.compactBodyText}>Med Free kan du tage imod en invitation til en bolig.</Text>
      </Card>
    ) : null}
    {sharingEnabled || members.length > 1 ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Aktive medlemmer</Text>{members.map((member) => <View key={member.id} style={styles.menuRow}><View style={styles.invitationText}><Text style={styles.menuText}>{member.displayName ?? "Medlem"}</Text><Text style={styles.menuMeta}>{member.role === "owner" ? "Ejer" : "Medlem"}</Text></View>{canManage && member.role !== "owner" ? <SecondaryButton compact label="Fjern" disabled={busy} onPress={() => removeMember(member)} /> : null}</View>)}</Card> : null}
    {canManage && invitations.length > 0 ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Afventende invitationer</Text>{invitations.map((invitation) => <View key={invitation.id} style={styles.invitationRow}><View style={styles.invitationText}><Text style={styles.menuText}>{invitation.email}</Text><Text style={styles.menuMeta}>Udløber {new Date(invitation.expiresAt).toLocaleDateString("da-DK")}</Text></View><SecondaryButton compact label="Tilbagekald" disabled={busy} onPress={() => void revoke(invitation.id)} /></View>)}</Card> : null}
    {sharingEnabled && canManage ? <Card><Text accessibilityRole="header" style={styles.cardTitle}>Invitér via e-mail</Text><NativeTextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="navn@eksempel.dk" autoCapitalize="none" keyboardType="email-address" /><PrimaryButton label={busy ? "Opretter..." : "Send invitation"} onPress={() => void invite()} disabled={busy || !email.trim()} /></Card> : sharingEnabled ? <Card><Text style={styles.bodyText}>Kun ejere kan administrere adgang.</Text></Card> : null}
    {message ? <Text accessibilityLiveRegion="polite" style={styles.bodyText}>{message}</Text> : null}
  </View>;
}

function SettingsScreen({
  houses,
  defaultHouseId,
  promptForCompletionNote,
  isSaving,
  onBack,
  onChange,
  onDefaultHouseChange,
  notificationPreferences,
  pushPermissionDenied,
  pushPermissionGranted,
  onNotificationPreferenceChange,
  onReminderChange,
  onEnablePush,
  onOpenSystemSettings
}: {
  houses: SavedHouse[];
  defaultHouseId: HouseId | null;
  promptForCompletionNote: boolean;
  isSaving: boolean;
  onBack: () => void;
  onChange: (value: boolean) => void;
  onDefaultHouseChange: (houseId: HouseId | null) => void;
  notificationPreferences: NotificationPreferencesResponse | null;
  pushPermissionDenied: boolean;
  pushPermissionGranted: boolean;
  onNotificationPreferenceChange: (category: NotificationCategory, channel: "inAppEnabled" | "pushEnabled", value: boolean) => void;
  onReminderChange: (days: 0 | 7, value: boolean) => void;
  onEnablePush: (category: NotificationCategory) => void;
  onOpenSystemSettings: () => void;
}) {
  const { theme, styles } = useStyles();
  const categoryLabels: Record<NotificationCategory, string> = {
    maintenance: "Vedligeholdelse",
    documents: "Dokumenter",
    house_access: "Bolig og adgang",
    system: "System"
  };
  return (
    <View style={styles.stack}>
      <View style={styles.screenTitleRow}>
        <SecondaryButton label="‹ Tilbage" onPress={onBack} />
        <SectionHeader title="Indstillinger" />
      </View>
      <Card>
        <Text accessibilityRole="header" style={styles.cardTitle}>Standardbolig</Text>
        <Text style={styles.compactBodyText}>Vælg hvilken bolig der åbnes automatisk efter login.</Text>
        {houses.length > 1 ? houses.map((house) => <View key={house.id} style={styles.menuRow}><View style={styles.settingsRow}><View style={styles.settingsTextGroup}><Text style={styles.menuText}>{house.addressLabel}</Text></View><Switch accessibilityLabel={`Brug ${house.addressLabel} som standardbolig`} disabled={isSaving} onValueChange={(enabled) => onDefaultHouseChange(enabled ? house.id : null)} trackColor={{ false: theme.border, true: theme.primarySoft }} thumbColor={defaultHouseId === house.id ? theme.primary : theme.muted} value={defaultHouseId === house.id} /></View></View>) : <Text style={styles.compactBodyText}>Du har kun én aktiv bolig, som vælges automatisk.</Text>}
        {defaultHouseId ? <SecondaryButton compact label="Nulstil standardbolig" onPress={() => onDefaultHouseChange(null)} disabled={isSaving} /> : null}
      </Card>
      <Card>
        <View style={styles.settingsRow}>
          <View style={styles.settingsTextGroup}>
            <Text style={styles.menuText}>Spørg efter note ved fuldførelse</Text>
            <Text style={styles.compactBodyText}>
              Vis mulighed for at skrive en note, når en opgave markeres som udført.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Spørg efter note ved fuldførelse"
            disabled={isSaving}
            onValueChange={onChange}
            trackColor={{ false: theme.border, true: theme.primarySoft }}
            thumbColor={promptForCompletionNote ? theme.primary : theme.muted}
            value={promptForCompletionNote}
          />
        </View>
      </Card>
      <Card>
        <Text accessibilityRole="header" style={styles.cardTitle}>Notifikationer</Text>
        <Text style={styles.compactBodyText}>Vælg hvilke beskeder du vil se i Matriva og modtage på telefonen.</Text>
        {notificationPreferences?.preferences.map((preference) => (
          <View key={preference.category} style={styles.notificationPreferenceGroup}>
            <Text style={styles.menuText}>{categoryLabels[preference.category]}</Text>
            <View style={styles.settingsRow}><Text style={styles.compactBodyText}>In-app</Text><Switch accessibilityLabel={`${categoryLabels[preference.category]}: beskeder i appen`} value={preference.inAppEnabled} onValueChange={(value) => onNotificationPreferenceChange(preference.category, "inAppEnabled", value)} trackColor={{ false: theme.border, true: theme.primarySoft }} thumbColor={preference.inAppEnabled ? theme.primary : theme.muted} /></View>
            <View style={styles.settingsRow}><Text style={styles.compactBodyText}>Push</Text><Switch accessibilityLabel={`${categoryLabels[preference.category]}: push på telefonen`} value={preference.pushEnabled} onValueChange={(value) => value ? onEnablePush(preference.category) : onNotificationPreferenceChange(preference.category, "pushEnabled", false)} trackColor={{ false: theme.border, true: theme.primarySoft }} thumbColor={preference.pushEnabled ? theme.primary : theme.muted} /></View>
          </View>
        ))}
        <Text style={styles.menuText}>Påmindelser om vedligeholdelse</Text>
        {notificationPreferences?.maintenanceReminderOffsets.map((reminder) => (
          <View key={reminder.days} style={styles.settingsRow}><Text style={styles.compactBodyText}>{reminder.days === 7 ? "7 dage før" : "På dagen"}</Text><Switch accessibilityLabel={`Vedligeholdelsespåmindelse ${reminder.days === 7 ? "7 dage før" : "på dagen"}`} value={reminder.enabled} onValueChange={(value) => onReminderChange(reminder.days as 0 | 7, value)} trackColor={{ false: theme.border, true: theme.primarySoft }} thumbColor={reminder.enabled ? theme.primary : theme.muted} /></View>
        ))}
        {!pushPermissionGranted && !pushPermissionDenied ? <SecondaryButton compact label="Aktivér push på denne telefon" onPress={() => onEnablePush("maintenance")} /> : null}
        {pushPermissionDenied ? <><Text style={styles.warningText}>Push-notifikationer er slået fra på denne telefon.</Text><SecondaryButton compact label="Åbn telefonens indstillinger" onPress={onOpenSystemSettings} /></> : null}
      </Card>
    </View>
  );
}

function NotificationCenterModal({ visible, notifications, loading, onClose, onOpen, onDelete, onReadAll, swipeHintSeen, onDismissSwipeHint }: {
  visible: boolean;
  notifications: MatrivaNotification[];
  loading: boolean;
  onClose: () => void;
  onOpen: (notification: MatrivaNotification) => void;
  onDelete: (notification: MatrivaNotification) => void;
  onReadAll: () => void;
  swipeHintSeen: boolean | null;
  onDismissSwipeHint: () => void;
}) {
  const { theme, styles } = useStyles();
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const suppressNextOpenRef = useRef<{ id: string; expiresAt: number } | null>(null);

  useEffect(() => {
    if (!visible) setOpenRowId(null);
  }, [visible]);

  function suppressNextOpen(notification: MatrivaNotification) {
    suppressNextOpenRef.current = {
      id: notification.id,
      expiresAt: Date.now() + 1_500
    };
  }

  function openNotification(notification: MatrivaNotification) {
    const pending = suppressNextOpenRef.current;
    if (pending) {
      if (pending.id === notification.id && pending.expiresAt > Date.now()) {
        suppressNextOpenRef.current = null;
        return;
      }
      if (pending.expiresAt <= Date.now()) suppressNextOpenRef.current = null;
    }
    onOpen(notification);
  }

  function deleteImmediately(notification: MatrivaNotification) {
    suppressNextOpen(notification);
    onDismissSwipeHint();
    onDelete(notification);
  }

  function confirmDelete(notification: MatrivaNotification) {
    suppressNextOpen(notification);
    Alert.alert(
      "Slet notifikation?",
      notification.title,
      [
        {
          text: "Annuller",
          style: "cancel",
          onPress: () => {
            if (suppressNextOpenRef.current?.id === notification.id) {
              suppressNextOpenRef.current = null;
            }
          }
        },
        {
          text: "Slet",
          style: "destructive",
          onPress: () => deleteImmediately(notification)
        }
      ],
      {
        cancelable: true,
        onDismiss: () => {
          if (suppressNextOpenRef.current?.id === notification.id) {
            suppressNextOpenRef.current = null;
          }
        }
      }
    );
  }

  return <Modal animationType="slide" visible={visible} onRequestClose={onClose}>
    <SafeAreaView style={styles.screen}>
      <View style={styles.notificationCenterHeader}><Text accessibilityRole="header" style={styles.sectionTitle}>Notifikationer</Text><Pressable accessibilityRole="button" style={styles.textAction} onPress={onClose}><Text style={styles.cancelText}>Luk</Text></Pressable></View>
      <ScrollView contentContainerStyle={styles.content}>
        {swipeHintSeen === false ? <Pressable accessibilityRole="button" onPress={onDismissSwipeHint} style={styles.notificationSwipeHint}>
          <Text style={styles.notificationSwipeHintIcon}>←</Text>
          <Text style={styles.notificationSwipeHintText}>Stryg en notifikation mod venstre for at slette den · langt tryk virker også</Text>
          <Text style={styles.notificationSwipeHintClose}>×</Text>
        </Pressable> : null}
        {notifications.some((item) => item.readAt === null) ? <SecondaryButton compact label="Markér alle som læst" onPress={onReadAll} /> : null}
        {loading ? <ActivityIndicator color={theme.primary} /> : notifications.length === 0 ? <Card><Text style={styles.compactBodyText}>Du har ingen notifikationer endnu.</Text></Card> : notifications.map((item, index) => {
          const day = new Date(item.createdAt);
          const previous = notifications[index - 1];
          const startsDay = !previous || new Date(previous.createdAt).toDateString() !== day.toDateString();
          return <View key={item.id}>
            {startsDay ? <Text accessibilityRole="header" style={styles.sectionEyebrow}>{day.toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" })}</Text> : null}
            <NotificationSwipeableRow
          onOpened={(rowId) => { setOpenRowId(rowId); onDismissSwipeHint(); }}
          onDelete={() => deleteImmediately(item)}
          openRowId={openRowId}
          rowId={`notification:${item.id}`}
        >
          <Pressable accessibilityRole="button" accessibilityLabel={`${item.readAt === null ? "Ulæst. " : ""}${item.title}. ${item.body}`} accessibilityHint="Åbner beskeden. Brug handlingen Slet for at fjerne den." accessibilityActions={[{ name: "activate", label: "Åbn" }, { name: "delete", label: "Slet" }]} onAccessibilityAction={event => { if (event.nativeEvent.actionName === "delete") confirmDelete(item); else if (event.nativeEvent.actionName === "activate") openNotification(item); }} onLongPress={() => confirmDelete(item)} delayLongPress={600} onPress={() => openNotification(item)} style={[styles.notificationCard, item.readAt === null ? styles.notificationCardUnread : null]}>
            <View style={styles.notificationTitleRow}><Text style={[styles.menuText, item.readAt ? { fontWeight: "400" } : null]}>{item.title}</Text>{item.readAt === null ? <View style={styles.unreadDot} /> : null}</View>
            <Text style={styles.compactBodyText}>{item.body}</Text>
            <Text style={styles.menuMeta}>{new Date(item.createdAt).toLocaleString("da-DK")}</Text>
          </Pressable>
          </NotificationSwipeableRow></View>; })}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

function ProfileScreen({
  user,
  profile,
  firstName,
  lastName,
  isSaving,
  onBack,
  onFirstNameChange,
  onLastNameChange,
  onSaveProfile
}: {
  user: CurrentUser | null;
  profile: UserProfile | null;
  firstName: string;
  lastName: string;
  isSaving: boolean;
  onBack: () => void;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onSaveProfile: () => void;
}) {
  const { styles } = useStyles();
  return (
    <View style={styles.stack}>
      <View style={styles.screenTitleRow}>
        <SecondaryButton label="‹ Tilbage" onPress={onBack} />
        <SectionHeader title="Profil" />
      </View>
      <Card>
        <InfoRow label="Navn" value={profile?.displayName ?? "Ikke sat"} />
        <InfoRow label="Email" value={user?.email ?? "Ikke indlæst"} />
        <View style={styles.formSection}>
          <Text style={styles.label}>Fornavn</Text>
          <TextInput
            autoCapitalize="words"
            autoComplete="given-name"
            onChangeText={onFirstNameChange}
            placeholder="Dit fornavn"
            style={styles.input}
            value={firstName}
          />
          <Text style={styles.label}>Efternavn</Text>
          <TextInput
            autoCapitalize="words"
            autoComplete="family-name"
            onChangeText={onLastNameChange}
            placeholder="Dit efternavn"
            style={styles.input}
            value={lastName}
          />
        </View>
        <PrimaryButton
          label="Gem navn"
          loading={isSaving}
          disabled={isSaving || firstName.trim().length === 0 || lastName.trim().length === 0}
          onPress={onSaveProfile}
        />
      </Card>
    </View>
  );
}

export default function App() {
  const navigationGuard = useRef<NavigationGuard>({ dirty: false, busy: false });
  const { theme, styles, isDark } = useStyles();
  const accessTokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(null);
  const consumedMagicLinkTokensRef = useRef<Set<string>>(new Set());
  const pendingHouseInvitationTokenRef = useRef<string | null>(null);
  const pendingOwnerClaimApprovalTokenRef = useRef<string | null>(null);
  const pendingNotificationDeepLinkRef = useRef<string | null>(null);
  const notificationDeviceIdRef = useRef<string | null>(null);
  const pushRegistrationAttemptedRef = useRef(false);
  const isConsumingMagicLinkRef = useRef(false);
  const apiClient = useMemo(
    () =>
      createMatrivaApiClient({
        baseUrl: matrivaApiConfig.baseUrl,
        appVersion: matrivaApiConfig.appVersion,
        appBuild: matrivaApiConfig.appBuild,
        getAccessToken: () => accessTokenRef.current,
        getRefreshToken: () => refreshTokenRef.current,
        onSessionRefreshed: async (tokens) => {
          accessTokenRef.current = tokens.accessToken;
          refreshTokenRef.current = tokens.refreshToken;
          setSession(tokens);
          await writeStoredSession(tokens);
        },
        onSessionExpired: async () => {
          await clearStoredSession();
          resetUnauthenticatedFlowState();
          setAuthStatus("anonymous");
        }
      }),
    []
  );

  const [authStatus, setAuthStatus] = useState<AuthStatus>("restoring");
  const [session, setSession] = useState<SessionTokens | null>(null);
  const [bootstrap, setBootstrap] = useState<AppBootstrapResponse | null>(null);
  const [appCompatibilityState, setAppCompatibilityState] =
    useState<AppCompatibilityState>("unknown");
  const [unauthenticatedStep, setUnauthenticatedStep] =
    useState<UnauthenticatedStep>("welcome");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginMessage, setLoginMessage] = useState<string | null>(null);
  const [devMagicLink, setDevMagicLink] = useState<string | null>(null);
  const [profileFirstName, setProfileFirstName] = useState("");
  const [profileLastName, setProfileLastName] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [moreView, setMoreView] = useState<MoreView>("menu");
  const [guides, setGuides] = useState<GuideResponse[]>([]);
  const [selectedGuide, setSelectedGuide] = useState<GuideResponse | null>(null);
  const [maintenanceGuide, setMaintenanceGuide] = useState<GuideResponse | null>(null);
  const [houseView, setHouseView] = useState<HouseView>("overview");
  const [houseBackView, setHouseBackView] = useState<HouseView>("overview");
  const [loadingAction, setLoadingAction] = useState<LoadingAction | null>("app");
  const [houses, setHouses] = useState<SavedHouse[]>([]);
  const [publicDataSummaries, setPublicDataSummaries] = useState<
    HousePublicDataSummary[]
  >([]);
  const [publicDataProfile, setPublicDataProfile] =
    useState<HousePublicDataProfileV1 | null>(null);
  const [selectedHouseId, setSelectedHouseId] = useState<HouseId | null>(null);
  const [showHouseSelectionModal, setShowHouseSelectionModal] = useState(false);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [maintenanceHistory, setMaintenanceHistory] = useState<MaintenanceHistoryEntry[]>([]);
  const [maintenanceRecommendations, setMaintenanceRecommendations] = useState<
    MaintenanceRecommendation[]
  >([]);
  const [maintenanceCatalog, setMaintenanceCatalog] = useState<MaintenanceCatalogItem[]>([]);
  const [houseFacts, setHouseFacts] = useState<HouseFactsResponse | null>(null);
  const [maintenanceSwipeHintSeen, setMaintenanceSwipeHintSeen] = useState<boolean | null>(null);
  const [notificationSwipeHintSeen, setNotificationSwipeHintSeen] = useState<boolean | null>(null);
  const [houseDocuments, setHouseDocuments] = useState<HouseDocument[]>([]);
  const [documentPreview, setDocumentPreview] = useState<{
    uri: string;
    title: string;
    mimeType: string;
  } | null>(null);
  const [pendingDocument, setPendingDocument] = useState<Pick<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64"> | null>(null);
  const [pendingImprovementDocuments, setPendingImprovementDocuments] = useState<Array<Pick<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64">>>([]);
  const [isPickingDocument, setIsPickingDocument] = useState(false);
  const [maintenanceView, setMaintenanceView] = useState<MaintenanceView>("main");
  const [maintenanceBackView, setMaintenanceBackView] = useState<MaintenanceView>("main");
  const [selectedHistoryDetail, setSelectedHistoryDetail] =
    useState<MaintenanceHistoryDetail | null>(null);
  const [historyReversalInProgress, setHistoryReversalInProgress] = useState(false);
  const [historyReversalError, setHistoryReversalError] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<TaskId | null>(null);
  const [selectedRecommendation, setSelectedRecommendation] = useState<MaintenanceRecommendation | null>(null);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<MaintenanceCatalogItem | null>(null);
  const [maintenanceFilter, setMaintenanceFilter] =
    useState<MaintenanceFilter>("current");
  const [historyYearFilter, setHistoryYearFilter] = useState<number | null>(null);
  const [improvements, setImprovements] = useState<HouseImprovement[]>([]);
  const [selectedImprovement, setSelectedImprovement] = useState<HouseImprovementDetail | null>(null);
  const [housePhoto, setHousePhoto] = useState<HouseMedia | null>(null);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<AddressSuggestion | null>(null);
  const [hasAddressSearched, setHasAddressSearched] = useState(false);
  const [houseOnboardingStep, setHouseOnboardingStep] =
    useState<HouseOnboardingStep>("search");
  const [isAddingHouse, setIsAddingHouse] = useState(false);
  const [houseOnboardingProgressText, setHouseOnboardingProgressText] =
    useState<string | null>(null);
  const [houseOnboardingPublicDataIssueText, setHouseOnboardingPublicDataIssueText] =
    useState<string | null>(null);
  const [claimRequiredHouseId, setClaimRequiredHouseId] = useState<HouseId | null>(null);
  const [pendingClaimNotice, setPendingClaimNotice] = useState<string | null>(null);
  const [ownerPendingClaims, setOwnerPendingClaims] = useState<AppBootstrapResponse["ownerPendingHouseClaims"]>([]);
  const [pendingHouseInvitations, setPendingHouseInvitations] = useState<AppBootstrapResponse["pendingHouseInvitations"]>([]);
  const [deferredOwnerClaimIds, setDeferredOwnerClaimIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<MatrivaNotification[]>([]);
  const deletingNotificationIdsRef = useRef<Set<string>>(new Set());
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferencesResponse | null>(null);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [notificationCenterVisible, setNotificationCenterVisible] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [pushPermissionDenied, setPushPermissionDenied] = useState(false);
  const [pushPermissionGranted, setPushPermissionGranted] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<TaskId | null>(null);
  const [completionNoteTask, setCompletionNoteTask] = useState<MaintenanceTask | null>(null);
  const [completionNote, setCompletionNote] = useState("");
  const [completionDoNotAskAgain, setCompletionDoNotAskAgain] = useState(false);
  const [completionModalError, setCompletionModalError] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [taskPrice, setTaskPrice] = useState("");
  const [taskRecurrenceInterval, setTaskRecurrenceInterval] = useState<
    MaintenanceRecurrenceInterval | ""
  >("");
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [improvementTitle, setImprovementTitle] = useState("");
  const [improvementYear, setImprovementYear] = useState("");
  const [improvementDate, setImprovementDate] = useState("");
  const [improvementDatePrecision, setImprovementDatePrecision] = useState<"exact" | "month" | "year" | "unknown">("year");
  const [showImprovementDatePicker, setShowImprovementDatePicker] = useState(false);
  const [improvementStatus, setImprovementStatus] = useState<keyof typeof improvementStatusLabels>("planned");
  const [improvementDescription, setImprovementDescription] = useState("");
  const [improvementCategory, setImprovementCategory] = useState<
    HouseImprovementCategory | ""
  >("");
  const [improvementCost, setImprovementCost] = useState("");
  const [improvementFormError, setImprovementFormError] = useState<string | null>(null);
  const [improvementActionError, setImprovementActionError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [publicDataRefreshMessage, setPublicDataRefreshMessage] =
    useState<PublicDataRefreshMessage | null>(null);
  const mainScrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (activeTab === "house") {
      requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
    }
  }, [activeTab, houseView]);

  useEffect(() => {
    let isMounted = true;

    void Promise.all([readMaintenanceSwipeHintSeen(), readNotificationSwipeHintSeen()]).then(([maintenanceSeen, notificationSeen]) => {
      if (isMounted) {
        setMaintenanceSwipeHintSeen(maintenanceSeen);
        setNotificationSwipeHintSeen(notificationSeen);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  function dismissMaintenanceSwipeHint() {
    setMaintenanceSwipeHintSeen(true);
    void markMaintenanceSwipeHintSeen();
  }

  function dismissNotificationSwipeHint() {
    setNotificationSwipeHintSeen(true);
    void markNotificationSwipeHintSeen();
  }

  const selectedHouse = houses.find((house) => house.id === selectedHouseId) ?? houses[0] ?? null;
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;
  const selectedPublicDataSummary =
    publicDataSummaries.find(
      (summary) => summary.houseId === selectedHouse?.id
    ) ?? null;

  function openGuide(guide: GuideResponse, returnLocation: GuideReturnLocation) {
    if (returnLocation === "maintenance") setMaintenanceGuide(guide);
    else setSelectedGuide(guide);
    void apiClient.recordGuideOpen(guide.id, { versionId: guide.version.id }).catch(() => undefined);
  }

  function closeGuide() {
    setSelectedGuide(null);
    setMoreView("guides");
  }

  function openMaintenanceView(nextView: MaintenanceView, returnView: MaintenanceView = maintenanceView) {
    setMaintenanceBackView(returnView);
    setMaintenanceView(nextView);
  }

  function goBackToMaintenance() {
    setSelectedTaskId(null);
    setSelectedHistoryDetail(null);
    setSelectedRecommendation(null);
    setSelectedCatalogItem(null);
    setMaintenanceView(maintenanceBackView);
    setMaintenanceBackView("main");
  }

  function openGuideForRecommendation(recommendation: MaintenanceRecommendation) {
    const guide = guides.find((candidate) =>
      candidate.id === recommendation.guideTemplateId &&
      candidate.version.id === recommendation.guideVersionId
    ) ?? guides.find((candidate) => candidate.id === recommendation.guideTemplateId);

    if (!guide) {
      setError("Vejledningen er ikke tilgængelig lige nu.");
      return;
    }

    openGuide(guide, "maintenance");
  }

  function openGuideForCatalogItem(item: MaintenanceCatalogItem) {
    if (!item.guideTemplateId) {
      setError("Vejledningen er ikke tilgængelig lige nu.");
      return;
    }

    const guide = guides.find((candidate) =>
      candidate.id === item.guideTemplateId && candidate.version.id === item.guideVersionId
    ) ?? guides.find((candidate) => candidate.id === item.guideTemplateId);

    if (!guide) {
      setError("Vejledningen er ikke tilgængelig lige nu.");
      return;
    }

    openGuide(guide, "maintenance");
  }

  async function saveCatalogEnrichment(input: {
    kind: "fact" | "component";
    key: string;
    value?: string;
    status?: "present" | "absent" | "unknown";
  }) {
    if (!selectedHouse) return;

    setLoadingAction("recommendation");
    setError(null);

    try {
      if (input.kind === "fact") {
        await apiClient.upsertHouseFact(selectedHouse.id, input.key, {
          value: input.value ?? "unknown",
          confidence: "unknown"
        });
      } else {
        await apiClient.upsertHouseComponent(selectedHouse.id, input.key, {
          status: input.status ?? "unknown",
          attributes: {},
          confidence: "unknown"
        });
      }
      const catalogItems = await loadMaintenanceV1(selectedHouse.id);
      if (selectedCatalogItem) {
        setSelectedCatalogItem(
          catalogItems.find((item) => item.catalogKey === selectedCatalogItem.catalogKey) ?? selectedCatalogItem
        );
      }
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  function resetUnauthenticatedFlowState() {
    accessTokenRef.current = null;
    refreshTokenRef.current = null;
    isConsumingMagicLinkRef.current = false;
    consumedMagicLinkTokensRef.current.clear();
    pendingOwnerClaimApprovalTokenRef.current = null;
    pushRegistrationAttemptedRef.current = false;
    setSession(null);
    setBootstrap(null);
    setAppCompatibilityState("unknown");
    setUnauthenticatedStep("welcome");
    setLoginEmail("");
    setLoginMessage(null);
    setDevMagicLink(null);
    setProfileFirstName("");
    setProfileLastName("");
    setActiveTab("dashboard");
    setMoreView("menu");
    setGuides([]);
    setSelectedGuide(null);
    setMaintenanceGuide(null);
    setHouseView("overview");
    setHouseBackView("overview");
    setHouses([]);
    setPublicDataSummaries([]);
    setPublicDataProfile(null);
    setSelectedHouseId(null);
    setShowHouseSelectionModal(false);
    setTasks([]);
    setHouseFacts(null);
    setMaintenanceRecommendations([]);
    setMaintenanceCatalog([]);
    setMaintenanceView("main");
    setMaintenanceBackView("main");
    setSelectedCatalogItem(null);
    setHouseDocuments([]);
    setImprovements([]);
    setHousePhoto(null);
    setQuery("");
    setSuggestions([]);
    setSelectedAddress(null);
    setHasAddressSearched(false);
    setHouseOnboardingStep("search");
    setIsAddingHouse(false);
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
    setClaimRequiredHouseId(null);
    setPendingClaimNotice(null);
    setOwnerPendingClaims([]);
    setPendingHouseInvitations([]);
    setNotifications([]);
    setNotificationPreferences(null);
    setNotificationUnreadCount(0);
    setNotificationCenterVisible(false);
    setDeferredOwnerClaimIds(new Set());
    setError(null);
    setShowTaskForm(false);
    setShowDeadlinePicker(false);
    setCompletingTaskId(null);
    setTaskTitle("");
    setTaskDescription("");
    setTaskDeadline("");
    setTaskPrice("");
    setTaskRecurrenceInterval("");
    setTaskFormError(null);
    setImprovementTitle("");
    setImprovementYear("");
    setImprovementDate("");
    setImprovementDatePrecision("year");
    setShowImprovementDatePicker(false);
    setImprovementStatus("planned");
    setImprovementDescription("");
    setImprovementCategory("");
    setImprovementCost("");
    setImprovementFormError(null);
    setPhotoError(null);
    setPublicDataRefreshMessage(null);
    setLoadingAction(null);
  }

  const loadTasks = useCallback(
    async (houseId: HouseId) => {
      const response = await apiClient.listMaintenanceTasks(houseId);
      setTasks(response.tasks);
    },
    [apiClient]
  );

  const loadMaintenanceV1 = useCallback(
    async (houseId: HouseId) => {
      const [taskResponse, historyResponse, recommendationResponse, catalogResponse, houseFactsResponse] =
        await Promise.all([
          apiClient.listMaintenanceTasks(houseId),
          apiClient.listMaintenanceHistory(houseId),
          apiClient.listMaintenanceRecommendations(houseId, "pending"),
          apiClient.listMaintenanceCatalog(houseId, "all"),
          apiClient.getHouseFacts(houseId).catch(() => null)
        ]);
      setTasks(taskResponse.tasks);
      setMaintenanceHistory(historyResponse.history);
      setMaintenanceRecommendations(recommendationResponse.recommendations);
      setMaintenanceCatalog(catalogResponse.items);
      setHouseFacts(houseFactsResponse);
      return catalogResponse.items;
    },
    [apiClient]
  );

  const loadHouseDocuments = useCallback(
    async (houseId: HouseId) => {
      const response = await apiClient.listHouseDocuments(houseId);
      setHouseDocuments(response.documents);
    },
    [apiClient]
  );

  const loadHouseImprovements = useCallback(
    async (houseId: HouseId) => {
      const response = await apiClient.listHouseImprovements(houseId);
      setImprovements(response.improvements);
    },
    [apiClient]
  );

  const loadHousePhoto = useCallback(
    async (houseId: HouseId) => {
      const response = await apiClient.getHousePhoto(houseId);
      setHousePhoto(response.photo);
      setPhotoError(null);
    },
    [apiClient]
  );

  async function storeSessionTokens(tokens: SessionTokens) {
    accessTokenRef.current = tokens.accessToken;
    refreshTokenRef.current = tokens.refreshToken;
    setSession(tokens);
    await writeStoredSession(tokens);
  }

  const loadNotificationState = useCallback(async (houseId: HouseId | null = selectedHouseId) => {
    if (!accessTokenRef.current) return;
    const [feed, unread, preferences, permissions] = await Promise.all([
      apiClient.listNotifications({ limit: 50, houseId }),
      apiClient.getNotificationUnreadCount(houseId),
      apiClient.getNotificationPreferences(),
      Notifications.getPermissionsAsync()
    ]);
    setNotifications(feed.notifications);
    setNotificationUnreadCount(unread.count);
    setNotificationPreferences(preferences);
    setPushPermissionDenied(permissions.status === Notifications.PermissionStatus.DENIED);
    setPushPermissionGranted(permissions.status === Notifications.PermissionStatus.GRANTED);
    await Notifications.setBadgeCountAsync(unread.count).catch(() => false);
  }, [apiClient, selectedHouseId]);

  const registerPushDevice = useCallback(async () => {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Matriva",
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: "default"
      });
    }
    let permission = await Notifications.getPermissionsAsync();
    if (permission.status !== Notifications.PermissionStatus.GRANTED) permission = await Notifications.requestPermissionsAsync();
    setPushPermissionDenied(permission.status === Notifications.PermissionStatus.DENIED);
    setPushPermissionGranted(permission.status === Notifications.PermissionStatus.GRANTED);
    if (permission.status !== Notifications.PermissionStatus.GRANTED) return false;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) throw new Error("Expo project ID mangler i app-konfigurationen.");
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    const deviceId = notificationDeviceIdRef.current ?? await getOrCreateNotificationDeviceId();
    notificationDeviceIdRef.current = deviceId;
    await apiClient.registerNotificationDevice({
      deviceId,
      platform: Platform.OS as "ios" | "android",
      pushToken: token.data,
      appVersion: Constants.expoConfig?.version ?? null,
      permissionStatus: permission.status === Notifications.PermissionStatus.GRANTED ? "granted" : permission.status === Notifications.PermissionStatus.DENIED ? "denied" : "unknown"
    });
    return true;
  }, [apiClient]);

  useEffect(() => {
    // Server preferences can remain enabled after an app reinstall while iOS
    // has reset the native permission/token. Attempt registration once per app
    // launch so an undetermined permission triggers the native prompt again.
    if (authStatus !== "authenticated" || pushRegistrationAttemptedRef.current) return;
    if (!notificationPreferences?.preferences.some((preference) => preference.pushEnabled)) return;
    pushRegistrationAttemptedRef.current = true;
    void registerPushDevice().catch(() => { pushRegistrationAttemptedRef.current = false; });
  }, [authStatus, notificationPreferences, pushPermissionGranted, registerPushDevice]);

  const explainAndEnablePush = useCallback((category: NotificationCategory) => {
    Alert.alert(
      "Få relevante påmindelser",
      "Få besked, når dine vedligeholdelsesopgaver nærmer sig.",
      [
        { text: "Ikke nu", style: "cancel" },
        { text: "Fortsæt", onPress: () => void registerPushDevice().then((enabled) => {
          if (!enabled) return;
          const next = notificationPreferences?.preferences.map((preference) => preference.category === category ? { ...preference, pushEnabled: true } : preference) ?? [];
          return apiClient.updateNotificationPreferences({ preferences: next }).then(setNotificationPreferences);
        }).catch((caughtError) => setError(userFacingError(caughtError))) }
      ]
    );
  }, [apiClient, notificationPreferences, registerPushDevice]);

  const loadApp = useCallback(async (options?: { showGlobalLoading?: boolean }) => {
    if (options?.showGlobalLoading !== false) {
      setLoadingAction("app");
    }
    setError(null);

    try {
      const bootstrapResponse = await apiClient.getAppBootstrap();
      const guideResponse = await apiClient.listGuides({ previewDrafts: matrivaApiConfig.guidePreviewEnabled });
      setGuides(guideResponse.guides);
      setAppCompatibilityState("supported");
      setBootstrap(bootstrapResponse);
      const profileName = bootstrapResponse.profile.firstName && bootstrapResponse.profile.lastName
        ? {
            firstName: bootstrapResponse.profile.firstName,
            lastName: bootstrapResponse.profile.lastName
          }
        : splitDisplayName(bootstrapResponse.profile.displayName);
      setProfileFirstName(profileName.firstName);
      setProfileLastName(profileName.lastName);
      setHouses(bootstrapResponse.houses);
      setPendingClaimNotice(
        bootstrapResponse.pendingHouseClaims.length > 0
          ? bootstrapResponse.pendingHouseClaims
              .map((claim) => `Din anmodning om adgang til ${claim.addressLabel} afventer stadig godkendelse.`)
              .join("\n")
          : null
      );
      setOwnerPendingClaims(bootstrapResponse.ownerPendingHouseClaims);
      setPendingHouseInvitations(bootstrapResponse.pendingHouseInvitations);
      setPublicDataSummaries(bootstrapResponse.publicDataSummaries);
      setPublicDataProfile(null);
      const preservedHouse =
        bootstrapResponse.houses.find(
          (house) => house.id === selectedHouseId
        );
      const nextHouse = preservedHouse ??
        (bootstrapResponse.activeHouseId ? bootstrapResponse.houses.find((house) => house.id === bootstrapResponse.activeHouseId) : null) ??
        (bootstrapResponse.houses.length === 1 ? bootstrapResponse.houses[0] : null);
      setSelectedHouseId(nextHouse?.id ?? null);
      setShowHouseSelectionModal(bootstrapResponse.houses.length > 1 && !nextHouse);
      await loadNotificationState(nextHouse?.id ?? null);

      if (bootstrapResponse.onboarding.state === "complete" && nextHouse) {
        await Promise.all([
          loadMaintenanceV1(nextHouse.id),
          loadHouseImprovements(nextHouse.id),
          loadHousePhoto(nextHouse.id),
          loadHouseDocuments(nextHouse.id)
        ]);
      } else {
        setTasks([]);
        setMaintenanceHistory([]);
        setMaintenanceRecommendations([]);
        setMaintenanceCatalog([]);
        setHouseFacts(null);
        setHouseDocuments([]);
        setSelectedHistoryDetail(null);
        setMaintenanceView("main");
        setImprovements([]);
        setHousePhoto(null);
      }
    } catch (caughtError) {
      if (caughtError instanceof MatrivaApiError && caughtError.code === "app_update_required") {
        setAppCompatibilityState("upgrade_required");
        setError(null);
      } else {
        setError(userFacingError(caughtError));
      }
      setTasks([]);
      setMaintenanceHistory([]);
      setMaintenanceRecommendations([]);
      setMaintenanceCatalog([]);
      setHouseFacts(null);
      setHouseDocuments([]);
      setSelectedHistoryDetail(null);
      setMaintenanceView("main");
      setImprovements([]);
      setHousePhoto(null);
      setPublicDataSummaries([]);
      setPublicDataProfile(null);
    } finally {
      if (options?.showGlobalLoading !== false) {
        setLoadingAction(null);
      }
    }
  }, [apiClient, loadHouseDocuments, loadHouseImprovements, loadHousePhoto, loadMaintenanceV1, loadNotificationState, selectedHouseId]);

  useEffect(() => {
    if (!selectedHouse || authStatus !== "authenticated") {
      setPublicDataProfile(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const publicData = await apiClient.getHousePublicData(selectedHouse.id);

        if (!cancelled) {
          setPublicDataProfile(publicData.profile);
        }
      } catch {
        if (!cancelled) {
          setPublicDataProfile(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiClient, authStatus, selectedHouse]);

  const consumeMagicLinkUrl = useCallback(
    async (url: string | null) => {
      if (!url) {
        return;
      }

      let parsedUrl: URL;

      try {
        parsedUrl = new URL(url);
      } catch {
        return;
      }

      const notificationPath = `${parsedUrl.hostname}${parsedUrl.pathname}`;
      const taskLink = /^houses\/([^/]+)\/maintenance\/tasks\/([^/]+)$/.exec(notificationPath);
      const recommendationLink = /^houses\/([^/]+)\/maintenance\/recommendations\/([^/]+)$/.exec(notificationPath);
      if (taskLink) {
        const targetHouseId = taskLink[1] as HouseId;
        if (authStatus === "authenticated") await loadMaintenanceV1(targetHouseId).catch(() => undefined);
        setSelectedHouseId(targetHouseId);
        setSelectedTaskId(taskLink[2] as TaskId);
        setActiveTab("maintenance");
        setMaintenanceView("taskDetail");
        setNotificationCenterVisible(false);
        return;
      }
      if (recommendationLink) {
        const targetHouseId = recommendationLink[1] as HouseId;
        let recommendation = maintenanceRecommendations.find((item) => item.id === recommendationLink[2]);
        if (authStatus === "authenticated") {
          const response = await apiClient.listMaintenanceRecommendations(targetHouseId, "pending").catch(() => null);
          if (response) {
            setMaintenanceRecommendations(response.recommendations);
            recommendation = response.recommendations.find((item) => item.id === recommendationLink[2]);
          }
          await loadMaintenanceV1(targetHouseId).catch(() => undefined);
        }
        setSelectedHouseId(targetHouseId);
        setSelectedRecommendation(recommendation ?? null);
        setActiveTab("maintenance");
        setMaintenanceView("recommendationDetail");
        setNotificationCenterVisible(false);
        return;
      }
      if (notificationPath.includes("/access") || parsedUrl.hostname === "house-invitations" || notificationPath === "more/sharing") {
        setActiveTab("more");
        setMoreView("sharing");
        setNotificationCenterVisible(false);
        return;
      }
      if (notificationPath === "more/subscription") {
        setActiveTab("more");
        setMoreView("subscription");
        setNotificationCenterVisible(false);
        return;
      }
      const houseLink = /^houses\/([^/]+)$/.exec(notificationPath);
      if (houseLink) {
        setSelectedHouseId(houseLink[1] as HouseId);
        setActiveTab("house");
        setHouseView("overview");
        setNotificationCenterVisible(false);
        return;
      }

      const token = parsedUrl.searchParams.get("token");

      if (token && url.startsWith("matriva://house-claim/approve")) {
        pendingOwnerClaimApprovalTokenRef.current = token;
        if (authStatus !== "authenticated") {
          setUnauthenticatedStep("login");
          setLoginMessage("Log ind for at give adgang til boligen.");
          return;
        }
        try {
          await apiClient.approveHouseClaimByToken(token);
          pendingOwnerClaimApprovalTokenRef.current = null;
          setError("Adgangen er godkendt.");
          await loadApp({ showGlobalLoading: false });
        } catch {
          setError("Adgangsanmodningen er ugyldig, udløbet eller allerede behandlet.");
        }
        return;
      }

      if (token && url.startsWith("matriva://house-invitation")) {
        pendingHouseInvitationTokenRef.current = token;
        if (authStatus !== "authenticated") {
          setUnauthenticatedStep("login");
          setLoginMessage("Log ind med den e-mailadresse, invitationen blev sendt til.");
          return;
        }
        try {
          await apiClient.acceptHouseInvitation(token);
          pendingHouseInvitationTokenRef.current = null;
          setError("Du har nu adgang til boligen.");
          await loadApp({ showGlobalLoading: false });
        } catch {
          setError("Invitationen er ugyldig eller udløbet.");
        }
        return;
      }

      const isMagicLinkUrl =
        url.startsWith("matriva://auth/magic-link") ||
        (parsedUrl.protocol === "https:" &&
          parsedUrl.hostname === "api-qa.matriva.dk" &&
          parsedUrl.pathname === "/v1/auth/magic-link/open");

      if (!token || !isMagicLinkUrl) {
        return;
      }

      if (isConsumingMagicLinkRef.current || consumedMagicLinkTokensRef.current.has(token)) {
        return;
      }

      isConsumingMagicLinkRef.current = true;
      setLoadingAction("auth");
      setLoginMessage(null);
      setDevMagicLink(null);
      setError(null);

      try {
        const response = await apiClient.consumeMagicLink({ token });
        consumedMagicLinkTokensRef.current.add(token);
        await storeSessionTokens(response.tokens);
        setBootstrap(null);
        setAuthStatus("authenticated");
        await loadApp();
        const pendingInvitationToken = pendingHouseInvitationTokenRef.current;
        if (pendingInvitationToken) {
          try {
            await apiClient.acceptHouseInvitation(pendingInvitationToken);
            pendingHouseInvitationTokenRef.current = null;
            setError("Du har nu adgang til boligen.");
            await loadApp({ showGlobalLoading: false });
          } catch {
            setError("Invitationen er ugyldig eller udløbet.");
          }
        }
        const pendingOwnerApprovalToken = pendingOwnerClaimApprovalTokenRef.current;
        if (pendingOwnerApprovalToken) {
          try {
            await apiClient.approveHouseClaimByToken(pendingOwnerApprovalToken);
            pendingOwnerClaimApprovalTokenRef.current = null;
            setError("Adgangen er godkendt.");
            await loadApp({ showGlobalLoading: false });
          } catch {
            setError("Adgangsanmodningen er ugyldig, udløbet eller allerede behandlet.");
          }
        }
      } catch (caughtError) {
        await clearStoredSession();
        resetUnauthenticatedFlowState();
        setAuthStatus("anonymous");
        setError(userFacingError(caughtError));
      } finally {
        isConsumingMagicLinkRef.current = false;
        setLoadingAction(null);
      }
    },
    [apiClient, authStatus, loadApp, loadMaintenanceV1, maintenanceRecommendations]
  );

  useEffect(() => {
    void (async () => {
      try {
        const storedSession = await readStoredSession();

        if (!storedSession) {
          setAuthStatus("anonymous");
          return;
        }

        accessTokenRef.current = storedSession.accessToken;
        refreshTokenRef.current = storedSession.refreshToken;
        const refreshed = await apiClient.refreshSession({
          refreshToken: storedSession.refreshToken
        });
        await storeSessionTokens(refreshed.tokens);
        setAuthStatus("authenticated");
        await loadApp();
      } catch {
        await clearStoredSession();
        resetUnauthenticatedFlowState();
        setAuthStatus("anonymous");
      } finally {
        setLoadingAction(null);
      }
    })();
  }, [apiClient, loadApp]);

  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      void consumeMagicLinkUrl(url);
    });

    void Linking.getInitialURL().then(consumeMagicLinkUrl);

    return () => subscription.remove();
  }, [consumeMagicLinkUrl]);

  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(() => void loadNotificationState().catch(() => undefined));
    const openResponse = (response: Notifications.NotificationResponse | null) => {
      const deepLink = response?.notification.request.content.data?.deepLink;
      if (typeof deepLink !== "string") return;
      if (authStatus !== "authenticated") {
        pendingNotificationDeepLinkRef.current = deepLink;
        return;
      }
      void consumeMagicLinkUrl(deepLink);
    };
    const responded = Notifications.addNotificationResponseReceivedListener(openResponse);
    void Notifications.getLastNotificationResponseAsync().then(openResponse);
    return () => { received.remove(); responded.remove(); };
  }, [authStatus, consumeMagicLinkUrl, loadNotificationState]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !pendingNotificationDeepLinkRef.current) return;
    const deepLink = pendingNotificationDeepLinkRef.current;
    pendingNotificationDeepLinkRef.current = null;
    void consumeMagicLinkUrl(deepLink);
  }, [authStatus, consumeMagicLinkUrl]);

  useEffect(() => {
    const token = pendingHouseInvitationTokenRef.current;
    if (authStatus !== "authenticated" || !token) return;
    void apiClient.acceptHouseInvitation(token).then(() => {
      pendingHouseInvitationTokenRef.current = null;
      setError("Du har nu adgang til boligen.");
      return loadApp({ showGlobalLoading: false });
    }).catch(() => setError("Invitationen er ugyldig eller udløbet."));
  }, [apiClient, authStatus, loadApp]);

  useEffect(() => {
    const token = pendingOwnerClaimApprovalTokenRef.current;
    if (authStatus !== "authenticated" || !token) return;
    void apiClient.approveHouseClaimByToken(token).then(() => {
      pendingOwnerClaimApprovalTokenRef.current = null;
      setError("Adgangen er godkendt.");
      return loadApp({ showGlobalLoading: false });
    }).catch(() => setError("Adgangsanmodningen er ugyldig, udløbet eller allerede behandlet."));
  }, [apiClient, authStatus, loadApp]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    const refresh = setInterval(() => {
      void loadApp({ showGlobalLoading: false });
    }, 30_000);
    return () => clearInterval(refresh);
  }, [authStatus, loadApp]);

  async function searchAddresses() {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setError("Skriv mindst 2 tegn for at søge efter en adresse.");
      return;
    }

    setLoadingAction("address");
    setError(null);
    setSelectedAddress(null);
    setHouseOnboardingStep("search");
    setHouseOnboardingPublicDataIssueText(null);

    try {
      const response = await apiClient.searchAddresses(trimmedQuery);
      setSuggestions(response.suggestions);
      setHasAddressSearched(true);
    } catch (caughtError) {
      setSuggestions([]);
      setHasAddressSearched(false);
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  function continueAddressOnboarding() {
    if (!selectedAddress) {
      setError("Vælg en adresse, før du fortsætter.");
      return;
    }

    setError(null);
    setHouseOnboardingStep("confirm");
  }

  function chooseAnotherAddress() {
    setError(null);
    setSelectedAddress(null);
    setHouseOnboardingStep("search");
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
  }

  function openUnauthenticatedMode(mode: Exclude<UnauthenticatedStep, "welcome">) {
    setUnauthenticatedStep(mode);
    setLoginMessage(null);
    setDevMagicLink(null);
    setError(null);
  }

  function returnToWelcome() {
    setUnauthenticatedStep("welcome");
    setLoginMessage(null);
    setDevMagicLink(null);
    setError(null);
  }

  async function requestLoginLink() {
    if (loadingAction === "auth") {
      return;
    }

    const trimmedEmail = loginEmail.trim();

    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setLoginMessage("Skriv en gyldig emailadresse.");
      return;
    }

    setLoadingAction("auth");
    setLoginMessage(null);
    setDevMagicLink(null);
    setError(null);

    try {
      const response = await apiClient.requestMagicLink({ email: trimmedEmail });
      setLoginMessage("Vi har sendt et loginlink, hvis emailen kan bruges til Matriva.");
      setDevMagicLink(response.devMagicLink ?? null);
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function saveProfile() {
    const trimmedFirstName = profileFirstName.trim();
    const trimmedLastName = profileLastName.trim();

    if (!trimmedFirstName || !trimmedLastName) {
      setError("Både fornavn og efternavn skal udfyldes.");
      return;
    }

    setLoadingAction("profile");
    setError(null);

    try {
      await apiClient.updateProfile({
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        preferredLocale: "da-DK"
      });
      await loadApp();
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function updateCompletionNotePrompt(value: boolean) {
    setLoadingAction("profile");
    setError(null);

    try {
      const response = await apiClient.updateMaintenanceSettings({
        promptForCompletionNote: value
      });
      setBootstrap((current) =>
        current ? { ...current, profile: response.profile } : current
      );
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function updateDefaultHouse(houseId: HouseId | null) {
    setLoadingAction("profile");
    setError(null);
    try {
      const response = await apiClient.updateDefaultHouse({ houseId });
      setBootstrap((current) => current ? { ...current, profile: response.profile, activeHouseId: response.profile.defaultHouseId } : current);
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function changeNotificationPreference(category: NotificationCategory, channel: "inAppEnabled" | "pushEnabled", value: boolean) {
    if (!notificationPreferences) return;
    const preferences = notificationPreferences.preferences.map((preference) => preference.category === category ? { ...preference, [channel]: value } : preference);
    setNotificationPreferences({ ...notificationPreferences, preferences });
    try {
      setNotificationPreferences(await apiClient.updateNotificationPreferences({ preferences }));
    } catch (caughtError) {
      setError(userFacingError(caughtError));
      await loadNotificationState().catch(() => undefined);
    }
  }

  async function changeMaintenanceReminder(days: 0 | 7, enabled: boolean) {
    if (!notificationPreferences) return;
    const maintenanceReminderOffsets = notificationPreferences.maintenanceReminderOffsets.map((reminder) => reminder.days === days ? { ...reminder, enabled } : reminder);
    setNotificationPreferences({ ...notificationPreferences, maintenanceReminderOffsets });
    try {
      setNotificationPreferences(await apiClient.updateNotificationPreferences({ maintenanceReminderOffsets: [{ days, enabled }] }));
    } catch (caughtError) {
      setError(userFacingError(caughtError));
      await loadNotificationState().catch(() => undefined);
    }
  }

  function deleteNotification(notification: MatrivaNotification) {
    if (deletingNotificationIdsRef.current.has(notification.id)) return;
    deletingNotificationIdsRef.current.add(notification.id);
    // Remove immediately so the native swipe interaction completes visually
    // even while the network request is in flight. The server remains the
    // source of truth and the feed is refreshed on an actual transport error.
    setNotifications((current) => current.filter((item) => item.id !== notification.id));
    if (notification.readAt === null) {
      setNotificationUnreadCount((current) => Math.max(0, current - 1));
    }
    void apiClient.deleteNotification(notification.id, selectedHouseId)
      .then((result) => {
        if (result.deleted) return;
        setError("Notifikationen blev ikke ændret på serveren. Prøv igen.");
        void loadNotificationState(selectedHouseId).catch(() => undefined);
      })
      .catch((caughtError) => {
        // A second gesture or an already-cleaned notification is safe to
        // treat as an idempotent delete. Refresh the scoped feed/count so the
        // UI cannot surface a stale "not found" error to the user.
        if (caughtError instanceof MatrivaApiError && caughtError.code === "notification_not_found") {
          setNotifications((current) => current.filter((item) => item.id !== notification.id));
          void loadNotificationState(selectedHouseId).catch(() => undefined);
          return;
        }
        void loadNotificationState(selectedHouseId).catch(() => undefined);
        setError(userFacingError(caughtError));
      })
      .finally(() => {
        deletingNotificationIdsRef.current.delete(notification.id);
      });
  }

  async function logout() {
    setLoadingAction("logout");
    setError(null);

    try {
      const notificationDeviceId = notificationDeviceIdRef.current ?? await getNotificationDeviceId();
      if (notificationDeviceId) await apiClient.disableNotificationDevice(notificationDeviceId).catch(() => undefined);
      if (session) {
        await apiClient.logout({ refreshToken: session.refreshToken });
      }
    } catch {
      // Local credentials are still removed so a user can leave the device safely if the API is unavailable.
    } finally {
      await clearStoredSession();
      pendingNotificationDeepLinkRef.current = null;
      resetUnauthenticatedFlowState();
      setAuthStatus("anonymous");
    }
  }

  async function saveHouse() {
    if (!selectedAddress) {
      setError("Vælg en adresse, før du gemmer huset.");
      return;
    }

    setLoadingAction("house");
    setError(null);
    setHouseOnboardingStep("progress");
    setHouseOnboardingProgressText("Vi gemmer din bolig");
    setHouseOnboardingPublicDataIssueText(null);
    let savedHouseId: HouseId | null = null;

    try {
      const selectedAddressPayload = selectedAddressInput(selectedAddress);
      const draft = await apiClient.createHouseDraft(selectedAddressPayload);
      const response = await apiClient.createSavedHouse({
        houseDraftId: draft.houseDraft.id,
        selectedAddress: draft.houseDraft.selectedAddress
      });
      if ("status" in response && response.status === "claim_required") {
        setClaimRequiredHouseId(response.house.id);
        setHouseOnboardingPublicDataIssueText(
          "Ejendommen findes allerede i Matriva. For at beskytte boligens oplysninger skal din adgang bekræftes."
        );
        setHouseOnboardingStep("publicDataIssue");
        return;
      }
      savedHouseId = response.house.id;
      setSelectedHouseId(response.house.id);
      setHouseOnboardingProgressText("Vi henter boligoplysninger fra BBR");
      const publicData = await apiClient.refreshHousePublicData(response.house.id);
      setPublicDataProfile(publicData.profile);

      if (!publicDataIsUsableAfterOnboarding(publicData)) {
        await loadApp({ showGlobalLoading: false });
        setSelectedHouseId(response.house.id);
        setHouseOnboardingPublicDataIssueText(publicDataIssueMessage(publicData.status));
        setHouseOnboardingStep("publicDataIssue");
        return;
      }

      setHouseOnboardingProgressText("Vi gør din boligoversigt klar");
      await loadApp({ showGlobalLoading: false });
      setSelectedHouseId(response.house.id);
      setQuery("");
      setSuggestions([]);
      setSelectedAddress(null);
      setHasAddressSearched(false);
      setHouseOnboardingStep("search");
      setIsAddingHouse(false);
      setHouseOnboardingProgressText(null);
      setHouseOnboardingPublicDataIssueText(null);
      setActiveTab("dashboard");
    } catch (caughtError) {
      const message = userFacingError(caughtError);
      if (savedHouseId) {
        await loadApp({ showGlobalLoading: false });
        setSelectedHouseId(savedHouseId);
        setHouseOnboardingPublicDataIssueText(
          "Boligen er gemt, men vi kunne ikke hente BBR-oplysningerne lige nu."
        );
        setHouseOnboardingStep("publicDataIssue");
      } else {
        setHouseOnboardingStep("confirm");
      }
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  }

  async function retryOnboardingPublicData() {
    const onboardingHouseId = selectedHouseId;

    if (!onboardingHouseId) {
      setError("Tilføj et hus, før du opdaterer BBR-oplysninger.");
      return;
    }

    setLoadingAction("house");
    setError(null);
    setHouseOnboardingStep("progress");
    setHouseOnboardingProgressText("Vi henter boligoplysninger fra BBR");

    try {
      const publicData = await apiClient.refreshHousePublicData(onboardingHouseId);
      setPublicDataProfile(publicData.profile);

      if (!publicDataIsUsableAfterOnboarding(publicData)) {
        await loadApp({ showGlobalLoading: false });
        setSelectedHouseId(onboardingHouseId);
        setHouseOnboardingPublicDataIssueText(publicDataIssueMessage(publicData.status));
        setHouseOnboardingStep("publicDataIssue");
        return;
      }

      setHouseOnboardingProgressText("Vi gør din boligoversigt klar");
      await loadApp({ showGlobalLoading: false });
      setSelectedHouseId(onboardingHouseId);
      setHouseOnboardingStep("search");
      setIsAddingHouse(false);
      setHouseOnboardingProgressText(null);
      setHouseOnboardingPublicDataIssueText(null);
      setQuery("");
      setSuggestions([]);
      setSelectedAddress(null);
      setHasAddressSearched(false);
      setActiveTab("dashboard");
    } catch (caughtError) {
      const message = userFacingError(caughtError);
      setHouseOnboardingPublicDataIssueText(
        "Boligen er gemt, men vi kunne ikke hente BBR-oplysningerne lige nu."
      );
      setHouseOnboardingStep("publicDataIssue");
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  }

  async function continueWithoutOnboardingPublicData() {
    const onboardingHouseId = selectedHouseId;

    if (onboardingHouseId) {
      await loadApp({ showGlobalLoading: false });
      setSelectedHouseId(onboardingHouseId);
    }

    setQuery("");
    setSuggestions([]);
    setSelectedAddress(null);
    setHasAddressSearched(false);
    setHouseOnboardingStep("search");
    setIsAddingHouse(false);
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
    setActiveTab("dashboard");
  }

  function stopHouseOnboardingSession() {
    setClaimRequiredHouseId(null);
    setQuery("");
    setSuggestions([]);
    setSelectedAddress(null);
    setHasAddressSearched(false);
    setHouseOnboardingStep("search");
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
    setError(null);
    void logout();
  }

  function startAddingHouse() {
    const houseLimit = bootstrap?.entitlements.usage.houses.limit;
    const activeHouseCount = bootstrap?.entitlements.usage.houses.active ?? houses.length;
    if (houseLimit !== null && houseLimit !== undefined && activeHouseCount >= houseLimit) {
      Alert.alert(
        "Free-planens boliggrænse",
        `Du har allerede ${activeHouseCount} bolig${activeHouseCount === 1 ? "" : "er"}. Free giver adgang til ${houseLimit} bolig${houseLimit === 1 ? "" : "er"}. Opgradér til Paid / Pro for at tilføje flere boliger.`,
        [{ text: "Forstået" }]
      );
      return;
    }

    setIsAddingHouse(true);
    setQuery("");
    setSuggestions([]);
    setSelectedAddress(null);
    setHasAddressSearched(false);
    setHouseOnboardingStep("search");
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
    setClaimRequiredHouseId(null);
    setError(null);
  }

  function cancelAddingHouse() {
    if (loadingAction === "house" || loadingAction === "address") return;
    setIsAddingHouse(false);
    setQuery("");
    setSuggestions([]);
    setSelectedAddress(null);
    setHasAddressSearched(false);
    setHouseOnboardingStep("search");
    setHouseOnboardingProgressText(null);
    setHouseOnboardingPublicDataIssueText(null);
    setClaimRequiredHouseId(null);
    setError(null);
  }

  function resolveOwnerClaim(claimId: string, decision: "approve" | "reject") {
    setLoadingAction("house");
    void apiClient.resolveHouseClaimAsOwner(claimId, decision)
      .then(() => loadApp({ showGlobalLoading: false }))
      .catch((caughtError) => setError(userFacingError(caughtError)))
      .finally(() => setLoadingAction(null));
  }

  function acceptPendingInvitation(invitationId: string) {
    setLoadingAction("house");
    void apiClient.acceptHouseInvitationById(invitationId)
      .then(() => loadApp({ showGlobalLoading: false }))
      .catch((caughtError) => setError(userFacingError(caughtError)))
      .finally(() => setLoadingAction(null));
  }

  function selectActiveHouse(houseId: HouseId) {
    const nextHouse = houses.find((house) => house.id === houseId);
    if (!nextHouse || nextHouse.id === selectedHouseId) return;
    setSelectedHouseId(nextHouse.id);
    setPublicDataProfile(null);
    setHouseView("overview");
    setHouseBackView("overview");
    setMaintenanceView("main");
    setMaintenanceBackView("main");
    setSelectedTaskId(null);
    setSelectedHistoryDetail(null);
    setLoadingAction("house");
    void Promise.all([
      loadMaintenanceV1(nextHouse.id),
      loadNotificationState(nextHouse.id),
      loadHouseImprovements(nextHouse.id),
      loadHousePhoto(nextHouse.id),
      loadHouseDocuments(nextHouse.id)
    ]).catch((caughtError) => setError(userFacingError(caughtError))).finally(() => setLoadingAction(null));
  }

  function selectRequiredHouse(houseId: HouseId, useAsDefault: boolean) {
    const nextHouse = houses.find((house) => house.id === houseId);
    if (!nextHouse) return;
    setShowHouseSelectionModal(false);
    setSelectedHouseId(nextHouse.id);
    setPublicDataProfile(null);
    if (useAsDefault) void updateDefaultHouse(nextHouse.id);
    setLoadingAction("house");
    void Promise.all([loadMaintenanceV1(nextHouse.id), loadNotificationState(nextHouse.id), loadHouseImprovements(nextHouse.id), loadHousePhoto(nextHouse.id), loadHouseDocuments(nextHouse.id)])
      .catch((caughtError) => setError(userFacingError(caughtError)))
      .finally(() => setLoadingAction(null));
  }

  function deferOwnerClaim(claimId: string) {
    setDeferredOwnerClaimIds((current) => new Set(current).add(claimId));
  }

  function resetTaskForm() {
    setTaskTitle("");
    setTaskDescription("");
    setTaskDeadline("");
    setTaskPrice("");
    setTaskRecurrenceInterval("");
    setTaskFormError(null);
    setShowTaskForm(false);
    setShowDeadlinePicker(false);
  }

  function canStartTaskCreation(): boolean {
    const usage = bootstrap?.entitlements.usage.tasks;
    if (!usage || usage.limit === null || usage.active < usage.limit) {
      return true;
    }

    Alert.alert(
      "Grænsen for egne opgaver",
      `Du har nået grænsen på ${usage.limit} aktive egne opgaver. Du kan stadig se og administrere dine eksisterende opgaver. Opgradér til Paid / Pro for at oprette flere.`,
      [{ text: "Forstået" }]
    );
    return false;
  }

  function startCreatingTask() {
    if (!canStartTaskCreation()) return;
    setActiveTab("maintenance");
    setShowTaskForm(true);
  }

  function canStartDocumentCreation(pendingCount = 0): boolean {
    const usage = bootstrap?.entitlements.usage.documents;
    if (!usage) return true;

    if (usage.limit !== null && usage.active + pendingCount >= usage.limit) {
      Alert.alert(
        "Grænsen for dokumenter",
        `Du har nået grænsen på ${usage.limit} dokumenter. Dine eksisterende dokumenter er stadig tilgængelige. Opgradér til Paid / Pro for at tilføje flere.`,
        [{ text: "Forstået" }]
      );
      return false;
    }

    if (usage.storageLimitBytes !== null && usage.storageBytes >= usage.storageLimitBytes) {
      Alert.alert(
        "Grænsen for dokumentlager",
        `Du har brugt hele din dokumentlagergrænse på ${Math.round(usage.storageLimitBytes / 1024 / 1024)} MB. Slet et eksisterende dokument eller opgradér til Paid / Pro for at tilføje flere.`,
        [{ text: "Forstået" }]
      );
      return false;
    }

    return true;
  }

  async function saveTask() {
    if (!selectedHouse) {
      setTaskFormError("Tilføj et hus, før du opretter en opgave.");
      return;
    }

    const trimmedTitle = taskTitle.trim();
    const trimmedDescription = taskDescription.trim();
    const trimmedDeadline = taskDeadline.trim();

    if (!trimmedTitle) {
      setTaskFormError("Titel er påkrævet.");
      return;
    }

    if (trimmedDeadline && !validDateOnly(trimmedDeadline)) {
      setTaskFormError("Vælg en gyldig deadline.");
      return;
    }

    const parsedPrice = parseDanishPriceInput(taskPrice);

    if (!parsedPrice.ok) {
      setTaskFormError(priceInputErrorMessage(parsedPrice.code));
      return;
    }

    const payload: CreateMaintenanceTaskRequest = {
      title: trimmedTitle,
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      source: "user_created",
      status: "planned",
      timing: trimmedDeadline
        ? { type: "specific_deadline", dueDate: trimmedDeadline }
        : { type: "none" },
      priceAmountMinor: parsedPrice.amountMinor,
      priceCurrency: "DKK",
      ...(taskRecurrenceInterval
        ? { recurrence: recurrenceForInterval(taskRecurrenceInterval) }
        : {})
    };

    setLoadingAction("task");
    setTaskFormError(null);
    setError(null);

    try {
      await apiClient.createMaintenanceTask(selectedHouse.id, payload);
      await loadMaintenanceV1(selectedHouse.id);
      resetTaskForm();
    } catch (caughtError) {
      setTaskFormError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  function resetImprovementForm() {
    setImprovementTitle("");
    setImprovementYear("");
    setImprovementDate("");
    setImprovementDescription("");
    setImprovementCategory("");
    setImprovementCost("");
    setImprovementFormError(null);
    setPendingDocument(null);
    setPendingImprovementDocuments([]);
  }

  async function saveImprovement() {
    if (!selectedHouse) {
      setImprovementFormError("Tilføj et hus, før du opretter en forbedring.");
      return;
    }

    const title = improvementTitle.trim();
    const completedDate = improvementDate;
    const costText = improvementCost.trim().replace(",", ".");

    if (!title) {
      setImprovementFormError("Titel er påkrævet.");
      return;
    }
    if (!improvementCategory) {
      setImprovementFormError("Vælg en kategori.");
      return;
    }

    if (!completedDate) {
      setImprovementFormError("Vælg en afsluttet dato.");
      return;
    }

    const parsedCost = parseDanishPriceInput(costText);
    const parsedCostAmountMinor = parsedCost.ok ? parsedCost.amountMinor ?? undefined : undefined;

    if (
      costText &&
      (
      !parsedCost.ok || parsedCostAmountMinor === undefined
      )
    ) {
      setImprovementFormError("Udgift skal være et gyldigt beløb.");
      return;
    }

    const payload: CreateHouseImprovementRequest = {
      title,
      completedDate,
      ...(improvementDescription.trim()
        ? { description: improvementDescription.trim() }
        : {}),
      category: improvementCategory,
      ...(parsedCostAmountMinor !== undefined
        ? { totalAmountMinor: parsedCostAmountMinor }
        : {})
    };

    setLoadingAction("improvement");
    setImprovementFormError(null);
    setError(null);

    try {
      const createdResponse = await apiClient.createHouseImprovement(selectedHouse.id, payload);
      for (const pendingImprovementDocument of pendingImprovementDocuments) {
        const uploaded = await apiClient.uploadHouseDocument(selectedHouse.id, {
          ...pendingImprovementDocument,
          title: pendingImprovementDocument.fileName,
          documentType: "improvement_document",
          documentDate: completedDate,
          category: "improvements"
        });
        await apiClient.attachHouseImprovementDocument(selectedHouse.id, createdResponse.improvement.id, { documentId: uploaded.document.id });
      }
      await loadHouseDocuments(selectedHouse.id);
      await loadHouseImprovements(selectedHouse.id);
      resetImprovementForm();
      setHouseView("overview");
    } catch (caughtError) {
      setImprovementFormError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function reloadImprovementDetail() {
    if (!selectedHouse || !selectedImprovement) return;
    const response = await apiClient.getHouseImprovement(selectedHouse.id, selectedImprovement.id);
    setSelectedImprovement(response.improvement);
    await loadHouseImprovements(selectedHouse.id);
  }

  async function uploadPendingImprovementDocument() {
    if (!selectedHouse || !selectedImprovement || !pendingDocument) return;
    setLoadingAction("improvementDocument"); setImprovementActionError(null);
    try {
      const uploaded = await apiClient.uploadHouseDocument(selectedHouse.id, { ...pendingDocument, title: pendingDocument.fileName, documentType: "improvement_document", documentDate: selectedImprovement.completedDate, category: "improvements" });
      await apiClient.attachHouseImprovementDocument(selectedHouse.id, selectedImprovement.id, { documentId: uploaded.document.id });
      setPendingDocument(null); await loadHouseDocuments(selectedHouse.id); await reloadImprovementDetail();
    } catch (caughtError) { setImprovementActionError(userFacingError(caughtError)); }
    finally { setLoadingAction(null); }
  }

  async function runImprovementAction(
    action: Exclude<LoadingAction, "app" | "auth" | "profile" | "address" | "house" | "task" | "publicData" | "improvement" | "photo" | "recommendation" | "logout">,
    work: () => Promise<unknown>,
    onSuccess?: () => Promise<void> | void
  ) {
    setLoadingAction(action); setImprovementActionError(null);
    try { await work(); await reloadImprovementDetail(); await onSuccess?.(); }
    catch (caughtError) { setImprovementActionError(userFacingError(caughtError)); }
    finally { setLoadingAction(null); }
  }

  async function pickHousePhoto(source: "library" | "camera") {
    if (!selectedHouse || loadingAction === "photo") {
      return;
    }

    setLoadingAction("photo");
    setPhotoError(null);

    try {
      const permission =
        source === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setPhotoError(
          source === "camera"
            ? "Kameraadgang er nødvendig for at tage et husfoto."
            : "Fotoadgang er nødvendig for at vælge et husfoto."
        );
        return;
      }

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              ...(Platform.OS === "android"
                ? { allowsEditing: true, aspect: [16, 9] as [number, number] }
                : { allowsEditing: false }),
              quality: 0.82,
              base64: true
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              ...(Platform.OS === "android"
                ? { allowsEditing: true, aspect: [16, 9] as [number, number] }
                : { allowsEditing: false }),
              quality: 0.82,
              base64: true
            });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      const base64 = asset?.base64;
      const mimeType = asset?.mimeType ?? "image/jpeg";

      if (!asset || !base64) {
        setPhotoError("Billedet kunne ikke læses. Prøv et andet foto.");
        return;
      }

      if (!["image/jpeg", "image/png", "image/heic", "image/heif"].includes(mimeType)) {
        setPhotoError("Vælg et JPEG-, PNG- eller HEIC-billede.");
        return;
      }

      const sizeBytes =
        asset.fileSize ?? Math.floor((base64.replace(/=+$/, "").length * 3) / 4);

      const response = await apiClient.setHousePhoto(selectedHouse.id, {
        fileName: asset.fileName ?? `house-photo.${mimeType.split("/")[1] ?? "jpg"}`,
        mimeType: mimeType as "image/jpeg" | "image/png" | "image/heic" | "image/heif",
        sizeBytes,
        ...(asset.width ? { width: asset.width } : {}),
        ...(asset.height ? { height: asset.height } : {}),
        contentBase64: base64
      });
      setHousePhoto(response.photo);
    } catch (caughtError) {
      setPhotoError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function removeHousePhoto() {
    if (!selectedHouse || loadingAction === "photo") {
      return;
    }

    setLoadingAction("photo");
    setPhotoError(null);

    try {
      await apiClient.removeHousePhoto(selectedHouse.id);
      setHousePhoto(null);
    } catch (caughtError) {
      setPhotoError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function completeTask(task: MaintenanceTask, note?: string): Promise<boolean> {
    if (!selectedHouse) {
      setError("Tilføj et hus, før du markerer opgaver som udført.");
      return false;
    }

    setCompletingTaskId(task.id);
    setError(null);

    try {
      await apiClient.completeMaintenanceTask(selectedHouse.id, task.id, {
        completedDate: todayDateOnly(),
        ...(note?.trim() ? { note: note.trim() } : {})
      });
      await loadMaintenanceV1(selectedHouse.id);
      setCompletionNoteTask(null);
      setCompletionNote("");
      setCompletionDoNotAskAgain(false);
      if (maintenanceView === "taskDetail" && selectedTaskId === task.id) {
        setSelectedTaskId(null);
        setMaintenanceView("main");
      }
      setCompletionModalError(null);
      return true;
    } catch (caughtError) {
      const message = userFacingError(caughtError);
      setError(message);
      setCompletionModalError(message);
      return false;
    } finally {
      setCompletingTaskId(null);
    }
  }

  function openCompletionFlow(task: MaintenanceTask) {
    if (!bootstrap?.profile.promptForCompletionNote) {
      void completeTask(task);
      return;
    }

    setCompletionNoteTask(task);
    setCompletionNote(task.restoredNoteDraft ?? "");
    setCompletionDoNotAskAgain(false);
    setCompletionModalError(null);
  }

  async function saveCompletionFromModal() {
    if (!completionNoteTask) {
      return;
    }

    const task = completionNoteTask;
    setCompletingTaskId(task.id);
    setCompletionModalError(null);

    try {
      const completed = await completeTask(task, completionNote);

      if (!completed) {
        return;
      }

      if (completionDoNotAskAgain) {
        try {
          const response = await apiClient.updateMaintenanceSettings({
            promptForCompletionNote: false
          });
          setBootstrap((current) =>
            current ? { ...current, profile: response.profile } : current
          );
        } catch (caughtError) {
          setError(
            `Opgaven blev gemt, men præferencen kunne ikke gemmes: ${userFacingError(caughtError)}`
          );
        }
      }
    } catch (caughtError) {
      setCompletionModalError(userFacingError(caughtError));
    } finally {
      setCompletingTaskId(null);
    }
  }

  function confirmCompleteTask(task: MaintenanceTask) {
    const dueDate =
      task.timing.type === "specific_deadline" ? task.timing.dueDate : undefined;
    const currentYear = new Date().getFullYear();
    const dueYear = dueDate ? Number(dueDate.slice(0, 4)) : currentYear;

    if (!dueDate || dueYear === currentYear) {
      openCompletionFlow(task);
      return;
    }

    Alert.alert(
      `Deadline er uden for ${currentYear}`,
      `Opgaven har deadline ${formatDisplayDate(dueDate)}. Vil du markere den som udført i ${currentYear}?`,
      [
        { text: "Annuller", style: "cancel" },
        { text: "Udfør alligevel", onPress: () => openCompletionFlow(task) }
      ]
    );
  }

  async function updateTask(
    task: MaintenanceTask,
    patch: {
      title?: string;
      description?: string | null;
      timing?: MaintenanceTask["timing"];
      priceAmountMinor?: number | null;
      priceCurrency?: "DKK";
      recurrence?: MaintenanceTask["recurrence"];
    }
  ) {
    if (!selectedHouse) {
      return false;
    }

    setLoadingAction("task");
    setError(null);

    try {
      const response = await apiClient.updateMaintenanceTask(selectedHouse.id, task.id, patch);
      setTasks(current => current.map(item => item.id === task.id ? response.task : item));
      await loadMaintenanceV1(selectedHouse.id).catch(() => {
        setError("Opgaven er gemt, men oversigten kunne ikke opdateres. Åbn den igen, når forbindelsen er tilbage.");
      });
      return true;
    } catch (caughtError) {
      return false;
    } finally {
      setLoadingAction(null);
    }
  }

  function deleteTask(task: MaintenanceTask) {
    if (!selectedHouse) {
      return;
    }

    Alert.alert("Slet opgave", "Vil du slette opgaven?", [
      { text: "Annuller", style: "cancel" },
      {
        text: "Slet opgave",
        style: "destructive",
        onPress: () =>
          void (async () => {
            if (!selectedHouse) {
              return;
            }

            setLoadingAction("task");
            setError(null);

            try {
              await apiClient.deleteMaintenanceTask(selectedHouse.id, task.id);
              await loadMaintenanceV1(selectedHouse.id);
              setSelectedTaskId(null);
              setMaintenanceView("main");
            } catch (caughtError) {
              setError(userFacingError(caughtError));
            } finally {
              setLoadingAction(null);
            }
          })()
      }
    ]);
  }

  async function acceptRecommendation(recommendation: MaintenanceRecommendation) {
    if (!selectedHouse) {
      setError("Tilføj et hus, før du accepterer anbefalinger.");
      return;
    }

    const dueDate =
      recommendation.suggestedDueDate ??
      (recommendation.timing.type === "specific_deadline"
        ? recommendation.timing.dueDate ?? ""
        : "");
    const recurrenceInterval =
      recommendation.defaultRecurrence?.interval ?? recommendation.recurrence?.interval ?? null;

    if (!dueDate) {
      setError("Anbefalingen mangler en foreslået periode. Prøv at hente anbefalinger igen.");
      return;
    }

    setLoadingAction("recommendation");
    setError(null);

    try {
      const response = await apiClient.acceptMaintenanceRecommendation(
        selectedHouse.id,
        recommendation.id,
        {
          dueDate,
          recurrenceInterval
        }
      );
      setTasks((current) => [
        response.task,
        ...current.filter((task) => task.id !== response.task.id)
      ]);
      await loadMaintenanceV1(selectedHouse.id);
      setSelectedTaskId(response.task.id);
      setSelectedRecommendation(null);
      setSelectedCatalogItem(null);
      openMaintenanceView("taskDetail", "main");
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function openHistoryDetail(entry: MaintenanceHistoryEntry) {
    if (!selectedHouse) {
      return;
    }

    setLoadingAction("task");
    setError(null);

    try {
      const response = await apiClient.getMaintenanceHistoryEntry(
        selectedHouse.id,
        entry.id
      );
      setSelectedHistoryDetail(response.historyEntry);
      openMaintenanceView("historyDetail");
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function refreshSelectedHistoryDetail(completionId: MaintenanceHistoryEntry["id"]) {
    if (!selectedHouse) {
      return;
    }

    const response = await apiClient.getMaintenanceHistoryEntry(selectedHouse.id, completionId);
    setSelectedHistoryDetail(response.historyEntry);
  }

  async function reverseSelectedHistory(noteHandling: "keep_as_draft" | "discard") {
    if (!selectedHouse || !selectedHistoryDetail || historyReversalInProgress) {
      return;
    }

    setHistoryReversalInProgress(true);
    setHistoryReversalError(null);

    try {
      await apiClient.reverseMaintenanceCompletion(
        selectedHouse.id,
        selectedHistoryDetail.id,
        { noteHandling }
      );
      await loadMaintenanceV1(selectedHouse.id);
      setSelectedHistoryDetail(null);
      setMaintenanceView("main");
    } catch (caughtError) {
      setHistoryReversalError(userFacingError(caughtError));
    } finally {
      setHistoryReversalInProgress(false);
    }
  }

  async function pickHouseDocument(source: "camera" | "library" | "file", target: "document" | "improvement" = "document") {
    if (!selectedHouse || loadingAction === "photo") {
      return;
    }

    setLoadingAction("photo");
    setIsPickingDocument(true);
    setError(null);

    const storePickedDocument = (document: Pick<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64">) => {
      if (target === "improvement") {
        setPendingImprovementDocuments((current) => [...current, document]);
      } else {
        setPendingDocument(document);
      }
    };

    try {
      if (source === "camera" || source === "library") {
        const permission =
          source === "camera"
            ? await ImagePicker.requestCameraPermissionsAsync()
            : await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          setError(
            source === "camera"
              ? "Kameraadgang er nødvendig for at tage dokumentationsbilleder."
              : "Fotoadgang er nødvendig for at vælge billeder."
          );
          return;
        }

        const result =
          source === "camera"
            ? await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: false,
                quality: 0.86,
                base64: true
              })
            : await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: false,
                quality: 0.86,
                base64: true
              });

        if (result.canceled) {
          return;
        }

        const asset = result.assets[0];
        const base64 = asset?.base64;
        const mimeType = asset?.mimeType ?? "image/jpeg";

        if (!asset || !base64) {
          setError("Billedet kunne ikke læses. Prøv et andet foto.");
          return;
        }

        const sizeBytes =
          asset.fileSize ?? Math.floor((base64.replace(/=+$/, "").length * 3) / 4);

        storePickedDocument({
          fileName: asset.fileName ?? `vedligehold.${mimeType.split("/")[1] ?? "jpg"}`,
          mimeType: mimeType as "image/jpeg" | "image/png" | "image/heic" | "image/heif",
          sizeBytes,
          contentBase64: base64
        });
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: "application/pdf",
          copyToCacheDirectory: true,
          base64: true
        });

        if (result.canceled) {
          return;
        }

        const asset = result.assets[0];

        if (!asset?.uri) {
          setError("PDF-filen kunne ikke læses. Prøv et andet dokument.");
          return;
        }

        const base64 = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64
        });

        storePickedDocument({
          fileName: asset.name,
          mimeType: "application/pdf",
          sizeBytes:
            asset.size ?? Math.floor((base64.replace(/=+$/, "").length * 3) / 4),
          contentBase64: base64
        });
      }
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setIsPickingDocument(false);
      setLoadingAction(null);
    }
  }

  async function saveHouseDocument(metadata: Omit<UploadHouseDocumentRequest, "fileName" | "mimeType" | "sizeBytes" | "contentBase64">): Promise<boolean> {
    if (!selectedHouse || !pendingDocument) {
      setError("Vælg en fil, før dokumentet gemmes.");
      return false;
    }
    setLoadingAction("photo");
    setError(null);
    try {
      const response = await apiClient.uploadHouseDocument(selectedHouse.id, { ...pendingDocument, ...metadata });
      setHouseDocuments(current => [response.document, ...current.filter(item => item.id !== response.document.id)]);
      setPendingDocument(null);
      await loadHouseDocuments(selectedHouse.id).catch(() => {
        setError("Dokumentet er gemt, men oversigten kunne ikke opdateres. Undlad at uploade det igen.");
      });
      return true;
    } catch (caughtError) {
      setError(userFacingError(caughtError));
      return false;
    } finally {
      setLoadingAction(null);
    }
  }

  async function deleteHouseDocument(document: HouseDocument) {
    if (!selectedHouse) {
      return;
    }

    setLoadingAction("photo");
    setError(null);

    try {
      await apiClient.deleteHouseDocument(selectedHouse.id, document.id);
      await loadHouseDocuments(selectedHouse.id);
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function openHouseDocument(document: HouseDocument) {
    if (!document.contentPath) {
      setError("Dokumentet er ikke klar til åbning endnu.");
      return;
    }

    if (!accessTokenRef.current || !FileSystem.cacheDirectory) {
      setError("Dokumentet kan ikke åbnes, før din session er klar.");
      return;
    }

    setLoadingAction("photo");
    setError(null);

    try {
      const safeFilename = document.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_");
      const targetUri = `${FileSystem.cacheDirectory}${document.id}-${safeFilename}`;
      const download = await FileSystem.downloadAsync(
        `${apiClient.baseUrl}${document.contentPath}`,
        targetUri,
        { headers: { authorization: `Bearer ${accessTokenRef.current}` } }
      );

      if (download.status < 200 || download.status >= 300) {
        throw new Error("Dokumentet kunne ikke hentes fra Matriva.");
      }

      const openUri =
        Platform.OS === "android"
          ? await FileSystem.getContentUriAsync(download.uri)
          : download.uri;
      setDocumentPreview({
        uri: openUri,
        title: document.title ?? document.originalFilename,
        mimeType: document.mimeType
      });
    } catch (caughtError) {
      setError(userFacingError(caughtError));
    } finally {
      setLoadingAction(null);
    }
  }

  async function refreshPublicData() {
    if (loadingAction === "publicData") {
      return;
    }

    if (!selectedHouse) {
      setError("Tilføj et hus, før du opdaterer BBR-oplysninger.");
      return;
    }

    setLoadingAction("publicData");
    setError(null);
    setPublicDataRefreshMessage(null);

    try {
      const publicData = await apiClient.refreshHousePublicData(selectedHouse.id);
      setPublicDataProfile(publicData.profile);
      await loadApp({ showGlobalLoading: false });

      if (
        publicData.status === "success" ||
        publicData.status === "partial" ||
        publicData.status === "ambiguous"
      ) {
        if (publicData.refresh?.status === "temporarily_unavailable") {
          setPublicDataRefreshMessage({
            tone: "warning",
            text: "BBR-servicen er ikke tilgængelig lige nu. Du ser de senest hentede oplysninger."
          });
        } else if (publicData.refresh?.status === "failed") {
          setPublicDataRefreshMessage({
            tone: "warning",
            text: "BBR-oplysninger kunne ikke opdateres lige nu. Du ser de senest hentede oplysninger."
          });
        } else {
          setPublicDataRefreshMessage({
            tone: "success",
            text: "BBR-oplysninger er opdateret."
          });
        }
      } else if (publicData.status === "not_found") {
        setPublicDataRefreshMessage({
          tone: "warning",
          text: "BBR fandt ikke oplysninger for adressen."
        });
      } else {
        setPublicDataRefreshMessage({
          tone: "warning",
          text: "BBR-oplysninger kunne ikke hentes lige nu. Prøv igen senere."
        });
      }
    } catch (caughtError) {
      const message = userFacingError(caughtError);
      setPublicDataRefreshMessage({
        tone: "warning",
        text: message
      });
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  }

  const onboardingProps: React.ComponentProps<typeof HouseOnboarding> = {
    isAddHouse: isAddingHouse,
    step: houseOnboardingStep,
    query,
    suggestions,
    selectedAddress,
    hasAddressSearched,
    isSearching: loadingAction === "address",
    isSaving: loadingAction === "house",
    progressText: houseOnboardingProgressText,
    publicDataIssueText: houseOnboardingPublicDataIssueText,
    canRequestAccess: claimRequiredHouseId !== null,
    pendingClaimNotice,
    pendingHouseInvitations,
    onAcceptInvitation: acceptPendingInvitation,
    onRequestAccess: () => {
      if (!claimRequiredHouseId) return;
      setLoadingAction("house");
      void apiClient.createHouseClaim(claimRequiredHouseId, "resident").then(() => {
        setClaimRequiredHouseId(null);
        setHouseOnboardingPublicDataIssueText("Din anmodning er sendt til manuel godkendelse.");
        return loadApp({ showGlobalLoading: false });
      }).catch(() => setHouseOnboardingPublicDataIssueText("Adgangsanmodningen kunne ikke oprettes lige nu.")).finally(() => setLoadingAction(null));
    },
    onStopSession: stopHouseOnboardingSession,
    onCancel: cancelAddingHouse,
    onQueryChange: (nextQuery) => {
      setQuery(nextQuery);
      setError(null);
      setSelectedAddress(null);
      setHouseOnboardingStep("search");
      setHouseOnboardingPublicDataIssueText(null);
      setClaimRequiredHouseId(null);
    },
    onSearch: () => void searchAddresses(),
    onSelect: (suggestion) => {
      setSelectedAddress(suggestion);
      setError(null);
    },
    onSave:
      houseOnboardingStep === "confirm"
        ? () => void saveHouse()
        : () => continueAddressOnboarding(),
    onChooseAnotherAddress: chooseAnotherAddress,
    onRetryPublicData: () => void retryOnboardingPublicData(),
    onContinueWithoutPublicData: () => void continueWithoutOnboardingPublicData()
  };

  const sharingFeature = bootstrap?.entitlements.features["sharing.enabled"];
  const sharingEnabled = sharingFeature?.kind === "boolean" && sharingFeature.value === true;
  const moreAttentionCount = pendingHouseInvitations.length + ownerPendingClaims.length;

  function renderActiveScreen() {
    if (authStatus === "restoring" || loadingAction === "app") {
      return (
        <View style={styles.loadingState}>
          <ActivityIndicator color={theme.primary} />
          <Text style={styles.bodyText}>Henter Matriva...</Text>
        </View>
      );
    }

    if (isAddingHouse) {
      return <HouseOnboarding {...onboardingProps} />;
    }

    const activePhoto = housePhoto && housePhoto.houseId === selectedHouse?.id ? housePhoto : null;
    const photoSource = activePhoto && accessTokenRef.current ? {
      uri: `${apiClient.baseUrl}${activePhoto.contentPath}?v=${encodeURIComponent(activePhoto.id)}`,
      headers: { authorization: `Bearer ${accessTokenRef.current}` }
    } : undefined;

    if (activeTab === "dashboard") {
      return (
        <DashboardScreen
          photo={photoSource}
          house={selectedHouse}
          houses={houses}
          publicDataSummary={selectedPublicDataSummary}
          tasks={tasks}
          onboarding={onboardingProps}
          onSelectHouse={selectActiveHouse}
          onAddHouse={startAddingHouse}
          onCreateTask={startCreatingTask}
          onOpenTasks={() => {
            setActiveTab("maintenance");
            setShowTaskForm(false);
            setMaintenanceBackView("main");
            setMaintenanceView("main");
          }}
          onOpenFindTasks={() => {
            setActiveTab("maintenance");
            setShowTaskForm(false);
            setMaintenanceBackView("main");
            setMaintenanceView("catalog");
          }}
          onOpenTask={(task) => {
            setActiveTab("maintenance");
            setShowTaskForm(false);
            setSelectedTaskId(task.id);
            openMaintenanceView("taskDetail", "main");
            requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
          }}
        />
      );
    }

    if (activeTab === "house") {
      return (
        <HouseScreen
          house={selectedHouse}
          publicDataSummary={selectedPublicDataSummary}
          publicDataProfile={publicDataProfile}
          improvements={improvements}
          houseDocuments={houseDocuments}
          housePhoto={activePhoto}
          photoSource={photoSource}
          onboarding={onboardingProps}
          houseView={houseView}
          improvementTitle={improvementTitle}
          improvementYear={improvementYear}
          improvementDescription={improvementDescription}
          improvementCategory={improvementCategory}
          improvementCost={improvementCost}
          improvementFormError={improvementFormError}
          photoError={photoError}
          isRefreshingPublicData={loadingAction === "publicData"}
          isLoadingImprovements={false}
          isSavingImprovement={loadingAction === "improvement" || loadingAction === "improvementProject" || loadingAction === "improvementItem" || loadingAction === "improvementExpense" || loadingAction === "improvementDocument"}
          isUploadingPhoto={loadingAction === "photo"}
          publicDataRefreshMessage={publicDataRefreshMessage}
          onOpenDetails={() => {
            setHouseBackView(houseView);
            setHouseView("details");
            requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
          }}
          onOpenImprovements={() => {
            setHouseBackView(houseView);
            setHouseView("improvements");
            requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
          }}
          onOpenAddImprovement={() => {
            resetImprovementForm();
            setHouseBackView(houseView);
            setHouseView("addImprovement");
            requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
          }}
          selectedImprovement={selectedImprovement}
          onOpenImprovement={(improvement) => {
            if (!selectedHouse) return;
            setHouseBackView(houseView);
            setLoadingAction("improvement");
            void apiClient.getHouseImprovement(selectedHouse.id, improvement.id).then((response) => {
              setSelectedImprovement(response.improvement);
              setHouseView("improvementDetail");
              requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
            }).catch((caughtError) => setError(userFacingError(caughtError))).finally(() => setLoadingAction(null));
          }}
          onDeleteImprovement={() => {
            if (!selectedHouse || !selectedImprovement) return;
            Alert.alert("Arkivér projekt?", "Projektet skjules fra oversigten.", [
              { text: "Annuller", style: "cancel" },
              { text: "Arkivér", style: "destructive", onPress: () => void runImprovementAction("improvementProject", async () => { await apiClient.deleteHouseImprovement(selectedHouse.id, selectedImprovement.id); await loadHouseImprovements(selectedHouse.id); setHouseView("improvements"); }) }
            ]);
          }}
          onUpdateProject={(input) => {
            if (!selectedHouse || !selectedImprovement) return;
            void runImprovementAction(
              "improvementProject",
              () => apiClient.updateHouseImprovement(selectedHouse.id, selectedImprovement.id, input),
              async () => {
                await loadHouseImprovements(selectedHouse.id);
                setHouseView("overview");
                requestAnimationFrame(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }));
              }
            );
          }}
          onCreateItem={() => undefined}
          onUpdateItem={() => undefined}
          onDeleteItem={() => undefined}
          onCreateExpense={() => undefined}
          onUpdateExpense={() => undefined}
          onDeleteExpense={() => undefined}
          onLinkDocument={(input) => { if (selectedHouse && selectedImprovement) void runImprovementAction("improvementDocument", () => apiClient.attachHouseImprovementDocument(selectedHouse.id, selectedImprovement.id, input)); }}
          onUnlinkDocument={(documentId) => { if (selectedHouse && selectedImprovement) void runImprovementAction("improvementDocument", () => apiClient.detachHouseImprovementDocument(selectedHouse.id, selectedImprovement.id, documentId)); }}
          improvementActionError={improvementActionError}
          onBackToHouse={() => {
            resetImprovementForm();
            setSelectedImprovement(null);
            setHouseView(houseBackView);
            setHouseBackView("overview");
          }}
          onRefreshPublicData={() => void refreshPublicData()}
          onOpenDocuments={() => setActiveTab("documents")}
          onAddHousePhoto={() => void pickHousePhoto("library")}
          onTakeHousePhoto={() => void pickHousePhoto("camera")}
          onRemoveHousePhoto={() => void removeHousePhoto()}
          onImprovementTitleChange={(value) => {
            setImprovementTitle(value);
            setImprovementFormError(null);
          }}
          onImprovementYearChange={(value) => {
            setImprovementYear(value.replace(/[^\d]/g, "").slice(0, 4));
            setImprovementFormError(null);
          }}
          improvementDate={improvementDate}
          improvementDatePrecision={improvementDatePrecision}
          improvementStatus={improvementStatus}
          showImprovementDatePicker={showImprovementDatePicker}
          onImprovementDateChange={(value) => { setImprovementDate(value); setImprovementFormError(null); }}
          onImprovementDatePrecisionChange={setImprovementDatePrecision}
          onImprovementStatusChange={setImprovementStatus}
          onToggleImprovementDatePicker={() => setShowImprovementDatePicker((visible) => !visible)}
          onImprovementDescriptionChange={setImprovementDescription}
          onImprovementCategoryChange={setImprovementCategory}
          onImprovementCostChange={(value) => {
            setImprovementCost(value);
            setImprovementFormError(null);
          }}
          onSaveImprovement={() => void saveImprovement()}
          pendingDocumentName={pendingDocument?.fileName ?? null}
          pendingDocumentMimeType={pendingDocument?.mimeType === "application/pdf" ? "application/pdf" : pendingDocument ? "image/jpeg" : null}
          pendingImprovementDocuments={pendingImprovementDocuments}
          onRemovePendingDocument={() => setPendingDocument(null)}
          onPickImprovementDocument={(source) => void pickHouseDocument(source, "improvement")}
          onStartAddDocument={(pendingCount = 0) => canStartDocumentCreation(pendingCount)}
          onRemoveImprovementDocument={(index) => setPendingImprovementDocuments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
          onUploadImprovementDocument={() => void uploadPendingImprovementDocument()}
        />
      );
    }

    if (activeTab === "maintenance" && maintenanceGuide) {
      return <GuideLibraryScreen guides={guides} selectedGuide={maintenanceGuide} apiBaseUrl={apiClient.baseUrl} accessToken={accessTokenRef.current} onOpen={guide => openGuide(guide, "maintenance")} onBack={() => setMaintenanceGuide(null)} onExit={() => setMaintenanceGuide(null)} />;
    }

    if (activeTab === "maintenance") {
      return (
        <MaintenanceScreen
          house={selectedHouse}
          currentUserId={bootstrap?.user.id ?? null}
          tasks={tasks}
          history={maintenanceHistory}
          historyDetail={selectedHistoryDetail}
          selectedTask={selectedTask}
          recommendations={maintenanceRecommendations}
          catalogItems={maintenanceCatalog}
          filter={maintenanceFilter}
          historyYearFilter={historyYearFilter}
          view={maintenanceView}
          onFilterChange={setMaintenanceFilter}
          onHistoryYearFilterChange={setHistoryYearFilter}
          onOpenFullHistory={() => openMaintenanceView("history")}
          onOpenAllRecommendations={() => openMaintenanceView("catalog", "main")}
          selectedRecommendation={selectedRecommendation}
          selectedCatalogItem={selectedCatalogItem}
          houseFacts={houseFacts}
          onOpenCatalogItem={(item) => {
            setSelectedCatalogItem(item);
            setSelectedRecommendation(maintenanceRecommendations.find((recommendation) => recommendation.catalogKey === item.catalogKey) ?? null);
            openMaintenanceView("recommendationDetail", "catalog");
          }}
          onSaveEnrichment={(input) => void saveCatalogEnrichment(input)}
          onOpenGuideForRecommendation={openGuideForRecommendation}
          onOpenGuideForCatalogItem={openGuideForCatalogItem}
          onOpenGuideForTask={(task) => {
            const guide = guides.find((candidate) =>
              candidate.id === task.guideTemplateId &&
              candidate.version.id === task.guideVersionId
            ) ?? guides.find((candidate) => candidate.id === task.guideTemplateId);
            if (!guide) {
              setError("Vejledningen er ikke tilgængelig lige nu.");
              return;
            }
            openGuide(guide, "maintenance");
          }}
          onBackToMaintenance={goBackToMaintenance}
          onOpenTaskDetail={(task) => {
            setSelectedTaskId(task.id);
            openMaintenanceView("taskDetail");
          }}
          onOpenHistoryDetail={(entry) => void openHistoryDetail(entry)}
          onReverseHistory={(noteHandling) => void reverseSelectedHistory(noteHandling)}
          isReversingHistory={historyReversalInProgress}
          historyReversalError={historyReversalError}
          onUpdateTask={updateTask}
          onDeleteTask={(task) => deleteTask(task)}
          showForm={showTaskForm}
          showDeadlinePicker={showDeadlinePicker}
          completingTaskId={completingTaskId}
          title={taskTitle}
          description={taskDescription}
          deadline={taskDeadline}
          price={taskPrice}
          recurrenceInterval={taskRecurrenceInterval}
          formError={taskFormError}
          isSaving={loadingAction === "task"}
          onShowForm={startCreatingTask}
          onCancelForm={resetTaskForm}
          onShowDeadlinePicker={() => setShowDeadlinePicker(true)}
          onHideDeadlinePicker={() => setShowDeadlinePicker(false)}
          onTitleChange={(value) => {
            setTaskTitle(value);
            setTaskFormError(null);
          }}
          onDescriptionChange={setTaskDescription}
          onPriceChange={(value) => {
            setTaskPrice(value);
            setTaskFormError(null);
          }}
          onRecurrenceIntervalChange={(value) => {
            setTaskRecurrenceInterval(value);
            setTaskFormError(null);
          }}
          onDeadlineSelect={(value) => {
            setTaskDeadline(value);
            setTaskFormError(null);
            setShowDeadlinePicker(false);
          }}
          onDeadlineClear={() => {
            setTaskDeadline("");
            setTaskFormError(null);
            setShowDeadlinePicker(false);
          }}
          onCompleteTask={confirmCompleteTask}
          onAcceptRecommendation={(recommendation) => void acceptRecommendation(recommendation)}
          swipeHintSeen={maintenanceSwipeHintSeen}
          onDismissSwipeHint={dismissMaintenanceSwipeHint}
          onSave={() => void saveTask()}
          completionNoteTask={completionNoteTask}
          completionNote={completionNote}
          completionDoNotAskAgain={completionDoNotAskAgain}
          completionModalError={completionModalError}
          onCompletionNoteChange={setCompletionNote}
          onCompletionDoNotAskAgainChange={setCompletionDoNotAskAgain}
          onCancelCompletion={() => {
            if (completingTaskId === null) {
              setCompletionNoteTask(null);
              setCompletionNote("");
              setCompletionModalError(null);
            }
          }}
          onSaveCompletion={() => void saveCompletionFromModal()}
          isEnrichmentSaving={loadingAction === "recommendation"}
          onboarding={onboardingProps}
        />
      );
    }

    if (activeTab === "documents") {
      return (
        <DocumentsScreen
          error={error}
          documents={houseDocuments}
          isSaving={loadingAction === "photo" && !isPickingDocument}
          onOpenDocument={openHouseDocument}
          onDeleteDocument={(document) => void deleteHouseDocument(document)}
          onPickSource={(source) => void pickHouseDocument(source)}
          onStartAddDocument={() => { setError(null); return canStartDocumentCreation(); }}
          onSaveDocument={saveHouseDocument}
          onClearPickedFile={() => { setPendingDocument(null); setError(null); }}
          fileName={pendingDocument?.fileName ?? null}
          isPicking={isPickingDocument}
        />
      );
    }

    if (moreView === "profile") {
      return (
        <ProfileScreen
          user={bootstrap?.user ?? null}
          profile={bootstrap?.profile ?? null}
          firstName={profileFirstName}
          lastName={profileLastName}
          isSaving={loadingAction === "profile"}
          onBack={() => setMoreView("menu")}
          onFirstNameChange={(value) => {
            setProfileFirstName(value);
            setError(null);
          }}
          onLastNameChange={(value) => {
            setProfileLastName(value);
            setError(null);
          }}
          onSaveProfile={() => void saveProfile()}
        />
      );
    }

    if (moreView === "subscription" && bootstrap) {
      return <SubscriptionScreen entitlements={bootstrap.entitlements} apiClient={apiClient} onBack={() => setMoreView("menu")} onEntitlementsChanged={entitlements => setBootstrap(current => current ? { ...current, entitlements } : current)} />;
    }

    if (moreView === "guides") {
      return <GuideLibraryScreen guides={guides} selectedGuide={selectedGuide} apiBaseUrl={apiClient.baseUrl} accessToken={accessTokenRef.current} onOpen={(guide) => openGuide(guide, "more")} onBack={closeGuide} onExit={() => { setSelectedGuide(null); setMoreView("menu"); }} />;
    }

    if (moreView === "about") {
      return <AboutMatrivaScreen onBack={() => setMoreView("menu")} />;
    }

    if (moreView === "settings") {
      return (
        <SettingsScreen
          houses={houses}
          defaultHouseId={bootstrap?.profile.defaultHouseId ?? null}
          isSaving={loadingAction === "profile"}
          onBack={() => setMoreView("menu")}
          onChange={(value) => void updateCompletionNotePrompt(value)}
          onDefaultHouseChange={(houseId) => void updateDefaultHouse(houseId)}
          promptForCompletionNote={bootstrap?.profile.promptForCompletionNote ?? true}
          notificationPreferences={notificationPreferences}
          pushPermissionDenied={pushPermissionDenied}
          pushPermissionGranted={pushPermissionGranted}
          onNotificationPreferenceChange={(category, channel, value) => void changeNotificationPreference(category, channel, value)}
          onReminderChange={(days, value) => void changeMaintenanceReminder(days, value)}
          onEnablePush={explainAndEnablePush}
          onOpenSystemSettings={() => void Linking.openSettings()}
        />
      );
    }

    if (moreView === "sharing") {
      return <SharingScreen key={selectedHouse?.id} sharingEnabled={sharingEnabled} house={selectedHouse} apiClient={apiClient} onBack={() => setMoreView("menu")} ownerPendingClaims={ownerPendingClaims} onResolveOwnerClaim={resolveOwnerClaim} pendingHouseInvitations={pendingHouseInvitations} onAcceptInvitation={acceptPendingInvitation} />;
    }

    return (
      <MoreScreen
        profileName={bootstrap?.profile?.displayName?.trim() || null}
        isLoggingOut={loadingAction === "logout"}
        onOpenProfile={() => setMoreView("profile")}
        onOpenSubscription={() => setMoreView("subscription")}
        onOpenGuides={() => { setSelectedGuide(null); setMoreView("guides"); }}
        onOpenAbout={() => setMoreView("about")}
        onOpenSettings={() => setMoreView("settings")}
        onOpenSharing={() => setMoreView("sharing")}
        attentionCount={moreAttentionCount}
        sharingEnabled={sharingEnabled}
        onLogout={() => void logout()}
      />
    );
  }

  if (
    authStatus === "restoring" ||
    (authStatus === "authenticated" && loadingAction === "app" && !bootstrap)
  ) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.loadingState}>
          <ActivityIndicator color={theme.primary} />
          <Text style={styles.bodyText}>Henter Matriva...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (
    authStatus === "anonymous" &&
    unauthenticatedStep === "welcome"
  ) {
    return (
      <View style={styles.welcomeBackground}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <WelcomeScreen
          onCreateProfile={() => openUnauthenticatedMode("create")}
          onLogin={() => openUnauthenticatedMode("login")}
        />
      </View>
    );
  }

  if (authStatus === "anonymous") {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardFrame}
        >
          <ScrollView
            automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
            contentContainerStyle={styles.content}
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            keyboardShouldPersistTaps="handled"
          >
            <LoginScreen
              error={error}
              mode={unauthenticatedStep === "create" ? "create" : "login"}
              email={loginEmail}
              message={loginMessage}
              devMagicLink={devMagicLink}
              isLoading={loadingAction === "auth"}
              onBack={returnToWelcome}
              onEmailChange={(value) => {
                setLoginEmail(value);
                setLoginMessage(null);
                setError(null);
              }}
              onRequestLink={() => void requestLoginLink()}
              onOpenDevLink={(url) => void consumeMagicLinkUrl(url)}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  if (appCompatibilityState === "upgrade_required") {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={styles.content}
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          keyboardShouldPersistTaps="handled"
        >
          <UpgradeRequiredScreen />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!bootstrap) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={styles.content}
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <Card>
              <Text style={styles.errorTitle}>Der opstod et problem</Text>
              <Text style={styles.errorText}>{error}</Text>
            </Card>
          ) : null}
          <BootstrapRetryScreen
            isLoading={loadingAction === "app"}
            onRetry={() => void loadApp()}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (bootstrap.onboarding.state === "profile_required") {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={styles.content}
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <Card>
              <Text style={styles.errorTitle}>Der opstod et problem</Text>
              <Text style={styles.errorText}>{error}</Text>
            </Card>
          ) : null}
          <ProfileOnboardingScreen
            user={bootstrap.user}
            firstName={profileFirstName}
            lastName={profileLastName}
            isSaving={loadingAction === "profile"}
            onFirstNameChange={(value) => {
              setProfileFirstName(value);
              setError(null);
            }}
            onLastNameChange={(value) => {
              setProfileLastName(value);
              setError(null);
            }}
            onSave={() => void saveProfile()}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (bootstrap.onboarding.state === "house_required") {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={styles.content}
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <Card>
              <Text style={styles.errorTitle}>Der opstod et problem</Text>
              <Text style={styles.errorText}>{error}</Text>
            </Card>
          ) : null}
          <HouseOnboarding {...onboardingProps} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const isMoreMenu = activeTab === "more" && moreView === "menu" && !isAddingHouse;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <NavigationGuardContext.Provider value={navigationGuard}>
      <View style={styles.appFrame}>
        {!isMoreMenu ? <View style={styles.globalHeader}>
          <View style={styles.wordmarkRow}>
            <Image accessible={false} source={matrivaSymbol} style={styles.wordmarkSymbol} resizeMode="contain" />
            <Text style={styles.wordmarkName}>Matriva</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Åbn notifikationer${notificationUnreadCount > 0 ? `, ${notificationUnreadCount} ulæste` : ""}`} onPress={() => { setNotificationCenterVisible(true); setNotificationLoading(true); void loadNotificationState(selectedHouseId).finally(() => setNotificationLoading(false)); }} style={styles.notificationBell}>
            <MaterialCommunityIcons name="bell-outline" color={theme.primary} size={25} />
            {notificationUnreadCount > 0 ? <View style={styles.notificationBadge}><Text style={styles.notificationBadgeText}>{notificationUnreadCount > 99 ? "99+" : notificationUnreadCount}</Text></View> : null}
          </Pressable>
        </View> : null}
        {activeTab === "documents" ? null : <NumericKeyboardAccessory />}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardFrame}
        >
          <KeyboardAwareScrollContext.Provider value={mainScrollRef}>
            <ScrollView
              automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
              ref={mainScrollRef}
              contentContainerStyle={[styles.content, styles.keyboardContent]}
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              keyboardShouldPersistTaps="handled"
            >
              {error ? (
                <Card>
                  <InlineMessage title="Der opstod et problem" message={error} tone="error" />
                </Card>
              ) : null}
              {renderActiveScreen()}
            </ScrollView>
          </KeyboardAwareScrollContext.Provider>
        </KeyboardAvoidingView>
        <Modal
          animationType="fade"
          visible={Boolean(documentPreview)}
          onRequestClose={() => setDocumentPreview(null)}
        >
          <SafeAreaView style={styles.documentPreviewSurface}>
            <View style={styles.documentPreviewHeader}>
              <Text numberOfLines={1} style={styles.documentPreviewTitle}>
                {documentPreview?.title ?? "Dokument"}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Luk forhåndsvisning"
                onPress={() => setDocumentPreview(null)}
                style={styles.documentPreviewClose}
              >
                <Text style={styles.documentPreviewCloseText}>Luk</Text>
              </Pressable>
            </View>
            {documentPreview ? (
              documentPreview.mimeType === "application/pdf" ? (
                <WebView
                  accessibilityLabel={`Forhåndsvisning af ${documentPreview.title}`}
                  allowFileAccess
                  allowUniversalAccessFromFileURLs
                  originWhitelist={["*"]}
                  source={{ uri: documentPreview.uri }}
                  style={styles.documentPreviewWebView}
                />
              ) : (
                <Image
                  accessibilityLabel={documentPreview.title}
                  resizeMode="contain"
                  source={{ uri: documentPreview.uri }}
                  style={styles.documentPreviewImage}
                />
              )
            ) : null}
          </SafeAreaView>
        </Modal>
        <NotificationCenterModal
          visible={notificationCenterVisible}
          notifications={notifications}
          loading={notificationLoading}
          onClose={() => setNotificationCenterVisible(false)}
          onDelete={deleteNotification}
          onOpen={(notification) => {
            if (notification.readAt === null) {
              void apiClient.markNotificationRead(notification.id, selectedHouseId).then((updated) => {
                setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item));
                setNotificationUnreadCount((current) => Math.max(0, current - 1));
              }).catch(() => undefined);
            }
            if (notification.deepLink) void consumeMagicLinkUrl(notification.deepLink);
          }}
          onReadAll={() => void apiClient.markAllNotificationsRead(selectedHouseId).then(() => {
            const readAt = new Date().toISOString();
            setNotifications((current) => current.map((item) => item.readAt ? item : { ...item, readAt }));
            setNotificationUnreadCount(0);
            return Notifications.setBadgeCountAsync(0);
          }).catch((caughtError) => setError(userFacingError(caughtError)))}
          swipeHintSeen={notificationSwipeHintSeen}
          onDismissSwipeHint={dismissNotificationSwipeHint}
        />
        <OwnerClaimModal
          claims={ownerPendingClaims.filter((claim) => !deferredOwnerClaimIds.has(claim.id))}
          onResolve={resolveOwnerClaim}
          onDefer={deferOwnerClaim}
        />
        {showHouseSelectionModal ? <LoginHouseSelectionModal houses={houses} onSelect={selectRequiredHouse} /> : null}
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;

            return (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                key={tab.key}
                onPress={() => {
                  if (tab.key === activeTab || navigationGuard.current.busy) return;
                  confirmDiscardChanges(navigationGuard.current.dirty, () => setActiveTab(tab.key));

                }}
                style={[styles.tabItem, isActive && !isMoreMenu ? styles.tabItemActive : null]}
              >
                {tab.key === "house" ? (
                  <Image
                    accessibilityElementsHidden
                    source={matrivaSymbol}
                    style={[styles.tabHouseIcon, !isActive ? styles.tabHouseIconInactive : null]}
                  />
                ) : (
                  <MaterialCommunityIcons
                    accessibilityElementsHidden
                    color={isActive ? theme.accent : theme.muted}
                    name={tab.icon}
                    size={22}
                    style={styles.tabIcon}
                  />
                )}
                <View style={styles.tabLabelRow}><Text style={[styles.tabLabel, isActive ? styles.tabLabelActive : null]}>{tab.label}</Text>{tab.key === "more" && moreAttentionCount > 0 ? <View style={styles.tabBadge}><Text style={styles.tabBadgeText}>{moreAttentionCount > 99 ? "99+" : moreAttentionCount}</Text></View> : null}</View>
              </Pressable>
            );
          })}
        </View>
      </View>
      </NavigationGuardContext.Provider>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
    paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight ?? 0 : 0
  },
  appFrame: {
    flex: 1
  },
  photoLayer: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  welcomeFade: { position: "absolute", bottom: 0, width: "100%", height: "36%", tintColor: theme.hero },
  welcomeLegalBacking: { backgroundColor: "rgba(23,30,42,0.82)" },
  welcomeNight: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(21,29,44,0.62)" },
  wordmarkRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkSymbol: { width: 22, height: 24, tintColor: theme.text },
  wordmarkName: { color: theme.text, fontSize: 22, fontWeight: "600", letterSpacing: -0.9 },
  authIcon: { alignSelf: "flex-start", backgroundColor: theme.primarySoft, borderRadius: 16, padding: 14, marginVertical: 6 },
  backLine: { width: "100%" },
  backAction: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingRight: 12 },
  backLabel: { color: theme.accent, fontSize: 16, fontWeight: "600" },
  housePortrait: { justifyContent: "flex-end", backgroundColor: theme.hero, minHeight: 146, overflow: "hidden" },
  housePortraitWithPhoto: { minHeight: 228 },
  portraitCaption: { paddingHorizontal: 19, paddingVertical: 17, gap: 4 },
  portraitPhotoCaption: { backgroundColor: "rgba(20,27,38,0.77)" },
  portraitLabel: { color: theme.heroMuted, fontSize: 11, letterSpacing: 1.7, fontWeight: "700" },
  portraitTitle: { color: theme.heroText, fontFamily: journalSerif, fontSize: 35, lineHeight: 42, letterSpacing: -1 },
  portraitDetail: { color: theme.heroMuted, fontSize: 15, lineHeight: 21 },
  guideCover: { backgroundColor: theme.hero, padding: 20, gap: 9 },
  dateMargin: { alignItems: "center", minWidth: 38, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: theme.border, paddingRight: 8 },
  dateDay: { color: theme.accent, fontFamily: journalSerif, fontSize: 24, lineHeight: 30 },
  dateMonth: { color: theme.accent, fontSize: 10, letterSpacing: 0.8, fontWeight: "700" },
  journalRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
  folderBlue: { backgroundColor: theme.folderBlue },
  folderTab: { position: "absolute", top: -6, left: -2, width: "42%", height: 7, borderTopLeftRadius: 5, borderTopRightRadius: 8, backgroundColor: theme.folderPaper },
  maintenanceNavigation: { flexDirection: "row", backgroundColor: theme.primarySoft, borderRadius: 12, padding: 3 },
  maintenanceTab: { minHeight: 44, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 9 },
  maintenanceTabSelected: { backgroundColor: theme.surface },
  seasonFilterButton: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  globalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 18
  },
  notificationBell: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
  },
  notificationBadge: {
    alignItems: "center",
    backgroundColor: theme.warning,
    borderRadius: 9,
    minWidth: 18,
    paddingHorizontal: 4,
    position: "absolute",
    right: 1,
    top: 1
  },
  notificationBadgeText: { color: theme.onPrimary, fontSize: 10, fontWeight: "900" },
  notificationCenterHeader: { alignItems: "center", borderBottomColor: theme.border, borderBottomWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 18 },
  notificationSwipeHint: { alignItems: "center", backgroundColor: theme.primaryFaint, borderColor: theme.primarySoft, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  notificationSwipeHintIcon: { color: theme.primary, fontSize: 24, fontWeight: "800" },
  notificationSwipeHintText: { color: theme.text, flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
  notificationSwipeHintClose: { color: theme.muted, fontSize: 20, paddingHorizontal: 4 },
  notificationCard: {
    borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 13, paddingHorizontal: 8, gap: 6, backgroundColor: theme.background
  },
  notificationCardUnread: { backgroundColor: theme.primaryFaint, borderColor: theme.primarySoft },
  notificationTitleRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  unreadDot: { backgroundColor: theme.primary, borderRadius: 5, height: 10, width: 10 },
  notificationPreferenceGroup: { borderBottomColor: theme.border, borderBottomWidth: 1, paddingVertical: 10, rowGap: 6 },
  keyboardFrame: {
    flex: 1
  },
  numericKeyboardAccessory: {
    alignItems: "flex-end",
    backgroundColor: theme.surface,
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  numericKeyboardDoneButton: {
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  numericKeyboardDoneText: {
    color: theme.primary,
    fontSize: 16,
    fontWeight: "700"
  },
  content: {
    maxWidth: 760,
    width: "100%",
    alignSelf: "center",
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    rowGap: 14
  },
  keyboardContent: {
    flexGrow: 1
  },
  stack: {
    rowGap: 16
  },
  welcomeBackground: {
    backgroundColor: theme.primaryFaint,
    flex: 1
  },
  welcomeSafeArea: {
    paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight ?? 0 : 0,
    flex: 1
  },
  welcomeContent: {
    flexGrow: 1, justifyContent: "space-between", paddingBottom: 10, paddingHorizontal: 24, paddingTop: 44, gap: 50
  },
  welcomeContentCompact: {
    paddingTop: 20, paddingHorizontal: 20
  },
  welcomeBrand: {
    alignItems: "center", gap: 7
  },
  welcomeHouseMark: {
    tintColor: theme.text, height: 54, width: 54
  },
  welcomeWordmark: {
    color: theme.text, fontSize: 14, fontWeight: "700", letterSpacing: 4, textAlign: "center"
  },
  welcomeTagline: {
    color: theme.text, fontFamily: journalSerif, fontSize: 40, lineHeight: 49, letterSpacing: -1.5, textAlign: "center"
  },
  welcomeBottom: {
    gap: 8, maxWidth: 450, width: "100%", alignSelf: "center"
  },
  welcomeActions: {
    rowGap: 10
  },
  welcomePrimaryButton: {
    alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: theme.hero, minHeight: 50, padding: 10
  },
  welcomePrimaryButtonPressed: {
    opacity: 0.88
  },
  welcomePrimaryButtonText: {
    color: theme.heroText, fontSize: 17, fontWeight: "600"
  },
  welcomeButtonContent: {
    alignItems: "center",
    columnGap: 22,
    flexDirection: "row",
    justifyContent: "center"
  },
  welcomeSecondaryButton: {
    alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: theme.heroText, minHeight: 50, padding: 10
  },
  welcomeSecondaryButtonPressed: {
    opacity: 0.88
  },
  welcomeSecondaryButtonText: {
    color: theme.hero, fontSize: 17, fontWeight: "600"
  },
  welcomeLegal: {
    color: theme.heroText, fontSize: 12, lineHeight: 17, textAlign: "center"
  },
  welcomeLegalContainer: {
    alignSelf: "center", borderRadius: 9, paddingHorizontal: 10, paddingVertical: 5
  },
  welcomeLegalLink: {
    color: theme.heroText, textDecorationLine: "underline"
  },
  authVersion: {
    color: theme.muted,
    fontSize: 11,
    marginTop: 10,
    textAlign: "center"
  },
  loginTextActionPressed: {
    opacity: 0.65
  },
  emailHeader: {
    rowGap: 12
  },
  sectionHeader: {
    flex: 1,
    rowGap: 5
  },
  eyebrow: {
    color: theme.accent, fontSize: 12, letterSpacing: 1.4, fontWeight: "700", textTransform: "uppercase"
  },
  sectionTitle: {
    color: theme.text, fontSize: 30, lineHeight: 37, letterSpacing: -0.9, fontWeight: "700"
  },
  sectionSubtitle: {
    color: theme.muted, fontSize: 16, lineHeight: 23
  },
  textAction: { minHeight: 44, minWidth: 44, paddingHorizontal: 8, justifyContent: "center" },
  screenTitleRow: {
    flexWrap: "wrap",
    rowGap: 10,
    alignItems: "center",
    columnGap: 16,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  card: {
    paddingVertical: 12, rowGap: 12, borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth
  },
  softCard: {
    backgroundColor: theme.primaryFaint, borderRadius: 12, padding: 16, borderTopWidth: 0
  },
  plainCard: {
    borderTopWidth: 0
  },
  cardHeaderRow: {
    alignItems: "flex-start",
    columnGap: 10,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  cardTitle: {
    color: theme.text, flexShrink: 1, fontSize: 19, lineHeight: 24, fontWeight: "600", letterSpacing: -0.4
  },
  guideHeroImage: {
    width: "100%", height: 145, borderRadius: 8
  },
  guideInlineImage: {
    borderRadius: 10,
    height: 180,
    marginTop: 8,
    width: "100%"
  },
  guideSectionCard: {
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border, paddingVertical: 16, rowGap: 9
  },
  bodyText: {
    color: theme.muted,
    fontSize: 17,
    lineHeight: 25
  },
  compactBodyText: {
    color: theme.muted,
    fontSize: 15,
    lineHeight: 22
  },
  emptyTitle: {
    color: theme.text, fontFamily: journalSerif, fontSize: 25, lineHeight: 32
  },
  label: {
    color: theme.text,
    fontSize: 13,
    fontWeight: "800"
  },
  formSection: {
    rowGap: 8
  },
  input: {
    backgroundColor: theme.primaryFaint, borderRadius: 10, color: theme.text, fontSize: 17, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10
  },
  priceInputRow: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row"
  },
  priceInput: {
    flex: 1
  },
  textArea: {
    minHeight: 92,
    textAlignVertical: "top"
  },
  dateField: {
    alignItems: "center",
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    columnGap: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  dateFieldPressed: {
    backgroundColor: theme.primaryFaint,
    borderColor: theme.primary
  },
  dateFieldTextGroup: {
    flex: 1,
    rowGap: 2
  },
  dateFieldPlaceholder: {
    color: theme.muted,
    fontSize: 15,
    fontWeight: "700"
  },
  dateFieldValue: {
    color: theme.muted,
    fontSize: 15,
    fontWeight: "700"
  },
  dateFieldIcon: {
    color: theme.primary,
    fontSize: 18,
    fontWeight: "900"
  },
  clearDateButton: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingVertical: 4
  },
  clearDateButtonPressed: {
    opacity: 0.62
  },
  clearDateText: {
    color: theme.primary,
    fontSize: 14,
    fontWeight: "800"
  },
  datePickerBackdrop: {
    backgroundColor: "rgba(32, 42, 60, 0.34)",
    flex: 1,
    justifyContent: "flex-end"
  },
  datePickerDismissArea: {
    flex: 1
  },
  nativeDatePickerPanel: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingHorizontal: 18,
    paddingBottom: 28,
    paddingTop: 18,
    rowGap: 16
  },
  reverseModalPanel: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingBottom: 22,
    paddingTop: 20,
    rowGap: 14
  },
  reverseModalHeader: {
    rowGap: 7
  },
  reverseNoteCard: {
    backgroundColor: theme.primaryFaint,
    borderColor: theme.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    rowGap: 10
  },
  reverseNoteText: {
    color: theme.text,
    fontSize: 14,
    lineHeight: 20
  },
  reverseNoteOption: {
    alignItems: "center",
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 12,
    borderWidth: 1,
    columnGap: 12,
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 11
  },
  reverseNoteOptionSelected: {
    backgroundColor: theme.primarySoft,
    borderColor: theme.primary
  },
  reverseNoteOptionPressed: {
    opacity: 0.78
  },
  reverseNoteOptionCopy: {
    flex: 1,
    rowGap: 3
  },
  reverseNoteOptionTitle: {
    color: theme.subtle,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  reverseNoteOptionDetail: {
    color: theme.subtle,
    fontSize: 12,
    lineHeight: 16
  },
  reverseRadio: {
    alignItems: "center",
    borderColor: theme.border,
    borderRadius: 12,
    borderWidth: 1.5,
    height: 24,
    justifyContent: "center",
    width: 24
  },
  reverseRadioSelected: {
    backgroundColor: theme.primary,
    borderColor: theme.primary
  },
  reverseRadioCheck: {
    color: theme.onPrimary,
    fontSize: 14,
    fontWeight: "900"
  },
  datePickerHeader: {
    alignItems: "flex-start",
    columnGap: 12,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  datePickerFooter: {
    columnGap: 10,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: theme.primary,
    borderRadius: 8,
    columnGap: 10,
    flexDirection: "row",
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  primaryButtonPressed: {
    backgroundColor: theme.primaryPressed
  },
  primaryButtonText: {
    flexShrink: 1,
    textAlign: "center",
    color: theme.onPrimary,
    fontSize: 15,
    fontWeight: "800"
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  secondaryButtonPressed: {
    backgroundColor: theme.primaryFaint
  },
  secondaryButtonText: {
    flexShrink: 1,
    textAlign: "center",
    color: theme.primary,
    fontSize: 14,
    fontWeight: "800"
  },
  disabled: {
    opacity: 0.52
  },
  pillRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: theme.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  warningPill: {
    backgroundColor: theme.warningSoft
  },
  pillText: {
    color: theme.primary,
    fontSize: 12,
    fontWeight: "800"
  },
  warningPillText: {
    color: theme.warning
  },
  metaText: {
    color: theme.muted,
    fontSize: 13,
    lineHeight: 18
  },
  taskTitleGroup: {
    flex: 1,
    rowGap: 4
  },
  taskTiming: {
    color: theme.subtle,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18
  },
  taskRow: {
    alignItems: "flex-start",
    backgroundColor: theme.primaryFaint,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    columnGap: 12,
    flexDirection: "row",
    marginBottom: 8,
    minHeight: 66,
    paddingHorizontal: 10,
    paddingVertical: 10
  },
  completeControl: {
    alignItems: "center",
    borderRadius: 12,
    height: 44,
    justifyContent: "center",
    marginTop: 2,
    width: 44
  },
  completeIndicator: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: theme.primary, alignItems: "center", justifyContent: "center" },
  completeControlPressed: {
    backgroundColor: theme.primarySoft
  },
  taskRowBody: {
    flex: 1,
    rowGap: 3
  },
  catalogRow: {
    alignItems: "center",
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    columnGap: 10,
    flexDirection: "row",
    paddingVertical: 12
  },
  swipeHint: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    columnGap: 10,
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  swipeHintText: {
    color: theme.text,
    flex: 1,
    fontSize: 13,
    lineHeight: 18
  },
  swipeHintClose: {
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 6
  },
  swipeHintClosePressed: {
    backgroundColor: theme.surface
  },
  swipeHintCloseText: {
    color: theme.primary,
    fontSize: 13,
    fontWeight: "800"
  },
  filterScroll: {
    marginHorizontal: -2
  },
  filterChipRow: {
    columnGap: 8,
    flexDirection: "row",
    paddingHorizontal: 2,
    paddingVertical: 2
  },
  maintenanceFilterGrid: {
    columnGap: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8
  },
  filterChip: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  filterChipSelected: {
    backgroundColor: theme.primarySoft,
    borderColor: theme.primary
  },
  filterChipText: {
    color: theme.subtle,
    fontSize: 12,
    fontWeight: "800"
  },
  filterChipTextSelected: {
    color: theme.primary
  },
  sectionEyebrow: {
    color: theme.accent, fontSize: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginVertical: 5
  },
  historyRow: {
    backgroundColor: theme.primaryFaint,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    rowGap: 4
  },
  fileRow: {
    alignItems: "center",
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    columnGap: 8,
    flexDirection: "row",
    minHeight: 48,
    paddingVertical: 8
  },
  documentAddButton: { alignItems: "center", backgroundColor: theme.primary, borderRadius: 22, height: 44, justifyContent: "center", width: 44 },
  documentAddButtonText: { color: theme.onPrimary, fontSize: 30, fontWeight: "500", lineHeight: 34 },
  documentSearch: {
    backgroundColor: theme.primaryFaint, borderRadius: 10, color: theme.text, fontSize: 16, minHeight: 46, paddingHorizontal: 14
  },
  documentChips: { columnGap: 8, paddingVertical: 2 },
  documentChip: { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: 22, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10 },
  documentChipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  documentChipText: { color: theme.text, fontSize: 14, fontWeight: "700" },
  documentChipTextActive: { color: theme.onPrimary },
  documentSectionTitle: { color: theme.text, fontSize: 21, fontWeight: "900", marginTop: 8 },
  categoryGrid: { columnGap: 10, flexDirection: "row", flexWrap: "wrap", rowGap: 10 },
  categoryCard: {
    backgroundColor: theme.folderPaper, borderColor: "transparent", borderWidth: 2, borderRadius: 9, minHeight: 78, paddingHorizontal: 12, paddingTop: 18, paddingBottom: 9, width: "48%", marginTop: 6
  },
  categoryCardActive: {
    borderColor: theme.accent
  },
  categoryTitle: { color: theme.text, fontSize: 15, fontWeight: "800" },
  categoryCount: { color: theme.subtle, fontSize: 13, marginTop: 4 },
  documentRow: { alignItems: "center", backgroundColor: theme.surface, borderRadius: 14, columnGap: 12, minHeight: 82, padding: 12 },
  documentListRow: {
    alignItems: "center", borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth, columnGap: 12, flexDirection: "row", minHeight: 66, paddingVertical: 9
  },
  documentListIcon: { alignItems: "center", borderRadius: 11, height: 54, justifyContent: "center", width: 54 },
  pendingDocumentRow: { alignItems: "center", backgroundColor: theme.surface, borderRadius: 14, columnGap: 12, flexDirection: "row", minHeight: 76, paddingHorizontal: 10, paddingVertical: 10 },
  pendingDocumentRemove: { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44, padding: 2 },
  documentPdfIcon: { backgroundColor: theme.errorSoft },
  documentPdfIconText: { color: theme.error, fontSize: 13, fontWeight: "900" },
  documentImageIcon: { backgroundColor: theme.primarySoft },
  documentImageGlyph: { borderColor: theme.primary, borderRadius: 3, borderWidth: 2, height: 25, overflow: "hidden", position: "relative", width: 30 },
  documentImageGlyphSun: { backgroundColor: theme.primary, borderRadius: 4, height: 6, position: "absolute", right: 4, top: 4, width: 6 },
  documentImageGlyphMountainLeft: { borderBottomColor: theme.primary, borderBottomWidth: 10, borderLeftColor: "transparent", borderLeftWidth: 7, borderRightColor: "transparent", borderRightWidth: 7, bottom: 1, left: 2, position: "absolute", width: 0 },
  documentImageGlyphMountainRight: { borderBottomColor: theme.primary, borderBottomWidth: 7, borderLeftColor: "transparent", borderLeftWidth: 5, borderRightColor: "transparent", borderRightWidth: 5, bottom: 1, position: "absolute", right: 1, width: 0 },
  documentMetaRow: { alignItems: "center", columnGap: 8, flexDirection: "row", flexWrap: "wrap" },
  documentTypeChip: { backgroundColor: theme.primarySoft, borderRadius: 8, color: theme.primary, fontSize: 11, fontWeight: "800", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4 },
  documentTypeIcon: { backgroundColor: theme.primarySoft, borderRadius: 10, color: theme.primary, fontSize: 20, fontWeight: "900", padding: 12 },
  pdfIcon: { backgroundColor: theme.errorSoft, color: theme.error, fontSize: 12 },
  documentChevron: { color: theme.subtle, fontSize: 32 },
  missingLabel: { color: theme.warning, fontSize: 10, fontWeight: "900", marginTop: 3 },
  modalSurface: { backgroundColor: theme.background, flex: 1 },
  modalContent: { maxWidth: 760, width: "100%", alignSelf: "center", padding: 20, rowGap: 10 },
  modalTitle: { color: theme.text, flex: 1, fontSize: 25, fontWeight: "900" },
  cancelText: { color: theme.primary, fontSize: 16, fontWeight: "800" },
  sourceRow: { columnGap: 8, flexDirection: "row", marginBottom: 12 },
  sourceCard: { alignItems: "center", backgroundColor: theme.surface, borderColor: theme.border, borderRadius: 14, borderWidth: 1, flex: 1, minHeight: 92, justifyContent: "center", padding: 8 },
  sourceIcon: { color: theme.primary, fontSize: 24, fontWeight: "900" },
  sourceLabel: { color: theme.text, fontSize: 13, fontWeight: "800", marginTop: 7, textAlign: "center" },
  selectedFile: { backgroundColor: theme.primarySoft, borderRadius: 8, color: theme.text, padding: 10 },
  documentPreviewSurface: { backgroundColor: theme.background, flex: 1 },
  documentPreviewHeader: { alignItems: "center", borderBottomColor: theme.border, borderBottomWidth: 1, flexDirection: "row", gap: 12, justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14 },
  documentPreviewTitle: { color: theme.text, flex: 1, fontSize: 17, fontWeight: "800" },
  documentPreviewClose: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 8, paddingVertical: 8 },
  documentPreviewCloseText: { color: theme.primary, fontSize: 16, fontWeight: "800" },
  documentPreviewImage: { flex: 1, width: "100%" },
  documentPreviewWebView: { backgroundColor: theme.surface, flex: 1, width: "100%" },
  documentDetailContent: { padding: 20, rowGap: 14 },
  documentDetailHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingBottom: 4 },
  documentDetailBack: { alignItems: "center", backgroundColor: theme.surface, borderRadius: 20, height: 44, justifyContent: "center", width: 44 },
  documentDetailBackText: { color: theme.text, fontSize: 30, lineHeight: 32 },
  documentDetailHeaderTitle: { color: theme.text, fontSize: 20, fontWeight: "900" },
  documentDetailHeaderSpacer: { width: 40 },
  documentDetailPreview: { alignItems: "center", backgroundColor: theme.primarySoft, borderRadius: 18, minHeight: 190, justifyContent: "center", padding: 20 },
  documentDetailPreviewIcon: { backgroundColor: theme.surface, borderRadius: 16, color: theme.primary, fontSize: 42, fontWeight: "900", paddingHorizontal: 20, paddingVertical: 16 },
  documentDetailPreviewHint: { color: theme.subtle, fontSize: 13, fontWeight: "700", marginTop: 12 },
  documentDetailPreviewName: { color: theme.text, fontSize: 14, fontWeight: "800", marginTop: 4, textAlign: "center" },
  documentDetailTitle: { color: theme.text, fontSize: 24, fontWeight: "900", lineHeight: 29 },
  documentDetailCard: { backgroundColor: theme.surface, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6 },
  documentDetailRow: { borderBottomColor: theme.border, borderBottomWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingVertical: 13 },
  documentDetailLabel: { color: theme.muted, flex: 1, fontSize: 14 },
  documentDetailValue: { color: theme.text, flex: 1.2, fontSize: 14, fontWeight: "800", textAlign: "right" },
  documentNoteToggle: { alignItems: "center", borderBottomColor: theme.border, borderBottomWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingVertical: 13 },
  documentNoteText: { color: theme.text, fontSize: 14, lineHeight: 21, paddingBottom: 14, paddingTop: 10 },
  selectorField: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  selectorBackdrop: { backgroundColor: "rgba(32, 42, 60, 0.24)", flex: 1, justifyContent: "flex-end" },
  selectorPanel: { backgroundColor: theme.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: "82%", padding: 20 },
  selectorGroup: { marginTop: 14, rowGap: 6 },
  selectorGroupTitle: { color: theme.subtle, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  selectorOption: { alignItems: "center", backgroundColor: theme.surface, borderColor: theme.border, borderRadius: 10, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 48, paddingHorizontal: 14 },
  selectorOptionSelected: { backgroundColor: theme.primarySoft, borderColor: theme.primary },
  selectorOptionText: { flexShrink: 1, color: theme.text, fontSize: 15, fontWeight: "700" },
  selectorOptionTextSelected: { color: theme.primaryPressed },
  selectorCheck: { color: theme.primary, fontSize: 18, fontWeight: "900" },
  switchRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  fileIcon: {
    color: theme.primary,
    fontSize: 18,
    fontWeight: "800",
    width: 24
  },
  fileTextGroup: {
    flex: 1,
    rowGap: 2
  },
  fileActions: {
    columnGap: 6,
    flexDirection: "row"
  },
  taskRowTitle: {
    color: theme.text,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20
  },
  warningText: {
    color: theme.warning
  },
  refreshMessageText: {
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18
  },
  refreshWarningText: {
    color: theme.warning
  },
  successText: {
    color: theme.success,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18
  },
  summaryHeader: {
    flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, justifyContent: "space-between"
  },
  summaryTitleGroup: {
    flex: 1,
    rowGap: 4
  },
  summaryTaskPreview: {
    paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border
  },
  summaryTaskList: {
    rowGap: 8
  },
  catalogSearchRow: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row"
  },
  catalogSearchInput: {
    flex: 1,
    minHeight: 44
  },
  summaryTaskPreviewPressed: {
    backgroundColor: theme.primarySoft
  },
  summaryEmpty: {
    backgroundColor: theme.primaryFaint,
    borderRadius: 8,
    padding: 14,
    rowGap: 6
  },
  summaryActions: {
    alignItems: "flex-start"
  },
  addressOption: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 58,
    padding: 14
  },
  addressOptionSelected: {
    borderColor: theme.primary,
    borderWidth: 2
  },
  addressOptionPressed: {
    backgroundColor: theme.primarySoft
  },
  buttonRow: {
    columnGap: 10,
    rowGap: 10,
    flexWrap: "wrap",
    flexDirection: "row",
    justifyContent: "flex-end"
  },
  compactFormActions: {
    alignItems: "center",
    columnGap: 8,
    minHeight: 44
  },
  compactFormButton: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  compactFormButtonText: {
    fontSize: 13
  },
  houseHeroTop: {
    alignItems: "center",
    columnGap: 14,
    flexDirection: "row"
  },
  houseGlyph: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  houseGlyphImage: {
    height: 32,
    width: 32
  },
  houseGlyphText: {
    color: theme.primary,
    fontSize: 19,
    fontWeight: "900"
  },
  houseHeroText: {
    flex: 1,
    rowGap: 3
  },
  houseLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  infoList: {
    borderTopColor: theme.border,
    borderTopWidth: 1,
    rowGap: 0
  },
  infoRow: {
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    paddingVertical: 12,
    rowGap: 3
  },
  infoLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  infoValue: {
    color: theme.text,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 21
  },
  infoValueRow: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  enrichmentEditor: {
    backgroundColor: theme.primaryFaint,
    borderRadius: 8,
    marginBottom: 8,
    padding: 10,
    rowGap: 10
  },
  enrichmentInputRow: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row"
  },
  enrichmentInput: {
    flex: 1,
    minHeight: 42
  },
  publicDataTitle: {
    color: theme.text,
    fontSize: 19,
    fontWeight: "900",
    lineHeight: 25
  },
  profileFactGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  profileFactCard: {
    backgroundColor: theme.primaryFaint,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 104,
    padding: 12,
    rowGap: 5,
    width: "48%"
  },
  profileFactIcon: {
    color: theme.primary,
    fontSize: 17,
    fontWeight: "900"
  },
  profileFactLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 16
  },
  profileFactValue: {
    color: theme.text,
    fontSize: 17,
    fontWeight: "900",
    lineHeight: 22
  },
  profileSection: {
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingTop: 6,
    rowGap: 8
  },
  settingsRow: {
    alignItems: "center",
    columnGap: 12,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  settingsTextGroup: {
    flex: 1,
    rowGap: 4
  },
  profileSectionHeader: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 4
  },
  profileSectionHeaderPressed: {
    backgroundColor: theme.primaryFaint
  },
  profileSectionIcon: {
    color: theme.primary,
    fontSize: 20,
    fontWeight: "900"
  },
  profileSectionBody: {
    rowGap: 10
  },
  profileNestedBlock: {
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingTop: 10,
    rowGap: 8
  },
  detailGroup: {
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingTop: 12,
    rowGap: 10
  },
  detailTitle: {
    fontFamily: journalSerif, color: theme.text, fontSize: 32, lineHeight: 40, letterSpacing: -0.8
  },
  publicBuildingRow: {
    backgroundColor: theme.primaryFaint,
    borderRadius: 8,
    padding: 12,
    rowGap: 4
  },
  houseDashboardHeader: {
    rowGap: 12
  },
  houseMenu: {
    alignItems: "flex-end",
    rowGap: 8
  },
  houseMenuInline: {
    columnGap: 6,
    flexDirection: "row"
  },
  iconAction: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  iconActionText: {
    color: theme.primary,
    fontSize: 19,
    fontWeight: "900"
  },
  housePhoto: {
    aspectRatio: 16 / 9,
    borderRadius: 8,
    width: "100%"
  },
  houseIdentity: {
    rowGap: 4
  },
  houseAddress: {
    color: theme.text,
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 30
  },
  houseMeta: {
    color: theme.muted,
    fontSize: 15,
    lineHeight: 21
  },
  houseStatusMeta: {
    color: theme.subtle,
    fontSize: 13,
    lineHeight: 18
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  overviewFactCard: {
    borderTopColor: theme.border, borderTopWidth: 1, paddingVertical: 12, rowGap: 5, flexBasis: 85, flexGrow: 1, flexShrink: 1
  },
  overviewFactIcon: {
    color: theme.primary,
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 22
  },
  overviewFactLabel: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    lineHeight: 15,
    textTransform: "uppercase"
  },
  overviewFactValue: {
    color: theme.text, fontSize: 24, lineHeight: 31, fontFamily: journalSerif,
  },
  linkRow: {
    alignItems: "center", borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 13, minHeight: 48, flexDirection: "row", justifyContent: "space-between", gap: 8
  },
  linkRowPressed: {
    backgroundColor: theme.primaryFaint,
    borderColor: theme.primary
  },
  linkRowText: {
    color: theme.text,
    fontSize: 15,
    fontWeight: "800"
  },
  linkRowIcon: {
    color: theme.primary,
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 26
  },
  sectionBlock: {
    rowGap: 10
  },
  inlineSectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  inlineSectionTitle: {
    color: theme.text,
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 24
  },
  textLinkButton: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  textLink: {
    color: theme.accent, fontSize: 15, fontWeight: "600"
  },
  improvementCard: {
    paddingHorizontal: 2
  },
  documentArchiveRow: {
    alignItems: "center",
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    columnGap: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 74,
    padding: 14
  },
  choiceWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  choiceChip: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  choiceChipSelected: {
    backgroundColor: theme.primarySoft,
    borderColor: theme.primary
  },
  choiceChipPressed: {
    opacity: 0.72
  },
  choiceChipText: {
    color: theme.subtle,
    fontSize: 13,
    fontWeight: "700"
  },
  choiceChipTextSelected: {
    color: theme.primary,
    fontWeight: "800"
  },
  taskDetailCard: {
    rowGap: 14, paddingVertical: 8
  },
  taskDetailHeader: {
    alignItems: "flex-start",
    columnGap: 10,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  taskDetailTitle: {
    flex: 1
  },
  compactActionRow: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end"
  },
  inlineActions: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row",
    flexWrap: "wrap"
  },
  ownerClaimBackdrop: {
    alignItems: "center",
    backgroundColor: "rgba(22, 30, 43, 0.42)",
    flex: 1,
    justifyContent: "center",
    padding: 24
  },
  ownerClaimModal: {
    backgroundColor: theme.surface,
    borderRadius: 24,
    maxWidth: 420,
    padding: 24,
    rowGap: 14,
    shadowColor: theme.text,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "100%"
  },
  ownerClaimTitle: {
    color: theme.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30
  },
  ownerClaimAddress: {
    backgroundColor: theme.primarySoft,
    borderRadius: 14,
    padding: 14,
    rowGap: 4
  },
  ownerClaimAddressText: {
    color: theme.primary,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 23
  },
  ownerClaimActions: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "flex-end"
  },
  invitationRow: {
    alignItems: "center",
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
    paddingVertical: 12
  },
  invitationText: {
    flex: 1,
    rowGap: 3
  },
  invitationCard: {
    alignItems: "center",
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
    paddingVertical: 12
  },
  compactActionButton: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  compactDangerButton: {
    backgroundColor: theme.errorSoft
  },
  compactDangerButtonPressed: {
    backgroundColor: theme.errorBorder
  },
  compactActionText: {
    color: theme.primary,
    fontSize: 13,
    fontWeight: "800"
  },
  compactDangerText: {
    color: theme.error
  },
  formHeader: {
    rowGap: 4
  },
  taskList: {
    backgroundColor: theme.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 10,
    shadowColor: theme.text,
    shadowOffset: { height: 3, width: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 10
  },
  errorTitle: {
    color: theme.error,
    fontSize: 16,
    fontWeight: "800"
  },
  errorText: {
    color: theme.error,
    fontSize: 14,
    lineHeight: 20
  },
  loadingState: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 360,
    rowGap: 12
  },
  menuRow: {
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    paddingVertical: 13,
    rowGap: 3
  },
  menuRowLast: {
    borderBottomWidth: 0
  },
  menuText: {
    color: theme.text,
    fontSize: 16,
    fontWeight: "800"
  },
  menuMeta: {
    color: theme.muted,
    fontSize: 13
  },
  moreTitle: { color: theme.text, fontSize: 32, fontWeight: "700", lineHeight: 39, letterSpacing: -1, marginBottom: 12 },
  moreGroupGap: { marginTop: 16 },
  moreRow: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border
  },
  moreRowCopy: { flex: 1, gap: 3 },
  moreLabel: { color: theme.text, fontSize: 16, fontWeight: "600", lineHeight: 21, letterSpacing: -0.3 },
  moreDetail: { color: theme.muted, fontSize: 13, lineHeight: 18 },
  moreLogout: { alignItems: "center", justifyContent: "center", minHeight: 48, paddingVertical: 12 },
  moreLogoutLabel: { color: theme.accent, fontSize: 15, fontWeight: "600" },
  attentionBadge: {
    alignItems: "center",
    backgroundColor: theme.error,
    borderRadius: 10,
    minHeight: 20,
    minWidth: 20,
    paddingHorizontal: 6,
    justifyContent: "center"
  },
  attentionBadgeText: {
    color: theme.onPrimary,
    fontSize: 11,
    fontWeight: "900"
  },
  tabBar: {
    backgroundColor: theme.surface,
    borderTopColor: theme.border,
    borderTopWidth: 1,
    flexDirection: "row",
    paddingBottom: 12,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  tabItem: {
    alignItems: "center",
    borderRadius: 8,
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 2,
    paddingVertical: 7,
    rowGap: 5
  },
  tabItemActive: {
    borderTopColor: theme.accent, borderTopWidth: 2
  },
  tabIcon: {
    textAlign: "center"
  },
  tabHouseIcon: {
    tintColor: theme.accent, height: 22, resizeMode: "contain", width: 22
  },
  tabHouseIconInactive: {
    tintColor: theme.muted
  },
  tabLabel: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 14,
    textAlign: "center"
  },
  tabLabelActive: {
    color: theme.accent, fontWeight: "700"
  },
  tabLabelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  tabBadge: {
    alignItems: "center",
    backgroundColor: theme.error,
    borderRadius: 8,
    minHeight: 16,
    minWidth: 16,
    paddingHorizontal: 4,
    justifyContent: "center"
  },
  tabBadgeText: {
    color: theme.onPrimary,
    fontSize: 9,
    fontWeight: "900"
  },
  houseSelector: {
    alignItems: "center",
    backgroundColor: theme.primarySoft,
    borderColor: theme.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  houseSelectorCompact: {
    alignSelf: "flex-start",
    borderRadius: 10,
    maxWidth: 112,
    marginTop: 6,
    minHeight: 30,
    paddingHorizontal: 9,
    paddingVertical: 5
  },
  houseSelectorText: {
    flex: 1,
    rowGap: 2
  },
  houseSelectorLabel: {
    color: theme.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8
  },
  houseSelectorValue: {
    color: theme.text,
    fontSize: 15,
    fontWeight: "800"
  },
  houseSelectorCompactValue: {
    color: theme.primary,
    fontSize: 11,
    fontWeight: "800"
  },
  houseSelectorChevronCompact: {
    fontSize: 17,
    paddingLeft: 6
  },
  houseSelectorChevron: {
    color: theme.primary,
    fontSize: 23,
    fontWeight: "800",
    paddingLeft: 10
  },
  houseSelectorBackdrop: {
    alignItems: "center",
    backgroundColor: "rgba(22, 30, 43, 0.42)",
    flex: 1,
    justifyContent: "center",
    padding: 24
  },
  houseSelectorModal: {
    backgroundColor: theme.surface,
    borderRadius: 22,
    maxWidth: 430,
    maxHeight: "90%",
    padding: 18,
    width: "100%"
  },
  houseSelectorModalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 10
  },
  houseSelectorClose: {
    color: theme.primary,
    fontSize: 14,
    fontWeight: "800"
  },
  houseOption: {
    alignItems: "center",
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14
  },
  houseOptionSelected: {
    backgroundColor: theme.primarySoft,
    borderRadius: 10,
    paddingHorizontal: 10
  },
  houseOptionAdd: {
    borderBottomWidth: 0,
    marginTop: 4
  },
  houseOptionAddText: {
    color: theme.primary,
    fontSize: 15,
    fontWeight: "800"
  },
  houseOptionAddress: {
    color: theme.text,
    fontSize: 16,
    fontWeight: "800"
  },
  houseOptionCheck: {
    color: theme.primary,
    fontSize: 20,
    fontWeight: "900",
    paddingLeft: 10
  },
  houseDefaultChoice: {
    alignItems: "center",
    columnGap: 12,
    flexDirection: "row"
  },
  defaultHouseCheckbox: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  defaultHouseCheckboxVisual: { alignItems: "center", borderColor: theme.primary, borderRadius: 5, borderWidth: 1.5, height: 22, justifyContent: "center", width: 22 },
  defaultHouseCheckboxChecked: {
    backgroundColor: theme.primary,
    borderColor: theme.primary
  },
  defaultHouseCheckboxMark: {
    color: theme.onPrimary,
    fontSize: 15,
    fontWeight: "900",
    lineHeight: 18
  },
  dashboardHeaderRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  dashboardHeaderSection: {
    flex: 1,
    minWidth: 0
  }
}));
