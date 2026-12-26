import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  addDoc as fsAddDoc,
  setDoc as fsSetDoc,
  updateDoc as fsUpdateDoc,
  deleteDoc as fsDeleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { has as cacheHas, invalidate as invalidateCache, swr } from "./swr-cache.js";

// การเขียนข้อมูลทุกครั้งในหน้านี้ล้างแคชของรายการที่เปิดซ้ำ (swr-cache.js) ก่อน — เปิดเมนูหลังบันทึกจึงไม่เห็นของเดิมวูบหนึ่ง
const addDoc = (...args) => (invalidateCache(), fsAddDoc(...args));
const setDoc = (...args) => (invalidateCache(), fsSetDoc(...args));
const updateDoc = (...args) => (invalidateCache(), fsUpdateDoc(...args));
const deleteDoc = (...args) => (invalidateCache(), fsDeleteDoc(...args));
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  deleteUser
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-storage.js";
import { db, auth, storage } from "./firebase-init.js";
import {
  applyDataLabels,
  SCORE_CATEGORIES,
  computeAvgScore,
  isPlayerFullyEvaluated,
  teamLogoFallbackHtml,
  teamLogoImg,
  isTrainingPlanLate,
  TRAINING_PLAN_LATE_WARNING_THRESHOLD,
  submissionDeadlineFor,
  isCoachSubmissionOnTime,
  isReportLate,
  statCard,
  matchResultBadge,
  injurySeverityBadge,
  injuryStatusBadge,
  loadAdminNotifications,
  loadStaffNotifications,
  renderAdminNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getCoachPlayerIds,
  ageGroupSortKey,
  ageGroupNumber,
  calcAge,
  COACH_POSITIONS,
  coachPositionLabel,
  coachPositionAllowsMultipleAgeGroups,
  sendExecutiveNote,
  escapeHtml,
  monthDateRange,
  teamDateRangeQuery,
  safeHttpUrl,
  todayBangkok,
  thisMonthBangkok,
  monthsAgoBangkok,
  trainingPlanHasAttachment,
  TEAM_TRAINING_WEEKDAYS,
  isRecordOfCoach
} from "./ui-utils.js";
import { openAdminMeetings, renderCoachMeetingCard, renderCoachMeetingTasks, renderCoachNextMeeting, renderCoachMeetingHistory, loadCoachMeetingNotifications, loadCoachMeetingOverview, coachMeetingTodoItems } from "./coach-meetings-ui.js";
import { buildTodoItems, todoListHtml } from "./home-todo.js";
import { coachHeroHtml, coachMonth, coachMonthHtml, coachShortcutsHtml, coachStepsHtml, todaySteps } from "./coach-home.js";
import { openAdminFitnessRounds } from "./fitness-rounds-ui.js";
import { openAdminAthleteWindows } from "./athlete-windows-ui.js";
import { openAdminAnnouncements } from "./admin-announcements-ui.js";
import { openFitnessEntry } from "./fitness-entry-ui.js";
import { parseParentHeights } from "./fitness-calc.js";
import { applyTeamTheme } from "./team-theme.js";
import { mascPeriodName } from "./masc-period.js";
import { normalizeEmail, registrationProblem, buildPendingProfile, requestSentLabel, sentTime, isEmailInUse, isWrongCredential, WRONG_PASSWORD_FOR_EXISTING_EMAIL } from "./registration.js";
import { initMatchDay, openMatchDay } from "./match-day-ui.js";
import { buildAttendanceGrid, gridHtml, legendHtml } from "./attendance-grid.js";
import { initMatchData, showMatchForm, showMatchHistory } from "./match-data-ui.js";
import { addMonthsToMonth, thaiMonthLabel } from "./coach-meetings.js";
import { agesOfReport, filterPlans, filterReportsByMonths, groupByMonth, groupReports, monthOptionsOf, monthsBack, planAgeGroupsOf, planDataHtml, reportHistoryHtml } from "./plan-report-data.js";
import { mainPartChoices, PLAN_PHASE_OPTIONS, PLAN_PHYSICAL_OPTIONS } from "./training-plan-topics.js";
import { LIBRARY_OPEN_TO_COACHES, matchMainPart, planPrefill, planRoundHtml } from "./training-library.js";
import { getPlanRoundHint, showTrainingLibrary } from "./training-library-ui.js";
import { describeUse, duplicateFields, otherUses, sha256Hex } from "./plan-files.js";
import { initPlanHashBackfill } from "./plan-hash-backfill-ui.js";
import { COACH_MENU, childMatchesScreen, menuItem, menuKeyForScreen } from "./coach-menu.js";
import { staffMenuFor } from "./staff-menu.js";
import { ADMIN_TEAM_MENU } from "./admin-menu.js";
import { EXEC_TEAM_MENU } from "./exec-menu.js";
import { ALL_SCHOOL_TOOLS, centralTabsHtml, toolGroupsFor } from "./admin-tools.js";
import { initStaffHome } from "./staff-home-ui.js";
import { initAdminHome, showAdminHome } from "./admin-home-ui.js";
import { execNotesHtml } from "./exec-home.js";
import { COACH_CERTIFICATES, coachCardHtml, coachMiniAvatarHtml, parseCoachPersonal, splitCertificates } from "./coach-card.js";
import { initCoachPersonal, showCoachPersonal } from "./coach-personal-ui.js";
import { ageGroupRows, coachDetailHtml } from "./coach-profile.js";
import { AGE_FILTER_SCREENS, ageBrowseHtml, ageGroupsForFilter, matchesAgeFilter, validFilter } from "./age-filter.js";
import { initPhysical, showAthleteResults, showInstruction, showTestingForm } from "./physical-ui.js";
import { initProfile, showProfile } from "./coach-profile-ui.js";
import { initPlayerDetailProgress, showPlayerProgress } from "./player-detail-ui.js";
import { PLAYER_FEET, PLAYER_POSITIONS, contactExtraRows, healthAlertHtml, parsePlayerExtras, positionExtraRows, positionText } from "./player-profile-fields.js";
import { clearEmbedded, showEmbedded } from "./embed-frame.js";
import { athleteResultsNotification, fitnessRoundNotification, unreadNotesNotification } from "./coach-notifications.js";
import { initResults, showResults } from "./injury-results-ui.js";
import { initTeamEvents, showTeamEvents } from "./team-events-ui.js";
import { photoFullSrc, photoPathsOf, photoSrc } from "./photo-src.js";
import { uploadPhotoWithThumb } from "./photo-upload.js";
import { initPerfPanel } from "./perf-panel.js";
import { bangkokStamp, deadlineLabel, eventReminder, monthLabel as eventMonthLabel } from "./team-events.js";
import { ageGroupsOf, birthYearLabel, birthdayLabel, filterAndSortPlayers, playerDisplayName } from "./player-gallery.js";
import { STAFF_PERMISSIONS, canAccessAdminFeature, normalizePermissions, permissionsSummary, staffCan, staffLandingFeature } from "./staff-perms.js";
import { isEvaluationComplete } from "./masc-data.js";
import { applyAttendanceChange, firestoreFieldsForChange, createSaveQueue, rosterLockState } from "./attendance-save.js";
import {
  INJURY_SEVERITIES,
  INJURY_STATUS_HEALED,
  activeInjuryByPlayer,
  buildQuickInjuryReport,
  describeInjury,
  planInjuryAutoFill
} from "./injury-attendance.js";
import {
  BODY_REGIONS,
  CONTEXTS,
  MECHANISMS,
  SIDES,
  contextFor,
  detectRecurrence,
  diffDays,
  formStatusFor,
  injuryDetailLabels,
  storedStatusFor
} from "./injury-form.js";
import { buildRouteHash, parseRouteHash, isValidRouteDate } from "./screen-route.js";
import { icon } from "./icons.js";

const STATUS_OPTIONS = ["A", "I", "R", "P"];
const SCORE_OPTIONS = [1, 2, 3, 4];
const TEAMS = ["KHAMPHEE FOOTBALL", "THAWEE SC", "THAMMASATHIT"];

for (let i = 0; i < SCORE_CATEGORIES.length; i++) {
  const th = document.getElementById(`score-header-${i}`);
  if (th) {
    th.textContent = SCORE_CATEGORIES[i].short;
    th.title = SCORE_CATEGORIES[i].label;
  }
}

const loginSection = document.getElementById("login-section");
const brandHero = document.getElementById("brand-hero");
const coachBar = document.getElementById("coach-bar");
const addPlayerSection = document.getElementById("add-player-section");
const checkinSection = document.getElementById("checkin-section");
const reportSection = document.getElementById("report-section");
const injuryReportSection = document.getElementById("injury-report-section");
const injuryReportForm = document.getElementById("injury-report-form");
const injuryReportStatus = document.getElementById("injury-report-status");
const injuryReportSubmitBtn = document.getElementById("injury-report-submit-btn");
const cancelEditInjuryBtn = document.getElementById("cancel-edit-injury-btn");
const injuryAgeGroupSelect = document.getElementById("injury-age-group");
const injuryPlayerSearchInput = document.getElementById("injury-player-search");
const injuryPlayerDropdown = document.getElementById("injury-player-dropdown");
const trainingPlanSection = document.getElementById("training-plan-section");
const trainingPlanForm = document.getElementById("training-plan-form");
const trainingPlanStatus = document.getElementById("training-plan-status");
const trainingPlanSubmitBtn = document.getElementById("training-plan-submit-btn");
const cancelEditTrainingPlanBtn = document.getElementById("cancel-edit-training-plan-btn");
const trainingPlanMenuSection = document.getElementById("training-plan-menu-section");
const trainingLibrarySection = document.getElementById("training-library-section");
const trainingPlanRoundBox = document.getElementById("training-plan-round");
const planDataSection = document.getElementById("plan-data-section");
const planDataMonthSelect = document.getElementById("plan-data-month-select");
const planDataAgeSelect = document.getElementById("plan-data-age-select");
const planDataStatus = document.getElementById("plan-data-status");
const planDataBody = document.getElementById("plan-data-body");
const reportDataSection = document.getElementById("report-data-section");
const reportDataMonthSelect = document.getElementById("report-data-month-select");
const reportDataSortSelect = document.getElementById("report-data-sort-select");
const reportDataSortWrap = document.getElementById("report-data-sort-wrap");
const reportDataStatus = document.getElementById("report-data-status");
const reportDataBody = document.getElementById("report-data-body");
const trainingPlanDateInput = document.getElementById("training-plan-date");
const trainingPlanPlayerGroupSegmentedWrap = document.getElementById("training-plan-player-group-segmented");
const trainingPlanAgeGroupToggleWrap = document.getElementById("training-plan-age-group-toggle");
const trainingPlanTypeSegmentedWrap = document.getElementById("training-plan-type-segmented");
const trainingPlanPhaseSegmentedWrap = document.getElementById("training-plan-phase-segmented");
const trainingPlanCompetitionTopicWrap = document.getElementById("training-plan-competition-topic-wrap");
const trainingPlanCompetitionTopicInput = document.getElementById("training-plan-competition-topic");
const trainingPlanMainPartSelect = document.getElementById("training-plan-main-part");
const trainingPlanMainPartHint = document.getElementById("training-plan-main-part-hint");
const trainingPlanPhysicalToggleWrap = document.getElementById("training-plan-physical-toggle");
const trainingPlanNotesInput = document.getElementById("training-plan-notes");
const trainingPlanFileInput = document.getElementById("training-plan-file-input");
const trainingPlanFileStatus = document.getElementById("training-plan-file-status");
const trainingPlanLateWarning = document.getElementById("training-plan-late-warning");
const trainingPlanLateCountEl = document.getElementById("training-plan-late-count");
const dailySection = document.getElementById("daily-section");
const meetingTasksSection = document.getElementById("meeting-tasks-section");
const meetingTasksBody = document.getElementById("meeting-tasks-body");
const meetingMenuSection = document.getElementById("meeting-menu-section");
const meetingNextSection = document.getElementById("meeting-next-section");
const meetingNextBody = document.getElementById("meeting-next-body");
const meetingHistorySection = document.getElementById("meeting-history-section");
const meetingHistoryBody = document.getElementById("meeting-history-body");
const meetingHistoryMonth = document.getElementById("meeting-history-month");
const matchDataSection = document.getElementById("match-data-section");
const matchFormSection = document.getElementById("match-form-section");
const matchHistorySection = document.getElementById("match-history-section");
const matchSheetSection = document.getElementById("match-sheet-section");
const attendanceGridSection = document.getElementById("attendance-grid-section");
const attendanceGridCoachLabel = document.getElementById("attendance-grid-coach-label");
const attendanceGridPrevBtn = document.getElementById("attendance-grid-prev-btn");
const attendanceGridNextBtn = document.getElementById("attendance-grid-next-btn");
const attendanceGridMonthLabel = document.getElementById("attendance-grid-month-label");
const attendanceGridAgeSelect = document.getElementById("attendance-grid-age-select");
const attendanceGridStatus = document.getElementById("attendance-grid-status");
const attendanceGridLegend = document.getElementById("attendance-grid-legend");
const attendanceGridWrap = document.getElementById("attendance-grid-wrap");
const dayTypeSegmented = document.getElementById("day-type-segmented");
const matchDayPanel = document.getElementById("match-day-panel");
const scoreLegend = document.getElementById("score-legend");
const instructionSection = document.getElementById("instruction-section");
const playerGallerySection = document.getElementById("player-gallery-section");
const playerGalleryCount = document.getElementById("player-gallery-count");
const playerGalleryAddBtn = document.getElementById("player-gallery-add-btn");
const playerGalleryChips = document.getElementById("player-gallery-chips");
const playerGallerySearch = document.getElementById("player-gallery-search");
const playerGallerySort = document.getElementById("player-gallery-sort");
const playerGalleryStatus = document.getElementById("player-gallery-status");
const playerGalleryGrid = document.getElementById("player-gallery-grid");
const playerDetailSection = document.getElementById("player-detail-section");
const playerDetailBackBtn = document.getElementById("player-detail-back-btn");
const playerDetailBody = document.getElementById("player-detail-body");
const playerFormBackBtn = document.getElementById("player-form-back-btn");
const coachTabbar = document.getElementById("coach-tabbar");
const coachTabbarInner = document.getElementById("coach-tabbar-inner");
const evaluationMenuSection = document.getElementById("evaluation-menu-section");
const physicalTestMenuSection = document.getElementById("physical-test-menu-section");
const physicalInstructionSection = document.getElementById("physical-instruction-section");
const physicalFormSection = document.getElementById("physical-form-section");
const athleteResultsSection = document.getElementById("athlete-results-section");
const profileSection = document.getElementById("profile-section");
const staffHomeSection = document.getElementById("staff-home-section");
const staffAttendanceMenuSection = document.getElementById("staff-attendance-menu-section");
const staffToolsSection = document.getElementById("staff-tools-section");
const staffDevelopmentSection = document.getElementById("staff-development-section");
const staffDevelopmentFrame = document.getElementById("staff-development-frame");
const staffDashboardSection = document.getElementById("staff-dashboard-section");
const staffDashboardFrame = document.getElementById("staff-dashboard-frame");
const staffToolsBody = document.getElementById("staff-tools-body");
const staffHomeBody = document.getElementById("staff-home-body");
const staffHomeSubtitle = document.getElementById("staff-home-subtitle");
const staffCoachesSection = document.getElementById("staff-coaches-section");
const staffCoachesGrid = document.getElementById("staff-coaches-grid");
const staffCoachesAge = document.getElementById("staff-coaches-age");
const playerGalleryAge = document.getElementById("player-gallery-age");
const matchHistoryAge = document.getElementById("match-history-age");
const attendanceGridAge = document.getElementById("attendance-grid-age-browse");
const athleteResultsAge = document.getElementById("athlete-results-age-browse");
const planDataAge = document.getElementById("plan-data-age-browse");
const reportDataAge = document.getElementById("report-data-age-browse");
const injuryResultsAge = document.getElementById("injury-results-age-browse");
const staffCoachDetail = document.getElementById("staff-coach-detail");
const staffCoachDetailName = document.getElementById("staff-coach-detail-name");
const staffCoachDetailInfo = document.getElementById("staff-coach-detail-info");
const staffCoachDetailBody = document.getElementById("staff-coach-detail-body");
const staffCoachesSubtitle = document.getElementById("staff-coaches-subtitle");
const staffFilterNav = document.getElementById("staff-filter");
const staffFilterInner = document.getElementById("staff-filter-inner");
const footelligenceTestSection = document.getElementById("footelligence-test-section");
const footelligenceTestFrame = document.getElementById("footelligence-test-frame");
const athleteResultsFrame = document.getElementById("athlete-results-frame");
const injuryMenuSection = document.getElementById("injury-menu-section");
const injuryResultsSection = document.getElementById("injury-results-section");
const teamEventsSection = document.getElementById("team-events-section");
const homeTodo = document.getElementById("home-todo");
const homeShortcuts = document.getElementById("home-shortcuts");
const dailyMeetingCard = document.getElementById("daily-meeting-card");
const reportDateInput = document.getElementById("report-date");
const reportLoadBtn = document.getElementById("report-load-btn");
const reportLoadStatus = document.getElementById("report-load-status");
const reportSummary = document.getElementById("report-summary");
const reportSummaryText = document.getElementById("report-summary-text");
const reportSummaryDetails = document.getElementById("report-summary-details");
const reportSummaryPhotos = document.getElementById("report-summary-photos");
const reportEditBtn = document.getElementById("report-edit-btn");
const reportForm = document.getElementById("report-form");
const reportPeriodSection = document.getElementById("report-period-section");
const reportPeriodSegmentedWrap = document.getElementById("report-period-segmented");
const reportPeriodDetailWrap = document.getElementById("report-period-detail-wrap");
const reportAttendSegmentedWrap = document.getElementById("report-attend-segmented");
const reportNotesInput = document.getElementById("report-notes");
const reportPhotoWrap = document.getElementById("report-photo-wrap");
const reportPhotoInput = document.getElementById("report-photo-input");
const reportPhotoPreview = document.getElementById("report-photo-preview");
const reportSubmitBtn = document.getElementById("report-submit-btn");
const reportStatus = document.getElementById("report-status");
const backButtons = document.querySelectorAll("[data-back]");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const forgotPasswordLink = document.getElementById("forgot-password-link");
const forgotPasswordStatus = document.getElementById("forgot-password-status");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const registerForm = document.getElementById("register-form");
const registerError = document.getElementById("register-error");
const registerAgeGroupWrap = document.getElementById("register-age-group-wrap");
const registerCoachPositionSelect = document.getElementById("register-coach-position");
const registerAgeGroupCheckboxes = document.querySelectorAll(".register-age-group-checkbox");
const registerAgeGroupHint = document.getElementById("register-age-group-hint");
const pendingSection = document.getElementById("pending-section");
const pendingWaiting = document.getElementById("pending-waiting");
const reapplyForm = document.getElementById("reapply-form");
const reapplyError = document.getElementById("reapply-error");
const reapplyCoachWrap = document.getElementById("reapply-coach-wrap");
const reapplyCoachPositionSelect = document.getElementById("reapply-coach-position");
const reapplyAgeGroupHint = document.getElementById("reapply-age-group-hint");
const pendingLogoutBtn = document.getElementById("pending-logout-btn");
const coachPlanDetailOverlay = document.getElementById("coach-plan-detail-overlay");
const coachPlanDetailTitleEl = document.getElementById("coach-plan-detail-title");
const coachPlanDetailBody = document.getElementById("coach-plan-detail-body");
const coachPlanDetailCloseBtn = document.getElementById("coach-plan-detail-close-btn");
const coachNameEl = document.getElementById("coach-name");
const coachEmailEl = document.getElementById("coach-email");
const coachTeamEl = document.getElementById("coach-team");
const coachStatusBadgeEl = document.getElementById("coach-status-badge");
const coachAgeGroupsEl = document.getElementById("coach-age-groups");
const coachAgeGroupsWrap = document.getElementById("coach-age-groups-wrap");
const coachRoleBadgeEl = document.getElementById("coach-role-badge");
const adminCoachesSection = document.getElementById("admin-coaches-section");
const adminProgressSection = document.getElementById("admin-progress-section");
const adminApprovalsSection = document.getElementById("admin-approvals-section");
const adminMatchesSection = document.getElementById("admin-matches-section");
const adminMatchListBody = document.getElementById("admin-match-list-body");
const adminInjuriesSection = document.getElementById("admin-injuries-section");
const adminInjuryListBody = document.getElementById("admin-injury-list-body");
const adminManageTeamSection = document.getElementById("admin-manage-team-section");
const adminDashboardSection = document.getElementById("admin-dashboard-section");
const adminPrintSection = document.getElementById("admin-print-section");
const adminPlayerAuditSection = document.getElementById("admin-player-audit-section");
const playerAuditStatus = document.getElementById("player-audit-status");
const playerAuditBody = document.getElementById("player-audit-body");
const adminBackButtons = document.querySelectorAll("[data-admin-back]");
const pendingApprovalsBody = document.getElementById("pending-approvals-body");
const adminTeamSelect = document.getElementById("admin-team-select");
const adminSelectTeamBtn = document.getElementById("admin-select-team-btn");
const adminSelectTeamExecutiveBtn = document.getElementById("admin-select-team-executive-btn");
const adminDashboardTeamSelect = document.getElementById("admin-dashboard-team-select");
const adminViewDashboardBtn = document.getElementById("admin-view-dashboard-btn");
const adminPrintTeamSelect = document.getElementById("admin-print-team-select");
const adminPrintAgeGroupSelect = document.getElementById("admin-print-age-group-select");
const adminPrintMonthSelect = document.getElementById("admin-print-month-select");
const adminGeneratePrintBtn = document.getElementById("admin-generate-print-btn");
const adminReportCardSection = document.getElementById("admin-report-card-section");
const adminReportCardTeamSelect = document.getElementById("admin-report-card-team-select");
const adminReportCardAgeGroupSelect = document.getElementById("admin-report-card-age-group-select");
const adminReportCardStartSelect = document.getElementById("admin-report-card-start-select");
const adminReportCardEndSelect = document.getElementById("admin-report-card-end-select");
const adminGenerateReportCardBtn = document.getElementById("admin-generate-report-card-btn");
const adminReportCardStatus = document.getElementById("admin-report-card-status");
const adminMascRoundsSection = document.getElementById("admin-masc-rounds-section");
const adminMeetingsSection = document.getElementById("admin-meetings-section");
const adminFitnessRoundsSection = document.getElementById("admin-fitness-rounds-section");
const adminAthleteWindowsSection = document.getElementById("admin-athlete-windows-section");
const adminStaffAnnouncementsSection = document.getElementById("admin-staff-announcements-section");
const fitnessEntrySection = document.getElementById("fitness-entry-section");
const adminMascRoundPeriodSelect = document.getElementById("admin-masc-round-period-select");
const adminMascRoundStartInput = document.getElementById("admin-masc-round-start-input");
const adminMascRoundEndInput = document.getElementById("admin-masc-round-end-input");
const adminMascRoundStartBtn = document.getElementById("admin-masc-round-start-btn");
const adminMascRoundStatus = document.getElementById("admin-masc-round-status");
const adminMascRoundListBody = document.getElementById("admin-masc-round-list-body");
const adminMascRoundCreateCard = document.getElementById("admin-masc-round-create-card");
const adminMascRoundCorrectionNote = document.getElementById("admin-masc-round-correction-note");
const adminMascRoundCorrectionLabel = document.getElementById("admin-masc-round-correction-label");
const adminMascRoundCorrectionSummary = document.getElementById("admin-masc-round-correction-summary");
const adminMascRoundCorrectionCancelBtn = document.getElementById("admin-masc-round-correction-cancel");
const mascProgressRoundSelect = document.getElementById("masc-progress-round-select");
const mascProgressTeamTabs = document.getElementById("masc-progress-team-tabs");
const mascProgressBody = document.getElementById("masc-progress-body");
const adminPrintStatus = document.getElementById("admin-print-status");
const adminStatus = document.getElementById("admin-status");
const hamburgerBtn = document.getElementById("hamburger-btn");
const notificationBellBtn = document.getElementById("notification-bell-btn");
const notificationBadge = document.getElementById("notification-badge");
const notificationPanel = document.getElementById("notification-panel");
const notificationList = document.getElementById("notification-list");
const notificationRefreshBtn = document.getElementById("notification-refresh-btn");
const notificationMarkAllReadBtn = document.getElementById("notification-mark-all-read-btn");
const navDrawerOverlay = document.getElementById("nav-drawer-overlay");
const navDrawer = document.getElementById("nav-drawer");
const navDrawerCloseBtn = document.getElementById("nav-drawer-close-btn");
const navDrawerItems = document.getElementById("nav-drawer-items");
const navDrawerNameEl = document.getElementById("nav-drawer-name");
const navDrawerEmailEl = document.getElementById("nav-drawer-email");
const navDrawerRoleBadgeEl = document.getElementById("nav-drawer-role-badge");
const drawerLogoutBtn = document.getElementById("drawer-logout-btn");
const headerSwitchTeamBtn = document.getElementById("header-switch-team-btn");
const headerLogoutBtn = document.getElementById("header-logout-btn");
const headerBackBtn = document.getElementById("header-back-btn");
const dateInput = document.getElementById("session-date");
const loadSessionBtn = document.getElementById("load-session-btn");
const viewSessionBtn = document.getElementById("view-session-btn");
const noTrainingBanner = document.getElementById("no-training-banner");
const undoNoTrainingBtn = document.getElementById("undo-no-training-btn");
const rosterWrap = document.getElementById("roster-wrap");
const rosterLockedBanner = document.getElementById("roster-locked-banner");
const rosterCompleteBanner = document.getElementById("roster-complete-banner");
const rosterBody = document.getElementById("roster-table-body");
const attendanceStatus = document.getElementById("attendance-status");
const addPlayerForm = document.getElementById("add-player-form");
const addPlayerStatus = document.getElementById("add-player-status");
const addPlayerSubmitBtn = document.getElementById("add-player-submit-btn");
const cancelEditPlayerBtn = document.getElementById("cancel-edit-player-btn");
const playerPhotoInput = document.getElementById("player-photo-input");
const playerPhotoStatus = document.getElementById("player-photo-status");

const coachDirectoryGroups = document.getElementById("coach-directory-groups");
const editCoachOverlay = document.getElementById("edit-coach-overlay");
const editCoachCloseBtn = document.getElementById("edit-coach-close-btn");
const editCoachNameInput = document.getElementById("edit-coach-name");
const editCoachEmailInput = document.getElementById("edit-coach-email");
const editCoachRoleSelect = document.getElementById("edit-coach-role");
const editCoachTeamWrap = document.getElementById("edit-coach-team-wrap");
const editCoachTeamSelect = document.getElementById("edit-coach-team");
const editCoachAgeGroupWrap = document.getElementById("edit-coach-age-group-wrap");
const editCoachPositionSelect = document.getElementById("edit-coach-position");
const editCoachAgeGroupCheckboxes = document.querySelectorAll(".edit-coach-age-group-checkbox");
const editCoachStatusSelect = document.getElementById("edit-coach-status");
const editCoachModalStatus = document.getElementById("edit-coach-modal-status");
const editCoachSaveBtn = document.getElementById("edit-coach-save-btn");
const editCoachResetPasswordBtn = document.getElementById("edit-coach-reset-password-btn");
const editCoachDeleteBtn = document.getElementById("edit-coach-delete-btn");
const editCoachCancelBtn = document.getElementById("edit-coach-cancel-btn");
const editCoachPermissionsWrap = document.getElementById("edit-coach-permissions-wrap");
const editCoachPermissionsEl = document.getElementById("edit-coach-permissions");
const progressDateInput = document.getElementById("progress-date-input");
const progressRefreshBtn = document.getElementById("progress-refresh-btn");
const progressTableBody = document.getElementById("progress-table-body");
const progressPie = document.getElementById("progress-pie");
const progressLegend = document.getElementById("progress-legend");
const progressTeamTabs = document.getElementById("progress-team-tabs");

let currentSessionId = null;
let currentSessionData = null;
let currentAttendanceMap = new Map();
// รายงานบาดเจ็บที่ยังไม่หาย ณ วันที่เช็คชื่อ (playerId -> รายงาน) ใช้เติม I/R ให้และเตือนเมื่อกด A ให้คนที่ยังบาดเจ็บอยู่
let activeInjuryMap = new Map();
// ฟอร์มรายงานบาดเจ็บสั้นที่กำลังเปิดอยู่ใต้แถวนักกีฬา (เปิดทีละคน): สถานะที่กดไว้ยังไม่บันทึกจนกว่าจะกดบันทึก/ข้าม
let injuryFormState = null; // { playerId, status, description, severity, error }
const dismissedHealHints = new Set(); // playerId ที่โค้ชปิดคำถาม "หายแล้วใช่ไหม" ไว้ในหน้านี้
let myTeam = null;
// ทีมของบัญชีผู้บริหารทีมจริง (ไม่ใช่การสวมบทบาทของผู้ดูแลระบบ) — เก็บแยกจาก myTeam เพราะ myTeam ต้องเป็น
// null สำหรับผู้บริหารทีมจริงเสมอ (renderDrawerItems ใช้ myTeam ที่มีค่าเป็นสัญญาณว่า "มีเครื่องมือจัดการทีมเต็มรูปแบบ"
// ถ้าตั้ง myTeam ให้ผู้บริหารทีมจริงจะได้เมนูของโค้ชผิดๆ ไปด้วย) ใช้เฉพาะเปิดหน้ารายชื่อนักกีฬาแบบดูอย่างเดียว

// ชื่อ/อีเมลของบัญชีผู้ดูแลระบบเอง เก็บไว้ตอนล็อกอิน เพื่อใช้คืนค่ากลับตอนออกจากโหมดสวมบทบาท (โค้ช/ผู้บริหารทีม)
// เพราะระหว่างสวมบทบาทจะเขียนทับ coachNameEl/coachEmailEl ด้วยข้อมูลของโค้ช/ผู้บริหารทีมที่สวมบทบาทอยู่
let adminOwnName = null;
let adminOwnEmail = null;
let myCoachName = null;
// รุ่นอายุที่โค้ชคนนี้รับผิดชอบ (array — Head Coach ปกติมี 1 รุ่น, GK Coach มีได้หลายรุ่น) ใช้จำกัด/ล็อก
// ช่องเลือกรุ่นอายุตอนเพิ่มนักกีฬา (ดู applyAgeGroupLock)
let myAgeGroups = [];
// ตำแหน่งโค้ชคนนี้ (head_coach/assistant_coach/gk_coach/fitness_coach) ใช้กรองรายชื่อนักกีฬาใน loadPlayers():
// GK Coach เห็นเฉพาะผู้เล่นตำแหน่ง GK ส่วน Head Coach/Assistant Coach ไม่เห็นผู้เล่นตำแหน่ง GK เลย (กันไม่ให้
// ต้องเช็คชื่อ/ให้คะแนนซ้ำซ้อนกัน เพราะ GK Coach ดูแลผู้รักษาประตูแยกต่างหากอยู่แล้ว)
let myCoachPosition = null;
// จำหน้าจอผู้ดูแลระบบที่พาเข้ามาจัดการทีม เพื่อให้รายการ "กลับแผงควบคุมผู้ดูแลระบบ" ใน nav drawer
// ย้อนกลับไปจุดเดิมที่ละสเต็ป (มีได้ทั้งจาก "จัดการข้อมูลทีม" หรือคลิกชื่อทีมในตาราง "รายชื่อโค้ชในระบบ")
let adminReturnSection = null;
// เมื่อผู้ดูแลระบบสวมบทบาทเข้าไปดูข้อมูลทีมใดทีมหนึ่ง (myTeam ถูกตั้งค่า) ตัวแปรนี้บอกว่ากำลังสวมบทบาท
// เป็น "coach" (จัดการข้อมูลทีมได้เต็มรูปแบบ) หรือ "executive" (ดูอย่างเดียวเหมือนผู้บริหารทีมจริง)
// ใช้กำหนดว่า nav drawer ควรแสดงเมนูแบบไหน — เป็น null เมื่อไม่ได้อยู่ในโหมดสวมบทบาทใดๆ
let adminViewingAs = null;
// id ของโค้ช/ผู้บริหารทีมที่ผู้ดูแลระบบสวมบทบาทเป็นอยู่ (ถ้าเจาะจงตัวบุคคล) — เก็บไว้ใน URL hash เพื่อให้รีเฟรชแล้วกลับเข้าโหมดเดิม
let adminViewingCoachId = null;
let players = [];
let editingPlayerId = null;
let currentIsAdmin = false;
// ทีมหลังบ้าน (role = staff): รายการสิทธิ์ของบัญชีนี้ — null = แอดมินหลัก (ไม่จำกัด) หน้าจอ "แอดมิน" ใช้ร่วมกัน แต่เมนู/ปุ่มซ่อนตามสิทธิ์
// (ตัวบังคับจริงคือกฎ Firestore ดู staff-perms.js)
let currentStaffPerms = null;
const adminCan = (feature) => currentIsAdmin && canAccessAdminFeature(feature, currentStaffPerms);
const isStaffSession = () => currentStaffPerms !== null;
let currentReportId = null;

const MAX_PLAYER_PHOTO_SIZE = 5 * 1024 * 1024; // ต้องตรงกับ storage.rules
// รูปนักกีฬาของแถวที่กำลังแก้ไขอยู่ (ถ้ามี) — เก็บแยกจาก input[type=file] เพราะเลือกรูปใหม่แล้วยังต้องรู้ว่า
// ของเดิมคืออะไร (โชว์รูปเดิมไว้จนกว่าจะอัปโหลดรูปใหม่ทับหรือกดลบ) เหมือนแพทเทิร์นไฟล์แนบแผนการฝึกซ้อม
let playerExistingPhotoUrl = null;
let playerExistingPhotoPath = null;
let playerExistingThumbPath = null;
let playerRemoveExistingPhoto = false;

// อัปโหลดรูปนักกีฬาขึ้น Storage แล้วคืน {url, path} — path ใช้ team+timestamp กันชื่อไฟล์ชนกัน ไม่ใช้ playerId
// เพราะตอนเพิ่มนักกีฬาใหม่ยังไม่มี id จนกว่าจะบันทึกเอกสารสำเร็จ (เหมือนแพทเทิร์น uploadTrainingPlanFile)
async function uploadPlayerPhoto(file, team) {
  const safeName = file.name.replace(/[^\w.\-ก-๙]/g, "_");
  const filePath = `players/${team}/${Date.now()}_${safeName}`;
  return uploadPhotoWithThumb(file, filePath); // เก็บรูปต้นฉบับครบ + รูปย่อไว้ใช้แสดงในการ์ด
}

// แสดงสถานะรูปนักกีฬาปัจจุบันใต้ช่องเลือกไฟล์ — ของเดิม (ถ้ามีและยังไม่ถูกลบ) จะมีรูปตัวอย่าง + ปุ่ม "ลบรูป"
// เลือกรูปใหม่แล้วจะถือว่าใช้รูปใหม่แทนตอนบันทึก โดยไม่ต้องกดลบของเดิมก่อน
function renderPlayerPhotoStatus() {
  playerPhotoStatus.innerHTML = "";
  if (playerPhotoInput.files[0]) {
    playerPhotoStatus.textContent = `เลือกรูปใหม่: ${playerPhotoInput.files[0].name}`;
    return;
  }
  if (playerExistingPhotoUrl && !playerRemoveExistingPhoto) {
    const wrap = document.createElement("div");
    wrap.className = "flex items-center gap-2";
    const img = document.createElement("img");
    img.src = playerExistingPhotoUrl;
    img.alt = "รูปนักกีฬา";
    img.className = "w-12 h-12 object-cover rounded-full border border-slate-200";
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-ghost-danger btn-sm";
    removeBtn.textContent = "ลบรูป";
    removeBtn.addEventListener("click", () => {
      playerRemoveExistingPhoto = true;
      renderPlayerPhotoStatus();
    });
    wrap.append(img, removeBtn);
    playerPhotoStatus.appendChild(wrap);
    return;
  }
  playerPhotoStatus.textContent = playerExistingPhotoUrl ? "รูปเดิมจะถูกลบเมื่อบันทึก" : "ยังไม่มีรูป";
}

playerPhotoInput.addEventListener("change", () => {
  playerRemoveExistingPhoto = false;
  renderPlayerPhotoStatus();
});

function setAttendanceStatus(message, isError = false) {
  attendanceStatus.textContent = message;
  attendanceStatus.className = isError
    ? "text-sm text-red-600"
    : "text-sm text-slate-500";
}

const AUTH_ERROR_TH = {
  "auth/email-already-in-use": "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบแทน",
  "auth/invalid-email": "รูปแบบอีเมลไม่ถูกต้อง",
  "auth/weak-password": "รหัสผ่านสั้นเกินไป (อย่างน้อย 6 ตัวอักษร)",
  "auth/invalid-credential": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "auth/wrong-password": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "auth/user-not-found": "ไม่พบบัญชีนี้"
};
function authErrorMessage(err) {
  return AUTH_ERROR_TH[err.code] || err.message;
}

// ---------- Login ----------
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  const email = document.getElementById("login-identifier").value.trim();
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginError.textContent = "เข้าสู่ระบบไม่สำเร็จ: " + (err.code ? authErrorMessage(err) : err.message);
  }
});

// ---------- ลืมรหัสผ่าน (โค้ชกดเองจากหน้าเข้าสู่ระบบ) ----------
// ใช้ระบบส่งลิงก์รีเซ็ตรหัสผ่านทางอีเมลของ Firebase Auth เอง (ปลอดภัยกว่าให้ผู้ดูแลระบบตั้งรหัสผ่านแทน
// เพราะไม่มีใครนอกจากเจ้าของอีเมลนั้นเห็นรหัสผ่านใหม่เลย) ใช้อีเมลจากช่องกรอกด้านบนของฟอร์มเข้าสู่ระบบ
forgotPasswordLink.addEventListener("click", async () => {
  const email = document.getElementById("login-identifier").value.trim();
  forgotPasswordStatus.textContent = "";
  if (!email) {
    forgotPasswordStatus.textContent = 'กรุณากรอกอีเมลในช่องด้านบนก่อน แล้วกด "ลืมรหัสผ่าน?" อีกครั้ง';
    forgotPasswordStatus.className = "text-sm text-red-600";
    return;
  }
  try {
    forgotPasswordStatus.textContent = "กำลังส่งอีเมล...";
    forgotPasswordStatus.className = "text-sm text-slate-500";
    await sendPasswordResetEmail(auth, email);
    forgotPasswordStatus.textContent = `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email} แล้ว กรุณาตรวจสอบกล่องจดหมาย (รวมถึงถังขยะ/สแปม)`;
    forgotPasswordStatus.className = "text-sm text-emerald-600";
  } catch (err) {
    forgotPasswordStatus.textContent = "ส่งอีเมลไม่สำเร็จ: " + (err.code ? authErrorMessage(err) : err.message);
    forgotPasswordStatus.className = "text-sm text-red-600";
  }
});

drawerLogoutBtn.addEventListener("click", () => {
  closeDrawer();
  signOut(auth);
});
headerSwitchTeamBtn.innerHTML = `${icon("refresh")} เปลี่ยนทีม`;
headerSwitchTeamBtn.addEventListener("click", () => goToDashboard());
headerBackBtn.addEventListener("click", () => exitTeamManagementToAdminPanel());
headerLogoutBtn.addEventListener("click", () => signOut(auth));
pendingLogoutBtn.addEventListener("click", () => signOut(auth));

// ---------- สลับแท็บ เข้าสู่ระบบ / ลงทะเบียน ----------
function setActiveTab(activeBtn, inactiveBtn) {
  activeBtn.className = "tab-btn tab-btn-active";
  inactiveBtn.className = "tab-btn";
}
tabLogin.addEventListener("click", () => {
  setActiveTab(tabLogin, tabRegister);
  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");
});
tabRegister.addEventListener("click", () => {
  setActiveTab(tabRegister, tabLogin);
  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
});

// ---------- ลงทะเบียนใหม่ (โค้ช หรือ ผู้บริหารทีม) ----------
let registrationInFlight = false; // กำลังสมัคร/สร้างคำขอจากฟอร์มลงทะเบียน (ดูเหตุผลที่ submit handler)
// รุ่นอายุที่รับผิดชอบ ระบุได้เฉพาะตอนลงทะเบียนเป็นโค้ชเท่านั้น (ผู้บริหารทีมดูภาพรวมทั้งทีม ไม่ผูกกับรุ่นใดรุ่นหนึ่ง)
function updateRegisterAgeGroupVisibility() {
  const role = document.querySelector('input[name="register-role"]:checked').value;
  registerAgeGroupWrap.classList.toggle("hidden", role !== "coach");
  document.getElementById("register-staff-hint").classList.toggle("hidden", role !== "staff");
}
for (const radio of document.querySelectorAll('input[name="register-role"]')) {
  radio.addEventListener("change", updateRegisterAgeGroupVisibility);
}
updateRegisterAgeGroupVisibility();

// Head Coach ดูแลได้รุ่นเดียวเท่านั้น (บังคับแบบ radio ผ่านกลุ่ม checkbox) ส่วน GK Coach เลือกได้หลายรุ่น
// เพราะดูแลนักกีฬาตำแหน่งผู้รักษาประตูของหลายรุ่นอายุพร้อมกันในทีมเดียว
function enforceRegisterAgeGroupLimit() {
  const position = registerCoachPositionSelect.value;
  const allowsMultiple = coachPositionAllowsMultipleAgeGroups(position);
  const label = coachPositionLabel(position);
  registerAgeGroupHint.textContent = allowsMultiple
    ? `${label} เลือกได้หลายรุ่นอายุ (ดูแลนักกีฬาของหลายรุ่นในทีมเดียวกันได้)`
    : `${label} ดูแลได้เพียงรุ่นอายุเดียว — เลือกรุ่นอายุที่รับผิดชอบ (ถ้าต้องดูแลมากกว่า 1 รุ่น ต้องให้ผู้ดูแลระบบเป็นผู้เพิ่มให้)`;
  if (allowsMultiple) return;
  const checked = Array.from(registerAgeGroupCheckboxes).filter((cb) => cb.checked);
  if (checked.length > 1) {
    // เก็บไว้แค่ตัวล่าสุดที่เพิ่งกด ปลดตัวที่เลือกไว้ก่อนหน้าออกทั้งหมด
    for (const cb of checked.slice(0, -1)) cb.checked = false;
  }
}
registerCoachPositionSelect.addEventListener("change", enforceRegisterAgeGroupLimit);
for (const cb of registerAgeGroupCheckboxes) {
  cb.addEventListener("change", enforceRegisterAgeGroupLimit);
}

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  registerError.textContent = "";
  const role = document.querySelector('input[name="register-role"]:checked').value;
  const name = document.getElementById("register-name").value.trim();
  // ต้องแปลงเป็นตัวพิมพ์เล็กก่อนเสมอ เพราะ Firebase Auth จะทำให้อีเมลใน request.auth.token.email เป็นตัวพิมพ์
  // เล็กเสมอไม่ว่าผู้ใช้จะพิมพ์ตัวใหญ่ปนมาแค่ไหน — ถ้าค่าที่บันทึกลง Firestore (request.resource.data.email)
  // ไม่ตรงกับตัวพิมพ์เล็กเป๊ะๆ กฎ allow create จะปฏิเสธด้วย "Missing or insufficient permissions" ทันที
  const email = document.getElementById("register-email").value.trim().toLowerCase();
  const password = document.getElementById("register-password").value;
  const passwordConfirm = document.getElementById("register-password-confirm").value;
  const coachPosition = registerCoachPositionSelect.value;
  const ageGroups = Array.from(registerAgeGroupCheckboxes)
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);

  if (password !== passwordConfirm) {
    registerError.textContent = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
    return;
  }

  const problem = registrationProblem({ role, coachPosition, ageGroups });
  if (problem) {
    registerError.textContent = problem;
    return;
  }

  const profile = { name, email, role, coachPosition, ageGroups };
  let createdCred = null;
  // onAuthStateChanged ทำงานทันทีที่บัญชีถูกสร้าง/ล็อกอิน ก่อนที่เราจะบันทึกโปรไฟล์เสร็จ — ต้องบอกให้แสดงหน้า "รออนุมัติ"
  // ไม่ใช่ฟอร์ม "ส่งคำขออีกครั้ง" ของบัญชีที่ไม่มีโปรไฟล์
  registrationInFlight = true;
  try {
    createdCred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "coaches", createdCred.user.uid), buildPendingProfile(profile, serverTimestamp()));
    registerForm.reset();
    // onAuthStateChanged จะทำงานต่อเองและแสดงหน้า "รอผู้ดูแลระบบอนุมัติ"
  } catch (err) {
    // อีเมลนี้มีบัญชีล็อกอินอยู่แล้ว — มักเป็นโค้ชที่ผู้ดูแลระบบลบโปรไฟล์ไป (บัญชี Auth ไม่ถูกลบ) แล้วสมัครซ้ำ
    // ล็อกอินด้วยรหัสผ่านที่กรอก แล้วสร้างคำขอใหม่จากข้อมูลในฟอร์มนี้
    if (!createdCred && isEmailInUse(err)) {
      await resubmitForExistingAccount(profile, password);
      return;
    }
    // ถ้าสร้างบัญชี Firebase Auth สำเร็จแล้วแต่บันทึกโปรไฟล์ลง Firestore ไม่สำเร็จ (เช่น เน็ตหลุดกลางทาง)
    // ต้องลบบัญชี Auth ที่เพิ่งสร้างทิ้งด้วย ไม่งั้นจะเหลือ "บัญชีผี" ที่ล็อกอินได้แต่ไม่มีโปรไฟล์ใน Firestore
    // เลย — ผู้ดูแลระบบจะมองไม่เห็นในหน้าอนุมัติ/รายชื่อโค้ชเลยแม้แต่รายการเดียว (ค้นหาไม่เจอเพราะไม่มีเอกสาร
    // ให้ค้นตั้งแต่ต้น) และอีเมลนั้นก็ลงทะเบียนซ้ำไม่ได้อีกเพราะ Firebase Auth มองว่าอีเมลถูกใช้ไปแล้ว
    if (createdCred) {
      try {
        await deleteUser(createdCred.user);
      } catch (cleanupErr) {
        console.error("ลบบัญชีที่สร้างไม่สมบูรณ์ไม่สำเร็จ:", cleanupErr);
      }
    }
    registerError.textContent = "ลงทะเบียนไม่สำเร็จ: " + authErrorMessage(err);
  } finally {
    registrationInFlight = false;
  }
});

// อีเมลซ้ำกับบัญชีล็อกอินเดิม: ล็อกอินด้วยรหัสผ่านที่กรอก — ถ้าไม่มีโปรไฟล์ให้สร้างคำขอ pending ใหม่ ถ้ามีอยู่แล้วก็แค่เข้าสู่ระบบ
// (ใช้บัญชีที่เป็นของผู้สมัครเองเท่านั้น เพราะต้องรู้รหัสผ่านเดิม)
async function resubmitForExistingAccount(profile, password) {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, profile.email, password);
  } catch (err) {
    registerError.textContent = isWrongCredential(err) ? WRONG_PASSWORD_FOR_EXISTING_EMAIL : "ลงทะเบียนไม่สำเร็จ: " + authErrorMessage(err);
    return;
  }
  try {
    const existing = await getDoc(doc(db, "coaches", cred.user.uid));
    if (!existing.exists()) {
      await setDoc(doc(db, "coaches", cred.user.uid), buildPendingProfile(profile, serverTimestamp()));
    }
    registerForm.reset();
    // onAuthStateChanged ทำงานต่อเอง: มีโปรไฟล์อยู่แล้ว = เข้าสู่ระบบตามสถานะเดิม, สร้างใหม่ = หน้า "รอผู้ดูแลระบบอนุมัติ"
  } catch (err) {
    console.error(err);
    registerError.textContent = "ส่งคำขอไม่สำเร็จ: " + authErrorMessage(err);
    try {
      await signOut(auth);
    } catch (signOutErr) {
      console.error(signOutErr);
    }
  }
}

// ---------- ล็อกอินได้แต่ไม่มีโปรไฟล์ (ผู้ดูแลระบบเคยลบ) → ฟอร์มส่งคำขอเข้าใช้งานอีกครั้ง ----------
const REAPPLY_AGE_GROUPS = ["U6", "U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];
const reapplyAgeGroupBoxes = document.getElementById("reapply-age-group-checkboxes");
reapplyAgeGroupBoxes.innerHTML = REAPPLY_AGE_GROUPS.map(
  (ag) => `<label class="flex items-center gap-1.5 text-sm text-slate-700"><input type="checkbox" class="reapply-age-group-checkbox" value="${ag}" /> ${ag}</label>`
).join("");
const reapplyAgeGroupCheckboxes = reapplyAgeGroupBoxes.querySelectorAll(".reapply-age-group-checkbox");

function updateReapplyVisibility() {
  const role = document.querySelector('input[name="reapply-role"]:checked').value;
  reapplyCoachWrap.classList.toggle("hidden", role !== "coach");
}
function enforceReapplyAgeGroupLimit() {
  const position = reapplyCoachPositionSelect.value;
  const allowsMultiple = coachPositionAllowsMultipleAgeGroups(position);
  reapplyAgeGroupHint.textContent = allowsMultiple
    ? `${coachPositionLabel(position)} เลือกได้หลายรุ่นอายุ`
    : `${coachPositionLabel(position)} ดูแลได้เพียงรุ่นอายุเดียว (ถ้าต้องดูแลมากกว่า 1 รุ่น ต้องให้ผู้ดูแลระบบเป็นผู้เพิ่มให้)`;
  if (allowsMultiple) return;
  const checked = Array.from(reapplyAgeGroupCheckboxes).filter((cb) => cb.checked);
  for (const cb of checked.slice(0, -1)) cb.checked = false;
}
for (const radio of document.querySelectorAll('input[name="reapply-role"]')) radio.addEventListener("change", updateReapplyVisibility);
reapplyCoachPositionSelect.addEventListener("change", enforceReapplyAgeGroupLimit);
for (const cb of reapplyAgeGroupCheckboxes) cb.addEventListener("change", enforceReapplyAgeGroupLimit);
updateReapplyVisibility();
enforceReapplyAgeGroupLimit();

// สลับเนื้อหาในกล่อง pending: "waiting" = รออนุมัติ, "reapply" = ฟอร์มส่งคำขอใหม่ (บัญชีที่ไม่มีโปรไฟล์)
function showPendingPanel(mode, user) {
  const reapply = mode === "reapply";
  pendingWaiting.classList.toggle("hidden", reapply);
  reapplyForm.classList.toggle("hidden", !reapply);
  if (reapply) {
    document.getElementById("reapply-email").value = user.email || "";
    reapplyError.textContent = "";
  }
}

reapplyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  reapplyError.textContent = "";
  const user = auth.currentUser;
  if (!user) return;
  const role = document.querySelector('input[name="reapply-role"]:checked').value;
  const coachPosition = reapplyCoachPositionSelect.value;
  const ageGroups = Array.from(reapplyAgeGroupCheckboxes).filter((cb) => cb.checked).map((cb) => cb.value);
  const problem = registrationProblem({ role, coachPosition, ageGroups });
  if (problem) {
    reapplyError.textContent = problem;
    return;
  }
  try {
    const profile = { name: document.getElementById("reapply-name").value, email: normalizeEmail(user.email), role, coachPosition, ageGroups };
    await setDoc(doc(db, "coaches", user.uid), buildPendingProfile(profile, serverTimestamp()));
    showPendingPanel("waiting", user);
  } catch (err) {
    console.error(err);
    reapplyError.textContent = "ส่งคำขอไม่สำเร็จ: " + (err.code ? authErrorMessage(err) : err.message);
  }
});

function hideAllScreens() {
  pendingSection.classList.add("hidden");
  adminCoachesSection.classList.add("hidden");
  adminProgressSection.classList.add("hidden");
  adminApprovalsSection.classList.add("hidden");
  adminMatchesSection.classList.add("hidden");
  adminInjuriesSection.classList.add("hidden");
  adminManageTeamSection.classList.add("hidden");
  adminDashboardSection.classList.add("hidden");
  adminPrintSection.classList.add("hidden");
  adminReportCardSection.classList.add("hidden");
  adminMascRoundsSection.classList.add("hidden");
  adminMeetingsSection.classList.add("hidden");
  adminFitnessRoundsSection.classList.add("hidden");
  adminAthleteWindowsSection.classList.add("hidden");
  adminStaffAnnouncementsSection.classList.add("hidden");
  fitnessEntrySection.classList.add("hidden");
  adminPlayerAuditSection.classList.add("hidden");
  addPlayerSection.classList.add("hidden");
  checkinSection.classList.add("hidden");
  reportSection.classList.add("hidden");
  injuryReportSection.classList.add("hidden");
  trainingPlanSection.classList.add("hidden");
  trainingPlanMenuSection.classList.add("hidden");
  trainingLibrarySection.classList.add("hidden");
  planDataSection.classList.add("hidden");
  reportDataSection.classList.add("hidden");
  dailySection.classList.add("hidden");
  meetingTasksSection.classList.add("hidden");
  meetingMenuSection.classList.add("hidden");
  meetingNextSection.classList.add("hidden");
  meetingHistorySection.classList.add("hidden");
  instructionSection.classList.add("hidden");
  attendanceGridSection.classList.add("hidden");
  matchDataSection.classList.add("hidden");
  matchFormSection.classList.add("hidden");
  matchHistorySection.classList.add("hidden");
  matchSheetSection.classList.add("hidden");
  evaluationMenuSection.classList.add("hidden");
  physicalTestMenuSection.classList.add("hidden");
  physicalInstructionSection.classList.add("hidden");
  physicalFormSection.classList.add("hidden");
  athleteResultsSection.classList.add("hidden");
  profileSection.classList.add("hidden");
  staffHomeSection.classList.add("hidden");
  staffAttendanceMenuSection.classList.add("hidden");
  staffToolsSection.classList.add("hidden");
  staffDevelopmentSection.classList.add("hidden");
  staffDashboardSection.classList.add("hidden");
  staffCoachesSection.classList.add("hidden");
  footelligenceTestSection.classList.add("hidden");
  injuryMenuSection.classList.add("hidden");
  injuryResultsSection.classList.add("hidden");
  teamEventsSection.classList.add("hidden");
  playerGallerySection.classList.add("hidden");
  playerDetailSection.classList.add("hidden");
}

// ---------- งานหลังประชุม (เมนูของโค้ช) ----------
// หน้าเฉพาะสำหรับกรอกงานหลังประชุมของโค้ช (ฟอร์มและตรรกะอยู่ที่ coach-meetings-ui.js) — ตัวเลขบนเมนูคือจำนวนนัดที่ยังไม่ได้ส่งงาน
let meetingTaskCount = 0;

async function refreshMeetingTaskCount() {
  const coachId = meetingCoachId();
  if (!myTeam || !coachId || currentIsAdmin) return;
  try {
    const { tasks } = await loadCoachMeetingOverview(myTeam, coachId, myCoachPosition);
    meetingTaskCount = tasks.filter((t) => t.status.state === "pending" || t.status.state === "overdue").length;
    renderCoachNav();
  } catch (err) {
    console.error(err);
  }
}

// ---------- Meeting (เมนู 9): หน้าเลือก → Next Meeting / Post-Meeting Tasks / History ----------
function meetingPageOpts() {
  return { position: myCoachPosition, onChange: () => { refreshNotifications(); refreshMeetingTaskCount(); } };
}
function openMeetingMenu() {
  hideAllScreens();
  meetingMenuSection.classList.remove("hidden");
}
async function openMeetingNext() {
  hideAllScreens();
  meetingNextSection.classList.remove("hidden");
  const coachId = meetingCoachId();
  if (!myTeam || !coachId) {
    meetingNextBody.innerHTML = '<div class="card card-pad text-sm text-slate-500">ยังไม่ทราบโค้ช — โหมดจัดการทีมแบบกว้างไม่ได้ระบุโค้ชคนใดคนหนึ่ง</div>';
    return;
  }
  await renderCoachNextMeeting(meetingNextBody, myTeam, coachId, meetingPageOpts());
}
function renderMeetingHistory() {
  const coachId = meetingCoachId();
  if (!myTeam || !coachId) {
    meetingHistoryBody.innerHTML = '<div class="card card-pad text-sm text-slate-500">ยังไม่ทราบโค้ช — โหมดจัดการทีมแบบกว้างไม่ได้ระบุโค้ชคนใดคนหนึ่ง</div>';
    return Promise.resolve();
  }
  return renderCoachMeetingHistory(meetingHistoryBody, myTeam, coachId, meetingHistoryMonth.value, meetingPageOpts());
}
async function openMeetingHistory() {
  hideAllScreens();
  meetingHistorySection.classList.remove("hidden");
  if (!meetingHistoryMonth.options.length) {
    const thisMonth = thisMonthBangkok();
    // เดือนหน้า (นัดที่ผู้ดูแลสร้างล่วงหน้า) + เดือนนี้ย้อนหลัง 12 เดือน
    const months = [addMonthsToMonth(thisMonth, 1), ...Array.from({ length: 13 }, (_, i) => addMonthsToMonth(thisMonth, -i))];
    meetingHistoryMonth.innerHTML = months.map((m) => `<option value="${m}">${escapeHtml(thaiMonthLabel(m))}</option>`).join("");
    meetingHistoryMonth.value = thisMonth;
  }
  await renderMeetingHistory();
}
meetingHistoryMonth.addEventListener("change", renderMeetingHistory);
for (const btn of document.querySelectorAll("[data-meeting-nav]")) btn.addEventListener("click", () => COACH_SCREEN_OPENERS[btn.dataset.meetingNav]?.());
for (const btn of document.querySelectorAll("[data-meeting-back]")) btn.addEventListener("click", openMeetingMenu);

async function openMeetingTasksSection() {
  hideAllScreens();
  meetingTasksSection.classList.remove("hidden");
  const coachId = meetingCoachId();
  if (!myTeam || !coachId) {
    meetingTasksBody.innerHTML = '<div class="card card-pad text-sm text-slate-500">ยังไม่ทราบโค้ชที่ต้องส่งงาน</div>';
    return;
  }
  await renderCoachMeetingTasks(meetingTasksBody, myTeam, coachId, {
    position: myCoachPosition,
    onChange: () => {
      refreshNotifications();
      refreshMeetingTaskCount();
    }
  });
  refreshMeetingTaskCount();
}
// หน้าแรกหลังล็อกอินสำหรับโค้ช (และผู้ดูแลระบบที่กำลังจัดการทีมใดทีมหนึ่งอยู่) — แทนที่เมนูการ์ดแบบเดิม
function showDaily() {
  // หน้าทีมของแอดมิน/ทีมหลังบ้านมี Home ของตัวเอง — ปุ่ม "กลับหน้า Daily" ของหน้าโค้ชพากลับ Home นั้น
  if (teamSpace()) return openStaffHome();
  hideAllScreens();
  dailySection.classList.remove("hidden");
  refreshHomeTodo();
  renderCoachMeetingCard(dailyMeetingCard, myTeam, meetingCoachId(), { position: myCoachPosition });
}

function formatThaiDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("th-TH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

// ---------- งานที่ต้องดำเนินการ (หน้า Home ของโค้ช) ----------
// รวมงานค้างทุกชนิดเป็นการ์ดในแถบเลื่อน (home-todo.js) ทำเสร็จแล้วไม่ต้องแสดง = ดึงเฉพาะที่ยังค้างทุกครั้งที่เปิด/กลับมาหน้า Home
// แต่ละแหล่งข้อมูลล้มเหลวได้โดยไม่กระทบแหล่งอื่น (เป็นตัวเตือนเสริม ไม่แสดง error ให้กวนใจ)

// งานของ "วันนี้" + ตัวเลขของเดือนนี้ เฉพาะของโค้ชคนนี้ — นักกีฬาตามรุ่น/ตำแหน่งที่ดูแล, แผนนับตามรุ่น, รายงานนับของตัวเอง
// ส่วนสถานะวันนี้โหลดไม่สำเร็จ = steps เป็น null (ไม่เดาว่ายังไม่ได้ทำ) · ตัวเลขเดือนนี้ล้มเหลวทีละช่องได้
async function collectCoachDay() {
  const today = todayBangkok();
  const month = thisMonthBangkok();
  const me = { id: meetingCoachId(), name: myCoachName };
  const [y, m, d] = today.split("-").map(Number);
  const trainsToday = (TEAM_TRAINING_WEEKDAYS[myTeam] || []).includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
  const mineByAge = (groups) => myAgeGroups.length === 0 || (groups || []).some((g) => myAgeGroups.includes(g));
  const soft = (promise) =>
    promise.then(
      (snap) => snap.docs.map((x) => ({ id: x.id, ...x.data() })),
      (err) => {
        console.error(err);
        return null;
      }
    );
  const matchStart = `${addMonthsToMonth(month, -5)}-01`;
  const [session, roster, plans, reports, injuries, matches] = await Promise.all([
    findSession(today).catch((err) => err),
    fetchMyPlayers().catch((err) => err),
    soft(getDocs(teamDateRangeQuery("trainingPlans", myTeam, `${month}-01`, today))),
    soft(getDocs(teamDateRangeQuery("trainingReports", myTeam, `${month}-01`, today))),
    soft(getDocs(query(collection(db, "injuryReports"), where("team", "==", myTeam)))),
    soft(getDocs(teamDateRangeQuery("matchReports", myTeam, matchStart, today)))
  ]);
  const rosterList = Array.isArray(roster) ? roster : [];
  const myReports = reports?.filter((r) => isRecordOfCoach(r, me)) ?? null;

  let steps = null;
  if (!(session instanceof Error) && Array.isArray(roster) && plans && myReports) {
    const attendance = session ? await loadExistingAttendance(session.id).catch(() => null) : new Map();
    if (attendance) {
      steps = todaySteps({
        trainsToday,
        session: session?.data ?? null,
        roster: rosterList,
        attendance,
        hasMyPlan: plans.some((p) => p.date === today && mineByAge(p.ageGroups)),
        hasMyReport: myReports.some((r) => r.date === today)
      });
    }
  }
  return {
    today,
    steps,
    dayLabel: session?.data?.noTraining ? "ไม่มีซ้อม" : trainsToday ? "วันซ้อม" : "วันพัก",
    month: coachMonth({
      plans: plans?.filter((p) => isRecordOfCoach(p, me)) ?? null,
      reports: myReports,
      injuries: Array.isArray(roster) ? injuries : null,
      roster: rosterList,
      matches: matches?.filter((x) => mineByAge([x.ageGroup])) ?? null
    })
  };
}

// Event ประจำเดือนถัดไปที่ยังไม่แจ้ง (ก่อนกำหนดส่ง 7 วัน — ดู eventReminder) ส่งแล้วหรือยังไม่ถึงช่วงเตือน = null
async function collectEventReminder() {
  if (!myTeam) return null;
  const now = bangkokStamp();
  // เดือนที่ต้องแจ้งคือเดือนถัดไปเสมอ — ถามก่อนว่าถึงช่วงเตือนหรือยัง จะได้ไม่ต้องอ่านข้อมูลเมื่อยังไม่ถึงช่วง
  const probe = eventReminder({ now, submitted: false });
  if (!probe) return null;
  const snap = await getDocs(query(collection(db, "monthlyEvents"), where("team", "==", myTeam), where("month", "==", probe.month)));
  // เตือนเป็นรายบุคคล: ส่งแล้วถ้ามีเอกสารของโค้ชคนนี้ (หรือเอกสารแบบเดิมที่กรอกทั้งทีม ซึ่งไม่ผูกโค้ช)
  const meId = meetingCoachId();
  const submitted = snap.docs.some((d) => !d.data().coachId || d.data().coachId === meId);
  if (!eventReminder({ now, submitted })) return null;
  const leftText = probe.state === "overdue" ? "เลยกำหนดแล้ว" : probe.daysLeft > 0 ? `เหลืออีก ${probe.daysLeft} วัน` : "ครบกำหนดวันนี้";
  return { monthLabel: eventMonthLabel(probe.month), deadlineLabel: deadlineLabel(probe.month), leftText, overdue: probe.state === "overdue" };
}

// ข้อความจากผู้ดูแลระบบถึงทีมนี้ที่ยังไม่อ่าน (ขึ้นเป็นการ์ดในแถบงาน) — ที่อ่านแล้วไม่แสดงบนหน้า Home
async function collectHomeNotes() {
  if (!myTeam) return [];
  const snap = await getDocs(query(collection(db, "executiveNotes"), where("team", "==", myTeam)));
  const notes = [];
  snap.forEach((d) => notes.push({ id: d.id, ...d.data() }));
  notes.sort((a, b) => noteTime(b) - noteTime(a));
  return notes.filter((n) => !n.read);
}

let homeTodoSeq = 0;
async function refreshHomeTodo() {
  if (!myTeam) return;
  const seq = ++homeTodoSeq; // กลับมาหน้า Home ซ้ำเร็วๆ — ใช้ผลของรอบล่าสุดเท่านั้น
  const quiet = (fallback) => (err) => {
    console.error(err);
    return fallback;
  };
  const hero = (day) =>
    coachHeroHtml({ name: myCoachName, team: myTeam, logoHtml: teamLogoImg(myTeam), ageGroups: myAgeGroups, today: day?.today ?? todayBangkok(), dayLabel: day?.dayLabel, steps: day?.steps });
  homeTodo.innerHTML = `${hero(null)}<p class="text-sm text-slate-400">กำลังโหลดงานวันนี้...</p>`;
  homeTodo.classList.remove("hidden");
  homeShortcuts.innerHTML = coachShortcutsHtml();
  const [day, event, meetingTasks, notes] = await Promise.all([
    collectCoachDay().catch(quiet(null)),
    collectEventReminder().catch(quiet(null)),
    coachMeetingTodoItems(myTeam, meetingCoachId(), myCoachPosition).catch(quiet([])),
    collectHomeNotes().catch(quiet([]))
  ]);
  if (seq !== homeTodoSeq) return;
  const items = buildTodoItems({
    event,
    meetingTasks,
    notes: notes.map((n) => ({ id: n.id, refLabel: n.refLabel, message: n.message, type: n.type, createdBy: n.createdBy, postedAt: notePostedAt(n) }))
  });
  homeTodo.innerHTML = [hero(day), coachStepsHtml(day?.steps ?? null), todoListHtml(items), day ? coachMonthHtml(day.month) : ""].join("");
}
homeShortcuts.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-coach-go]");
  if (btn) COACH_SCREEN_OPENERS[btn.dataset.coachGo]?.();
});

const HOME_TODO_ACTIONS = {
  checkin: () => openCheckinSection(),
  plan: () => openTrainingPlanSection(),
  report: () => openReportSection(),
  event: () => openTeamEvents(),
  meeting: () => openMeetingTasksSection(),
  masc: () => openFootelligenceTest()
};

homeTodo.addEventListener("click", async (e) => {
  const goBtn = e.target.closest("[data-todo-go]");
  if (goBtn) {
    HOME_TODO_ACTIONS[goBtn.dataset.todoGo]?.();
    return;
  }
  const readBtn = e.target.closest("[data-todo-read]");
  if (readBtn) {
    readBtn.disabled = true;
    try {
      await updateDoc(doc(db, "executiveNotes", readBtn.dataset.todoRead), { read: true });
      refreshNotifications(); // กระดิ่งของโค้ชนับข้อความที่ยังไม่อ่าน
      await refreshHomeTodo();
    } catch (err) {
      console.error(err);
      readBtn.disabled = false;
      alert("อัปเดตไม่สำเร็จ: " + err.message);
    }
  }
});
// ---------- เมนูนำทางแบบเลื่อน (Hamburger Drawer) ----------
function openDrawer() {
  renderDrawerItems();
  navDrawerOverlay.classList.remove("hidden");
  navDrawer.classList.remove("nav-drawer-hidden");
}

function closeDrawer() {
  navDrawer.classList.add("nav-drawer-hidden");
  navDrawerOverlay.classList.add("hidden");
}

hamburgerBtn.addEventListener("click", openDrawer);
navDrawerCloseBtn.addEventListener("click", closeDrawer);
navDrawerOverlay.addEventListener("click", closeDrawer);

// ---------- การแจ้งเตือน (เฉพาะผู้ดูแลระบบ — โค้ช/ผู้บริหารทีมมีปุ่มกระดิ่งแต่ยังไม่เปิดใช้งาน) ----------
let currentNotifications = [];

function meetingCoachId() {
  return currentIsAdmin ? adminViewingCoachId : auth.currentUser?.uid || null;
}

// กระดิ่งของโค้ช: แจ้งนัดประชุมโค้ชที่เหลือไม่เกิน 3 วัน (ผู้บริหารทีมยังไม่เปิดใช้งาน)
async function refreshCoachNotifications() {
  if (!myTeam || !meetingCoachId()) return;
  try {
    // นัดประชุม/งานหลังประชุมเป็นรายการหลัก (ผิดพลาด = ไม่แสดงกระดิ่ง) ส่วนสมุดพก/รอบทดสอบ/ข้อความจากผู้ดูแลเป็นรายการเสริม — โหลดไม่ได้ก็ข้ามรายการนั้น
    const today = todayBangkok();
    const quiet = (p) => p.catch((err) => (console.error(err), []));
    const [meetingItems, windows, rounds, notes] = await Promise.all([
      loadCoachMeetingNotifications(myTeam, meetingCoachId(), myCoachPosition),
      quiet(getDocs(collection(db, "athleteResultsWindows")).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })))),
      quiet(getDocs(collection(db, "fitnessRounds")).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })))),
      quiet(getDocs(query(collection(db, "executiveNotes"), where("team", "==", myTeam))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))))
    ]);
    currentNotifications = [
      ...meetingItems,
      athleteResultsNotification(windows, myTeam, today),
      fitnessRoundNotification(rounds, today),
      unreadNotesNotification(notes)
    ].filter(Boolean);
    renderAdminNotifications(notificationList, currentNotifications);
    notificationBadge.classList.toggle("hidden", currentNotifications.length === 0);
  } catch (err) {
    console.error(err);
  }
}

async function refreshNotifications() {
  if (!currentIsAdmin) return refreshCoachNotifications();
  if (isStaffSession() && !staffCan(currentStaffPerms, "view")) return; // ต้องอ่านข้อมูลทุกทีมได้จึงตรวจได้
  notificationList.innerHTML = '<p class="text-slate-400 text-sm text-center py-6">กำลังโหลด...</p>';
  try {
    // ทีมหลังบ้านได้เฉพาะเรื่องทีมไม่ส่งแผน ส่วนรายการอื่นเป็นของแอดมินหลัก
    currentNotifications = await (isStaffSession() ? loadStaffNotifications() : loadAdminNotifications());
    renderAdminNotifications(notificationList, currentNotifications);
    const unreadCount = currentNotifications.filter((n) => !n.read).length;
    notificationBadge.classList.toggle("hidden", unreadCount === 0);
    if (centralAdminSpace()) renderCoachNav(); // จำนวนคำขอรออนุมัติบนแถบเมนู
  } catch (err) {
    console.error(err);
    notificationList.innerHTML = `<p class="text-red-600 text-sm text-center py-6">โหลดการแจ้งเตือนไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

notificationBellBtn.addEventListener("click", () => {
  const opening = notificationPanel.classList.contains("hidden");
  notificationPanel.classList.toggle("hidden", !opening);
  if (opening) refreshNotifications();
});
notificationRefreshBtn.addEventListener("click", refreshNotifications);

// "อ่านทั้งหมด" — ปิดปุ่มระหว่างเขียน กันกดซ้ำระหว่างที่ยังเขียน Firestore ไม่เสร็จ
notificationMarkAllReadBtn.addEventListener("click", async () => {
  if (currentNotifications.every((n) => n.read)) return;
  notificationMarkAllReadBtn.disabled = true;
  try {
    await markAllNotificationsRead(currentNotifications);
    await refreshNotifications();
  } catch (err) {
    console.error(err);
    alert("ทำเครื่องหมายว่าอ่านทั้งหมดไม่สำเร็จ: " + err.message);
  } finally {
    notificationMarkAllReadBtn.disabled = false;
  }
});

// การแจ้งเตือนของแอดมินแยกตามทีม: กดรายการของทีมไหนก็เข้าหน้าทีมนั้นตรงหน้าที่เกี่ยวข้องเลย (ไม่โหลดหน้าใหม่)
// รายการที่ไม่ผูกทีม (เช่น คำขอลงทะเบียน) เปิดในทีมที่ดูอยู่ ถ้าไม่ได้อยู่ในทีมใช้ทีมในลิงก์
async function openNotificationTarget(team, screen) {
  if (!TEAMS.includes(team)) return;
  const inSpace = isStaffSession() ? staffSpace() : adminSpace();
  if (inSpace && team === myTeam) return openCoachScreen(screen);
  await enterTeamSpace(team, isStaffSession() ? "staff" : "admin", () => openCoachScreen(screen));
}

// คลิกปุ่ม "✓" ในรายการเพื่อทำเครื่องหมายว่าอ่านแล้วทีละรายการ (event delegation เพราะรายการถูกสร้างใหม่
// ทุกครั้งที่โหลดข้อมูล) กันไม่ให้คลิกไปโดนลิงก์ที่ห่ออยู่ด้วย (preventDefault + stopPropagation)
notificationList.addEventListener("click", async (e) => {
  const teamLink = e.target.closest("a[data-notif-screen]");
  if (teamLink && !e.target.closest("[data-mark-read-index]") && currentIsAdmin) {
    e.preventDefault();
    notificationPanel.classList.add("hidden");
    const linkTeam = new URLSearchParams(teamLink.getAttribute("href").split("#")[1] || "").get("team");
    await openNotificationTarget(teamLink.dataset.notifTeam || (adminSpace() ? myTeam : linkTeam), teamLink.dataset.notifScreen);
    return;
  }
  // รายการของโค้ชที่ลิงก์ไปหน้าจอในเมนู (#screen=...) เปิดในหน้าเดิมเลย ไม่โหลดหน้าใหม่ (และไม่ทำให้แอดมินที่สวมบทบาทโค้ชหลุดบริบท)
  const link = e.target.closest("a[href]");
  if (link && !e.target.closest("[data-mark-read-index]") && coachNavVisible()) {
    const screen = new URLSearchParams(link.getAttribute("href").split("#")[1] || "").get("screen");
    if (screen && COACH_SCREEN_OPENERS[screen]) {
      e.preventDefault();
      notificationPanel.classList.add("hidden");
      COACH_SCREEN_OPENERS[screen]();
      return;
    }
  }
  const btn = e.target.closest("[data-mark-read-index]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const n = currentNotifications[Number(btn.dataset.markReadIndex)];
  if (!n) return;
  try {
    await markNotificationRead(n.key, n.detail, n.local);
    refreshNotifications();
  } catch (err) {
    console.error(err);
    alert("ทำเครื่องหมายว่าอ่านแล้วไม่สำเร็จ: " + err.message);
  }
});
document.addEventListener("click", (e) => {
  if (notificationPanel.classList.contains("hidden")) return;
  if (notificationPanel.contains(e.target) || notificationBellBtn.contains(e.target)) return;
  notificationPanel.classList.add("hidden");
});

function drawerItem(iconHtml, label, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "drawer-item";
  btn.innerHTML = `<span class="drawer-item-icon">${iconHtml}</span><span>${label}</span>`;
  btn.addEventListener("click", () => {
    closeDrawer();
    onClick();
  });
  return btn;
}

function drawerSectionLabel(html) {
  const div = document.createElement("div");
  div.className = "drawer-section-label";
  div.innerHTML = html;
  return div;
}

function drawerDivider() {
  const div = document.createElement("div");
  div.className = "drawer-divider";
  return div;
}

function goToDashboard() {
  window.location.href = `${window.location.origin}/`;
}

// ผู้ดูแลระบบออกจากโหมด "จัดการทีมแทนโค้ช" กลับไปยังจุดที่พาเข้ามา (ทีละสเต็ป ตาม adminReturnSection —
// เซ็ตไว้เสมอตอนเข้าโหมดนี้ใน enterTeamManagementMode จึงไม่มีทางเป็น null จริงๆ แต่กันไว้ด้วย fallback)
// พร้อมล้าง myTeam ไม่ให้เมนูค้างแสดงเครื่องมือของทีมเดิมหลังออกจากโหมดนี้แล้ว
function exitTeamManagementToAdminPanel() {
  // เข้าโหมดนี้มาจากเมนู Admin/Tools ของหน้าทีม (จัดการทีมแทนโค้ช) = กลับหน้าทีมเดิม ไม่ใช่แผงเดิม
  const back = returnToTeamSpace;
  const toCoachList = adminReturnSection === adminCoachesSection;
  returnToTeamSpace = null;
  // ไม่ได้มาจากหน้าทีมและไม่ได้มาจากรายชื่อโค้ช (เช่น เปิดหน้านี้ใหม่/มาจากหน้าเลือกทีม) = แผงควบคุมคือหน้าเลือกทีม — เดิมเปิดหน้า "จัดการข้อมูลทีม" เก่าที่ไม่ได้โหลดข้อมูลค้าง
  if (!back && !toCoachList) return goToDashboard();
  myTeam = null;
  myAgeGroups = [];
  myCoachPosition = null;
  adminReturnSection = null;
  adminViewingAs = null;
  adminViewingCoachId = null;
  // สลับป้ายบทบาท + ชื่อ/อีเมลกลับเป็นของผู้ดูแลระบบเองตามเดิม (ตรงข้ามกับที่เขียนทับด้วยข้อมูลของโค้ช/
  // ผู้บริหารทีมที่สวมบทบาทไว้ตอนเข้า enterTeamManagementMode / enterExecutiveViewMode)
  coachRoleBadgeEl.textContent = isStaffSession() ? "ทีมหลังบ้าน" : "ผู้ดูแลระบบ";
  coachRoleBadgeEl.className = isStaffSession() ? "badge badge-warning" : "badge badge-info";
  coachNameEl.textContent = adminOwnName;
  coachEmailEl.textContent = adminOwnEmail;
  coachStatusBadgeEl.innerHTML = '<span class="badge badge-success">อนุมัติแล้ว</span>';
  coachTeamEl.textContent = isStaffSession() ? "เข้าถึงตามสิทธิ์ที่ได้รับ" : "เข้าถึงได้ทุกทีม";
  coachAgeGroupsWrap.classList.add("hidden");
  renderDrawerItems();
  // กลับรายชื่อโค้ช: เปิดผ่านฟังก์ชันที่โหลดรายการด้วย (เดิมแค่ยกซ่อนหน้าเลยค้างที่ "กำลังโหลด...")
  if (!back) openAdminCoachesSection();
  else enterTeamSpace(back.team, back.mode, () => openCoachScreen(back.screen || "staff-tools"));
}

// เนื้อหาเมนูปรับตามบทบาทและบริบทปัจจุบัน (โค้ช / ผู้บริหารทีม / ผู้ดูแลระบบ, กำลังจัดการทีมอยู่หรือไม่)
// เมนูหลักของโค้ชถูกวาง 2 ที่: แถบแนวนอนใต้หัวหน้า (คอมพิวเตอร์) และรายการใน ☰ (มือถือ) — ธีมสีทีม/แถบเมนูอัปเดตทุกครั้งที่เมนูถูกวาดใหม่
// (เข้าสู่ระบบ สวมบทบาท/ออกจากบทบาท) และทุกครั้งที่หน้าจอเปลี่ยน (ดู routeObserver ด้านล่าง)
function renderDrawerItems() {
  renderDrawerItemsInner();
  // หน้าทีมของแอดมิน/ทีมหลังบ้านบนจอกว้างใช้ปุ่มเปลี่ยนทีม/ออกจากระบบที่หัวหน้าแทน ☰ (CSS: body.team-top-nav) — มือถือยังมี ☰ เพราะเมนูหลักอยู่ในนั้น
  // แอดมินที่เข้าไปดูในฐานะโค้ช/ผู้บริหารก็ใช้หัวหน้าแบบเดียวกัน: ปุ่มกลับ (หน้าทีมเดิมหรือแผงควบคุม) + ออกจากระบบ ผู้บริหารมีปุ่มเปลี่ยนทีมด้วย
  const adminViewing = currentIsAdmin && !!myTeam && (execSpace() || !teamSpace());
  document.body.classList.toggle("team-top-nav", adminSpace() || staffSpace() || adminViewing);
  document.body.classList.toggle("top-nav-switch", adminSpace() || staffSpace() || (adminViewing && execSpace()));
  document.body.classList.toggle("top-nav-back", adminViewing);
  headerBackBtn.innerHTML = `${icon("chevron-left")} ${returnToTeamSpace ? "กลับหน้าทีม" : "กลับแผงควบคุม"}`;
  applyTeamTheme(coachNavVisible() ? myTeam : null);
  renderCoachNav();
}

function renderDrawerItemsInner() {
  // ซิงก์ป้ายบทบาทจากแถบข้อมูลโค้ช (coach-bar) เข้ามาในลิ้นชักด้วย เพราะกำหนดค่าหลังจุดที่เรียก
  // renderCoachProfile() เสมอ (renderDrawerItems ถูกเรียกทีหลังในทุกกรณี จึงอ่านค่าล่าสุดได้ตรงกัน)
  navDrawerRoleBadgeEl.innerHTML = coachRoleBadgeEl.outerHTML;
  navDrawerItems.innerHTML = "";

  if (currentIsAdmin) {
    if (teamSpace()) {
      navDrawerItems.appendChild(drawerSectionLabel(`ทีม: ${teamLogoImg(myTeam)}${myTeam}`));
      // หน้าทีมของทีมหลังบ้านมีแค่เมนู 9 รายการแบบใหม่ (แถบเมนูบนคอมพิวเตอร์ / รายการนี้บนมือถือ) — เครื่องมือแผงผู้ดูแลเดิมไม่แสดงที่นี่
      // เข้าถึงได้จากลิ้นชัก ☰ ของหน้าเลือกทีม (กด "เปลี่ยนทีม")
      appendCoachMenuToDrawer();
      navDrawerItems.appendChild(drawerDivider());
      // แอดมินที่ดูในมุมมองผู้บริหาร: ทางกลับ (หน้าทีมเดิมถ้ามาจากหน้าทีม ไม่งั้นแผงผู้ดูแล)
      if (execSpace()) {
        navDrawerItems.appendChild(drawerItem(icon("shield"), returnToTeamSpace ? "กลับหน้าทีม" : "กลับแผงควบคุมผู้ดูแลระบบ", exitTeamManagementToAdminPanel));
      }
      navDrawerItems.appendChild(drawerItem(icon("refresh"), "เปลี่ยนทีม", goToDashboard));
    } else if (myTeam) {
      navDrawerItems.appendChild(drawerSectionLabel(`จัดการทีม: ${teamLogoImg(myTeam)}${myTeam}`));
      appendCoachMenuToDrawer();
      navDrawerItems.appendChild(drawerDivider());
      navDrawerItems.appendChild(drawerItem(icon("shield"), returnToTeamSpace ? "กลับหน้าทีม" : "กลับแผงควบคุมผู้ดูแลระบบ", exitTeamManagementToAdminPanel));
    } else {
      // เมนูของแผงผู้ดูแลระบบ: แอดมินหลักเห็นครบ ทีมหลังบ้านเห็นเฉพาะที่มีสิทธิ์ (ซ่อนเมนูอย่างเดียว — ตัวบังคับจริงคือกฎ Firestore)
      navDrawerItems.appendChild(drawerSectionLabel(isStaffSession() ? "ทีมหลังบ้าน" : "ผู้ดูแลระบบ"));
      // ทีมหลังบ้านที่มีสิทธิ์ view ใช้หน้าทีมแบบใหม่ — ไม่แสดงรายการเครื่องมือเดิม (เหลือทางกลับไปเลือกทีม) ส่วนบัญชีที่ไม่มีสิทธิ์ view
      // (เช่น มีแค่ meetings/coaches) ไม่มีหน้าเลือกทีม จึงยังใช้รายการนี้เป็นทางเข้าเครื่องมือของตัวเอง
      // แอดมินหลักก็เช่นกัน: เครื่องมือทั้งหมดอยู่ในเมนู Admin ของหน้าทีมแล้ว
      if (!isStaffSession() || staffCan(currentStaffPerms, "view")) {
        navDrawerItems.appendChild(drawerItem(icon("refresh"), "เลือกทีม", goToDashboard));
        return;
      }
      const adminItems = [
        ["coaches", "users", "รายชื่อโค้ชในระบบ", openAdminCoachesSection],
        ["player-audit", "search", "ตรวจสอบข้อมูลนักกีฬาที่ผิดปกติ", openAdminPlayerAuditSection],
        ["progress", "trending-up", "ความคืบหน้าเช็คชื่อรายวัน", openAdminProgressSection],
        ["approvals", "file-text", "คำขอลงทะเบียนรออนุมัติ", openAdminApprovalsSection],
        ["matches", "football", "รายงานผลการแข่งขันทั้งหมด", openAdminMatchesSection],
        ["injuries", "heart-pulse", "รายงานอาการบาดเจ็บทั้งหมด", openAdminInjuriesSection],
        ["dashboard", "bar-chart", "เลือกทีมเพื่อดู Dashboard", goToDashboard],
        ["print", "printer", "พิมพ์สรุปผลงานโค้ช", openAdminPrintSection],
        ["report-card", "book", "สมุดพกนักกีฬา", openAdminReportCardSection],
        ["masc-rounds", "dna", "กำหนดรอบการประเมิน MASC", openAdminMascRoundsSection],
        ["meetings", "calendar", "นัดประชุมโค้ชรายสัปดาห์", openAdminMeetingsSection],
        ["fitness-rounds", "trending-up", "รอบทดสอบสมรรถภาพ", openAdminFitnessRoundsSection],
        ["athlete-windows", "book", "เปิดสมุดพกให้โค้ช", openAdminAthleteWindowsSection],
        ["staff-announcements", "bell", "ประกาศถึงทีมหลังบ้าน", openAdminStaffAnnouncementsSection],
        ["development", "trending-up", "พัฒนาการนักกีฬา", () => (window.location.href = "./development.html")]
      ];
      for (const [feature, iconName, label, handler] of adminItems) {
        // "development" (หน้าพัฒนาการนักกีฬา) เป็นของแอดมินหลักเท่านั้น — ไม่อยู่ในตารางสิทธิ์ของทีมหลังบ้าน
        if (feature === "development" ? isStaffSession() : !adminCan(feature)) continue;
        navDrawerItems.appendChild(drawerItem(icon(iconName), label, handler));
      }
    }
    return;
  }

  if (myTeam) {
    navDrawerItems.appendChild(drawerSectionLabel(`ทีม: ${teamLogoImg(myTeam)}${myTeam}`));
    appendCoachMenuToDrawer();
    return;

  }

  // กรณีที่ยังไม่ทราบทีม (ผู้บริหารทีมมีทีมเสมอ จึงใช้เมนูหน้าทีมด้านบน)
  navDrawerItems.appendChild(drawerSectionLabel("เมนู"));
  navDrawerItems.appendChild(drawerItem(icon("bar-chart"), "Dashboard", goToDashboard));
}

// ---------- เมนูหลักของโค้ช 9 รายการ (รายการและการจับคู่หน้าจออยู่ที่ coach-menu.js) ----------
const COACH_SCREEN_OPENERS = {
  instruction: () => openInstructionSection(),
  "attendance-grid": () => openAttendanceGrid(),
  players: () => openPlayerGallery(),
  checkin: () => openCheckinSection(),
  daily: () => showDaily(),
  "training-plan": () => openTrainingPlanLanding(),
  plan: () => openTrainingPlanSection(),
  "plan-data": () => openPlanData(),
  report: () => openReportSection(),
  "report-data": () => openReportData(),
  "training-library": () => openTrainingLibrary(),
  match: () => openMatchDataLanding(), // ฟอร์มรายงานผลเดิมถูกแทนที่ด้วย Match Data แล้ว
  "match-data": () => openMatchDataLanding(),
  "match-form": () => openMatchForm(),
  "match-history": () => openMatchHistory(),
  "match-sheet": () => openMatchHistory(),
  injury: () => openInjuryReportSection(),
  fitness: () => openFitnessEntrySection(),
  evaluation: () => openEvaluationLanding(),
  "physical-test": () => openPhysicalTestLanding(),
  "physical-instruction": () => openPhysicalInstruction(),
  "physical-form": () => openPhysicalForm(),
  "athlete-results": () => openAthleteResultsSection(),
  profile: () => openProfileSection(),
  "injury-menu": () => openInjuryMenu(),
  "injury-results": () => openInjuryResults(),
  "team-events": () => openTeamEvents(),
  "footelligence-test": () => openFootelligenceTest(),
  "meeting-menu": () => openMeetingMenu(),
  "meeting-next": () => openMeetingNext(),
  "meeting-tasks": () => openMeetingTasksSection(),
  "meeting-history": () => openMeetingHistory(),
  "staff-home": () => openStaffHome(),
  "staff-attendance-menu": () => openStaffAttendanceMenu(),
  "staff-tools": () => openStaffTools(),
  "team-dashboard": () => openStaffDashboard(),
  "staff-coaches": () => openStaffCoaches(),
  "staff-meeting": () => openAdminMeetingsSection()
};

// Footelligence Test (MASC) แสดงในกรอบเมนูเลย (ฝัง masc.html) — ผู้ดูแลระบบที่สวมบทบาทโค้ชแนบรุ่นอายุ/ตำแหน่งของโค้ชคนนั้นไปด้วย เพื่อให้เห็นรายชื่อตรงกับที่โค้ชเห็นจริง
function openFootelligenceTest() {
  hideAllScreens();
  footelligenceTestSection.classList.remove("hidden");
  const params = currentIsAdmin ? { team: myTeam, ageGroups: myAgeGroups.join(","), coachPosition: myCoachPosition } : {};
  showEmbedded(footelligenceTestFrame, "masc.html", params);
}

// สมุดพก (Athlete Results) ของช่วงที่เลือก แสดงใต้ตัวเลือกในหน้า Athlete Results (ฝัง report-card.html โหลดใหม่ทุกครั้งที่กดเปิด)
function openReportCardFrame({ team, ageGroup, start, end }) {
  showEmbedded(athleteResultsFrame, "report-card.html", { team, ageGroup, start, end }, { reload: true });
  athleteResultsFrame.scrollIntoView({ behavior: "smooth", block: "start" });
}
// เมนูที่ใช้อยู่ตอนนี้: ทีมหลังบ้านในหน้าทีม = เมนู 9 รายการของตัวเอง (staff-menu.js) ที่เหลือ = เมนูโค้ช
// หน้าทีมแบบใหม่มี 2 แบบ: ทีมหลังบ้าน (adminViewingAs = "staff", ดูอย่างเดียว) และแอดมินหลัก (adminViewingAs = "admin-space", ดู/แก้ได้ครบ)
// teamSpace = ทั้งสองแบบ (แถบตัวกรองรุ่น เมนูของหน้าทีม) · staffSpace = เฉพาะทีมหลังบ้าน (ซ่อนปุ่มแก้/ลบ และข้อมูลส่วนตัว) · adminSpace = เฉพาะแอดมิน
const teamSpace = () => !!myTeam && (adminViewingAs === "staff" || adminViewingAs === "admin-space" || adminViewingAs === "exec-space");
const staffSpace = () => isStaffSession() && !!myTeam && adminViewingAs === "staff";
const adminSpace = () => !isStaffSession() && !!myTeam && adminViewingAs === "admin-space";
// ผู้บริหารทีม (adminViewingAs = "exec-space"): บัญชีผู้บริหารจริง หรือแอดมินที่ดูในมุมมองผู้บริหาร — ทีมเดียว ดูอย่างเดียว
const execSpace = () => !!myTeam && adminViewingAs === "exec-space";
// หน้าทีมที่ดูอย่างเดียว (ทีมหลังบ้านและผู้บริหาร): ซ่อนปุ่มแก้/ลบ/เพิ่มของโค้ช และข้อมูลผู้ปกครอง/สุขภาพของนักกีฬา
const viewOnlySpace = () => staffSpace() || execSpace();
const activeMenu = () => (staffSpace() ? staffMenuFor(currentStaffPerms) : execSpace() ? EXEC_TEAM_MENU : adminSpace() ? ADMIN_TEAM_MENU : COACH_MENU);

// เมนูของโค้ชใช้ตอนมีทีมที่ดูแลอยู่ (โค้ชจริง หรือผู้ดูแลระบบ/ทีมหลังบ้านที่สวมบทบาทโค้ช) — โหมดผู้บริหารทีมไม่ใช้
function coachNavVisible() {
  return !!myTeam;
}

function currentScreenKey() {
  const key = ROUTE_SCREENS.find((s) => !s.el.classList.contains("hidden"))?.key ?? null;
  // หน้านัดประชุมของผู้ดูแล (meetings) คือเมนู Meeting ของหน้าทีมหลังบ้าน
  return teamSpace() && key === "meetings" ? "staff-meeting" : key;
}

// เมนูย่อยของเมนูหนึ่ง (ทีมหลังบ้านไม่เห็น MASC เหมือนเดิม)
function coachChildren(menu) {
  return (menu.children || []).filter((c) => !(c.screen === "footelligence-test" && isStaffSession()) && !(c.screen === "training-library" && !libraryVisible()));
}

// คลังแผนกลาง: ก่อนเปิดให้โค้ช มีแต่แอดมินหลัก (แผงกลางและหน้าทีม) ที่เห็น — ดูในมุมมองโค้ชก็ไม่เห็นเหมือนโค้ชจริง
function libraryVisible() {
  return LIBRARY_OPEN_TO_COACHES || (currentIsAdmin && !isStaffSession() && (!myTeam || adminViewingAs === "admin-space"));
}

function openCoachMenuItem(key) {
  const menu = menuItem(key, activeMenu());
  if (menu) COACH_SCREEN_OPENERS[menu.screen]?.();
}

function menuBadgeHtml(key) {
  return key === "meeting" && meetingTaskCount > 0 ? ` <span class="badge badge-warning">${meetingTaskCount}</span>` : "";
}

function appendCoachMenuToDrawer() {
  const wrap = document.createElement("div");
  wrap.className = "coach-drawer-menu";
  const active = menuKeyForScreen(currentScreenKey(), activeMenu());
  const screen = currentScreenKey();
  for (const menu of activeMenu()) {
    const btn = drawerItem(icon(menu.icon), `${menu.label}<span class="drawer-hint">${menu.hint}</span>${menuBadgeHtml(menu.key)}`, () => openCoachMenuItem(menu.key));
    if (menu.key === active) btn.classList.add("active");
    wrap.appendChild(btn);
    for (const child of coachChildren(menu)) {
      const sub = drawerItem("", child.disabled ? `${child.label} <span class="badge badge-warning">เร็วๆ นี้</span>` : child.label, child.disabled ? () => {} : COACH_SCREEN_OPENERS[child.screen]);
      sub.classList.add("drawer-subitem");
      if (child.disabled) sub.classList.add("coach-subtab-off");
      if (childMatchesScreen(child, screen)) sub.classList.add("active");
      wrap.appendChild(sub);
      // เมนูย่อยชั้นที่ 2 (Physical Test → Instruction / Testing Form / Data Entry) เยื้องเข้าไปอีกชั้น
      for (const grand of child.children || []) {
        const sub2 = drawerItem("", grand.label, COACH_SCREEN_OPENERS[grand.screen]);
        sub2.classList.add("drawer-subitem", "drawer-subitem2");
        if (childMatchesScreen(grand, screen)) sub2.classList.add("active");
        wrap.appendChild(sub2);
      }
    }
  }
  navDrawerItems.appendChild(wrap);
}

// หน้าตั้งค่ารวม = ผู้ดูแลระบบ/ทีมหลังบ้านที่ไม่ได้อยู่ในหน้าทีม — ใช้โครงเดียวกับหน้าทีม (แถบบน + แถบเมนู) แทนการ์ดบัญชีและปุ่ม ☰
const centralAdminSpace = () => currentIsAdmin && !myTeam && !!auth.currentUser && !auth.currentUser.isAnonymous;

function renderCentralNav(central) {
  document.body.classList.toggle("central-space", central);
  coachTabbar.classList.toggle("is-central", central);
  headerSwitchTeamBtn.innerHTML = central ? `${icon("home")} หน้าเลือกทีม` : `${icon("refresh")} เปลี่ยนทีม`;
  if (!central) return;
  coachBar.classList.add("coach-bar-off");
  coachTabbarInner.innerHTML = centralTabsHtml({
    tools: ALL_SCHOOL_TOOLS.filter((t) => adminCan(t.feature)),
    active: currentScreenKey(),
    pending: currentNotifications.find((n) => n.key === "pending_accounts")?.count ?? 0
  });
  const current = coachTabbarInner.querySelector(".active");
  if (current) coachTabbarInner.scrollLeft = current.offsetLeft - coachTabbarInner.offsetLeft - 16; // จอแคบ: ให้เห็นเมนูที่เลือกอยู่
}

function renderCoachNav() {
  renderCoachTabs();
  renderCentralNav(centralAdminSpace());
  document.body.classList.toggle("staff-space", viewOnlySpace());
  document.body.classList.toggle("team-space", teamSpace());
  renderStaffFilter();
}

function renderCoachTabs() {
  const visible = coachNavVisible();
  coachTabbar.classList.toggle("is-on", visible);
  // การ์ดชื่อโค้ช (coach-bar) ไม่แสดงในหน้าของเมนูโค้ช — ข้อมูลอยู่ที่เมนู Profile (ยังอยู่ใน DOM เพราะลิ้นชักดึงชื่อ/ป้ายบทบาทจากที่นี่)
  coachBar.classList.toggle("coach-bar-off", visible);
  if (!visible) {
    coachTabbarInner.innerHTML = "";
    return;
  }
  const screen = currentScreenKey();
  const active = menuKeyForScreen(screen, activeMenu());
  const tabs = activeMenu().map((menu) => {
    const cls = menu.key === active ? "coach-tab active" : "coach-tab";
    return `<button type="button" class="${cls}" data-menu="${menu.key}" title="${escapeHtml(menu.hint)}">${icon(menu.icon)} ${menu.label}${menuBadgeHtml(menu.key)}</button>`;
  });
  coachTabbarInner.innerHTML = tabs.join("");
}

coachTabbarInner.addEventListener("click", (e) => {
  const central = e.target.closest("[data-central]");
  if (central) {
    const open = { ...TOOL_OPENERS, meetings: openAdminMeetingsSection, "training-library": () => openTrainingLibrary() }[central.dataset.central];
    return open?.();
  }
  const btn = e.target.closest("[data-menu]");
  if (!btn) return;
  openCoachMenuItem(btn.dataset.menu);
});

// ---------- Match Data (เมนู 6) ----------
let pendingMatchDayAgeGroup = null; // รุ่นที่ให้ Match Day เปิดก่อน (ตอนกด "แก้ไขใน Match Day" จากรายงานผล)

function openMatchDataLanding() {
  hideAllScreens();
  matchDataSection.classList.remove("hidden");
}
function openMatchForm() {
  hideAllScreens();
  matchFormSection.classList.remove("hidden");
  showMatchForm();
}
function openMatchHistory() {
  hideAllScreens();
  matchHistorySection.classList.remove("hidden");
  showMatchHistory();
}

// กดแก้ไขจากรายงานผล: ไปหน้า Attendance Check ของวันนั้น เลือก Match Day และเปิดรุ่นอายุของนัดนั้น
async function openMatchDayFor(date, ageGroup) {
  openCheckinSection();
  dateInput.value = date;
  pendingMatchDayAgeGroup = ageGroup;
  await chooseDayType("match");
}

initMatchData({
  team: () => myTeam,
  ageGroups: () => myAgeGroups,
  renderHistoryAge: (counts) => renderAgeBrowse(matchHistoryAge, counts, "นัด"),
  open: (screen) => (screen === "match-form" ? openMatchForm() : openMatchHistory()),
  show: (screen) => {
    hideAllScreens();
    (screen === "match-sheet" ? matchSheetSection : matchHistorySection).classList.remove("hidden");
  },
  editMatchDay: openMatchDayFor,
  ensureSession: (date) => findOrCreateSession(date)
});

for (const btn of document.querySelectorAll("[data-match-data-back]")) btn.addEventListener("click", openMatchDataLanding);

// ---------- Attendance (เมนู 4): ตารางเช็คชื่อรายเดือนของรุ่นอายุที่โค้ชดูแล — ตรรกะ/สีอยู่ที่ attendance-grid.js ----------
let attendanceGridMonth = "";
let attendanceGridData = null; // { attendanceRecords, sessions, matchReports, coaches } ของเดือนที่โหลดล่าสุด

function renderAttendanceGridView() {
  const groups = ageGroupsOf(players);
  if (groups.length === 0) {
    attendanceGridAgeSelect.innerHTML = "";
    attendanceGridWrap.innerHTML = '<p class="px-4 py-6 text-center text-slate-400 text-sm">ยังไม่มีนักกีฬาในความดูแล</p>';
    attendanceGridCoachLabel.textContent = "สรุปการเข้าซ้อมรายเดือน";
    return;
  }
  const keep = groups.includes(attendanceGridAgeSelect.value) ? attendanceGridAgeSelect.value : groups[0];
  attendanceGridAgeSelect.innerHTML = groups.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");
  attendanceGridAgeSelect.value = keep;
  // ทีมหลังบ้าน: ตัวกรองรุ่นอยู่บนแถบหลัก — ไม่มีตัวเลือกรุ่นในหน้านี้ รวมทุกรุ่น = วางตารางทีละรุ่นต่อกัน
  const shown = teamSpace() ? groups : [keep];
  const coaches = (attendanceGridData.coaches || []).filter((c) => (c.ageGroups || []).some((g) => shown.includes(g)));
  attendanceGridCoachLabel.textContent =
    coaches.length > 0 ? `โค้ชผู้รับผิดชอบ: ${coaches.map((c) => `${c.name ?? "-"} (${coachPositionLabel(c.coachPosition)})`).join(", ")}` : "สรุปการเข้าซ้อมรายเดือน";
  attendanceGridWrap.innerHTML = shown
    .map((g) => {
      const grid = buildAttendanceGrid({
        month: attendanceGridMonth,
        ageGroup: g,
        players: filterAndSortPlayers(players, { ageGroup: g, sort: "number" }),
        attendanceRecords: attendanceGridData.attendanceRecords,
        sessions: attendanceGridData.sessions,
        matchReports: attendanceGridData.matchReports,
        weekdays: TEAM_TRAINING_WEEKDAYS[myTeam],
        today: todayBangkok()
      });
      return `${shown.length > 1 ? `<h3 class="section-title px-4 pt-3">${escapeHtml(g)}</h3>` : ""}${gridHtml(grid)}`;
    })
    .join("");
}

async function loadAttendanceGrid() {
  attendanceGridMonthLabel.textContent = thaiMonthLabel(attendanceGridMonth);
  const team = myTeam;
  const month = attendanceGridMonth;
  const key = `att-grid:${team}:${month}`;
  if (!cacheHas(key)) {
    attendanceGridStatus.textContent = "กำลังโหลด...";
    attendanceGridWrap.innerHTML = '<p class="px-4 py-6 text-center text-slate-400 text-sm">กำลังโหลด...</p>';
  }
  try {
    const { start, end } = monthDateRange(month);
    await swr(
      key,
      async () => {
        const [attSnap, sessionSnap, matchSnap, coachSnap] = await Promise.all([
          getDocs(teamDateRangeQuery("attendance", team, start, end)),
          getDocs(teamDateRangeQuery("sessions", team, start, end)),
          getDocs(teamDateRangeQuery("matchReports", team, start, end)),
          getDocs(query(collection(db, "coaches"), where("team", "==", team), where("role", "==", "coach")))
        ]);
        return {
          attendanceRecords: attSnap.docs.map((d) => d.data()),
          sessions: sessionSnap.docs.map((d) => d.data()),
          matchReports: matchSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
          coaches: coachSnap.docs.map((d) => d.data())
        };
      },
      (data) => {
        if (team !== myTeam || month !== attendanceGridMonth) return; // สลับทีม/เดือนไปแล้ว
        attendanceGridData = data;
        attendanceGridStatus.textContent = "";
        renderAttendanceGridView();
      }
    );
  } catch (err) {
    console.error(err);
    attendanceGridStatus.textContent = "";
    attendanceGridWrap.innerHTML = `<p class="px-4 py-6 text-center text-red-600 text-sm">โหลดข้อมูลไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

function openAttendanceGrid() {
  hideAllScreens();
  attendanceGridSection.classList.remove("hidden");
  attendanceGridLegend.innerHTML = legendHtml();
  renderPlayerAgeBrowse(attendanceGridAge);
  if (!attendanceGridMonth) attendanceGridMonth = thisMonthBangkok();
  loadAttendanceGrid();
}

attendanceGridPrevBtn.addEventListener("click", () => {
  attendanceGridMonth = addMonthsToMonth(attendanceGridMonth, -1);
  loadAttendanceGrid();
});
attendanceGridNextBtn.addEventListener("click", () => {
  attendanceGridMonth = addMonthsToMonth(attendanceGridMonth, 1);
  loadAttendanceGrid();
});
attendanceGridAgeSelect.addEventListener("change", () => {
  if (attendanceGridData) renderAttendanceGridView();
});

function openInstructionSection() {
  hideAllScreens();
  instructionSection.classList.remove("hidden");
}

function populateTeamSelect(selectEl, placeholder) {
  selectEl.innerHTML =
    (placeholder ? `<option value="">${placeholder}</option>` : "") +
    TEAMS.map((t) => `<option value="${t}">${t}</option>`).join("");
}

// ฟังก์ชันเปิดแต่ละหน้าย่อยของผู้ดูแลระบบ แยกเป็นชื่อฟังก์ชันเดี่ยวๆ (ไม่ใช่ arrow function มืดในปุ่มการ์ดตรงๆ)
// เพื่อให้เรียกได้ทั้งจากการ์ดในหน้าแผงควบคุม และจากรายการเมนูใน nav drawer โดยตรง
function openAdminCoachesSection() {
  hideAllScreens();
  adminCoachesSection.classList.remove("hidden");
  loadCoachDirectory();
}

// เปิดตรงไปยังโค้ช/ผู้บริหารทีมคนที่ระบุ (มาจากผลค้นหาชื่อในหน้า Dashboard: #admin=coach&id=<coachId>)
// สวมบทบาทเข้าไปดูหน้าจอของคนนั้นทันทีเหมือนคลิกชื่อในรายชื่อโค้ช — ถ้าหา id นี้ไม่เจอหรือไม่มี id แนบมา
// ให้ fallback ไปหน้ารายชื่อโค้ชทั้งหมดแทน
async function openAdminCoachDeepLink() {
  const coachId = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("id");
  if (!coachId) {
    openAdminCoachesSection();
    return;
  }
  try {
    const snap = await getDoc(doc(db, "coaches", coachId));
    if (!snap.exists()) {
      openAdminCoachesSection();
      return;
    }
    const coach = { id: snap.id, ...snap.data() };
    if (coach.role === "executive") {
      enterExecutiveViewMode(coach.team, adminCoachesSection, coach);
    } else if (coach.role === "coach") {
      enterTeamManagementMode(coach.team, adminCoachesSection, coach);
    } else {
      openAdminCoachesSection();
    }
  } catch (err) {
    console.error(err);
    openAdminCoachesSection();
  }
}

function openAdminProgressSection() {
  hideAllScreens();
  adminProgressSection.classList.remove("hidden");
  if (!progressDateInput.value) {
    progressDateInput.value = todayBangkok();
  }
  loadDailyProgress(progressDateInput.value);
}

function openAdminApprovalsSection() {
  hideAllScreens();
  adminApprovalsSection.classList.remove("hidden");
  loadPendingApprovals();
}

// ผู้ดูแลระบบเห็นข้อมูลได้ทุกทีมอยู่แล้ว (isAdmin() ไม่ผูกกับ resource.data ใน Firestore rules) จึง query
// แบบไม่กรอง team ได้เลย ต่างจากหน้าของโค้ชที่ต้อง where("team","==",myTeam) เสมอ
async function loadAdminMatchList() {
  adminMatchListBody.innerHTML =
    '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  const snap = await getDocs(collection(db, "matchReports"));
  const reports = [];
  snap.forEach((d) => reports.push(d.data()));
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  if (reports.length === 0) {
    adminMatchListBody.innerHTML =
      '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">ยังไม่มีรายการแข่งขันจากทีมใดเลย</td></tr>';
    return;
  }

  adminMatchListBody.innerHTML = reports
    .map(
      (m) => `
      <tr>
        <td class="emphasis">${teamLogoImg(m.team)}${escapeHtml(m.team ?? "-")}</td>
        <td>${escapeHtml(m.date ?? "-")}</td>
        <td>${escapeHtml(m.opponent ?? "-")}</td>
        <td>${escapeHtml(m.competitionType ?? "-")}</td>
        <td>${escapeHtml(m.ageGroup ?? "-")}</td>
        <td>${matchResultBadge(m.result)}</td>
        <td class="emphasis">${m.scoreUs} - ${m.scoreThem}</td>
        <td>${escapeHtml(m.competition ?? "-")}</td>
      </tr>`
    )
    .join("");
  applyDataLabels(adminMatchListBody);
}

async function loadAdminInjuryList() {
  adminInjuryListBody.innerHTML =
    '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  const snap = await getDocs(collection(db, "injuryReports"));
  const reports = [];
  snap.forEach((d) => reports.push(d.data()));
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  if (reports.length === 0) {
    adminInjuryListBody.innerHTML =
      '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">ไม่มีรายงานอาการบาดเจ็บจากทีมใดเลย</td></tr>';
    return;
  }

  adminInjuryListBody.innerHTML = reports
    .map(
      (inj) => `
      <tr>
        <td class="emphasis">${teamLogoImg(inj.team)}${escapeHtml(inj.team ?? "-")}</td>
        <td>${escapeHtml(inj.date ?? "-")}</td>
        <td>${escapeHtml(inj.playerName ?? "-")}</td>
        <td>${escapeHtml(inj.ageGroup ?? "-")}</td>
        <td>${escapeHtml(inj.description ?? "-")}</td>
        <td>${injurySeverityBadge(inj.severity)}</td>
        <td>${injuryStatusBadge(inj.status)}</td>
        <td>${escapeHtml(inj.expectedReturn ?? "-")}</td>
      </tr>`
    )
    .join("");
  applyDataLabels(adminInjuryListBody);
}

function openAdminMatchesSection() {
  hideAllScreens();
  adminMatchesSection.classList.remove("hidden");
  loadAdminMatchList();
}

function openAdminInjuriesSection() {
  hideAllScreens();
  adminInjuriesSection.classList.remove("hidden");
  loadAdminInjuryList();
}

function openAdminManageTeamSection() {
  hideAllScreens();
  adminManageTeamSection.classList.remove("hidden");
  populateTeamSelect(adminTeamSelect, null);
}

function openAdminDashboardSection() {
  hideAllScreens();
  adminDashboardSection.classList.remove("hidden");
  // มีตัวเลือก "ทุกทีม (ภาพรวม)" เพิ่มจากทีมเดี่ยว เพราะหน้า Dashboard เองตัดตัวเลือกทีมออกไปแล้ว
  // (เลือกทีมได้ที่นี่จุดเดียว)
  adminDashboardTeamSelect.innerHTML =
    '<option value="">-- เลือกทีม --</option>' +
    '<option value="__ALL__">ทุกทีม (ภาพรวม)</option>' +
    TEAMS.map((t) => `<option value="${t}">${t}</option>`).join("");
}

function openAdminPrintSection() {
  hideAllScreens();
  adminPrintSection.classList.remove("hidden");
  populateTeamSelect(adminPrintTeamSelect, null);
  adminPrintAgeGroupSelect.value = "__ALL__";
  // หน้าทีม: ทีมและรุ่นอายุมาจากหน้าทีม/ตัวกรองด้านบน (ซ่อนช่องเลือกของหน้านี้) — เหลือเลือกเดือนอย่างเดียว
  if (teamSpace()) {
    adminPrintTeamSelect.value = myTeam;
    adminPrintAgeGroupSelect.value = staffAgeFilter || "__ALL__";
  }
  if (!adminPrintMonthSelect.value) {
    adminPrintMonthSelect.value = thisMonthBangkok(); // "YYYY-MM" — ค่าเริ่มต้นเป็นเดือนนี้
  }
  adminPrintStatus.textContent = "";
}

adminGeneratePrintBtn.addEventListener("click", () => {
  const team = adminPrintTeamSelect.value;
  if (!team) {
    adminPrintStatus.textContent = "กรุณาเลือกทีมก่อน";
    return;
  }
  const month = adminPrintMonthSelect.value;
  if (!month) {
    adminPrintStatus.textContent = "กรุณาเลือกเดือนก่อน";
    return;
  }
  const ageGroup = adminPrintAgeGroupSelect.value;
  adminPrintStatus.textContent = "";
  // ใช้ path เต็ม "/print.html" (มีนามสกุลไฟล์) เพราะ Vercel (โฮสต์จริง) ไม่รองรับ path แบบไม่มีนามสกุล
  // อัตโนมัติเหมือนเซิร์ฟเวอร์ทดสอบในเครื่อง (จะขึ้น 404) — ไฟล์ .html ยิงตรงได้ทุกที่ ส่วนพารามิเตอร์ใช้ URL
  // hash (#) แทน query string (?) เพราะเซิร์ฟเวอร์ทดสอบในเครื่อง (serve, clean-url) จะ redirect
  // "print.html" ไปเป็น "print" และตัด query string ทิ้งระหว่างทาง แต่ไม่ตัด hash — ใช้ได้ทั้งในเครื่องและบน Vercel
  window.location.href =
    `${window.location.origin}/print.html#team=${encodeURIComponent(team)}` +
    `&ageGroup=${encodeURIComponent(ageGroup)}&month=${encodeURIComponent(month)}`;
});

// เดือนก่อนหน้า n เดือน ในรูปแบบ "YYYY-MM" — ใช้ตั้งค่าเริ่มต้นของช่วงเวลาสมุดพก (3 เดือนล่าสุดนับถึงเดือนนี้)
function monthsAgoStr(n) {
  return monthsAgoBangkok(n);
}

function openAdminReportCardSection() {
  hideAllScreens();
  adminReportCardSection.classList.remove("hidden");
  populateTeamSelect(adminReportCardTeamSelect, null);
  adminReportCardAgeGroupSelect.value = "__ALL__";
  if (!adminReportCardStartSelect.value) {
    adminReportCardStartSelect.value = monthsAgoStr(2); // ค่าเริ่มต้น: ย้อนหลัง 3 เดือนนับถึงเดือนนี้
  }
  if (!adminReportCardEndSelect.value) {
    adminReportCardEndSelect.value = monthsAgoStr(0);
  }
  adminReportCardStatus.textContent = "";
}

adminGenerateReportCardBtn.addEventListener("click", () => {
  const team = adminReportCardTeamSelect.value;
  if (!team) {
    adminReportCardStatus.textContent = "กรุณาเลือกทีมก่อน";
    return;
  }
  const start = adminReportCardStartSelect.value;
  const end = adminReportCardEndSelect.value;
  if (!start || !end) {
    adminReportCardStatus.textContent = "กรุณาเลือกช่วงเวลาให้ครบ";
    return;
  }
  if (start > end) {
    adminReportCardStatus.textContent = "เดือนเริ่มต้นต้องอยู่ก่อนหรือเท่ากับเดือนสิ้นสุด";
    return;
  }
  const ageGroup = adminReportCardAgeGroupSelect.value;
  adminReportCardStatus.textContent = "";
  window.location.href =
    `${window.location.origin}/report-card.html#team=${encodeURIComponent(team)}` +
    `&ageGroup=${encodeURIComponent(ageGroup)}&start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
});

// ---------- ผู้ดูแลระบบ: กำหนดรอบการประเมิน MASC (ช่วงวันที่ + แจ้งเตือนโค้ชทุกทีม) ----------
// รอบเดียวใช้ทั้งองค์กรพร้อมกันทุกทีม (ไม่แยกทีม) ตามที่ตกลงกันไว้ — สถานะคำนวณสดจากวันที่ปัจจุบันเทียบกับ
// startDate/endDate ที่บันทึกไว้ ไม่ต้องมีฟิลด์สถานะแยกเก็บเอง (กันข้อมูลเพี้ยนถ้าเปิดแอปข้ามวันไป)
function mascRoundStatus(round) {
  const todayStr = todayBangkok();
  if (todayStr < round.startDate) return { label: "ยังไม่เริ่ม", className: "badge-neutral" };
  if (todayStr > round.endDate) return { label: "สิ้นสุดแล้ว", className: "badge-neutral" };
  return { label: "กำลังดำเนินการ", className: "badge-success" };
}

// ---------- "รอบแก้ไข" — เปิดรอบเดิมซ้ำ (label เดิม) อีกครั้งด้วยวันที่ใหม่ สำหรับทีม/รุ่นที่ยังประเมินไม่ครบ
// หลังรอบเดิมหมดเขตแล้ว ไม่ต้องมี field แยกในสคีมา เพราะ playerEvaluations ผูกกับ label อยู่แล้ว การเปิดรอบใหม่
// ด้วย label เดิมก็ทำให้ hasActiveMascRound ในหน้า masc.html กลับมาเป็นจริงสำหรับ "ช่วงที่ N" นั้นได้ทันที โดยไม่
// กระทบข้อมูลที่ประเมินครบไปแล้ว (isCorrectionRound เป็นแค่ flag ไว้แสดงผลในตารางประวัติเท่านั้น) ----------
let mascCorrectionRoundLabel = null;

function updateMascRoundStartBtnLabel() {
  adminMascRoundStartBtn.textContent = mascCorrectionRoundLabel
    ? "เปิดรอบแก้ไข (แจ้งเตือนเฉพาะทีม/รุ่นที่ยังค้าง)"
    : "เริ่มรอบประเมิน (แจ้งเตือนทุกทีม)";
}

async function enterMascCorrectionMode(round) {
  mascCorrectionRoundLabel = round.label;
  adminMascRoundPeriodSelect.value = round.label;
  adminMascRoundPeriodSelect.disabled = true;
  adminMascRoundStartInput.value = "";
  adminMascRoundEndInput.value = "";
  adminMascRoundStatus.textContent = "";
  updateMascRoundStartBtnLabel();
  adminMascRoundCorrectionLabel.textContent = mascPeriodName(round.label);
  adminMascRoundCorrectionSummary.innerHTML = '<p class="text-slate-500">กำลังตรวจสอบว่ารุ่นไหนยังประเมินไม่ครบ...</p>';
  adminMascRoundCorrectionNote.classList.remove("hidden");
  adminMascRoundCreateCard.scrollIntoView({ behavior: "smooth", block: "center" });
  try {
    const groups = await computeIncompleteGroupsForLabel(round.label);
    if (groups.length === 0) {
      adminMascRoundCorrectionSummary.innerHTML =
        '<p class="text-emerald-700">ทุกทีมประเมินครบแล้วสำหรับช่วงนี้ — อาจไม่จำเป็นต้องเปิดรอบแก้ไขก็ได้</p>';
      return;
    }
    adminMascRoundCorrectionSummary.innerHTML =
      '<p class="font-medium mb-1.5">รุ่นที่ยังประเมินไม่ครบ:</p><div class="flex flex-wrap gap-1.5">' +
      groups.map((g) => `<span class="badge badge-warning">${teamLogoImg(g.team)}${escapeHtml(g.team)} · ${escapeHtml(g.ageGroup)}: ${g.done}/${g.total}</span>`).join("") +
      "</div>";
  } catch (err) {
    console.error(err);
    adminMascRoundCorrectionSummary.innerHTML = `<p class="text-red-600">ตรวจสอบไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

// หมายเหตุ: ตั้งใจไม่ล้าง adminMascRoundStatus ในนี้ — ตอนบันทึกรอบสำเร็จ ต้องเรียกฟังก์ชันนี้ก่อนตั้งข้อความ
// "บันทึกสำเร็จ ✓" ทีหลัง ถ้ามาล้างในนี้ด้วยจะเผลอลบข้อความสำเร็จทิ้งไปพร้อมกัน จุดที่ต้องล้างสถานะเอง (เปิดหน้าใหม่/
// กดยกเลิก) จึงเซ็ตให้ตรงๆ ที่ตัวเรียกแทน
function exitMascCorrectionMode() {
  mascCorrectionRoundLabel = null;
  adminMascRoundPeriodSelect.disabled = false;
  adminMascRoundPeriodSelect.value = "";
  adminMascRoundStartInput.value = "";
  adminMascRoundEndInput.value = "";
  adminMascRoundCorrectionNote.classList.add("hidden");
  updateMascRoundStartBtnLabel();
}

adminMascRoundCorrectionCancelBtn.addEventListener("click", () => {
  exitMascCorrectionMode();
  adminMascRoundStatus.textContent = "";
});

// ---------- Evaluation (เมนู 7) ----------
function openEvaluationLanding() {
  hideAllScreens();
  evaluationMenuSection.classList.remove("hidden");
}
function openPhysicalTestLanding() {
  hideAllScreens();
  physicalTestMenuSection.classList.remove("hidden");
}
function openPhysicalInstruction() {
  hideAllScreens();
  physicalInstructionSection.classList.remove("hidden");
  showInstruction();
}
function openPhysicalForm() {
  hideAllScreens();
  physicalFormSection.classList.remove("hidden");
  showTestingForm();
}
// ---------- Profile (เมนู 10) ----------
// เอกสารโค้ชที่หน้า Profile แสดง: โค้ชจริง = เอกสารของตัวเอง, แอดมินสวมบทบาท = โค้ชที่เลือก (โหมดจัดการทีมแบบกว้างไม่ระบุตัว = null)
let currentCoachRecord = null;

async function profileTaskCount() {
  const coachId = meetingCoachId();
  if (!myTeam || !coachId) return null;
  const { tasks } = await loadCoachMeetingOverview(myTeam, coachId, myCoachPosition);
  return tasks.filter((t) => t.status.state === "pending" || t.status.state === "overdue").length;
}

function openProfileSection() {
  hideAllScreens();
  profileSection.classList.remove("hidden");
  showProfile();
  showCoachPersonal();
}

initProfile({ record: () => currentCoachRecord, team: () => myTeam, taskCount: profileTaskCount });
initCoachPersonal(document.getElementById("profile-personal"), { record: () => currentCoachRecord, onSaved: () => showProfile() });

function openAthleteResultsSection() {
  hideAllScreens();
  athleteResultsSection.classList.remove("hidden");
  renderPlayerAgeBrowse(athleteResultsAge);
  showAthleteResults();
}

initPhysical({
  team: () => myTeam,
  ageGroups: () => myAgeGroups,
  canBypass: () => currentIsAdmin || execSpace(),
  ageLocked: () => teamSpace(),
  bypassWho: () => (execSpace() ? "ผู้บริหารทีม" : isStaffSession() ? "ทีมหลังบ้าน" : "แอดมิน"),
  openReportCard: openReportCardFrame,
  closeReportCard: () => clearEmbedded(athleteResultsFrame)
});
for (const btn of document.querySelectorAll("[data-eval-nav]")) btn.addEventListener("click", () => COACH_SCREEN_OPENERS[btn.dataset.evalNav]?.());
for (const btn of document.querySelectorAll("[data-eval-back]")) btn.addEventListener("click", openEvaluationLanding);
for (const btn of document.querySelectorAll("[data-physical-back]")) btn.addEventListener("click", openPhysicalTestLanding);

function openFitnessEntrySection() {
  hideAllScreens();
  fitnessEntrySection.classList.remove("hidden");
  openFitnessEntry({
    team: myTeam,
    coachId: auth.currentUser.uid,
    coachName: myCoachName || auth.currentUser.email,
    ageGroups: myAgeGroups,
    isAdmin: currentIsAdmin
  });
}

function openAdminStaffAnnouncementsSection() {
  hideAllScreens();
  adminStaffAnnouncementsSection.classList.remove("hidden");
  openAdminAnnouncements({ authorName: () => adminOwnName });
}

function openAdminAthleteWindowsSection() {
  hideAllScreens();
  adminAthleteWindowsSection.classList.remove("hidden");
  openAdminAthleteWindows({ teams: TEAMS, onlyTeam: teamSpace() ? myTeam : null });
}

function openAdminFitnessRoundsSection() {
  hideAllScreens();
  adminFitnessRoundsSection.classList.remove("hidden");
  openAdminFitnessRounds();
}

function openAdminMeetingsSection() {
  hideAllScreens();
  adminMeetingsSection.classList.remove("hidden");
  // ในหน้าทีม แสดงเฉพาะทีมที่เลือก ทุกรุ่น (ไม่มีแถบรุ่นอายุในหน้านี้ จึงไม่กรองรุ่นแบบซ่อน) — — แผงผู้ดูแลเดิมเห็นทุกทีม
  openAdminMeetings({ staffMode: isStaffSession(), readOnly: execSpace(), team: teamSpace() ? myTeam : null, ageGroup: "" });
}

function openAdminMascRoundsSection() {
  hideAllScreens();
  adminMascRoundsSection.classList.remove("hidden");
  exitMascCorrectionMode();
  adminMascRoundStatus.textContent = "";
  loadMascRounds();
}

// เก็บรอบทั้งหมดที่โหลดล่าสุดไว้ใช้ร่วมกับ dropdown "ดูความคืบหน้าของรอบ" ด้านล่าง กันไม่ต้อง query ซ้ำ
let mascRoundsCache = [];

async function loadMascRounds() {
  adminMascRoundListBody.innerHTML =
    '<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  try {
    const snap = await getDocs(collection(db, "mascRounds"));
    const rounds = [];
    snap.forEach((d) => rounds.push({ id: d.id, ...d.data() }));
    rounds.sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""));
    mascRoundsCache = rounds;
    renderMascRoundList(rounds);
    populateMascProgressRoundSelect(rounds);
  } catch (err) {
    console.error(err);
    adminMascRoundListBody.innerHTML =
      `<tr><td colspan="5" class="px-4 py-6 text-center text-red-600">โหลดไม่สำเร็จ: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// ---------- ผู้ดูแลระบบ: ความคืบหน้าการประเมิน MASC แยกทีม/รุ่น สำหรับรอบที่เลือก ----------
function isEvaluationStarted(ev) {
  return ["M", "A", "S", "C"].some((cat) => (ev.scores?.[cat] || []).some((v) => v !== null && v !== undefined));
}

function populateMascProgressRoundSelect(rounds) {
  if (rounds.length === 0) {
    mascProgressRoundSelect.innerHTML = '<option value="">— ยังไม่มีรอบ —</option>';
    mascProgressTeamTabs.innerHTML = "";
    mascProgressBody.innerHTML = '<p class="text-sm text-slate-400 py-2">ยังไม่เคยกำหนดรอบการประเมิน MASC</p>';
    return;
  }
  mascProgressRoundSelect.innerHTML = rounds
    .map((r) => `<option value="${r.id}">${escapeHtml(mascPeriodName(r.label))} (${escapeHtml(r.startDate)} – ${escapeHtml(r.endDate)}) · ${mascRoundStatus(r).label}</option>`)
    .join("");
  // ค่าเริ่มต้น: รอบที่ "กำลังดำเนินการ" อยู่ตอนนี้ถ้ามี ไม่งั้นใช้รอบล่าสุด (rounds เรียงจากใหม่ไปเก่าอยู่แล้ว)
  const activeRound = rounds.find((r) => mascRoundStatus(r).label === "กำลังดำเนินการ");
  mascProgressRoundSelect.value = (activeRound || rounds[0]).id;
  loadMascProgressBreakdown();
}

mascProgressRoundSelect.addEventListener("change", loadMascProgressBreakdown);

// ดึงรายชื่อนักกีฬาทั้งหมด + สถานะการประเมิน (complete/partial/none) สำหรับ assessmentPeriod หนึ่ง — ใช้ร่วมกัน
// ทั้งตัวแสดงความคืบหน้ารายทีม (loadMascProgressBreakdown) และตัวสรุปรุ่นที่ยังค้างตอนสร้างรอบแก้ไข
// (computeIncompleteGroupsForLabel) กันเขียน query + logic คำนวณสถานะซ้ำสองที่
async function fetchPlayerEvaluationStatusForLabel(label, team = null) {
  const [playersSnap, evalSnap] = await Promise.all([
    getDocs(team ? query(collection(db, "players"), where("team", "==", team)) : collection(db, "players")),
    // กรองด้วย assessmentPeriod (ค่าเป็น label ของรอบ ไม่ใช่ id) ตามโครงสร้างข้อมูลเดิมของ playerEvaluations —
    // ถ้าเคยตั้ง label ซ้ำกันข้ามรอบ (เช่นปีถัดไปใช้ "ช่วงที่ 1" ซ้ำ) การประเมินจากรอบเก่าจะปนมาด้วย เป็น
    // ข้อจำกัดเดิมของระบบเพราะ playerEvaluations ผูกกับ label ไม่ได้ผูกกับ id ของรอบโดยตรง
    getDocs(query(collection(db, "playerEvaluations"), where("assessmentPeriod", "==", label)))
  ]);
  const players = playersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const rank = { complete: 2, partial: 1, none: 0 };
  const statusByPlayerId = new Map();
  evalSnap.forEach((d) => {
    const ev = d.data();
    if (!ev.playerId) return;
    const status = isEvaluationComplete(ev) ? "complete" : isEvaluationStarted(ev) ? "partial" : "none";
    const existing = statusByPlayerId.get(ev.playerId);
    if (!existing || rank[status] > rank[existing]) statusByPlayerId.set(ev.playerId, status);
  });
  return { players, statusByPlayerId };
}

// สรุปรุ่นอายุของแต่ละทีมที่ "ยังประเมินไม่ครบ" สำหรับ assessmentPeriod ที่กำหนด — ใช้ตอนผู้ดูแลระบบกำลังจะสร้าง
// รอบแก้ไข เพื่อให้เห็นก่อนตัดสินใจว่ายังจำเป็นต้องเปิดรอบแก้ไขจริงไหม และแจ้งเตือนเฉพาะทีมที่เกี่ยวข้องเท่านั้น
async function computeIncompleteGroupsForLabel(label) {
  const { players, statusByPlayerId } = await fetchPlayerEvaluationStatusForLabel(label);
  const byTeamAgeGroup = new Map();
  for (const p of players) {
    if (!p.team || !p.ageGroup) continue;
    const key = `${p.team}__${p.ageGroup}`;
    if (!byTeamAgeGroup.has(key)) byTeamAgeGroup.set(key, { team: p.team, ageGroup: p.ageGroup, done: 0, total: 0 });
    const entry = byTeamAgeGroup.get(key);
    entry.total += 1;
    if (statusByPlayerId.get(p.id) === "complete") entry.done += 1;
  }
  return Array.from(byTeamAgeGroup.values())
    .filter((g) => g.done < g.total)
    .sort((a, b) => TEAMS.indexOf(a.team) - TEAMS.indexOf(b.team) || ageGroupNumber(a.ageGroup) - ageGroupNumber(b.ageGroup));
}

async function loadMascProgressBreakdown() {
  const round = mascRoundsCache.find((r) => r.id === mascProgressRoundSelect.value);
  if (!round) {
    mascProgressTeamTabs.innerHTML = "";
    mascProgressBody.innerHTML = "";
    return;
  }
  mascProgressTeamTabs.innerHTML = "";
  mascProgressBody.innerHTML = '<p class="text-sm text-slate-400 py-4 text-center">กำลังโหลด...</p>';
  try {
    // หน้าทีม: ดูความคืบหน้าเฉพาะนักกีฬาของทีมที่เลือก
    const { players, statusByPlayerId } = await fetchPlayerEvaluationStatusForLabel(round.label, teamSpace() ? myTeam : null);

    const byTeam = new Map();
    for (const p of players) {
      if (!p.team) continue;
      if (!byTeam.has(p.team)) byTeam.set(p.team, []);
      byTeam.get(p.team).push(p);
    }
    const teamsPresent = TEAMS.filter((t) => byTeam.has(t));
    if (teamsPresent.length === 0) {
      mascProgressBody.innerHTML = '<p class="text-sm text-slate-400 py-4 text-center">ยังไม่มีนักกีฬาในระบบ</p>';
      return;
    }

    function showTeam(team, btn) {
      for (const tabBtn of mascProgressTeamTabs.children) {
        tabBtn.classList.toggle("btn-primary", tabBtn === btn);
        tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
      }
      renderMascProgressBody(byTeam.get(team) || [], statusByPlayerId);
    }

    for (const team of teamsPresent) {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "btn btn-secondary btn-sm";
      tabBtn.innerHTML = `${teamLogoImg(team)}${team}`;
      tabBtn.addEventListener("click", () => showTeam(team, tabBtn));
      mascProgressTeamTabs.appendChild(tabBtn);
    }
    showTeam(teamsPresent[0], mascProgressTeamTabs.children[0]);
  } catch (err) {
    console.error(err);
    mascProgressBody.innerHTML = `<p class="text-sm text-red-600 py-4 text-center">โหลดไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

// การ์ดแบบเปิด/ปิดได้ (details/summary) หนึ่งใบต่อหนึ่งรุ่นอายุของทีมที่เลือก — เปิดรุ่นแรกให้อัตโนมัติ
// ที่เหลือพับไว้ก่อนกันหน้ายาวเกินไปถ้าทีมมีหลายรุ่น คลิกหัวข้อเพื่อเปิด/ปิดดูรายชื่อได้ทีละรุ่น
function renderMascProgressBody(teamPlayers, statusByPlayerId) {
  const ageGroups = Array.from(new Set(teamPlayers.map((p) => p.ageGroup).filter(Boolean))).sort(
    (a, b) => ageGroupNumber(a) - ageGroupNumber(b)
  );
  if (ageGroups.length === 0) {
    mascProgressBody.innerHTML = '<p class="text-sm text-slate-400 py-4 text-center">ทีมนี้ยังไม่มีนักกีฬา</p>';
    return;
  }
  const nameChip = (p, cls) => `<span class="badge ${cls}">${escapeHtml(p.nickname || p.fullName || "-")}</span>`;
  mascProgressBody.innerHTML = ageGroups
    .map((ag, i) => {
      const groupPlayers = teamPlayers
        .filter((p) => p.ageGroup === ag)
        .sort((a, b) => (a.nickname || a.fullName || "").localeCompare(b.nickname || b.fullName || ""));
      const done = groupPlayers.filter((p) => statusByPlayerId.get(p.id) === "complete");
      const partial = groupPlayers.filter((p) => statusByPlayerId.get(p.id) === "partial");
      const notStarted = groupPlayers.filter((p) => (statusByPlayerId.get(p.id) ?? "none") === "none");
      const total = groupPlayers.length;
      const badgeClass = total > 0 && done.length === total ? "badge-success" : done.length > 0 ? "badge-info" : "badge-neutral";
      const doneChips = done.map((p) => nameChip(p, "badge-success")).join("") || '<span class="masc-progress-empty">— ไม่มี —</span>';
      const pendingChips =
        [...partial.map((p) => nameChip(p, "badge-warning")), ...notStarted.map((p) => nameChip(p, "badge-neutral"))].join("") ||
        '<span class="masc-progress-empty">— ไม่มี —</span>';
      return `
        <details class="masc-progress-group"${i === 0 ? " open" : ""}>
          <summary>
            <span>รุ่น ${escapeHtml(ag)}</span>
            <span class="badge ${badgeClass}">${done.length}/${total} คน</span>
          </summary>
          <div class="masc-progress-columns">
            <div>
              <p class="masc-progress-col-title">${icon("check-circle")} ประเมินครบแล้ว (${done.length})</p>
              <div class="masc-progress-names">${doneChips}</div>
            </div>
            <div>
              <p class="masc-progress-col-title">${icon("clock")} ยังไม่ประเมิน / ยังไม่ครบ (${partial.length + notStarted.length})</p>
              <div class="masc-progress-names">${pendingChips}</div>
            </div>
          </div>
        </details>`;
    })
    .join("");
}

function renderMascRoundList(rounds) {
  if (rounds.length === 0) {
    adminMascRoundListBody.innerHTML =
      '<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">ยังไม่เคยกำหนดรอบการประเมิน</td></tr>';
    return;
  }
  adminMascRoundListBody.innerHTML = rounds
    .map((r) => {
      const status = mascRoundStatus(r);
      const isEnded = status.label === "สิ้นสุดแล้ว";
      return `
        <tr>
          <td class="emphasis">${escapeHtml(mascPeriodName(r.label) ?? "-")}${r.isCorrectionRound ? ' <span class="badge badge-warning">รอบแก้ไข</span>' : ""}</td>
          <td>${escapeHtml(r.startDate ?? "-")}</td>
          <td>${escapeHtml(r.endDate ?? "-")}</td>
          <td><span class="badge ${status.className}">${status.label}</span></td>
          <td class="whitespace-nowrap">
            ${isEnded ? `<button type="button" class="btn btn-secondary btn-sm" data-masc-round-fix="${r.id}">สร้างรอบแก้ไข</button>` : ""}
            <button type="button" class="btn btn-ghost-danger btn-sm" data-masc-round-delete="${r.id}">ลบ</button>
          </td>
        </tr>`;
    })
    .join("");
  applyDataLabels(adminMascRoundListBody);
  adminMascRoundListBody.querySelectorAll("[data-masc-round-fix]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const round = rounds.find((r) => r.id === btn.dataset.mascRoundFix);
      if (round) enterMascCorrectionMode(round);
    });
  });
  adminMascRoundListBody.querySelectorAll("[data-masc-round-delete]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("ยืนยันลบรอบการประเมินนี้? การลบนี้ไม่แจ้งเตือนโค้ชว่ายกเลิก และไม่สามารถย้อนกลับได้")) return;
      try {
        await deleteDoc(doc(db, "mascRounds", btn.dataset.mascRoundDelete));
        await loadMascRounds();
      } catch (err) {
        console.error(err);
        alert("ลบไม่สำเร็จ: " + err.message);
      }
    });
  });
}

adminMascRoundStartBtn.addEventListener("click", async () => {
  const label = adminMascRoundPeriodSelect.value;
  const startDate = adminMascRoundStartInput.value;
  const endDate = adminMascRoundEndInput.value;
  if (!label) {
    adminMascRoundStatus.textContent = "กรุณาเลือกช่วงที่ประเมิน";
    return;
  }
  if (!startDate || !endDate) {
    adminMascRoundStatus.textContent = "กรุณาเลือกวันที่เริ่มและวันที่สิ้นสุด";
    return;
  }
  if (startDate > endDate) {
    adminMascRoundStatus.textContent = "วันที่เริ่มต้องอยู่ก่อนหรือเท่ากับวันที่สิ้นสุด";
    return;
  }
  adminMascRoundStartBtn.disabled = true;
  adminMascRoundStatus.textContent = "กำลังบันทึก...";
  adminMascRoundStatus.className = "text-sm text-slate-500 w-full";
  // โหมด "รอบแก้ไข" ต้องยังตรงกับช่วงที่ล็อกไว้ตอนกดปุ่ม "สร้างรอบแก้ไข" เท่านั้น (กันกรณีแปลกๆ ที่ dropdown ถูก
  // เปิด disabled ไว้แต่ค่าเปลี่ยนไปได้ทางอื่น) — ถ้าไม่ตรงถือว่าเป็นการสร้างรอบใหม่ปกติ
  const isCorrection = mascCorrectionRoundLabel !== null && mascCorrectionRoundLabel === label;
  try {
    const startLabel = new Date(`${startDate}T00:00:00`).toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" });
    const endLabel = new Date(`${endDate}T00:00:00`).toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" });
    const createdBy = myCoachName || auth.currentUser?.email || "-";
    const newDoc = await addDoc(collection(db, "mascRounds"), {
      label,
      startDate,
      endDate,
      createdBy,
      createdAt: serverTimestamp(),
      ...(isCorrection ? { isCorrectionRound: true } : {})
    });
    // แจ้งเตือน (ใช้ executiveNotes ที่มีอยู่แล้ว — โค้ชเห็นข้อความนี้ในหน้า Daily ของตัวเองทันที) — รอบใหม่ปกติ
    // แจ้งทุกทีมเหมือนเดิม ส่วนรอบแก้ไขแจ้งเฉพาะทีมที่ยังมีรุ่นค้างอยู่จริง พร้อมระบุรุ่นที่ค้างของทีมนั้นในข้อความ
    // เพื่อไม่ให้ทีมที่ประเมินครบไปแล้วโดนแจ้งเตือนซ้ำแบบไม่จำเป็น
    let notifiedTeams;
    if (isCorrection) {
      const incompleteGroups = await computeIncompleteGroupsForLabel(label);
      notifiedTeams = Array.from(new Set(incompleteGroups.map((g) => g.team)));
      await Promise.all(
        notifiedTeams.map((team) => {
          const teamGroups = incompleteGroups
            .filter((g) => g.team === team)
            .map((g) => g.ageGroup)
            .join(", ");
          const message = `เปิดรอบแก้ไข MASC ${mascPeriodName(label)} อีกครั้ง (รุ่น ${teamGroups} ยังประเมินไม่ครบ) ตั้งแต่วันที่ ${startLabel} ถึง ${endLabel} กรุณาดำเนินการให้แล้วเสร็จภายในกำหนด`;
          return sendExecutiveNote({ team, type: "masc_round", refId: newDoc.id, refLabel: mascPeriodName(label), message, createdBy });
        })
      );
    } else {
      notifiedTeams = TEAMS;
      const message = `เริ่มรอบประเมิน MASC ${mascPeriodName(label)} แล้ว ตั้งแต่วันที่ ${startLabel} ถึง ${endLabel} กรุณาดำเนินการให้แล้วเสร็จภายในกำหนด`;
      await Promise.all(
        TEAMS.map((team) => sendExecutiveNote({ team, type: "masc_round", refId: newDoc.id, refLabel: mascPeriodName(label), message, createdBy }))
      );
    }
    adminMascRoundStatus.textContent =
      notifiedTeams.length > 0
        ? `${isCorrection ? "เปิดรอบแก้ไข" : "เริ่มรอบประเมิน"} ${mascPeriodName(label)} และแจ้งเตือน ${notifiedTeams.length} ทีมแล้ว ✓`
        : `${isCorrection ? "เปิดรอบแก้ไข" : "เริ่มรอบประเมิน"} ${mascPeriodName(label)} แล้ว (ไม่มีทีมที่ต้องแจ้งเตือนเพิ่ม)`;
    adminMascRoundStatus.className = "text-sm text-emerald-600 w-full";
    exitMascCorrectionMode();
    await loadMascRounds();
  } catch (err) {
    console.error(err);
    adminMascRoundStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    adminMascRoundStatus.className = "text-sm text-red-600 w-full";
  } finally {
    adminMascRoundStartBtn.disabled = false;
  }
});

// หน้าแผงควบคุมแบบการ์ด (admin-menu-section) ถูกยกเลิกไปแล้ว — ปุ่ม "← กลับหน้า Dashboard" ในแต่ละ
// เครื่องมือของผู้ดูแลระบบจึงย้อนกลับไปหน้า Dashboard โดยตรงแทน (ซึ่งเป็นหน้าหลักของผู้ดูแลระบบอยู่แล้ว)
// ปุ่มกลับของหน้าเครื่องมือผู้ดูแล — แสดงเฉพาะตอนไม่ได้อยู่ในหน้าทีม (ในหน้าทีมซ่อนด้วย CSS .team-space)
for (const btn of adminBackButtons) {
  btn.addEventListener("click", () => goToDashboard());
}

// ล็อก/จำกัดช่องเลือกรุ่นอายุของนักกีฬาตามรุ่นที่โค้ชคนนี้รับผิดชอบ (ถ้ามีการระบุไว้ตอนลงทะเบียน)
// รุ่นเดียว (Head Coach ปกติ) = ล็อกค่าและปิดไม่ให้แก้ / หลายรุ่น (GK Coach) = ซ่อนตัวเลือกอื่นเหลือแค่รุ่นที่
// ดูแล แต่ยังเลือกได้เอง / ไม่มีข้อมูล (ผู้ดูแลระบบจัดการแทน หรือโค้ชเก่าก่อนมีฟีเจอร์นี้ — myAgeGroups ว่าง)
// เลือกได้อิสระตามเดิม
// ผู้ดูแลระบบ/ทีมหลังบ้านที่จัดการทีมแทนโค้ช (adminViewingAs ไม่ว่าง) ไม่ถูกล็อก — เปลี่ยนรุ่นอายุของนักกีฬาได้ทุกรุ่น (เช่น ย้ายรุ่น/แก้รุ่นที่
// ลงผิด) แม้จะเข้ามาในบทบาทของโค้ชที่ดูแลรุ่นเดียว: ถ้าเป็นการเพิ่มใหม่ (ยังไม่เลือก) ใส่รุ่นของโค้ชคนนั้นให้ก่อนเป็นค่าเริ่มต้น
function applyAgeGroupLock() {
  const select = document.getElementById("player-age-group");
  if (adminViewingAs) {
    select.disabled = false;
    for (const opt of select.options) opt.hidden = false;
    if (!select.value && myAgeGroups && myAgeGroups.length === 1) select.value = myAgeGroups[0];
    return;
  }
  if (myAgeGroups && myAgeGroups.length === 1) {
    select.value = myAgeGroups[0];
    select.disabled = true;
    for (const opt of select.options) opt.hidden = false;
  } else if (myAgeGroups && myAgeGroups.length > 1) {
    select.disabled = false;
    for (const opt of select.options) {
      if (opt.value === "") continue;
      opt.hidden = !myAgeGroups.includes(opt.value);
    }
    if (select.value && !myAgeGroups.includes(select.value)) select.value = "";
  } else {
    select.disabled = false;
    for (const opt of select.options) opt.hidden = false;
  }
}

// "หน้านักกีฬา" = แกลเลอรีของเมนู Player Data (ฟอร์มเพิ่ม/แก้ไขเปิดจากปุ่มในแกลเลอรี/หน้ารายละเอียด — ดู openPlayerForm)
function openAddPlayerSection() {
  openPlayerGallery();
}

function openCheckinSection() {
  hideAllScreens();
  checkinSection.classList.remove("hidden");
  resetDayType();
  showRosterView();
}

function openReportSection() {
  hideAllScreens();
  reportSection.classList.remove("hidden");
  reportForm.classList.add("hidden");
  reportSummary.classList.add("hidden");
  reportStatus.textContent = "";
  reportLoadStatus.textContent = "";
  updateReportPhotoWrapVisibility();
  if (!reportDateInput.value) {
    reportDateInput.value = todayBangkok();
  }
}

// ---------- Injury/Sick (เมนู 8): หน้าเลือก → Recording (ฟอร์มเดิม) / Results (สรุปผลและกราฟ) ----------
function openInjuryMenu() {
  hideAllScreens();
  injuryMenuSection.classList.remove("hidden");
}
function openInjuryResults() {
  hideAllScreens();
  injuryResultsSection.classList.remove("hidden");
  showResults();
}
// Event ประจำเดือน: โค้ช (และแอดมินที่สวมบทบาทโค้ช) กรอกของทีมตัวเอง · หน้าทีมของทีมหลังบ้าน/แอดมิน = ดูสถานะของทุกทีม
function openTeamEvents() {
  hideAllScreens();
  teamEventsSection.classList.remove("hidden");
  showTeamEvents();
}
for (const btn of document.querySelectorAll("[data-injury-nav]")) btn.addEventListener("click", () => COACH_SCREEN_OPENERS[btn.dataset.injuryNav]?.());
for (const btn of document.querySelectorAll("[data-injury-back]")) btn.addEventListener("click", openInjuryMenu);

function openInjuryReportSection() {
  hideAllScreens();
  injuryReportSection.classList.remove("hidden");
  stopEditInjury();
  renderInjuryReportList();
}


for (const btn of backButtons) {
  btn.addEventListener("click", () => {
    if (editingPlayerId) stopEditPlayer();
    // ปุ่มนี้อยู่ในหน้าเพิ่มนักกีฬา/เช็คชื่อ/รายงาน/แข่งขัน/บาดเจ็บ ซึ่งหลังลบเมนูการ์ดออกแล้ว
    // หน้า Home คือหน้าแม่หนึ่งเดียวของทั้งหมดนี้ จึงย้อนกลับไปหน้า Home เสมอ
    showDaily();
  });
}

// ---------- ผู้ดูแลระบบ: อนุมัติ/ปฏิเสธคำขอลงทะเบียน ----------
function roleLabel(role) {
  if (role === "admin") return '<span class="badge badge-info">ผู้ดูแลระบบ</span>';
  if (role === "executive") return '<span class="badge badge-neutral">ผู้บริหารทีม</span>';
  if (role === "staff") return '<span class="badge badge-warning">ทีมหลังบ้าน</span>';
  return '<span class="badge badge-success">โค้ช</span>';
}

function requestSentHtml(createdAt) {
  const sent = requestSentLabel(createdAt);
  if (!sent) return '<span class="text-slate-400">ไม่มีข้อมูลเวลา</span>';
  return `<span class="whitespace-nowrap">${escapeHtml(sent.date)} · ${escapeHtml(sent.time)}</span><span class="block text-xs text-slate-500">${escapeHtml(sent.ago)}</span>`;
}

async function loadPendingApprovals() {
  pendingApprovalsBody.innerHTML =
    '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  const q = query(collection(db, "coaches"), where("status", "==", "pending"));
  const snapshot = await getDocs(q);
  const allPending = [];
  snapshot.forEach((docSnap) => allPending.push({ id: docSnap.id, ...docSnap.data() }));
  // ทีมหลังบ้านที่มีสิทธิ์ coaches อนุมัติได้เฉพาะโค้ช/ผู้บริหารทีม — คำขอของทีมหลังบ้านและแอดมินเห็น/อนุมัติได้เฉพาะแอดมินหลัก
  const pending = isStaffSession() ? allPending.filter((c) => c.role === "coach" || c.role === "executive") : allPending;

  if (pending.length === 0) {
    pendingApprovalsBody.innerHTML =
      '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">ไม่มีคำขอที่รอการอนุมัติ</td></tr>';
    return;
  }

  pendingApprovalsBody.innerHTML = "";
  for (const c of [...pending].sort((a, b) => sentTime(b.createdAt) - sentTime(a.createdAt))) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="emphasis">${escapeHtml(c.name ?? "-")}</td>
      <td>${escapeHtml(c.email ?? "-")}</td>
      <td>${roleLabel(c.role)}</td>
      <td>${requestSentHtml(c.createdAt)}</td>
    `;

    // คำขอของทีมหลังบ้านไม่ต้องเลือกทีม แต่ต้องติ๊กสิทธิ์รายข้อ (สิทธิ์ที่ติ๊กเป็นตัวกำหนดเมนูและข้อมูลที่เห็นหลังเข้าสู่ระบบ)
    const isStaffRequest = c.role === "staff";
    const teamTd = document.createElement("td");
    const teamSelect = document.createElement("select");
    const permBoxes = [];
    if (isStaffRequest) {
      teamTd.className = "space-y-1";
      for (const perm of STAFF_PERMISSIONS) {
        const label = document.createElement("label");
        label.className = "flex items-start gap-2 text-sm text-slate-700";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.value = perm.key;
        box.className = "mt-1";
        permBoxes.push(box);
        const text = document.createElement("span");
        text.textContent = perm.label;
        label.append(box, text);
        teamTd.appendChild(label);
      }
    } else {
      teamSelect.className = "field-input w-48";
      populateTeamSelect(teamSelect, "-- เลือกทีม --");
      teamTd.appendChild(teamSelect);
    }
    tr.appendChild(teamTd);

    const actionTd = document.createElement("td");
    actionTd.className = "space-x-2";

    const approveBtn = document.createElement("button");
    approveBtn.textContent = isStaffRequest ? "อนุมัติ + บันทึกสิทธิ์" : "กำหนดทีม + อนุมัติ";
    approveBtn.className = "btn btn-success btn-sm";
    approveBtn.addEventListener("click", () =>
      isStaffRequest
        ? approveStaff(c.id, permBoxes.filter((b) => b.checked).map((b) => b.value))
        : approveCoach(c.id, teamSelect.value)
    );

    const rejectBtn = document.createElement("button");
    rejectBtn.textContent = "ปฏิเสธ";
    rejectBtn.className = "btn btn-danger-soft btn-sm";
    rejectBtn.addEventListener("click", () => rejectCoach(c.id));

    actionTd.appendChild(approveBtn);
    actionTd.appendChild(rejectBtn);
    tr.appendChild(actionTd);
    pendingApprovalsBody.appendChild(tr);
  }
  applyDataLabels(pendingApprovalsBody);
}

async function approveCoach(coachId, team) {
  if (!team) {
    adminStatus.textContent = "กรุณาเลือกทีมก่อนอนุมัติ";
    adminStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  try {
    await updateDoc(doc(db, "coaches", coachId), { status: "approved", team });
    adminStatus.innerHTML = `อนุมัติเรียบร้อย ${icon("check")}`;
    adminStatus.className = "text-sm text-emerald-600 w-full";
    await loadPendingApprovals();
    await loadCoachDirectory();
  } catch (err) {
    console.error(err);
    adminStatus.textContent = "อนุมัติไม่สำเร็จ: " + err.message;
    adminStatus.className = "text-sm text-red-600 w-full";
  }
}

// อนุมัติบัญชีทีมหลังบ้าน: ต้องติ๊กสิทธิ์อย่างน้อย 1 ข้อ (manageTeams ให้ view ด้วยเสมอ) ไม่ผูกทีม — เฉพาะแอดมินหลัก (กฎ Firestore)
async function approveStaff(accountId, perms) {
  const permissions = normalizePermissions(perms);
  if (permissions.length === 0) {
    adminStatus.textContent = "กรุณาติ๊กสิทธิ์อย่างน้อย 1 ข้อก่อนอนุมัติ";
    adminStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  try {
    await updateDoc(doc(db, "coaches", accountId), { status: "approved", team: null, permissions });
    adminStatus.innerHTML = `อนุมัติเรียบร้อย ${icon("check")}`;
    adminStatus.className = "text-sm text-emerald-600 w-full";
    await loadPendingApprovals();
    await loadCoachDirectory();
  } catch (err) {
    console.error(err);
    adminStatus.textContent = "อนุมัติไม่สำเร็จ: " + err.message;
    adminStatus.className = "text-sm text-red-600 w-full";
  }
}

async function rejectCoach(coachId) {
  try {
    await deleteDoc(doc(db, "coaches", coachId));
    adminStatus.textContent = "ปฏิเสธคำขอเรียบร้อย";
    adminStatus.className = "text-sm text-slate-500 w-full";
    await loadPendingApprovals();
  } catch (err) {
    console.error(err);
    adminStatus.textContent = "ปฏิเสธไม่สำเร็จ: " + err.message;
    adminStatus.className = "text-sm text-red-600 w-full";
  }
}

// ---------- ผู้ดูแลระบบ: รายชื่อโค้ช + % ส่งข้อมูลตรงเวลา ----------
// เกณฑ์: แต่ละ session (วัน) ที่โค้ชคนนี้มีนักกีฬาของตัวเองบันทึกไว้ ถือว่า "ตรงเวลา" ถ้าเวลาแก้ไขล่าสุดของ
// บันทึกนักกีฬาที่ตัวเองดูแล (ไม่รวมของโค้ชอื่นในเซสชันเดียวกัน) อยู่ก่อน 23:59 น. ของวันนั้น — คำนวณแยกรายคน
// เพราะ 1 เซสชันใช้ร่วมกันได้หลายโค้ช (คนละรุ่นอายุ) การแก้ไขของโค้ชอื่นไม่ควรกระทบผลของโค้ชคนนี้ (ย้าย
// isCoachSubmissionOnTime/submissionDeadlineFor/isReportLate ไป ui-utils.js แล้ว เพราะ print.js ต้องใช้กฎ
// เดียวกันนี้ด้วย)
function buildCoachRow(c, sessions, attendanceRecords, players) {
  const teamSessions = sessions.filter((s) => s.team === c.team);
  const myPlayerIds = getCoachPlayerIds(c, players);
  let onTimeCount = 0;
  let relevantSessions = 0;
  for (const s of teamSessions) {
    const myAttendanceForSession = attendanceRecords.filter((a) => a.sessionId === s.id && myPlayerIds.has(a.playerId));
    if (myAttendanceForSession.length === 0) continue; // ยังไม่มีบันทึกของนักกีฬาที่ตัวเองดูแลในวันนั้น ไม่นับ
    relevantSessions += 1;
    if (isCoachSubmissionOnTime(s, myAttendanceForSession)) onTimeCount += 1;
  }
  const percentText =
    relevantSessions > 0 ? `${Math.round((onTimeCount / relevantSessions) * 100)}% (${onTimeCount}/${relevantSessions} วัน)` : "-";
  const statusBadge =
    c.role === "admin"
      ? '<span class="badge badge-info">ผู้ดูแลระบบ</span>'
      : c.status === "approved"
        ? '<span class="badge badge-success">อนุมัติแล้ว</span>'
        : '<span class="badge badge-warning">รอการอนุมัติ</span>';

  const tr = document.createElement("tr");

  // ชื่อโค้ชคลิกได้ ใช้สวมบทบาทเข้าไปดูหน้าจอจริงของบัญชีนั้น (เหมือนกดปุ่ม "จัดการทีมนี้" แต่เจาะจงคนเดียว
  // ไม่ใช่คนแรกที่เจอในทีม) ส่วนการแก้ไขข้อมูลบัญชียังใช้ปุ่ม "แก้ไขบัญชี" แยกต่างหากในคอลัมน์ "จัดการ"
  const nameTd = document.createElement("td");
  nameTd.className = "emphasis";
  const nameBtn = document.createElement("button");
  nameBtn.type = "button";
  nameBtn.textContent = c.name ?? "-";
  nameBtn.className = "text-blue-600 hover:underline text-left";
  nameBtn.title = "คลิกเพื่อดูข้อมูล/หน้าจอของบัญชีนี้";
  nameBtn.addEventListener("click", () => {
    // เข้าโหมดดูหน้าจอของบัญชีนั้นต้องมีสิทธิ์ manageTeams (แอดมินหลักมีเสมอ) — ทีมหลังบ้านที่มีแค่สิทธิ์ coaches คลิกชื่อแล้วเปิดหน้าแก้ไขบัญชีแทน
    if (c.team && c.role === "coach" && adminCan("manage-team")) {
      enterTeamManagementMode(c.team, adminCoachesSection, c);
    } else if (c.team && c.role === "executive" && adminCan("manage-team")) {
      enterExecutiveViewMode(c.team, adminCoachesSection, c);
    } else if (!(isStaffSession() && (c.role === "admin" || c.role === "staff"))) {
      openEditCoachModal(c);
    }
  });
  // รูปวงกลม + ชื่อ (คลิกได้) + ชื่อจริงตัวเล็กใต้ชื่อ (ถ้าโค้ชกรอกไว้)
  const nameCell = document.createElement("div");
  nameCell.className = "coach-name-cell";
  nameCell.insertAdjacentHTML("beforeend", coachMiniAvatarHtml(c));
  const nameText = document.createElement("div");
  nameText.appendChild(nameBtn);
  if (c.fullName) nameText.insertAdjacentHTML("beforeend", `<span class="coach-fullname">${escapeHtml(c.fullName)}</span>`);
  nameCell.appendChild(nameText);
  nameTd.appendChild(nameCell);

  const roleTd = document.createElement("td");
  roleTd.innerHTML = roleLabel(c.role);

  tr.appendChild(nameTd);
  tr.insertAdjacentHTML("beforeend", `<td>${escapeHtml(c.email ?? "-")}</td>`);
  tr.appendChild(roleTd);
  tr.insertAdjacentHTML(
    "beforeend",
    `<td>${c.role === "coach" ? coachPositionLabel(c.coachPosition) : c.role === "staff" ? escapeHtml([].concat(permissionsSummary(c.permissions)).join(" · ")) : "-"}</td>` +
      `<td>${c.role === "coach" ? (c.ageGroups || []).join(", ") || "-" : "-"}</td>` +
      `<td>${statusBadge}</td>` +
      `<td>${c.role === "admin" || c.role === "staff" ? "-" : percentText}</td>`
  );

  const actionTd = document.createElement("td");
  const editBtn = document.createElement("button");
  editBtn.textContent = "แก้ไขบัญชี";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.addEventListener("click", () => openEditCoachModal(c));
  // บัญชีแอดมินและทีมหลังบ้านแก้ได้เฉพาะแอดมินหลัก (ทีมหลังบ้านที่จัดการโค้ชได้ ไม่เห็นปุ่มนี้ของบัญชีเหล่านั้น)
  if (!(isStaffSession() && (c.role === "admin" || c.role === "staff"))) actionTd.appendChild(editBtn);
  tr.appendChild(actionTd);

  return tr;
}

function buildCoachGroupTable(coaches, sessions, attendanceRecords, players) {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = `
    <div class="card table-wrap">
      <table class="pro-table">
        <thead>
          <tr>
            <th>ชื่อ</th>
            <th>อีเมล</th>
            <th>บทบาท</th>
            <th>ตำแหน่งโค้ช</th>
            <th>รุ่นอายุ</th>
            <th>สถานะ</th>
            <th title="เปอร์เซ็นต์ของวันที่ส่งข้อมูลก่อน 23:59 น. เทียบกับจำนวนวันที่บันทึกทั้งหมด">% ตรงเวลา</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
  `;
  const tbody = wrapper.querySelector("tbody");
  for (const c of coaches) {
    tbody.appendChild(buildCoachRow(c, sessions, attendanceRecords, players));
  }
  applyDataLabels(tbody);
  return wrapper;
}

// จัดกลุ่มรายชื่อโค้ชตามทีม (เรียงตามลำดับ TEAMS คงที่) แล้วเรียงภายในแต่ละทีมตามรุ่นอายุน้อยไปมาก เพื่อให้
// ดูง่ายกว่าตารางรวมทุกทีมแบบเดิม — บัญชีที่ยังไม่มีทีม (ผู้ดูแลระบบ/รอกำหนดทีม) แยกไว้เป็นกลุ่มท้ายสุด
async function loadCoachDirectory() {
  coachDirectoryGroups.innerHTML = '<p class="text-slate-400 text-sm">กำลังโหลด...</p>';
  // ทีมหลังบ้านที่มีแค่สิทธิ์ coaches อ่านข้อมูลนักกีฬา/เช็คชื่อไม่ได้ — โหลดไม่ได้ก็ยังเห็นรายชื่อโค้ช แค่คอลัมน์ % ตรงเวลาเป็น "-"
  const optional = (promise) => (isStaffSession() ? promise.catch(() => null) : promise);
  // หน้าทีม: ดึงและแสดงเฉพาะของทีมที่เลือก (บัญชีที่ไม่ผูกทีม เช่น ทีมหลังบ้าน ดูได้จากปุ่มด้านล่าง)
  const scoped = teamSpace();
  const ofTeam = (name) => (scoped ? query(collection(db, name), where("team", "==", myTeam)) : collection(db, name));
  const [coachSnap, sessionSnap, attendanceSnap, playerSnap] = await Promise.all([
    getDocs(ofTeam("coaches")),
    optional(getDocs(ofTeam("sessions"))),
    optional(getDocs(ofTeam("attendance"))),
    optional(getDocs(ofTeam("players")))
  ]);

  const coaches = [];
  coachSnap.forEach((d) => coaches.push({ id: d.id, ...d.data() }));
  const sessions = [];
  sessionSnap?.forEach((d) => sessions.push({ id: d.id, ...d.data() }));
  const attendanceRecords = [];
  attendanceSnap?.forEach((d) => attendanceRecords.push(d.data()));
  const players = [];
  playerSnap?.forEach((d) => players.push({ id: d.id, ...d.data() }));

  if (coaches.length === 0) {
    coachDirectoryGroups.innerHTML = `<p class="text-slate-400 text-sm">${scoped ? "ยังไม่มีโค้ชในทีมนี้" : "ยังไม่มีโค้ชในระบบ"}</p>`;
    if (scoped) appendNonTeamAccountsButton();
    return;
  }

  const teamGroups = new Map();
  for (const team of TEAMS) teamGroups.set(team, []);
  const unassignedGroup = [];
  const staffGroup = [];
  for (const c of coaches) {
    if (c.role === "staff") {
      staffGroup.push(c);
    } else if (c.team && teamGroups.has(c.team)) {
      teamGroups.get(c.team).push(c);
    } else {
      unassignedGroup.push(c);
    }
  }

  const sortWithinTeam = (list) =>
    list.sort((a, b) => {
      // ผู้บริหารทีมไว้บนสุด (ไม่ผูกกับรุ่นอายุใดรุ่นหนึ่ง) แล้วค่อยเรียงโค้ชตามรุ่นอายุน้อยไปมาก
      if (a.role === "executive" && b.role !== "executive") return -1;
      if (b.role === "executive" && a.role !== "executive") return 1;
      const keyDiff = ageGroupSortKey(a.ageGroups) - ageGroupSortKey(b.ageGroups);
      return keyDiff !== 0 ? keyDiff : (a.name ?? "").localeCompare(b.name ?? "");
    });

  coachDirectoryGroups.innerHTML = "";
  for (const team of TEAMS) {
    const teamCoaches = teamGroups.get(team);
    if (teamCoaches.length === 0) continue;
    sortWithinTeam(teamCoaches);

    const heading = document.createElement("h3");
    heading.className = "section-title text-sm mb-2";
    heading.innerHTML = `${teamLogoImg(team)}${team} (${teamCoaches.length} คน)`;

    const viewTeamBtn = document.createElement("button");
    viewTeamBtn.type = "button";
    viewTeamBtn.textContent = "จัดการทีมนี้ →";
    viewTeamBtn.className = "btn btn-secondary btn-sm mb-3";
    viewTeamBtn.addEventListener("click", () => enterTeamManagementMode(team, adminCoachesSection));

    const sendSummaryBtn = document.createElement("button");
    sendSummaryBtn.type = "button";
    sendSummaryBtn.innerHTML = `${icon("send")} ส่งสรุปการทำงานโค้ชให้ผู้บริหารทีม`;
    sendSummaryBtn.className = "btn btn-secondary btn-sm mb-3";
    sendSummaryBtn.addEventListener("click", () => sendCoachActivitySummaryToExecutive(team, sendSummaryBtn));

    const btnGroup = document.createElement("div");
    btnGroup.className = "flex gap-2 flex-wrap";
    // ส่งสรุปถึงผู้บริหารทีมเป็นงานของแอดมินหลัก / เข้าโหมดจัดการทีมต้องมีสิทธิ์ manageTeams
    if (!isStaffSession()) btnGroup.appendChild(sendSummaryBtn);
    if (adminCan("manage-team")) btnGroup.appendChild(viewTeamBtn);

    const groupWrap = document.createElement("div");
    groupWrap.className = "mb-2 flex items-center justify-between flex-wrap gap-2";
    groupWrap.appendChild(heading);
    groupWrap.appendChild(btnGroup);

    coachDirectoryGroups.appendChild(groupWrap);
    coachDirectoryGroups.appendChild(buildCoachGroupTable(teamCoaches, sessions, attendanceRecords, players));
  }

  renderNonTeamGroups(staffGroup, unassignedGroup, sessions, attendanceRecords, players);
  if (scoped) appendNonTeamAccountsButton();
}

// บัญชีที่ไม่ผูกกับทีมใด: ทีมหลังบ้าน และบัญชีที่ยังไม่มีทีม (ผู้ดูแลระบบ/รอกำหนดทีม)
function renderNonTeamGroups(staffGroup, unassignedGroup, sessions, attendanceRecords, players) {
  if (staffGroup.length > 0) {
    staffGroup.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    const staffHeading = document.createElement("h3");
    staffHeading.className = "section-title text-sm mb-2";
    staffHeading.innerHTML = `${icon("briefcase")} ทีมหลังบ้าน (${staffGroup.length} คน)`;
    coachDirectoryGroups.appendChild(staffHeading);
    coachDirectoryGroups.appendChild(buildCoachGroupTable(staffGroup, sessions, attendanceRecords, players));
  }

  if (unassignedGroup.length > 0) {
    unassignedGroup.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    const heading = document.createElement("h3");
    heading.className = "section-title text-sm mb-2";
    heading.innerHTML = `${icon("shield")} ยังไม่มีทีม (ผู้ดูแลระบบ/รอกำหนดทีม) (${unassignedGroup.length} คน)`;
    coachDirectoryGroups.appendChild(heading);
    coachDirectoryGroups.appendChild(buildCoachGroupTable(unassignedGroup, sessions, attendanceRecords, players));
  }
}

// หน้าทีมแสดงเฉพาะโค้ชของทีมที่เลือก — ปุ่มนี้โหลดบัญชีที่ไม่ผูกทีม (ทีมหลังบ้าน/รอกำหนดทีม) มาแสดงต่อท้ายเมื่อต้องแก้สิทธิ์
function appendNonTeamAccountsButton() {
  const wrap = document.createElement("div");
  wrap.className = "mt-4";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-secondary btn-sm";
  btn.textContent = "แสดงบัญชีที่ไม่ผูกกับทีม (ทีมหลังบ้าน / รอกำหนดทีม)";
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    try {
      const snap = await getDocs(collection(db, "coaches"));
      const staff = [];
      const unassigned = [];
      snap.forEach((d) => {
        const c = { id: d.id, ...d.data() };
        if (c.role === "staff") staff.push(c);
        else if (!c.team || !TEAMS.includes(c.team)) unassigned.push(c);
      });
      wrap.remove();
      renderNonTeamGroups(staff, unassigned, [], [], []);
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "โหลดไม่สำเร็จ: " + err.message;
    }
  });
  wrap.appendChild(btn);
  coachDirectoryGroups.appendChild(wrap);
}

// ---------- สรุปการทำงานของโค้ชแต่ละคนประจำเดือนนี้ (เช็คชื่อ/รายงานการฝึกซ้อม/แผนการฝึกซ้อม) ----------
// ใช้ร่วมกัน 2 จุด: (1) หน้าสรุปของผู้บริหารทีมเอง — ดูได้เองแบบ passive ไม่ต้องรอใครส่งให้ (2) ปุ่ม "ส่งสรุป
// การทำงานโค้ชให้ผู้บริหารทีม" ของผู้ดูแลระบบในหน้ารายชื่อโค้ช — แบบ push แจ้งเตือนผ่าน executiveNotes ที่มีอยู่แล้ว
// นับคะแนนเช็คชื่อ/ตรงเวลาด้วยหลักการเดียวกับ buildCoachRow (getCoachPlayerIds + isCoachSubmissionOnTime) แต่
// จำกัดเฉพาะ "เดือนนี้" ต่างจากตารางรายชื่อโค้ชที่นับสะสมทุกเดือนรวมกัน — ส่วนรายงาน/แผนฝึกซ้อมจับคู่ด้วยชื่อโค้ช
// (coachName) ไม่ใช่ coachId เพราะเวลาผู้ดูแลระบบสวมบทบาทส่งแทนโค้ช coachId จะกลายเป็น uid ของผู้ดูแลระบบเอง
// (ตามหลักการเดียวกับ loadTrainingPlanSummary ใน app.js)
async function computeCoachMonthlySummaryRows(team) {
  const thisMonth = thisMonthBangkok();
  // สรุปนี้ดูเฉพาะ "เดือนนี้" อยู่แล้ว จึงดึงเฉพาะเดือนนี้ที่ query เลย ไม่ดึงของทีมทุกเดือนมากรองทีหลัง
  const { start: monthStart, end: monthEnd } = monthDateRange(thisMonth);
  const [coachSnap, playerSnap, sessionSnap, attendanceSnap, reportSnap, planSnap] = await Promise.all([
    getDocs(query(collection(db, "coaches"), where("team", "==", team), where("role", "==", "coach"))),
    getDocs(query(collection(db, "players"), where("team", "==", team))),
    getDocs(teamDateRangeQuery("sessions", team, monthStart, monthEnd)),
    getDocs(teamDateRangeQuery("attendance", team, monthStart, monthEnd)),
    getDocs(teamDateRangeQuery("trainingReports", team, monthStart, monthEnd)),
    getDocs(teamDateRangeQuery("trainingPlans", team, monthStart, monthEnd))
  ]);

  const coaches = [];
  coachSnap.forEach((d) => coaches.push({ id: d.id, ...d.data() }));
  const players = [];
  playerSnap.forEach((d) => players.push({ id: d.id, ...d.data() }));
  const sessions = [];
  sessionSnap.forEach((d) => sessions.push({ id: d.id, ...d.data() }));
  const monthSessions = sessions.filter((s) => (s.date || "").startsWith(thisMonth));
  const attendanceRecords = [];
  attendanceSnap.forEach((d) => attendanceRecords.push(d.data()));
  const reports = [];
  reportSnap.forEach((d) => reports.push(d.data()));
  const monthReports = reports.filter((r) => (r.date || "").startsWith(thisMonth));
  const plans = [];
  planSnap.forEach((d) => plans.push({ id: d.id, ...d.data() }));
  const monthPlans = plans.filter((p) => (p.date || "").startsWith(thisMonth));
  const todayDay = Number(todayBangkok().slice(8, 10));

  coaches.sort(
    (a, b) => ageGroupSortKey(a.ageGroups) - ageGroupSortKey(b.ageGroups) || (a.name ?? "").localeCompare(b.name ?? "")
  );

  return coaches.map((c) => {
    const myPlayerIds = getCoachPlayerIds(c, players);
    let checkinDays = 0;
    let onTimeCount = 0;
    // สถานะการเช็คชื่อรายวัน ใช้เทียบกับแผน/รายงานของวันเดียวกัน เพื่อตรวจความสอดคล้อง (ดู dailyConsistency)
    const checkinStatusByDate = new Map();
    for (const s of monthSessions) {
      const myAttendanceForSession = attendanceRecords.filter((a) => a.sessionId === s.id && myPlayerIds.has(a.playerId));
      if (myAttendanceForSession.length === 0) continue;
      checkinDays += 1;
      const onTime = isCoachSubmissionOnTime(s, myAttendanceForSession);
      if (onTime) onTimeCount += 1;
      if (s.date) checkinStatusByDate.set(s.date, onTime ? "onTime" : "late");
    }
    const myReports = monthReports
      .filter((r) => isRecordOfCoach(r, c))
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const reportCount = myReports.length;
    // สถานะการส่งรายงานรายวัน ใช้เกณฑ์ "สาย" เดียวกับเช็คชื่อ (23:59 น. ดู isReportLate)
    const reportStatusByDate = new Map();
    for (const r of myReports) {
      if (!r.date) continue;
      reportStatusByDate.set(r.date, isReportLate(r) ? "late" : "onTime");
    }
    const myPlans = monthPlans
      .filter((p) => isRecordOfCoach(p, c))
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const planLateCount = myPlans.filter((p) => isTrainingPlanLate(p)).length;

    // สถานะการส่งแผนรายวัน ตั้งแต่วันที่ 1 ถึงวันนี้ ใช้วาดกราฟแนวโน้ม — ถ้าวันไหนมีหลายแผน (ปกติไม่ควรมี แต่กัน
    // ไว้เผื่อ) ถือว่า "ตรงเวลา" ถ้ามีอย่างน้อยหนึ่งแผนของวันนั้นตรงเวลา
    const planStatusByDate = new Map();
    for (const p of myPlans) {
      if (!p.date) continue;
      const late = isTrainingPlanLate(p);
      if (planStatusByDate.get(p.date) !== "onTime") {
        planStatusByDate.set(p.date, late ? "late" : "onTime");
      }
    }
    const planTrend = [];
    for (let day = 1; day <= todayDay; day++) {
      const dateStr = `${thisMonth}-${String(day).padStart(2, "0")}`;
      planTrend.push({ date: dateStr, status: planStatusByDate.get(dateStr) || "none" });
    }

    // ตรวจความสอดคล้องของแผน/เช็คชื่อ/รายงาน รายวัน — เอาเฉพาะวันที่มีอย่างน้อย 1 อย่างเกิดขึ้นจริง (ไม่รวมวันที่
    // ไม่มีอะไรเลยทั้งสามอย่าง เช่น วันหยุด) เรียงล่าสุดก่อน เพื่อให้เห็นวันที่ทำไม่ครบ/ไม่ตรงกันได้ทันที
    const allActivityDates = new Set([
      ...planStatusByDate.keys(),
      ...checkinStatusByDate.keys(),
      ...reportStatusByDate.keys()
    ]);
    const dailyConsistency = Array.from(allActivityDates)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({
        date,
        plan: planStatusByDate.get(date) || "none",
        checkin: checkinStatusByDate.get(date) || "none",
        report: reportStatusByDate.get(date) || "none"
      }));

    return {
      coach: c, // เอกสารโค้ชทั้งก้อน (รูป ชื่อจริง เบอร์ ใบประกาศ) ใช้กับการ์ดโค้ชในหน้า Coach Data ของทีมหลังบ้าน
      teamPlayers: players, // นักกีฬาทั้งทีม — นับจำนวนที่โค้ชคนนี้ดูแลต่อรุ่นในหน้ารายบุคคล
      coachId: c.id,
      coachName: c.name ?? "-",
      coachPosition: c.coachPosition,
      ageGroups: c.ageGroups || [],
      checkinDays,
      onTimeCount,
      reportCount,
      reports: myReports,
      planCount: myPlans.length,
      planLateCount,
      plans: myPlans,
      planTrend,
      dailyConsistency
    };
  });
}

// กราฟแนวโน้มการส่งแผนการฝึกซ้อมรายวัน แบบ heatmap ทีละวันตั้งแต่วันที่ 1 ถึงวันนี้ (ไม่ใช้ไลบรารีภายนอก
// เหมือนกราฟอื่นๆ ในระบบ) — เขียว = ส่งตรงเวลา, ส้ม = ส่งสาย, เทา = ยังไม่ได้ส่งวันนั้น
function renderCoachPlanTrendChart(planTrend) {
  const colors = { onTime: "#10b981", late: "#f59e0b", none: "#e2e8f0" };
  const labels = { onTime: "ส่งตรงเวลา", late: "ส่งสาย", none: "ไม่ได้ส่ง" };
  const cells = planTrend
    .map((d) => {
      const day = Number(d.date.slice(-2));
      const textColor = d.status === "none" ? "#94a3b8" : "#fff";
      return `<div class="w-6 h-6 rounded flex items-center justify-center text-[10px] font-medium" style="background:${colors[d.status]};color:${textColor}" title="วันที่ ${escapeHtml(d.date)}: ${labels[d.status]}">${day}</div>`;
    })
    .join("");
  return `
    <div class="flex flex-wrap gap-1">${cells}</div>
    <div class="flex items-center gap-3 mt-2 text-xs text-slate-500">
      <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${colors.onTime}"></span>ตรงเวลา</span>
      <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${colors.late}"></span>สาย</span>
      <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${colors.none}"></span>ไม่ได้ส่ง</span>
    </div>
  `;
}

function dailyConsistencyBadge(status) {
  if (status === "onTime") return `<span class="badge badge-success">${icon("check-circle")} ตรงเวลา</span>`;
  if (status === "late") return `<span class="badge badge-warning">${icon("alert-triangle")} สาย</span>`;
  return `<span class="badge badge-danger">${icon("x-circle")} ไม่ได้ส่ง</span>`;
}

// ตารางตรวจความสอดคล้องรายวัน: แผนฝึกซ้อม/เช็คชื่อ+ให้คะแนน/รายงานการฝึกซ้อม ของโค้ชคนเดียวกันควรทำครบทั้ง 3
// อย่างในวันเดียวกัน ถ้าวันไหนมีบางอย่างแต่ขาดอย่างอื่นไป แปลว่าโค้ชยังไม่ได้ดำเนินการ (หรือส่งสายจนพ้นเกณฑ์) จึง
// ไฮไลต์แถวนั้นให้เห็นชัด — เอาเฉพาะวันที่มีอย่างน้อย 1 ใน 3 อย่างเกิดขึ้นจริง (ดู dailyConsistency ในฟังก์ชัน
// computeCoachMonthlySummaryRows)
function renderDailyConsistencyTable(dailyConsistency) {
  if (dailyConsistency.length === 0) {
    return '<p class="text-sm text-slate-400">ยังไม่มีข้อมูลเดือนนี้</p>';
  }
  const rows = dailyConsistency
    .map((d) => {
      const consistent = d.plan === d.checkin && d.checkin === d.report;
      const rowClass = consistent ? "" : "bg-red-50";
      return `
        <tr class="${rowClass}">
          <td>${escapeHtml(d.date)}</td>
          <td>${dailyConsistencyBadge(d.plan)}</td>
          <td>${dailyConsistencyBadge(d.checkin)}</td>
          <td>${dailyConsistencyBadge(d.report)}</td>
        </tr>
      `;
    })
    .join("");
  return `
    <div class="card table-wrap">
      <table class="pro-table text-xs">
        <thead>
          <tr>
            <th>วันที่</th>
            <th>แผนฝึกซ้อม</th>
            <th>เช็คชื่อ+ให้คะแนน</th>
            <th>รายงานการฝึกซ้อม</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="text-xs text-slate-400 mt-1"><span class="inline-block w-2.5 h-2.5 rounded-sm align-middle" style="background:#ef4444"></span> แถวสีแดง = วันที่ทำ 3 อย่างไม่สอดคล้องกัน (ทำบางอย่างแต่ขาดอย่างอื่น หรือส่งสายไม่พร้อมกัน)</p>
  `;
}

// เนื้อหาในแถวรายละเอียดที่ขยายออกมาต่อจากแถวสรุปของโค้ชแต่ละคน — สถิติละเอียด + กราฟแนวโน้ม + รายการแผนที่
// คลิกดูรายละเอียดแต่ละฉบับได้ (เปิด modal ผ่าน renderPlanDetailModal)
function renderCoachDetailContent(row) {
  const wrap = document.createElement("div");
  wrap.className = "space-y-4";

  const onTimePercent = row.checkinDays > 0 ? Math.round((row.onTimeCount / row.checkinDays) * 100) : null;
  const statsWrap = document.createElement("div");
  statsWrap.className = "grid grid-cols-2 sm:grid-cols-4 gap-3";
  statsWrap.innerHTML =
    statCard("เช็คชื่อเดือนนี้", row.checkinDays > 0 ? `${row.checkinDays} วัน` : "-") +
    statCard("% ตรงเวลา (เช็คชื่อ)", onTimePercent !== null ? `${onTimePercent}%` : "-") +
    statCard("ส่งรายงานฝึกซ้อม", row.reportCount > 0 ? `${row.reportCount} วัน` : "-") +
    statCard("ส่งแผนฝึกซ้อม", row.planCount > 0 ? `${row.planCount} ครั้ง` : "-");
  wrap.appendChild(statsWrap);

  const trendTitle = document.createElement("h4");
  trendTitle.className = "text-sm font-semibold text-slate-700";
  trendTitle.textContent = "แนวโน้มการส่งแผนการฝึกซ้อมรายวัน";
  wrap.appendChild(trendTitle);

  const trendWrap = document.createElement("div");
  trendWrap.innerHTML = renderCoachPlanTrendChart(row.planTrend);
  wrap.appendChild(trendWrap);

  const consistencyTitle = document.createElement("h4");
  consistencyTitle.className = "text-sm font-semibold text-slate-700";
  consistencyTitle.textContent = "ตรวจความสอดคล้องรายวัน (แผน / เช็คชื่อ / รายงาน)";
  wrap.appendChild(consistencyTitle);

  const consistencyWrap = document.createElement("div");
  consistencyWrap.innerHTML = renderDailyConsistencyTable(row.dailyConsistency);
  wrap.appendChild(consistencyWrap);

  const listTitle = document.createElement("h4");
  listTitle.className = "text-sm font-semibold text-slate-700";
  listTitle.textContent = `แผนการฝึกซ้อมที่ส่งเดือนนี้ (${row.plans.length} รายการ) — คลิกเพื่อดูรายละเอียด`;
  wrap.appendChild(listTitle);

  if (row.plans.length === 0) {
    const empty = document.createElement("p");
    empty.className = "text-sm text-slate-400";
    empty.textContent = "ยังไม่มีแผนที่ส่งเดือนนี้";
    wrap.appendChild(empty);
  } else {
    const list = document.createElement("div");
    list.className = "space-y-1.5";
    for (const plan of row.plans) {
      const item = document.createElement("button");
      item.type = "button";
      item.className =
        "w-full text-left card card-pad py-2 px-3 hover:bg-slate-50 flex items-center justify-between gap-3 flex-wrap";
      item.innerHTML = `
        <span class="text-sm">
          <span class="emphasis">${escapeHtml(plan.date ?? "-")}</span>
          <span class="text-slate-500"> — ${escapeHtml(plan.trainingType ?? "-")} • ${(plan.ageGroups || []).join(", ") || "-"}</span>
        </span>
        ${trainingPlanSubmissionStatus(plan)}
      `;
      item.addEventListener("click", () => renderPlanDetailModal(plan));
      list.appendChild(item);
    }
    wrap.appendChild(list);
  }

  const reportListTitle = document.createElement("h4");
  reportListTitle.className = "text-sm font-semibold text-slate-700";
  reportListTitle.textContent = `รายงานการฝึกซ้อมที่ส่งเดือนนี้ (${row.reports.length} รายการ) — คลิกเพื่อดูรายละเอียด`;
  wrap.appendChild(reportListTitle);

  if (row.reports.length === 0) {
    const empty = document.createElement("p");
    empty.className = "text-sm text-slate-400";
    empty.textContent = "ยังไม่มีรายงานที่ส่งเดือนนี้";
    wrap.appendChild(empty);
  } else {
    const reportList = document.createElement("div");
    reportList.className = "space-y-1.5";
    for (const report of row.reports) {
      const item = document.createElement("button");
      item.type = "button";
      item.className =
        "w-full text-left card card-pad py-2 px-3 hover:bg-slate-50 flex items-center justify-between gap-3 flex-wrap";
      const attendedBadge =
        report.attended === true
          ? '<span class="badge badge-success">มีการซ้อม</span>'
          : report.attended === false
            ? '<span class="badge badge-warning">ไม่มีการซ้อม</span>'
            : "-";
      item.innerHTML = `
        <span class="text-sm"><span class="emphasis">${escapeHtml(report.date ?? "-")}</span></span>
        ${attendedBadge}
      `;
      item.addEventListener("click", () => renderReportDetailModal(report));
      reportList.appendChild(item);
    }
    wrap.appendChild(reportList);
  }

  return wrap;
}

// เปิด modal ดูรายละเอียดแผนการฝึกซ้อม 1 ฉบับแบบดูอย่างเดียว (ผู้บริหารทีม/ผู้ดูแลระบบคลิกจากรายการในการ์ด
// สรุปการทำงานโค้ช) — ใช้ textContent ล้วนสำหรับค่าที่มาจากผู้ใช้ (หมายเหตุ/ชื่อไฟล์) เพื่อกัน XSS
function renderPlanDetailModal(plan) {
  coachPlanDetailTitleEl.textContent = "รายละเอียดแผนการฝึกซ้อม";
  coachPlanDetailBody.innerHTML = "";

  const fields = [
    ["วันที่", plan.date ?? "-"],
    ["โค้ชผู้ส่ง", plan.coachName ?? "-"],
    ["รุ่นอายุ", (plan.ageGroups || []).join(", ") || "-"],
    ["กลุ่มผู้เล่น", plan.playerGroup ?? "-"],
    ["ประเภทการฝึก", plan.trainingType ?? "-"],
    ["Phase", plan.phase ?? "-"]
  ];
  if (plan.competitionTopic) fields.push(["หัวข้อการแข่งขัน", plan.competitionTopic]);
  fields.push(["หัวข้อหลัก", plan.mainPart ?? "-"]);
  fields.push(["Physical", (plan.physicalFocus || []).join(", ") || "-"]);
  fields.push(["หมายเหตุ", plan.notes ?? "-"]);

  for (const [label, value] of fields) {
    const row = document.createElement("div");
    row.className = "flex justify-between gap-4 py-1.5 border-b border-slate-50 last:border-0";
    const labelEl = document.createElement("span");
    labelEl.className = "text-slate-400 flex-shrink-0";
    labelEl.textContent = label;
    const valueEl = document.createElement("span");
    valueEl.className = "text-slate-800 text-right";
    valueEl.textContent = value;
    row.append(labelEl, valueEl);
    coachPlanDetailBody.appendChild(row);
  }

  const statusRow = document.createElement("div");
  statusRow.className = "flex justify-between gap-4 py-1.5";
  const statusLabel = document.createElement("span");
  statusLabel.className = "text-slate-400";
  statusLabel.textContent = "สถานะการส่ง";
  const statusValue = document.createElement("span");
  statusValue.innerHTML = trainingPlanSubmissionStatus(plan);
  statusRow.append(statusLabel, statusValue);
  coachPlanDetailBody.appendChild(statusRow);

  if (plan.fileUrl) {
    const fileLink = document.createElement("a");
    fileLink.href = plan.fileUrl;
    fileLink.target = "_blank";
    fileLink.rel = "noopener";
    fileLink.className = "btn btn-secondary btn-sm inline-block mt-2";
    fileLink.innerHTML = plan.fileName ? `${icon("paperclip")} เปิดไฟล์แนบ: ${escapeHtml(plan.fileName)}` : `${icon("paperclip")} เปิดไฟล์แนบ`;
    coachPlanDetailBody.appendChild(fileLink);
  }

  coachPlanDetailOverlay.classList.remove("hidden");
}

// เปิด modal ดูรายละเอียดรายงานการฝึกซ้อม 1 ฉบับแบบดูอย่างเดียว (ผู้บริหารทีม/ผู้ดูแลระบบคลิกจากรายการในการ์ด
// สรุปการทำงานโค้ช) — ใช้ overlay เดียวกับรายละเอียดแผนการฝึกซ้อม (renderPlanDetailModal), formatReportPeriodForDaily
// อยู่ท้ายไฟล์แต่เรียกใช้ได้ที่นี่เพราะ function declaration ถูก hoist
function renderReportDetailModal(report) {
  coachPlanDetailTitleEl.textContent = "รายละเอียดรายงานการฝึกซ้อม";
  coachPlanDetailBody.innerHTML = "";

  const attendedText = report.attended === true ? "มีการซ้อม" : report.attended === false ? "ไม่มีการซ้อม" : "-";

  const fields = [
    ["วันที่", report.date ?? "-"],
    ["โค้ชผู้ส่ง", report.coachName ?? "-"],
    ["สถานะ", attendedText],
    ["ช่วงเวลาฝึกซ้อม", formatReportPeriodForDaily(report)],
    ["หมายเหตุ", report.notes ?? "-"]
  ];

  for (const [label, value] of fields) {
    const row = document.createElement("div");
    row.className = "flex justify-between gap-4 py-1.5 border-b border-slate-50 last:border-0";
    const labelEl = document.createElement("span");
    labelEl.className = "text-slate-400 flex-shrink-0";
    labelEl.textContent = label;
    const valueEl = document.createElement("span");
    valueEl.className = "text-slate-800 text-right";
    valueEl.textContent = value;
    row.append(labelEl, valueEl);
    coachPlanDetailBody.appendChild(row);
  }

  // รูปภาพจากการฝึกซ้อมมีเฉพาะทีม THAWEE SC (ดู REPORT_PHOTO_TEAM) รายงานของทีมอื่นจะไม่มีฟิลด์นี้เลย
  if (Array.isArray(report.photos) && report.photos.length > 0) {
    const photoWrap = document.createElement("div");
    photoWrap.className = "flex flex-wrap gap-2 mt-2";
    for (const photo of report.photos) {
      const link = document.createElement("a");
      link.href = photo.url;
      link.target = "_blank";
      link.rel = "noopener";
      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = photo.name || "รูปการฝึกซ้อม";
      img.className = "w-20 h-20 object-cover rounded-lg border border-slate-200";
      link.appendChild(img);
      photoWrap.appendChild(link);
    }
    coachPlanDetailBody.appendChild(photoWrap);
  }

  coachPlanDetailOverlay.classList.remove("hidden");
}

coachPlanDetailCloseBtn.addEventListener("click", () => coachPlanDetailOverlay.classList.add("hidden"));
coachPlanDetailOverlay.addEventListener("click", (e) => {
  if (e.target === coachPlanDetailOverlay) coachPlanDetailOverlay.classList.add("hidden");
});

function formatCoachActivitySummaryText(team, rows) {
  const monthLabel = new Date().toLocaleDateString("th-TH", { year: "numeric", month: "long", timeZone: "Asia/Bangkok" });
  const lines = [`สรุปการทำงานของโค้ชทีม ${team} ประจำเดือน${monthLabel}:`, ""];
  for (const r of rows) {
    const onTimePercent = r.checkinDays > 0 ? Math.round((r.onTimeCount / r.checkinDays) * 100) : null;
    const checkinText = r.checkinDays > 0 ? `เช็คชื่อ ${r.checkinDays} วัน (${onTimePercent}% ตรงเวลา)` : "ยังไม่ได้เช็คชื่อ";
    const reportText = r.reportCount > 0 ? `ส่งรายงานฝึกซ้อม ${r.reportCount} วัน` : "ยังไม่ได้ส่งรายงานฝึกซ้อม";
    const planText =
      r.planCount > 0
        ? `ส่งแผนฝึกซ้อม ${r.planCount} ครั้ง${r.planLateCount > 0 ? ` (สาย ${r.planLateCount})` : ""}`
        : "ยังไม่ได้ส่งแผนฝึกซ้อม";
    lines.push(
      `${r.coachName} (${coachPositionLabel(r.coachPosition)}, ${r.ageGroups.join(", ") || "-"}): ${checkinText} • ${reportText} • ${planText}`
    );
  }
  return lines.join("\n");
}

// เรียกจากปุ่ม "ส่งสรุปการทำงานโค้ชให้ผู้บริหารทีม" ในหน้ารายชื่อโค้ชของผู้ดูแลระบบ — แบบ push แจ้งเตือนไปที่
// executiveNotes ของทีมนั้น (ผู้บริหารทีมเห็นในกล่อง "ข้อความจากผู้ดูแลระบบ" ทันที ไม่ต้องรอเข้ามาดูเอง)
async function sendCoachActivitySummaryToExecutive(team, btn) {
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "กำลังส่ง...";
  try {
    const rows = await computeCoachMonthlySummaryRows(team);
    if (rows.length === 0) {
      alert(`ทีม ${team} ยังไม่มีโค้ชในระบบ ไม่มีข้อมูลจะส่ง`);
      return;
    }
    await sendExecutiveNote({
      team,
      type: "summary",
      refId: null,
      refLabel: "สรุปการทำงานของโค้ชประจำเดือนนี้",
      message: formatCoachActivitySummaryText(team, rows),
      createdBy: adminOwnName
    });
    alert(`ส่งสรุปการทำงานของโค้ชให้ผู้บริหารทีม ${team} แล้ว ✓`);
  } catch (err) {
    console.error(err);
    alert("ส่งไม่สำเร็จ: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

// ---------- ผู้ดูแลระบบ: ตรวจสอบข้อมูลนักกีฬาที่ผิดปกติ ----------
// สแกนนักกีฬาทุกทีม ชี้เป้า 2 ปัญหาที่มักเกิดจากการกรอกข้อมูลพลาด: (1) ไม่ได้เลือกรุ่นอายุตอนเพิ่มนักกีฬา
// (ฟอร์มเดิมไม่บังคับเลือก แก้ไปแล้วให้บังคับเลือกสำหรับนักกีฬาใหม่ แต่คนเก่าที่เคยเพิ่มไว้ก่อนหน้ายังต้องมาไล่แก้
// เอง) และ (2) วันเกิดที่คำนวณอายุแล้วดูผิดปกติ (เช่น พิมพ์ปี พ.ศ. เข้าไปในช่องแทนที่จะเป็น ค.ศ. ทำให้อายุคำนวณ
// ได้ติดลบหรือมากผิดปกติ — input[type=date] ของเบราว์เซอร์เก็บค่าเป็น ค.ศ. เสมออยู่แล้ว ปัญหาจึงมักมาจากข้อมูล
// เก่าที่นำเข้ามาแบบอื่น ไม่ใช่จากฟอร์มนี้โดยตรง) — แก้ไขได้ทันทีในตารางโดยไม่ต้องสวมบทบาทเข้าไปทีละทีม
const PLAYER_AUDIT_AGE_GROUPS = ["U6", "U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];
const PLAYER_AUDIT_MIN_AGE = 3;
const PLAYER_AUDIT_MAX_AGE = 22;

function playerAuditIssues(p, age) {
  const issues = [];
  if (!p.ageGroup) issues.push("ไม่ระบุรุ่นอายุ");
  if (p.birthday && (age === null || age < PLAYER_AUDIT_MIN_AGE || age > PLAYER_AUDIT_MAX_AGE)) {
    issues.push(age === null ? "วันเกิดอ่านค่าไม่ได้" : `วันเกิดผิดปกติ (อายุคำนวณได้ ${age} ปี)`);
  }
  return issues;
}

// ถ้าวันเกิดดูผิดปกติ ลองเดาว่าน่าจะเป็นปี พ.ศ. ที่กรอกเข้าไปตรงๆ แทนที่จะแปลงเป็น ค.ศ. ก่อน (ปี พ.ศ. = ค.ศ. + 543
// เช่น 2560 แทนที่จะเป็น 2017) — ลองลบ 543 ออกจากปีแล้วเช็คว่าอายุที่ได้จากค่าที่แก้แล้วอยู่ในช่วงที่สมเหตุสมผล
// หรือไม่ ถ้าใช่ค่อยคืนวันที่ที่แก้แล้วออกไปเป็นคำแนะนำ (ยังต้องให้แอดมินตรวจสอบแล้วกดบันทึกเองอยู่ดี ไม่ได้แก้
// ฐานข้อมูลจริงให้อัตโนมัติ) — คืน null ถ้าลบ 543 แล้วยังดูผิดปกติอยู่ (ไม่ใช่ปัญหาปฏิทิน พ.ศ./ค.ศ. แน่ๆ)
function suggestedBirthdayFix(birthday, age) {
  if (!birthday || age === null) return null;
  const match = /^(\d{4})(-\d{2}-\d{2})$/.exec(birthday);
  if (!match) return null;
  const fixedDate = `${Number(match[1]) - 543}${match[2]}`;
  const fixedAge = calcAge(fixedDate);
  return fixedAge !== null && fixedAge >= PLAYER_AUDIT_MIN_AGE && fixedAge <= PLAYER_AUDIT_MAX_AGE ? fixedDate : null;
}

function playerAuditRowHtml(p) {
  const rawAge = calcAge(p.birthday);
  const birthdayAbnormal = Boolean(p.birthday) && (rawAge === null || rawAge < PLAYER_AUDIT_MIN_AGE || rawAge > PLAYER_AUDIT_MAX_AGE);
  const suggestedBirthday = birthdayAbnormal ? suggestedBirthdayFix(p.birthday, rawAge) : null;
  // ถ้าเดาได้ว่าเป็นปัญหา พ.ศ./ค.ศ. ให้ใส่ค่าที่แก้แล้วในช่องให้เลยเพื่อความรวดเร็ว (แค่ตรวจสอบแล้วกดบันทึก
  // ไม่ต้องพิมพ์วันที่ใหม่เอง) — ถ้าเดาไม่ได้ก็ยังโชว์ค่าเดิมไว้ให้แก้เอง
  const displayBirthday = suggestedBirthday || p.birthday || "";
  const displayAge = calcAge(displayBirthday);

  const issues = [];
  if (!p.ageGroup) issues.push("ไม่ระบุรุ่นอายุ");
  if (birthdayAbnormal) {
    issues.push(
      suggestedBirthday
        ? "🔧 พบว่าน่าจะกรอกปี พ.ศ. ในวันเกิด — ปรับเป็น ค.ศ. ให้อัตโนมัติแล้ว โปรดตรวจสอบก่อนบันทึก"
        : rawAge === null
          ? "วันเกิดอ่านค่าไม่ได้"
          : `วันเกิดผิดปกติ (อายุคำนวณได้ ${rawAge} ปี)`
    );
  }

  const ageGroupOptions = PLAYER_AUDIT_AGE_GROUPS
    .map((ag) => `<option value="${escapeHtml(ag)}"${p.ageGroup === ag ? " selected" : ""}>${escapeHtml(ag)}</option>`)
    .join("");
  return `
    <tr data-player-id="${p.id}">
      <td>${teamLogoImg(p.team)}${escapeHtml(p.team ?? "-")}</td>
      <td class="emphasis">${escapeHtml(p.nickname ?? p.fullName ?? "-")}</td>
      <td><input type="date" class="field-input" data-audit-birthday value="${displayBirthday}" /></td>
      <td data-audit-age-display>${displayAge !== null ? `${displayAge} ปี` : "-"}</td>
      <td><select class="field-input" data-audit-age-group><option value="">-- เลือกรุ่นอายุ --</option>${ageGroupOptions}</select></td>
      <td>${issues.map((i) => `<span class="badge badge-warning">${i}</span>`).join(" ")}</td>
      <td><button type="button" class="btn btn-primary btn-sm" data-audit-save>บันทึก</button></td>
    </tr>`;
}

async function loadPlayerAudit() {
  playerAuditStatus.textContent = "กำลังโหลด...";
  playerAuditBody.innerHTML =
    '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  try {
    // หน้าทีม: เฉพาะนักกีฬาของทีมที่เลือกและรุ่นอายุที่กรองไว้ (นักกีฬาที่ไม่ระบุรุ่นแสดงเมื่อรวมทุกรุ่น)
    const snap = await getDocs(teamSpace() ? query(collection(db, "players"), where("team", "==", myTeam)) : collection(db, "players"));
    const players = [];
    snap.forEach((d) => players.push({ id: d.id, ...d.data() }));
    const scoped = teamSpace() && staffAgeFilter ? players.filter((p) => p.ageGroup === staffAgeFilter) : players;

    const flagged = scoped.filter((p) => playerAuditIssues(p, calcAge(p.birthday)).length > 0);
    flagged.sort(
      (a, b) => (a.team ?? "").localeCompare(b.team ?? "") || ageGroupNumber(a.ageGroup) - ageGroupNumber(b.ageGroup)
    );

    if (flagged.length === 0) {
      playerAuditStatus.innerHTML = `ตรวจสอบนักกีฬาทั้งหมด ${scoped.length} คนแล้ว ไม่พบข้อมูลที่ผิดปกติ ${icon("check")}`;
      playerAuditBody.innerHTML =
        '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ไม่พบนักกีฬาที่ข้อมูลผิดปกติ</td></tr>';
      return;
    }

    playerAuditStatus.textContent = `พบนักกีฬา ${flagged.length} คน (จากทั้งหมด ${scoped.length} คน) ที่ข้อมูลอาจไม่ถูกต้อง — แก้ไขแล้วกด "บันทึก" ทีละแถวได้เลย`;
    playerAuditBody.innerHTML = flagged.map(playerAuditRowHtml).join("");
  } catch (err) {
    console.error(err);
    playerAuditStatus.textContent = "โหลดข้อมูลไม่สำเร็จ: " + err.message;
    playerAuditBody.innerHTML =
      '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">โหลดไม่สำเร็จ</td></tr>';
  }
}

// อัปเดตคอลัมน์ "อายุที่คำนวณได้" สดๆ ตอนแก้วันเกิดในตาราง (ก่อนกดบันทึก) ให้เห็นผลทันทีว่าค่าที่แก้ดูสมเหตุสมผล
// หรือยัง และกดบันทึกทีละแถวด้วย event delegation เพราะแถวถูกสร้างใหม่ทุกครั้งที่โหลด — บันทึกสำเร็จแล้วลบแถว
// นั้นออกจากตารางเลย (ไม่ต้องโหลดใหม่ทั้งหมด) เพราะแก้ไขแล้วก็ไม่ผิดปกติอีกต่อไป
playerAuditBody.addEventListener("input", (e) => {
  if (!e.target.matches("[data-audit-birthday]")) return;
  const tr = e.target.closest("tr");
  const age = calcAge(e.target.value);
  tr.querySelector("[data-audit-age-display]").textContent = age !== null ? `${age} ปี` : "-";
});

playerAuditBody.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-audit-save]");
  if (!btn) return;
  const tr = btn.closest("tr");
  const playerId = tr.dataset.playerId;
  const birthday = tr.querySelector("[data-audit-birthday]").value || null;
  const ageGroup = tr.querySelector("[data-audit-age-group]").value || null;

  if (!ageGroup) {
    alert("กรุณาเลือกรุ่นอายุก่อนบันทึก");
    return;
  }

  btn.disabled = true;
  btn.textContent = "กำลังบันทึก...";
  try {
    await updateDoc(doc(db, "players", playerId), { birthday, ageGroup });
    tr.remove();
    if (playerAuditBody.children.length === 0) {
      playerAuditStatus.innerHTML = `แก้ไขครบทุกรายการแล้ว ${icon("check")}`;
      playerAuditBody.innerHTML =
        '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ไม่พบนักกีฬาที่ข้อมูลผิดปกติ</td></tr>';
    }
  } catch (err) {
    console.error(err);
    alert("บันทึกไม่สำเร็จ: " + err.message);
    btn.disabled = false;
    btn.textContent = "บันทึก";
  }
});

function openAdminPlayerAuditSection() {
  hideAllScreens();
  adminPlayerAuditSection.classList.remove("hidden");
  loadPlayerAudit();
}

// ---------- ผู้ดูแลระบบ: แก้ไขบัญชีผู้ใช้คนอื่น (ชื่อ/บทบาท/ทีม/รุ่นอายุ/สถานะ) ----------
// Firestore rules อนุญาต isAdmin() ให้ update เอกสาร coaches ได้ทุกฟิลด์อยู่แล้ว (allow update: if isAdmin();)
// จึงไม่ต้องแก้ rules เพิ่ม — อีเมลปิดแก้ไขไว้เพราะเป็นบัญชี Firebase Auth จริง แก้แค่ฟิลด์ใน Firestore
// จะทำให้ข้อมูลไม่ตรงกับอีเมลที่ใช้ล็อกอินจริง
let editingCoachAccountId = null;

let editingCoachAccount = null;

function updateEditCoachFieldVisibility() {
  const role = editCoachRoleSelect.value;
  editCoachTeamWrap.classList.toggle("hidden", role === "admin" || role === "staff");
  editCoachAgeGroupWrap.classList.toggle("hidden", role !== "coach");
  editCoachPermissionsWrap.classList.toggle("hidden", role !== "staff");
  document.getElementById("edit-coach-personal-wrap").classList.toggle("hidden", role !== "coach");
}

// ชื่อจริง/เบอร์/ใบประกาศของโค้ช (แสดงในการ์ด Coach Data) — โค้ชกรอกเองที่ Profile แอดมินและทีมหลังบ้านที่มีสิทธิ์ coaches แก้ให้ได้ที่นี่
function fillEditCoachPersonal(c) {
  document.getElementById("edit-coach-fullname").value = c.fullName || "";
  document.getElementById("edit-coach-phone").value = c.phone || "";
  const { picked, other } = splitCertificates(c.certificates);
  document.getElementById("edit-coach-certs").innerHTML = COACH_CERTIFICATES.map(
    (cert) => `<label class="flex items-center gap-2 text-sm"><input type="checkbox" class="edit-coach-cert-checkbox" value="${escapeHtml(cert)}"${picked.includes(cert) ? " checked" : ""} /> ${escapeHtml(cert)}</label>`
  ).join("");
  document.getElementById("edit-coach-cert-other").value = other;
}

function readEditCoachPersonal() {
  return parseCoachPersonal({
    fullName: document.getElementById("edit-coach-fullname").value,
    phone: document.getElementById("edit-coach-phone").value,
    certificates: [...document.querySelectorAll(".edit-coach-cert-checkbox:checked")].map((b) => b.value),
    other: document.getElementById("edit-coach-cert-other").value
  });
}

// ช่องติ๊กสิทธิ์ของทีมหลังบ้านในหน้าแก้ไขบัญชี (เฉพาะแอดมินหลักที่เปลี่ยนบทบาทเป็นทีมหลังบ้านหรือแก้สิทธิ์ได้)
function renderEditCoachPermissions(selected) {
  const current = new Set(normalizePermissions(selected));
  editCoachPermissionsEl.innerHTML = "";
  for (const perm of STAFF_PERMISSIONS) {
    const label = document.createElement("label");
    label.className = "flex items-start gap-2 text-sm text-slate-700";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = perm.key;
    box.className = "mt-1 edit-coach-permission-checkbox";
    box.checked = current.has(perm.key);
    const text = document.createElement("span");
    text.innerHTML = `<b class="font-medium">${escapeHtml(perm.label)}</b><br><span class="text-xs text-slate-400">${escapeHtml(perm.hint)}</span>`;
    label.append(box, text);
    editCoachPermissionsEl.appendChild(label);
  }
}

function openEditCoachModal(c) {
  editingCoachAccountId = c.id;
  editingCoachAccount = c;
  // ทีมหลังบ้านที่จัดการโค้ชได้ ปรับบทบาทได้แค่ระหว่างโค้ช/ผู้บริหารทีม (เลื่อนเป็นแอดมินหรือทีมหลังบ้านเป็นของแอดมินหลัก — กฎ Firestore บังคับด้วย)
  for (const opt of editCoachRoleSelect.options) {
    const restricted = isStaffSession() && (opt.value === "admin" || opt.value === "staff");
    opt.hidden = restricted;
    opt.disabled = restricted;
  }
  renderEditCoachPermissions(c.permissions);
  editCoachNameInput.value = c.name || "";
  editCoachEmailInput.value = c.email || "";
  editCoachRoleSelect.value = c.role || "coach";
  populateTeamSelect(editCoachTeamSelect, "-- ไม่ระบุทีม --");
  editCoachTeamSelect.value = c.team || "";
  editCoachPositionSelect.value = c.coachPosition || "head_coach";
  const ageGroups = c.ageGroups || [];
  for (const cb of editCoachAgeGroupCheckboxes) {
    cb.checked = ageGroups.includes(cb.value);
  }
  editCoachStatusSelect.value = c.status || "pending";
  fillEditCoachPersonal(c);
  updateEditCoachFieldVisibility();
  editCoachModalStatus.textContent = "";
  editCoachOverlay.classList.remove("hidden");
}

function closeEditCoachModal() {
  editCoachOverlay.classList.add("hidden");
  editingCoachAccountId = null;
}

editCoachRoleSelect.addEventListener("change", updateEditCoachFieldVisibility);
editCoachCloseBtn.addEventListener("click", closeEditCoachModal);
editCoachCancelBtn.addEventListener("click", closeEditCoachModal);
editCoachOverlay.addEventListener("click", (e) => {
  if (e.target === editCoachOverlay) closeEditCoachModal();
});

editCoachSaveBtn.addEventListener("click", async () => {
  if (!editingCoachAccountId) return;
  const role = editCoachRoleSelect.value;
  const name = editCoachNameInput.value.trim();
  if (!name) {
    editCoachModalStatus.textContent = "กรุณากรอกชื่อ";
    editCoachModalStatus.className = "text-sm text-red-600";
    return;
  }
  if (role === "staff" && !confirm(`ยืนยันตั้งบัญชี "${name}" เป็นทีมหลังบ้านตามสิทธิ์ที่ติ๊ก?`)) return;
  // เลื่อนขั้นเป็นผู้ดูแลระบบเป็นการกระทำที่มีผลกระทบสูง (ให้สิทธิ์เข้าถึงข้อมูลทุกทีมทันที) จึงขอยืนยันซ้ำ
  if (role === "admin") {
    const ok = confirm(`ยืนยันปรับบัญชี "${name}" เป็นผู้ดูแลระบบ? บัญชีนี้จะเข้าถึงข้อมูลของทุกทีมได้ทันที`);
    if (!ok) return;
  }
  // ผู้ดูแลระบบเลือกได้หลายรุ่นแม้เป็น Head Coach — ไม่บังคับจำกัดจำนวนแบบตอนโค้ชลงทะเบียนเอง
  const ageGroups =
    role === "coach" ? Array.from(editCoachAgeGroupCheckboxes).filter((cb) => cb.checked).map((cb) => cb.value) : [];
  const payload = {
    name,
    role,
    status: editCoachStatusSelect.value,
    team: role === "admin" || role === "staff" ? null : editCoachTeamSelect.value || null,
    ageGroups: role === "coach" ? ageGroups : null,
    coachPosition: role === "coach" ? editCoachPositionSelect.value : null
  };
  if (role === "coach") {
    const personal = readEditCoachPersonal();
    if (personal.error) {
      editCoachModalStatus.textContent = personal.error;
      editCoachModalStatus.className = "text-sm text-red-600";
      return;
    }
    Object.assign(payload, personal.value);
  }
  // สิทธิ์ทีมหลังบ้าน: แอดมินหลักเท่านั้นที่ตั้ง/ล้างได้ (ทีมหลังบ้านที่แก้บัญชีโค้ชต้องไม่ส่งฟิลด์ permissions — กฎ Firestore ห้ามแตะ)
  if (!isStaffSession()) {
    if (role === "staff") {
      const perms = normalizePermissions(
        Array.from(editCoachPermissionsEl.querySelectorAll(".edit-coach-permission-checkbox")).filter((b) => b.checked).map((b) => b.value)
      );
      if (perms.length === 0) {
        editCoachModalStatus.textContent = "กรุณาติ๊กสิทธิ์อย่างน้อย 1 ข้อให้ทีมหลังบ้าน";
        editCoachModalStatus.className = "text-sm text-red-600";
        return;
      }
      payload.permissions = perms;
    } else if (editingCoachAccount && "permissions" in editingCoachAccount) {
      payload.permissions = null; // เปลี่ยนบทบาทออกจากทีมหลังบ้าน — ล้างสิทธิ์เดิมทิ้ง
    }
  }
  try {
    editCoachModalStatus.textContent = "กำลังบันทึก...";
    editCoachModalStatus.className = "text-sm text-slate-500";
    await updateDoc(doc(db, "coaches", editingCoachAccountId), payload);
    editCoachModalStatus.innerHTML = `บันทึกสำเร็จ ${icon("check")}`;
    editCoachModalStatus.className = "text-sm text-emerald-600";
    await loadCoachDirectory();
    if (teamSpace() && !staffCoachesSection.classList.contains("hidden")) openStaffCoaches(); // หน้า Coach Data ของหน้าทีมแสดงข้อมูลใหม่ทันที
    setTimeout(closeEditCoachModal, 500);
  } catch (err) {
    console.error(err);
    editCoachModalStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    editCoachModalStatus.className = "text-sm text-red-600";
  }
});

// ผู้ดูแลระบบช่วยโค้ชที่ลืมรหัสผ่าน โดยส่งลิงก์รีเซ็ตไปที่อีเมลของบัญชีนั้นโดยตรง (ผู้ดูแลระบบไม่มีทาง
// เห็นหรือตั้งรหัสผ่านแทนได้เลย เพราะ Firebase Auth ไม่อนุญาตให้เปลี่ยนรหัสผ่านของบัญชีอื่นจากฝั่ง client)
editCoachResetPasswordBtn.addEventListener("click", async () => {
  const email = editCoachEmailInput.value.trim();
  if (!email) return;
  const ok = confirm(`ส่งอีเมลลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email} ใช่หรือไม่?`);
  if (!ok) return;
  try {
    editCoachModalStatus.textContent = "กำลังส่งอีเมล...";
    editCoachModalStatus.className = "text-sm text-slate-500";
    await sendPasswordResetEmail(auth, email);
    editCoachModalStatus.innerHTML = `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${escapeHtml(email)} แล้ว ${icon("check")}`;
    editCoachModalStatus.className = "text-sm text-emerald-600";
  } catch (err) {
    console.error(err);
    editCoachModalStatus.textContent = "ส่งอีเมลไม่สำเร็จ: " + (err.code ? authErrorMessage(err) : err.message);
    editCoachModalStatus.className = "text-sm text-red-600";
  }
});

// ลบเฉพาะโปรไฟล์ใน Firestore (coaches/{uid}) — Firebase Auth ไม่อนุญาตให้ลบบัญชีผู้ใช้อื่นจากฝั่ง client
// เหมือนกัน (ต้องใช้ Admin SDK ฝั่งเซิร์ฟเวอร์) ผลคือบัญชีนั้นเข้าใช้งานไม่ได้ (ระบบมองว่าไม่มีโปรไฟล์) จนกว่าเจ้าของจะส่งคำขอใหม่
// ผ่านฟอร์ม "ส่งคำขออีกครั้ง" หรือสมัครซ้ำด้วยอีเมลเดิม (resubmitForExistingAccount) แล้วผู้ดูแลระบบอนุมัติ — เหมือนกับตอนกดปฏิเสธคำขอ
editCoachDeleteBtn.addEventListener("click", async () => {
  if (!editingCoachAccountId) return;
  if (editingCoachAccountId === auth.currentUser?.uid) {
    alert("ไม่สามารถลบบัญชีของตัวเองได้");
    return;
  }
  const name = editCoachNameInput.value.trim() || editCoachEmailInput.value.trim() || "บัญชีนี้";
  const ok = confirm(`ยืนยันลบบัญชี "${name}" ออกจากระบบถาวร? การลบนี้ไม่สามารถย้อนกลับได้\n\nหมายเหตุ: ลบได้เฉพาะข้อมูลในระบบ บัญชีล็อกอินของอีเมลนี้ยังอยู่ ถ้าเจ้าของสมัครหรือเข้าสู่ระบบอีกครั้ง จะต้องส่งคำขอใหม่และรอให้คุณอนุมัติ`);
  if (!ok) return;
  try {
    editCoachModalStatus.textContent = "กำลังลบ...";
    editCoachModalStatus.className = "text-sm text-slate-500";
    await deleteDoc(doc(db, "coaches", editingCoachAccountId));
    editCoachModalStatus.innerHTML = `ลบบัญชีสำเร็จ ${icon("check")}`;
    editCoachModalStatus.className = "text-sm text-emerald-600";
    await loadCoachDirectory();
    setTimeout(closeEditCoachModal, 500);
  } catch (err) {
    console.error(err);
    editCoachModalStatus.textContent = "ลบไม่สำเร็จ: " + err.message;
    editCoachModalStatus.className = "text-sm text-red-600";
  }
});

// ---------- ผู้ดูแลระบบ: ความคืบหน้าการประเมินรายวัน ----------
const PROGRESS_COLORS = {
  complete: "#10b981",
  partial: "#f59e0b",
  not_started: "#ef4444",
  no_training: "#94a3b8"
};
const PROGRESS_LABELS = {
  complete: "ประเมินครบแล้ว",
  partial: "ประเมินบางส่วน",
  not_started: "ยังไม่เริ่มประเมิน",
  no_training: "ไม่มีฝึกซ้อม / Match Day"
};

// วาดตารางความคืบหน้าของแถวที่ส่งมา (ใช้ซ้ำได้ทั้งตอนโหลดครั้งแรกและตอนสลับปุ่มเลือกทีม)
function renderProgressTable(rows) {
  progressTableBody.innerHTML = "";
  if (rows.length === 0) {
    progressTableBody.innerHTML =
      '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">ยังไม่มีข้อมูล</td></tr>';
    return;
  }
  for (const r of rows) {
    const notEvaluated = Math.max(r.totalPlayers - r.evaluated, 0);
    const completedAtText = r.completedAt
      ? r.completedAt.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น."
      : "-";
    const tr = document.createElement("tr");
    if (r.noTraining) {
      tr.innerHTML = `
        <td class="emphasis">${escapeHtml(r.coach.name ?? "-")}</td>
        <td>${escapeHtml(r.coach.team)}</td>
        <td>${r.totalPlayers}</td>
        <td class="text-slate-400" colspan="2">${r.matchDay ? "Match Day" : "ไม่มีฝึกซ้อม"}</td>
        <td>-</td>
      `;
    } else {
      tr.innerHTML = `
        <td class="emphasis">${escapeHtml(r.coach.name ?? "-")}</td>
        <td>${escapeHtml(r.coach.team)}</td>
        <td>${r.totalPlayers}</td>
        <td class="text-emerald-600 font-medium">${r.evaluated}</td>
        <td class="text-red-500 font-medium">${notEvaluated}</td>
        <td>${completedAtText}</td>
      `;
    }
    progressTableBody.appendChild(tr);
  }
  applyDataLabels(progressTableBody);
}

async function loadDailyProgress(dateStr) {
  progressTableBody.innerHTML =
    '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';

  const coachSnap = await getDocs(collection(db, "coaches"));
  const coaches = [];
  coachSnap.forEach((d) => {
    const data = d.data();
    if (data.status === "approved" && data.role === "coach" && data.team) {
      // หน้าทีม: เฉพาะโค้ชของทีมที่เลือกและรุ่นอายุที่กรองไว้ (ไม่มีแท็บเลือกทีมซ้ำ)
      if (teamSpace() && !(data.team === myTeam && matchesAgeFilter(data.ageGroups, staffAgeFilter))) return;
      coaches.push({ id: d.id, ...data });
    }
  });

  if (coaches.length === 0) {
    progressTeamTabs.classList.add("hidden");
    progressTeamTabs.innerHTML = "";
    progressTableBody.innerHTML =
      '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">ยังไม่มีโค้ชที่ได้รับอนุมัติ</td></tr>';
    renderProgressPie([]);
    return;
  }

  const rows = await Promise.all(
    coaches.map(async (c) => {
      const [playersSnap, sessionSnap] = await Promise.all([
        getDocs(query(collection(db, "players"), where("team", "==", c.team))),
        getDocs(query(collection(db, "sessions"), where("date", "==", dateStr), where("team", "==", c.team)))
      ]);
      // นับเฉพาะนักกีฬาในรุ่นอายุ (และตำแหน่งถ้าเป็น GK Coach) ที่โค้ชคนนี้รับผิดชอบจริง ไม่ใช่นักกีฬาทั้งทีม
      // (ทีมหนึ่งมีหลายรุ่นอายุ/หลายโค้ชดูแลคนละรุ่น — sessions/attendance ยังผูกกับ "ทีม" ทั้งก้อนต่อวัน)
      const players = playersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const myPlayerIds = getCoachPlayerIds(c, players);
      let totalPlayers = myPlayerIds.size;

      if (sessionSnap.empty) {
        return { coach: c, totalPlayers, evaluated: 0, noTraining: false, completedAt: null };
      }
      const sessionDoc = sessionSnap.docs[0];
      const sessionData = sessionDoc.data();
      if (sessionData.noTraining) {
        return { coach: c, totalPlayers, evaluated: 0, noTraining: true, completedAt: null };
      }
      // รุ่นอายุที่มี Match Day ในวันนั้นไม่นับเป็นวันเช็คชื่อซ้อม — ถ้านักกีฬาทุกคนของโค้ชอยู่ในรุ่นเหล่านั้นถือเป็น Match Day ทั้งแถว
      const matchDayGroups = new Set(sessionData.matchDayAgeGroups || []);
      if (matchDayGroups.size > 0) {
        for (const p of players) if (matchDayGroups.has(p.ageGroup)) myPlayerIds.delete(p.id);
        if (totalPlayers > 0 && myPlayerIds.size === 0) {
          return { coach: c, totalPlayers, evaluated: 0, noTraining: true, matchDay: true, completedAt: null };
        }
        totalPlayers = myPlayerIds.size;
      }
      const attendanceSnap = await getDocs(
        query(collection(db, "attendance"), where("sessionId", "==", sessionDoc.id))
      );
      const evaluatedRecords = attendanceSnap.docs
        .map((d) => d.data())
        .filter((a) => myPlayerIds.has(a.playerId) && isPlayerFullyEvaluated(a));
      let completedAt = null;
      if (totalPlayers > 0 && evaluatedRecords.length >= totalPlayers) {
        for (const a of evaluatedRecords) {
          if (a.updatedAt && typeof a.updatedAt.toDate === "function") {
            const t = a.updatedAt.toDate();
            if (!completedAt || t > completedAt) completedAt = t;
          }
        }
      }
      return { coach: c, totalPlayers, evaluated: evaluatedRecords.length, noTraining: false, completedAt };
    })
  );

  // เรียงตามลำดับทีม (TEAMS) แล้วตามรุ่นอายุน้อยไปมากภายในทีมเดียวกัน
  rows.sort((a, b) => {
    const teamDiff = TEAMS.indexOf(a.coach.team) - TEAMS.indexOf(b.coach.team);
    return teamDiff !== 0 ? teamDiff : ageGroupSortKey(a.coach.ageGroups) - ageGroupSortKey(b.coach.ageGroups);
  });

  // เลือกดูทีละทีมผ่านปุ่มแทนการแสดงทุกทีมพร้อมกัน โดย default เลือกทีมแรกให้อัตโนมัติ
  const teamsPresent = Array.from(new Set(rows.map((r) => r.coach.team)));
  progressTeamTabs.classList.toggle("hidden", teamSpace());
  progressTeamTabs.innerHTML = "";

  function showTeam(team, btn) {
    for (const tabBtn of progressTeamTabs.children) {
      tabBtn.classList.toggle("btn-primary", tabBtn === btn);
      tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
    }
    const teamRows = rows.filter((r) => r.coach.team === team);
    renderProgressTable(teamRows);
    renderProgressPie(teamRows);
  }

  for (const team of teamsPresent) {
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.className = "btn btn-secondary btn-sm";
    tabBtn.innerHTML = `${teamLogoImg(team)}${team}`;
    tabBtn.addEventListener("click", () => showTeam(team, tabBtn));
    progressTeamTabs.appendChild(tabBtn);
  }
  // ถ้ามาจากลิงก์แจ้งเตือนที่ระบุทีมไว้ (#admin=progress&team=...) ให้เปิดทีมนั้นให้ทันทีแทนทีมแรกตามลำดับปกติ
  // เพื่อให้ผู้ดูแลระบบดำเนินการต่อจากที่คลิกแจ้งเตือนได้เลยโดยไม่ต้องไล่หาทีมเอง
  const linkedTeam = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("team");
  const defaultIndex = linkedTeam ? teamsPresent.indexOf(linkedTeam) : -1;
  const startIndex = defaultIndex >= 0 ? defaultIndex : 0;
  showTeam(teamsPresent[startIndex], progressTeamTabs.children[startIndex]);
}

function categorizeProgress(r) {
  if (r.noTraining) return "no_training";
  if (r.totalPlayers === 0) return null; // ยังไม่มีนักกีฬาในรุ่นที่ดูแล ไม่นับในภาพรวม
  if (r.evaluated >= r.totalPlayers) return "complete";
  if (r.evaluated > 0) return "partial";
  return "not_started";
}

function renderProgressPie(rows) {
  const counts = { complete: 0, partial: 0, not_started: 0, no_training: 0 };
  for (const r of rows) {
    const cat = categorizeProgress(r);
    if (cat) counts[cat] += 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  if (total === 0) {
    progressPie.style.background = "conic-gradient(#e2e8f0 0% 100%)";
    progressLegend.innerHTML = '<p class="text-slate-400 text-center">ไม่มีข้อมูล</p>';
    return;
  }

  let acc = 0;
  const segments = [];
  for (const key of Object.keys(counts)) {
    if (counts[key] === 0) continue;
    const percent = (counts[key] / total) * 100;
    const start = acc;
    acc += percent;
    segments.push(`${PROGRESS_COLORS[key]} ${start}% ${acc}%`);
  }
  progressPie.style.background = `conic-gradient(${segments.join(", ")})`;

  progressLegend.innerHTML = Object.keys(counts)
    .filter((key) => counts[key] > 0)
    .map(
      (key) => `
      <div class="flex items-center gap-2">
        <span class="w-3 h-3 rounded-full inline-block" style="background:${PROGRESS_COLORS[key]}"></span>
        <span class="text-slate-600">${PROGRESS_LABELS[key]}: ${counts[key]} ทีม</span>
      </div>`
    )
    .join("");
}

progressRefreshBtn.addEventListener("click", () => {
  if (!progressDateInput.value) return;
  loadDailyProgress(progressDateInput.value);
});

// หาบัญชีโค้ช/ผู้บริหารทีมตัวจริงของทีมนี้ (ถ้ามี) เพื่อเอาชื่อ/อีเมล/สถานะจริงมาแสดง แทนที่จะค้างเป็น
// ข้อมูลของผู้ดูแลระบบเอง — ให้หน้าจอตอนสวมบทบาทตรงกับที่เจ้าของบัญชีจริงเห็น 100% ไม่มีร่องรอยของผู้ดูแลระบบ
// หลงเหลือให้สับสน จนกว่าจะกดกลับแผงควบคุมผู้ดูแลระบบ
// ถ้ามีโค้ชหลายคนตรงเงื่อนไข (role="coach") ให้เลือก Head Coach ก่อน Assistant Coach ก่อนตำแหน่งอื่น (แทนที่จะ
// เอาคนแรกที่เจอแบบสุ่มตามลำดับ query) เพื่อให้ "โค้ชตัวแทนทีม" ที่แสดงตอนสวมบทบาทแบบกว้าง (ไม่เจาะจงคน — ดู
// coachRecordOverride ใน enterTeamManagementMode) สอดคล้องกับหลักการเดียวกับ buildCoachNameByAgeGroup ใน
// app.js ที่ให้สิทธิ์ Head Coach เหนือกว่า Assistant Coach เสมอ
async function findCoachRecordForTeam(team, role) {
  const snap = await getDocs(
    query(
      collection(db, "coaches"),
      where("team", "==", team),
      where("role", "==", role),
      where("status", "==", "approved")
    )
  );
  if (snap.empty) return null;
  const docs = snap.docs.map((d) => d.data());
  if (role !== "coach") return docs[0];
  const priority = { head_coach: 0, assistant_coach: 1 };
  docs.sort((a, b) => (priority[a.coachPosition] ?? 2) - (priority[b.coachPosition] ?? 2));
  return docs[0];
}

// coachRecordOverride: ระบุได้เมื่อรู้ตัวโค้ชที่ต้องการสวมบทบาทแน่ชัดอยู่แล้ว (เช่น คลิกชื่อโค้ชคนใดคนหนึ่งใน
// รายชื่อโค้ช) เพื่อไม่ให้ไปหลงเอาโค้ชคนแรกที่เจอในทีมมาแสดงผิดคน (ทีมหนึ่งมีโค้ชได้หลายคนคนละรุ่นอายุ) ถ้าไม่ระบุ
// จะ fallback ไปหาโค้ชคนแรกของทีมเหมือนเดิม (ใช้ตอนกดจากปุ่ม "จัดการทีมนี้ →" ซึ่งไม่ได้เจาะจงคนใดคนหนึ่ง)
// landing: ฟังก์ชันที่เปิดหน้าจอแรกหลังเข้าโหมด (ค่าเริ่มต้น Daily — ตอนรีเฟรชจะส่งฟังก์ชันที่เปิดหน้าจอเดิมมาแทน)
async function enterTeamManagementMode(team, returnSection, coachRecordOverride, landing = showDaily) {
  // เข้ามาจากหน้าทีม (เช่น กดชื่อโค้ช/"จัดการทีมนี้" ในรายชื่อโค้ชของเมนู Admin) = ตอนกดออกกลับหน้าทีมเดิม ไม่ใช่แผงเก่า
  if (teamSpace()) returnToTeamSpace = { team: myTeam, mode: adminSpace() ? "admin" : "staff", screen: currentScreenKey() };
  myTeam = team;
  adminViewingAs = "coach";
  adminViewingCoachId = coachRecordOverride?.id || null;
  const coachRecord = coachRecordOverride || (await findCoachRecordForTeam(team, "coach"));
  // ถ้าเจาะจงโค้ชคนใดคนหนึ่ง (coachRecordOverride — คลิกชื่อโค้ชคนนั้นมาโดยตรง) จำกัด myAgeGroups ตามรุ่นอายุ
  // ที่โค้ชคนนั้นรับผิดชอบจริง เพื่อให้เห็นเฉพาะนักกีฬารุ่นที่ดูแล ตรงกับหน้าจอที่โค้ชคนนั้นเห็นจริง 100% แต่ถ้าเป็น
  // การจัดการทีมแบบกว้างผ่านปุ่ม "จัดการทีมนี้ →" (ไม่ได้เจาะจงคนใดคนหนึ่ง) ให้เข้าถึงได้ทุกรุ่นอายุของทีมเหมือนเดิม
  myAgeGroups = coachRecordOverride ? coachRecord?.ageGroups || [] : [];
  myCoachPosition = coachRecordOverride ? coachRecord?.coachPosition || null : null;
  myCoachName = coachRecord?.name || auth.currentUser?.email;
  currentCoachRecord = coachRecordOverride ? coachRecord : null;
  // แสดงชื่อ/อีเมล/สถานะ/รุ่นอายุของโค้ชตัวจริง (ถ้าหาเจอ) แทนข้อมูลของผู้ดูแลระบบเอง เพื่อให้หน้าจอเหมือนที่โค้ช
  // จริงเห็นทุกประการเวลาสวมบทบาทเข้ามาทดสอบ/ตรวจสอบระบบ — สลับกลับตอนออกจากโหมดนี้ที่ exitTeamManagementToAdminPanel()
  coachNameEl.textContent = coachRecord?.name || team;
  coachEmailEl.textContent = coachRecord?.email || "-";
  coachStatusBadgeEl.innerHTML = '<span class="badge badge-success">อนุมัติแล้ว</span>';
  coachRoleBadgeEl.textContent = "โค้ช";
  coachRoleBadgeEl.className = "badge badge-success";
  coachTeamEl.innerHTML = `${teamLogoImg(team)}${team}`;
  coachAgeGroupsWrap.classList.remove("hidden");
  // ใช้ ageGroups ของโค้ชคนนั้นโดยตรงจาก Firestore (ไม่ใช้รุ่นอายุที่ปรากฏในรายชื่อนักกีฬาของทั้งทีม เพราะ
  // ทีมหนึ่งมีนักกีฬาหลายรุ่น อาจไม่ตรงกับรุ่นที่โค้ชคนนี้รับผิดชอบจริง)
  coachAgeGroupsEl.textContent = coachRecord?.ageGroups?.length ? coachRecord.ageGroups.join(", ") : "-";
  if (!dateInput.value) {
    dateInput.value = todayBangkok();
  }
  // เมนูนี้ถูกเข้าถึงผ่านผู้ดูแลระบบ (ไม่ใช่โค้ชล็อกอินเอง) จึงต้องมีรายการ "กลับแผงควบคุมผู้ดูแลระบบ"
  // ใน nav drawer ที่ย้อนกลับไปจุดที่พามาที่นี่ทีละสเต็ป (ดู exitTeamManagementToAdminPanel)
  adminReturnSection = returnSection || adminManageTeamSection;
  await loadPlayers();
  renderDrawerItems();
  landing();
}

// ---------- ทีมหลังบ้าน: หน้าทีม (เมนู 9 รายการ ดูอย่างเดียว) ----------
// เข้าจากหน้าเลือกทีม (#admin=team&team=<ทีม>&as=staff) — ใช้โมดูลของโค้ชทั้งหมดต่อ โดยตั้ง myAgeGroups ตามตัวกรองรุ่นอายุ
// ("" = รวมทุกรุ่น = [] เหมือนโหมดจัดการทีมแบบกว้างของผู้ดูแลระบบ) เปลี่ยนตัวกรองแล้วเปิดหน้าจอเดิมใหม่ให้โหลดข้อมูลตามรุ่นที่เลือก
// การแก้ข้อมูลแทนโค้ชยังทำได้ในโหมดจัดการทีมเดิม (สิทธิ์ manageTeams) หน้าทีมนี้ซ่อนปุ่มแก้/ลบ/เพิ่มของโค้ชทั้งหมด (body.staff-space)
let staffAgeFilter = "";
let staffTeamAgeGroups = [];
let staffPlayerCounts = null; // { total, byGroup: Map } จำนวนนักกีฬาต่อรุ่นของทีม (นับตอนยังไม่กรองรุ่น) ใช้ในปุ่ม "เรียกดูตามรุ่นอายุ" ของ Player Data
let staffCoachCounts = null; // เหมือนกัน แต่เป็นจำนวนโค้ชของ Coach Data

const countPlayersByGroup = (list) => ({ total: list.length, byGroup: new Map(ageGroupsOf(list).map((g) => [g, list.filter((p) => p.ageGroup === g).length])) });

// ปุ่ม "เรียกดูตามรุ่นอายุ" ในหน้า Coach Data / Player Data ของหน้าทีม (แทนแถบรุ่นอายุใต้เมนูของสองหน้านี้)
// หน้าที่นับเป็นจำนวนนักกีฬาต่อรุ่น (Player Data / Attendance / Athlete Results) — นับจากนักกีฬาทั้งทีมตอนที่ยังไม่กรองรุ่น
function renderPlayerAgeBrowse(el) {
  if (teamSpace() && !staffAgeFilter) staffPlayerCounts = countPlayersByGroup(players);
  renderAgeBrowse(el, staffPlayerCounts, "คน");
}

function renderAgeBrowse(el, counts, unit) {
  el.innerHTML = teamSpace() && staffTeamAgeGroups.length > 0 ? ageBrowseHtml({ groups: staffTeamAgeGroups.map((value) => ({ value, count: counts ? (counts.byGroup.get(value) ?? 0) : null })), total: counts ? counts.total : null, selected: staffAgeFilter, unit }) : "";
}
const staffFilterKey = (team) => `staffAgeFilter:${team}`;

function readStoredStaffFilter(team) {
  try {
    return sessionStorage.getItem(staffFilterKey(team)) || "";
  } catch {
    return "";
  }
}

function storeStaffFilter(team, value) {
  try {
    sessionStorage.setItem(staffFilterKey(team), value);
  } catch {
    // เก็บค่าตัวกรองไม่ได้ (โหมดส่วนตัว/บล็อกคุกกี้) ก็ใช้งานต่อได้ แค่ไม่จำค่าข้ามการรีเฟรช
  }
}

async function enterTeamSpace(team, mode, landing = () => openStaffHome()) {
  myTeam = team;
  adminViewingAs = mode === "admin" ? "admin-space" : mode === "executive" ? "exec-space" : "staff";
  adminViewingCoachId = null;
  myAgeGroups = [];
  myCoachPosition = null;
  currentCoachRecord = null;
  myCoachName = adminOwnName;
  coachTeamEl.innerHTML = `${teamLogoImg(team)}${team}`;
  coachAgeGroupsWrap.classList.add("hidden");
  if (!dateInput.value) dateInput.value = todayBangkok();
  // โหลดทุกรุ่นก่อนเพื่อรู้ว่าทีมนี้มีรุ่นอายุอะไรบ้าง แล้วค่อยโหลดซ้ำตามตัวกรองที่จำไว้
  await loadPlayers();
  staffTeamAgeGroups = ageGroupsOf(players);
  staffPlayerCounts = countPlayersByGroup(players);
  staffCoachCounts = null;
  staffAgeFilter = validFilter(readStoredStaffFilter(team), staffTeamAgeGroups);
  if (staffAgeFilter) {
    myAgeGroups = ageGroupsForFilter(staffAgeFilter);
    await loadPlayers();
  }
  if (!(execSpace() && currentIsAdmin)) adminReturnSection = null; // แอดมินที่ดูในมุมมองผู้บริหารต้องรู้ว่าจะกลับแผงไหน
  renderDrawerItems();
  landing();
}

function renderStaffFilter() {
  const show = teamSpace() && staffTeamAgeGroups.length > 0 && AGE_FILTER_SCREENS.includes(currentScreenKey());
  staffFilterNav.classList.toggle("hidden", !show);
  if (!show) {
    staffFilterInner.innerHTML = "";
    return;
  }
  const chip = (value, label) => {
    const cls = value === staffAgeFilter ? "staff-filter-chip active" : "staff-filter-chip";
    return `<button type="button" class="${cls}" data-age="${escapeHtml(value)}" aria-pressed="${value === staffAgeFilter}">${escapeHtml(label)}</button>`;
  };
  staffFilterInner.innerHTML = `<span class="staff-filter-label">รุ่นอายุ</span>${chip("", "รวมทุกรุ่น")}${staffTeamAgeGroups.map((g) => chip(g, g)).join("")}`;
}

let ageFilterReopen = false; // true ระหว่างเปิดหน้าซ้ำเพราะเปลี่ยนรุ่น = หน้าที่มีตัวเลือกเดือน (Plan/Report Data) ไม่ต้องรีเซ็ตเดือนกลับเป็นเดือนนี้
async function setStaffAgeFilter(value) {
  const next = validFilter(value, staffTeamAgeGroups);
  if (next === staffAgeFilter) return;
  staffAgeFilter = next;
  storeStaffFilter(myTeam, next);
  myAgeGroups = ageGroupsForFilter(next);
  await loadPlayers();
  // เปิดหน้าจอเดิมซ้ำให้โหลดข้อมูลตามรุ่นที่เลือก (หน้าที่ไม่มีใน openCoachScreen เช่น รายละเอียดนักกีฬา กลับไปแกลเลอรี)
  // openCoachScreen ทำงานทันที จึงใช้ธงคั่นช่วงนี้ — หน้าที่มีตัวเลือกเดือน (Plan/Report Data) จะไม่รีเซ็ตเดือนเมื่อเปลี่ยนรุ่น
  ageFilterReopen = true;
  try {
    openCoachScreen(currentScreenKey() || "staff-home", dateInput.value);
  } finally {
    ageFilterReopen = false;
  }
}

for (const el of [staffFilterInner, staffCoachesAge, playerGalleryAge, matchHistoryAge, attendanceGridAge, athleteResultsAge, planDataAge, reportDataAge, injuryResultsAge]) {
  el.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-age]");
    if (btn) setStaffAgeFilter(btn.dataset.age);
  });
}

// เมนู Admin (แอดมิน) / Tools (ทีมหลังบ้าน): การ์ดเครื่องมือตามสิทธิ์ (admin-tools.js) — กดการ์ดเปิดหน้าเครื่องมือในแผงผู้ดูแล
// หน้าเครื่องมือเหล่านี้ไม่ผูกกับทีม (เช่น รายชื่อโค้ชทุกทีม) แต่ยังอยู่ในหน้าทีม: แถบเมนู/ปุ่มกลับพามาหน้านี้ได้
let returnToTeamSpace = null; // { team, mode, screen } — จำหน้าทีมที่มาจาก (เช่น ดูหน้าจอของโค้ชรายคน) เพื่อกลับมาหน้าเดิมเมื่อกดออก

const TOOL_OPENERS = {
  approvals: () => openAdminApprovalsSection(),
  coaches: () => openAdminCoachesSection(),
  "staff-announcements": () => openAdminStaffAnnouncementsSection(),
  progress: () => openAdminProgressSection(),
  print: () => openAdminPrintSection(),
  "player-audit": () => openAdminPlayerAuditSection(),
  "masc-rounds": () => openAdminMascRoundsSection(),
  "fitness-rounds": () => openAdminFitnessRoundsSection(),
  "athlete-windows": () => openAdminAthleteWindowsSection(),
  development: () => openStaffDevelopment(),
  "team-dashboard": () => openStaffDashboard()
};

// Dashboard ของทีม: ฝัง index.html ไว้ในหน้าทีม ใช้ทีมของหน้าทีม (Dashboard ไม่มีตัวกรองรุ่นอายุ — ตัวกรองด้านบนจึงไม่มีผลกับหน้านี้)
function openStaffDashboard() {
  hideAllScreens();
  staffDashboardSection.classList.remove("hidden");
  // ผู้บริหาร (และแอดมินที่เปิดมุมมองผู้บริหาร) เห็น Dashboard แบบสรุปของผู้บริหาร: view=exec
  showEmbedded(staffDashboardFrame, "index.html", { team: myTeam, view: execSpace() ? "exec" : "" });
}

// พัฒนาการนักกีฬา: ฝังหน้า development.html ไว้ในหน้าทีม ใช้ทีมและรุ่นอายุจากตัวกรองด้านบน (เปลี่ยนตัวกรอง = เปิดหน้านี้ซ้ำด้วยค่าใหม่)
function openStaffDevelopment() {
  hideAllScreens();
  staffDevelopmentSection.classList.remove("hidden");
  showEmbedded(staffDevelopmentFrame, "development.html", { team: myTeam, ageGroup: staffAgeFilter || "__ALL__" });
}

function openStaffTools() {
  hideAllScreens();
  staffToolsSection.classList.remove("hidden");
  const groups = toolGroupsFor(isStaffSession() ? currentStaffPerms : null);
  staffToolsBody.innerHTML = groups
    .map(
      (g) => `<div class="space-y-3"><h3 class="section-title">${escapeHtml(g.label)}</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${g.tools
        .map(
          (t) => `<button type="button" data-tool="${escapeHtml(t.feature)}" class="card card-pad match-data-card"><span class="match-data-card-title">${icon(t.icon)} ${escapeHtml(t.label)}</span><span class="match-data-card-text">${escapeHtml(t.hint)}</span></button>`
        )
        .join("")}</div></div>`
    )
    .join("");
}

staffToolsBody.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-tool]");
  if (!btn) return;
  TOOL_OPENERS[btn.dataset.tool]?.();
});

// แอดมิน: เมนู Attendance ของหน้าทีม (สรุปการเข้าซ้อม / เช็คชื่อแทนโค้ช)
function openStaffAttendanceMenu() {
  hideAllScreens();
  staffAttendanceMenuSection.classList.remove("hidden");
}
for (const btn of document.querySelectorAll("[data-staff-att-nav]")) btn.addEventListener("click", () => COACH_SCREEN_OPENERS[btn.dataset.staffAttNav]?.());

// Home ของหน้าทีม — ประกาศจากผู้ดูแลระบบ + (สิทธิ์ meetings) งาน Meeting ที่รอตรวจ (staff-home-ui.js)
initStaffHome(staffHomeBody, () => openCoachMenuItem("meeting"));
// Home ของแอดมิน: ภาพรวมของทีมที่เลือกวันนี้ (admin-home-ui.js) — กดการ์ดคำขอลงทะเบียน/บาดเจ็บไปหน้านั้น
const HOME_TARGETS = { approvals: () => TOOL_OPENERS.approvals(), injury: () => openInjuryResults(), dashboard: () => openStaffDashboard(), coaches: () => openStaffCoaches(), players: () => openPlayerGallery(), meeting: () => openCoachMenuItem("meeting") };
initAdminHome(staffHomeBody, (go) => HOME_TARGETS[go]?.());
function openStaffHome() {
  hideAllScreens();
  staffHomeSection.classList.remove("hidden");
  staffHomeSection.querySelector(".page-heading").classList.toggle("hidden", execSpace() || adminSpace() || staffSpace()); // ผู้บริหาร/แอดมิน/ทีมหลังบ้านใช้แถบทีมแทนหัวเรื่อง
  staffHomeSubtitle.textContent = execSpace() ? "ข้อความจากผู้ดูแลระบบและภาพรวมของทีมวันนี้" : adminSpace() ? "ภาพรวมของทีมวันนี้และงานที่รอตรวจ" : "แจ้งเตือนจากผู้ดูแลระบบและงานที่รอตรวจ";
  if (adminSpace()) {
    showAdminHome(staffHomeBody, { team: myTeam });
    return;
  }
  // ผู้บริหาร: แถบทีม → การ์ดตัวเลข → ข้อความจากผู้ดูแลระบบ (ย่อไว้) → ต้องติดตามวันนี้ (exec-home.js)
  if (execSpace()) {
    execNotesExpanded = false;
    // showAdminHome วาดทั้งหน้า (รวมช่อง #exec-home-notes) แล้วจึงโหลดข้อความเข้าช่องนั้น
    showAdminHome(staffHomeBody, { team: myTeam, executive: true }).then(() => {
      const notesEl = staffHomeBody.querySelector("#exec-home-notes");
      if (notesEl) loadExecutiveNotes(myTeam, notesEl);
    });
    return;
  }
  showAdminHome(staffHomeBody, { team: myTeam, staff: { uid: auth.currentUser.uid, canMeetings: staffCan(currentStaffPerms, "meetings") } });
}

// Coach Data — แกลเลอรีการ์ดโค้ชของทีม (รูป ชื่อ ตำแหน่ง รุ่นอายุ เบอร์ ใบประกาศ อีเมล) กรองตามรุ่นอายุที่โค้ชรับผิดชอบ
// กดการ์ดเพื่อดูผลงานเดือนนี้ของโค้ชคนนั้น (ตารางสรุปชุดเดียวกับหน้าผู้บริหาร) — เบอร์โทรแสดงเฉพาะหน้านี้ (ทีมหลังบ้าน/แอดมิน)
let staffCoachRows = [];

function showStaffCoachGrid() {
  staffCoachDetail.classList.add("hidden");
  staffCoachesGrid.classList.remove("hidden");
}

async function openStaffCoaches() {
  hideAllScreens();
  staffCoachesSection.classList.remove("hidden");
  showStaffCoachGrid();
  staffCoachesSubtitle.textContent = `${myTeam} · ${staffAgeFilter ? `รุ่น ${staffAgeFilter}` : "ทุกรุ่น"} · ดูอย่างเดียว`;
  renderAgeBrowse(staffCoachesAge, staffCoachCounts, "โค้ช");
  const team = myTeam;
  const key = `coach-rows:${team}:${thisMonthBangkok()}`;
  if (!cacheHas(key)) staffCoachesGrid.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  try {
    await swr(key, () => computeCoachMonthlySummaryRows(team), (all) => {
      if (team !== myTeam) return;
      staffCoachCounts = { total: all.length, byGroup: new Map(staffTeamAgeGroups.map((g) => [g, all.filter((r) => matchesAgeFilter(r.ageGroups, g)).length])) };
      renderAgeBrowse(staffCoachesAge, staffCoachCounts, "โค้ช");
      const rows = all.filter((r) => matchesAgeFilter(r.ageGroups, staffAgeFilter));
      staffCoachRows = rows;
      if (rows.length === 0) {
        staffCoachesGrid.innerHTML = `<p class="text-sm text-slate-400">${staffAgeFilter ? `ไม่มีโค้ชที่ดูแลรุ่น ${escapeHtml(staffAgeFilter)} ในทีมนี้` : "ยังไม่มีโค้ชในทีมนี้"}</p>`;
        return;
      }
      staffCoachesGrid.innerHTML = rows.map((r) => coachCardHtml(r.coach, { showPhone: true })).join("");
    });
  } catch (err) {
    console.error(err);
    staffCoachesGrid.innerHTML = `<p class="text-sm text-red-600">โหลดข้อมูลโค้ชไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

staffCoachesGrid.addEventListener("click", (e) => {
  const card = e.target.closest("[data-coach-card]");
  const row = card && staffCoachRows.find((r) => r.coachId === card.dataset.coachCard);
  if (!row) return;
  staffCoachDetailInfo.innerHTML = coachDetailHtml({ coach: row.coach, team: myTeam, ageRows: ageGroupRows(row.coach, row.teamPlayers || []) });
  // แอดมิน (และทีมหลังบ้านที่มีสิทธิ์ coaches) แก้บัญชีโค้ชได้จากหน้านี้เลย
  if (adminCan("coaches")) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary btn-sm";
    editBtn.textContent = "แก้ไขบัญชีโค้ช";
    editBtn.addEventListener("click", () => openEditCoachModal(row.coach));
    staffCoachDetailInfo.appendChild(editBtn);
  }
  // แอดมิน (และทีมหลังบ้านที่มีสิทธิ์ manageTeams) ดูหน้าจอของโค้ชคนนี้ตามที่โค้ชเห็นจริงได้ — กด "กลับหน้าทีม" ในลิ้นชัก ☰ เพื่อกลับมาที่หน้านี้
  if (adminCan("manage-team") && row.coach.role === "coach") {
    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "btn btn-secondary btn-sm ml-2";
    viewBtn.textContent = "ดูหน้าจอของโค้ชคนนี้";
    viewBtn.addEventListener("click", () => enterTeamManagementMode(myTeam, staffCoachesSection, row.coach));
    staffCoachDetailInfo.appendChild(viewBtn);
  }
  staffCoachDetailName.textContent = `ผลงานเดือนนี้ · ${row.coachName}`;
  staffCoachDetailBody.innerHTML = "";
  staffCoachDetailBody.appendChild(renderCoachDetailContent(row));
  staffCoachesGrid.classList.add("hidden");
  staffCoachDetail.classList.remove("hidden");
  staffCoachDetail.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("staff-coach-detail-back").addEventListener("click", showStaffCoachGrid);
// ผู้ดูแลระบบสวมบทบาทเป็น "ผู้บริหารทีม" (ดูอย่างเดียว) แทนที่จะเป็นโค้ชเต็มรูปแบบ — ใช้ตรวจสอบว่าหน้าจอ
// ที่ผู้บริหารทีมจริงเห็นถูกต้องหรือไม่ โดยไม่ต้องขอให้ผู้บริหารทีมจริงล็อกอินทดสอบให้
async function enterExecutiveViewMode(team, returnSection, execRecordOverride, landing = () => openStaffHome()) {
  if (teamSpace()) returnToTeamSpace = { team: myTeam, mode: adminSpace() ? "admin" : "staff", screen: currentScreenKey() };
  const execRecord = execRecordOverride || (await findCoachRecordForTeam(team, "executive"));
  adminViewingCoachId = execRecordOverride?.id || null;
  adminReturnSection = returnSection || adminManageTeamSection;
  await enterTeamSpace(team, "executive", landing);
  // แสดงชื่อ/อีเมล/สถานะของผู้บริหารทีมตัวจริง (ถ้าหาเจอ) แทนข้อมูลของผู้ดูแลระบบเอง เหมือนกับโหมดโค้ช
  coachNameEl.textContent = execRecord?.name || team;
  coachEmailEl.textContent = execRecord?.email || "-";
  coachStatusBadgeEl.innerHTML = '<span class="badge badge-success">อนุมัติแล้ว</span>';
  coachRoleBadgeEl.textContent = "ผู้บริหารทีม";
  coachRoleBadgeEl.className = "badge badge-neutral";
  renderDrawerItems();
}
// ข้อความที่ผู้ดูแลระบบส่งถึงทีมนี้โดยตรง (เช่น แจ้งนักกีฬาที่มีพัฒนาการดี หรือแจ้งปัญหาของโค้ช) — ใช้ร่วมกันทั้ง
// บัญชีผู้บริหารทีมจริง (executiveNotesList ในหน้าสรุปภาพรวม) และ Home ของทีมหลังบ้าน/ผู้บริหารที่แอดมินสวมบทบาท
// (หน้า Home ของโค้ชแสดงเฉพาะข้อความที่ยังไม่อ่านเป็นการ์ดในแถบ "งานที่ต้องดำเนินการ" — ดู refreshHomeTodo)
// listEl ระบุปลายทางที่จะ render (รับพารามิเตอร์แทนการฝัง element เดียวตายตัว เพราะมีหลายจุดที่ต้องใช้ร่วมกัน)
let currentExecutiveNotesTeam = null;
let currentExecutiveNotesListEl = null;

const noteTime = (n) => (n.createdAt && typeof n.createdAt.toDate === "function" ? n.createdAt.toDate().getTime() : 0);
const notePostedAt = (n) =>
  n.createdAt && typeof n.createdAt.toDate === "function" ? n.createdAt.toDate().toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "-";

function executiveNoteCardHtml(n) {
  const typeIcon = n.type === "player" ? icon("star") : n.type === "coach" ? icon("alert-triangle") : icon("pin");
  const unreadBadge = n.read ? "" : '<span class="badge badge-info">ใหม่</span>';
  const readBtn = n.read
    ? ""
    : `<button type="button" class="btn btn-ghost btn-sm mt-2" data-mark-read-id="${n.id}">${icon("check")} ทำเครื่องหมายว่าอ่านแล้ว</button>`;
  return `
          <div class="card card-pad${n.read ? "" : " border-2 border-blue-200"}">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <p class="font-semibold">${typeIcon} ${escapeHtml(n.refLabel ?? "-")}</p>
              ${unreadBadge}
            </div>
            <p class="text-sm text-slate-600 mt-1 whitespace-pre-line">${escapeHtml(n.message ?? "-")}</p>
            <p class="text-xs text-slate-400 mt-2">จาก ${escapeHtml(n.createdBy ?? "ผู้ดูแลระบบ")} • ${notePostedAt(n)}</p>
            ${readBtn}
          </div>`;
}

let currentExecutiveNotes = [];
let execNotesExpanded = false;

function renderExecutiveNotes() {
  currentExecutiveNotesListEl.innerHTML = execNotesHtml(currentExecutiveNotes, { expanded: execNotesExpanded, cardsHtml: currentExecutiveNotes.map(executiveNoteCardHtml).join("") });
}

async function loadExecutiveNotes(team, listEl) {
  currentExecutiveNotesTeam = team;
  currentExecutiveNotesListEl = listEl;
  listEl.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  try {
    const snap = await getDocs(query(collection(db, "executiveNotes"), where("team", "==", team)));
    const notes = [];
    snap.forEach((d) => notes.push({ id: d.id, ...d.data() }));
    notes.sort((a, b) => noteTime(b) - noteTime(a));
    currentExecutiveNotes = notes;
    renderExecutiveNotes();
  } catch (err) {
    console.error(err);
    listEl.innerHTML = `<p class="text-sm text-red-600">โหลดข้อความไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

async function handleExecutiveNoteMarkRead(e) {
  const btn = e.target.closest("[data-mark-read-id]");
  if (!btn || !currentExecutiveNotesTeam || !currentExecutiveNotesListEl) return;
  try {
    await updateDoc(doc(db, "executiveNotes", btn.dataset.markReadId), { read: true });
    await loadExecutiveNotes(currentExecutiveNotesTeam, currentExecutiveNotesListEl);
    refreshNotifications(); // กระดิ่งของโค้ชนับข้อความที่ยังไม่อ่าน
  } catch (err) {
    console.error(err);
    alert("อัปเดตไม่สำเร็จ: " + err.message);
  }
}
staffHomeBody.addEventListener("click", handleExecutiveNoteMarkRead);
staffHomeBody.addEventListener("click", (e) => {
  if (!e.target.closest("[data-exec-notes-toggle]")) return;
  execNotesExpanded = !execNotesExpanded;
  renderExecutiveNotes();
});

adminViewDashboardBtn.addEventListener("click", () => {
  const team = adminDashboardTeamSelect.value;
  if (!team) {
    adminStatus.textContent = "กรุณาเลือกทีมที่ต้องการดู Dashboard";
    adminStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  // ไปที่ "/" ตรงๆ (ไม่ใช่ "/index.html") เพราะเซิร์ฟเวอร์แบบ clean-url (เช่น serve) จะ redirect
  // "/index.html" ไปที่ "/" และตัด query string ทิ้งระหว่างทาง ถ้ายิงตรงที่ "/" ตั้งแต่แรกจะไม่โดน redirect
  window.location.href = `${window.location.origin}/?team=${encodeURIComponent(team)}`;
});

adminSelectTeamBtn.addEventListener("click", () => {
  const team = adminTeamSelect.value;
  if (!team) {
    adminStatus.textContent = "กรุณาระบุทีมที่ต้องการจัดการ";
    adminStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  enterTeamManagementMode(team, adminManageTeamSection);
});

adminSelectTeamExecutiveBtn.addEventListener("click", () => {
  const team = adminTeamSelect.value;
  if (!team) {
    adminStatus.textContent = "กรุณาระบุทีมที่ต้องการดู";
    adminStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  enterExecutiveViewMode(team, adminManageTeamSection);
});

// แสดงโปรไฟล์ผู้ใช้งานที่มีในระบบให้ครบทุกส่วน (ชื่อ, อีเมล, ทีม, สถานะบัญชี, รุ่นอายุที่รับผิดชอบ)
// ฟิลด์ "รุ่นอายุที่รับผิดชอบ" แสดงเฉพาะบทบาทโค้ชเท่านั้น (ผู้ดูแลระบบ/ผู้บริหารทีมไม่ต้องแสดง — ซ่อนด้วย
// coachAgeGroupsWrap) ผู้เรียกต้องตั้งค่า coachAgeGroupsEl.textContent เองจากฟิลด์ ageGroups ของโค้ชคนนั้น
// โดยตรง (ไม่ใช้ข้อมูลจากรายชื่อนักกีฬาของทีม เพราะทีมหนึ่งมีนักกีฬาหลายรุ่น อาจไม่ตรงกับรุ่นที่โค้ชคนนี้ดูแลจริง)
function renderCoachProfile(user, data, teamText) {
  coachNameEl.textContent = (data && data.name) || user.email;
  coachEmailEl.textContent = user.email;
  // teamLogoImg คืนค่าว่างเองถ้า teamText ไม่ตรงชื่อทีมจริง (เช่น "เข้าถึงได้ทุกทีม" ของผู้ดูแลระบบ)
  // จึงเรียกได้เลยโดยไม่ต้องเช็คเงื่อนไขเพิ่ม
  coachTeamEl.innerHTML = `${teamLogoImg(teamText)}${teamText || "-"}`;
  coachStatusBadgeEl.innerHTML =
    data && data.status === "approved"
      ? '<span class="badge badge-success">อนุมัติแล้ว</span>'
      : '<span class="badge badge-warning">รอการอนุมัติ</span>';
  coachAgeGroupsEl.textContent = "-";
  // สะท้อนชื่อ/อีเมลเดียวกันเข้าไปในเมนูลิ้นชักด้วย เพื่อให้ผู้ใช้เห็นว่ากำลังล็อกอินด้วยบัญชีใดอยู่เสมอ
  // ไม่ว่าจะเลื่อนดูหน้าไหนอยู่ (ป้ายบทบาทซิงก์แยกใน renderDrawerItems เพราะกำหนดค่าทีหลังจุดนี้)
  navDrawerNameEl.textContent = coachNameEl.textContent;
  navDrawerEmailEl.textContent = coachEmailEl.textContent;
}

// ---------- จำหน้าจอปัจจุบันไว้ใน URL hash — กดรีเฟรชแล้วกลับมาอยู่หน้าเดิม ----------
// หน้านี้สลับหลายจอด้วยการซ่อน/แสดง section โดยเดิมไม่มีอะไรใน URL บอกว่าอยู่จอไหน รีเฟรชแล้วโค้ชเด้งกลับ Daily ส่วนผู้ดูแลระบบ
// ที่สวมบทบาทอยู่หลุดไป Dashboard ตอนนี้ทุกครั้งที่จอเปลี่ยน (สังเกตผ่าน MutationObserver ที่ตัว section ไม่ต้องแก้ทุกฟังก์ชันเปิดหน้า)
// จะเขียนหน้าจอ/วันที่/บริบทการสวมบทบาทลง hash ด้วย replaceState (ไม่เพิ่มประวัติเบราว์เซอร์) แล้วตอนโหลดหน้าอ่านกลับมาเปิดจอเดิม
// รูปแบบและการแปลงอยู่ที่ screen-route.js ที่นี่ผูกกับ DOM/สถานะของหน้า — ข้อมูลที่กรอกค้างในฟอร์มยังไม่ถูกเก็บ (กลับมาเป็นฟอร์มว่าง)
const ROUTE_SCREENS = [
  { el: dailySection, key: "daily", kind: "coach" },
  { el: meetingTasksSection, key: "meeting-tasks", kind: "coach" },
  { el: meetingMenuSection, key: "meeting-menu", kind: "coach" },
  { el: meetingNextSection, key: "meeting-next", kind: "coach" },
  { el: meetingHistorySection, key: "meeting-history", kind: "coach" },
  { el: checkinSection, key: "checkin", kind: "coach" },
  { el: reportSection, key: "report", kind: "coach" },
  { el: injuryReportSection, key: "injury", kind: "coach" },
  { el: trainingPlanSection, key: "plan", kind: "coach" },
  { el: trainingPlanMenuSection, key: "training-plan", kind: "coach" },
  { el: trainingLibrarySection, key: "training-library", kind: "coach" },
  { el: planDataSection, key: "plan-data", kind: "coach" },
  { el: reportDataSection, key: "report-data", kind: "coach" },
  { el: playerGallerySection, key: "players", kind: "coach" },
  { el: playerDetailSection, key: "player-detail", kind: "coach" },
  { el: addPlayerSection, key: "player-form", kind: "coach" },
  { el: instructionSection, key: "instruction", kind: "coach" },
  { el: attendanceGridSection, key: "attendance-grid", kind: "coach" },
  { el: matchDataSection, key: "match-data", kind: "coach" },
  { el: matchFormSection, key: "match-form", kind: "coach" },
  { el: matchHistorySection, key: "match-history", kind: "coach" },
  { el: matchSheetSection, key: "match-sheet", kind: "coach" },
  { el: fitnessEntrySection, key: "fitness", kind: "coach" },
  { el: evaluationMenuSection, key: "evaluation", kind: "coach" },
  { el: physicalTestMenuSection, key: "physical-test", kind: "coach" },
  { el: physicalInstructionSection, key: "physical-instruction", kind: "coach" },
  { el: physicalFormSection, key: "physical-form", kind: "coach" },
  { el: athleteResultsSection, key: "athlete-results", kind: "coach" },
  { el: profileSection, key: "profile", kind: "coach" },
  { el: staffHomeSection, key: "staff-home", kind: "coach" },
  { el: staffAttendanceMenuSection, key: "staff-attendance-menu", kind: "coach" },
  { el: staffToolsSection, key: "staff-tools", kind: "coach" },
  { el: staffDevelopmentSection, key: "development", kind: "admin" },
  { el: staffDashboardSection, key: "team-dashboard", kind: "coach" },
  { el: staffCoachesSection, key: "staff-coaches", kind: "coach" },
  { el: footelligenceTestSection, key: "footelligence-test", kind: "coach" },
  { el: injuryMenuSection, key: "injury-menu", kind: "coach" },
  { el: injuryResultsSection, key: "injury-results", kind: "coach" },
  { el: teamEventsSection, key: "team-events", kind: "coach" },
  { el: adminCoachesSection, key: "coaches", kind: "admin" },
  { el: adminPlayerAuditSection, key: "player-audit", kind: "admin" },
  { el: adminProgressSection, key: "progress", kind: "admin" },
  { el: adminApprovalsSection, key: "approvals", kind: "admin" },
  { el: adminMatchesSection, key: "matches", kind: "admin" },
  { el: adminInjuriesSection, key: "injuries", kind: "admin" },
  { el: adminManageTeamSection, key: "manage-team", kind: "admin" },
  { el: adminDashboardSection, key: "dashboard", kind: "admin" },
  { el: adminPrintSection, key: "print", kind: "admin" },
  { el: adminReportCardSection, key: "report-card", kind: "admin" },
  { el: adminMascRoundsSection, key: "masc-rounds", kind: "admin" },
  { el: adminMeetingsSection, key: "meetings", kind: "admin" },
  { el: adminFitnessRoundsSection, key: "fitness-rounds", kind: "admin" },
  { el: adminAthleteWindowsSection, key: "athlete-windows", kind: "admin" },
  { el: adminStaffAnnouncementsSection, key: "staff-announcements", kind: "admin" }
];
let routeSyncEnabled = false;

function routeDateForScreen(key) {
  const input = { checkin: dateInput, report: reportDateInput, plan: trainingPlanDateInput }[key];
  return input && isValidRouteDate(input.value) ? input.value : undefined;
}

function currentRouteFromScreen() {
  const active = ROUTE_SCREENS.find((s) => !s.el.classList.contains("hidden"));
  if (!active) return null;
  if (currentIsAdmin && myTeam) {
    const route = {
      admin: "team",
      team: myTeam,
      as: adminViewingAs === "executive" || adminViewingAs === "exec-space" ? "executive" : adminViewingAs === "staff" ? "staff" : adminViewingAs === "admin-space" ? "admin" : "coach",
      coach: adminViewingCoachId || undefined,
      ret: adminReturnSection === adminCoachesSection ? "coaches" : "manage-team"
    };
    if (active.kind === "coach") {
      route.screen = active.key;
      route.date = routeDateForScreen(active.key);
    } else if (teamSpace() && active.key === "meetings") {
      route.screen = "staff-meeting";
    } else if (teamSpace() && TOOL_OPENERS[active.key]) {
      route.screen = active.key; // หน้าเครื่องมือผู้ดูแลที่เปิดจากเมนู Admin/Tools
    }
    return route;
  }
  // Training Library เป็นหน้าจอชุดเดียวกับของโค้ช แต่ในหน้าตั้งค่ารวมต้องจำเป็นหน้าของผู้ดูแล (รีเฟรชแล้วอยู่หน้าเดิม)
  if (currentIsAdmin) return active.kind === "admin" || active.key === "training-library" ? { admin: active.key } : null;
  if (execSpace() && active.key === "meetings") return { screen: "staff-meeting" };
  return active.kind === "coach" ? { screen: active.key, date: routeDateForScreen(active.key) } : null;
}

function syncRouteToUrl() {
  if (!routeSyncEnabled) return;
  const route = currentRouteFromScreen();
  if (!route) return;
  const current = window.location.hash.replace(/^#/, "");
  // hash ปัจจุบันบอกแผงผู้ดูแลระบบหน้านี้อยู่แล้ว (เช่น ลิงก์แจ้งเตือน #admin=progress&team=... ที่หน้าจอยังต้องอ่านค่า team ต่อ) ไม่เขียนทับ
  if (route.admin && route.admin !== "team" && parseRouteHash(current).admin === route.admin) return;
  const next = buildRouteHash(route);
  if (next === current) return;
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${next}`);
}

function enableRouteSync() {
  routeSyncEnabled = true;
  syncRouteToUrl();
}

{
  const routeObserver = new MutationObserver(() => {
    syncRouteToUrl();
    renderCoachNav();
  });
  for (const s of ROUTE_SCREENS) routeObserver.observe(s.el, { attributes: true, attributeFilter: ["class"] });
  for (const input of [dateInput, reportDateInput, trainingPlanDateInput]) {
    input.addEventListener("change", syncRouteToUrl);
  }
}

// เปิดหน้าจอของโค้ชตาม key ใน hash (ไม่รู้จัก key = Daily) และคืนวันที่ที่เลือกไว้ — เช็คชื่อใช้ "เรียกดู" (ไม่สร้างวันซ้อมใหม่)
// เพื่อให้รีเฟรชไม่ไปสร้างเอกสารวันซ้อมเปล่าโดยไม่ตั้งใจ ถ้าวันซ้อมนั้นมีอยู่แล้วตารางจะขึ้นเหมือนเดิม
function openCoachScreen(screen, date) {
  const d = isValidRouteDate(date) ? date : null;
  switch (screen) {
    case "checkin":
      openCheckinSection();
      if (d) dateInput.value = d;
      if (!dateInput.value) dateInput.value = todayBangkok();
      viewSessionForDate(dateInput.value).catch((err) => {
        console.error(err);
        setAttendanceStatus("เรียกดูไม่สำเร็จ: " + err.message, true);
      });
      break;
    case "report":
      openReportSection();
      if (d) reportDateInput.value = d;
      reportLoadBtn.click();
      break;
    case "plan":
      openTrainingPlanSection();
      if (d) trainingPlanDateInput.value = d;
      updateTrainingPlanRound();
      break;
    case "training-plan":
      openTrainingPlanLanding();
      break;
    case "plan-data":
      openPlanData();
      break;
    case "report-data":
      openReportData();
      break;
    case "training-library":
      openTrainingLibrary();
      break;
    case "match":
    case "match-data":
      openMatchDataLanding();
      break;
    case "match-form":
      openMatchForm();
      break;
    case "match-history":
    case "match-sheet": // รหัสรายงานไม่ได้เก็บใน URL — รีเฟรชแล้วกลับมาที่ประวัติ
      openMatchHistory();
      break;
    case "injury":
      openInjuryReportSection();
      break;
    case "players":
    case "player-detail": // รหัสนักกีฬาไม่ได้เก็บใน URL — รีเฟรชแล้วกลับมาที่แกลเลอรี
      openPlayerGallery();
      break;
    case "player-form":
      openPlayerForm();
      break;
    case "instruction":
      openInstructionSection();
      break;
    case "attendance-grid":
      openAttendanceGrid();
      break;
    case "fitness":
      openFitnessEntrySection();
      break;
    case "evaluation":
      openEvaluationLanding();
      break;
    case "physical-test":
      openPhysicalTestLanding();
      break;
    case "physical-instruction":
      openPhysicalInstruction();
      break;
    case "physical-form":
      openPhysicalForm();
      break;
    case "athlete-results":
      openAthleteResultsSection();
      break;
    case "profile":
      openProfileSection();
      break;
    case "footelligence-test":
      openFootelligenceTest();
      break;
    case "injury-menu":
      openInjuryMenu();
      break;
    case "injury-results":
      openInjuryResults();
      break;
    case "team-events":
      openTeamEvents();
      break;
    case "meeting-menu":
      openMeetingMenu();
      break;
    case "meeting-next":
      openMeetingNext();
      break;
    case "meeting-history":
      openMeetingHistory();
      break;
    case "meeting-tasks":
      openMeetingTasksSection();
      break;
    case "staff-home":
      openStaffHome();
      break;
    case "staff-attendance-menu":
      openStaffAttendanceMenu();
      break;
    case "staff-tools":
      openStaffTools();
      break;
    case "staff-coaches":
      openStaffCoaches();
      break;
    case "staff-meeting":
      openAdminMeetingsSection();
      break;
    default:
      // หน้าเครื่องมือผู้ดูแลที่เปิดจากเมนู Admin/Tools (รีเฟรชแล้วกลับมาหน้าเดิม) ไม่รู้จัก key = Home ของหน้าทีม/Daily
      if (teamSpace() && TOOL_OPENERS[screen]) TOOL_OPENERS[screen]();
      else showDaily();
  }
}

// ผู้ดูแลระบบรีเฟรชขณะสวมบทบาทจัดการทีมอยู่: เข้าโหมดเดิม (ทีม/โค้ชคนเดิม/ผู้บริหารทีม) แล้วเปิดจอเดิม — คืน false ถ้าข้อมูลใน hash
// ใช้ไม่ได้ (ทีมไม่มีจริง) ให้ผู้เรียก fallback ไปทางเดิม
async function restoreAdminTeamContext(route) {
  if (!TEAMS.includes(route.team)) return false;
  if (route.as === "staff") {
    if (!isStaffSession() || !staffCan(currentStaffPerms, "view")) return false;
    // ลิงก์ไปหน้าที่ไม่อยู่ในเมนูของบัญชีนี้ (เช่น เช็คชื่อ หน้ากรอกข้อมูลของโค้ช) กลับมาที่ Home ของหน้าทีม
    const allowed = new Set(staffMenuFor(currentStaffPerms).flatMap((m) => m.screens));
    await enterTeamSpace(route.team, "staff", () => openCoachScreen(allowed.has(route.screen) ? route.screen : "staff-home", route.date));
    return true;
  }
  if (route.as === "admin") {
    if (!currentIsAdmin || isStaffSession()) return false;
    const allowed = new Set(ADMIN_TEAM_MENU.flatMap((m) => m.screens));
    await enterTeamSpace(route.team, "admin", () => openCoachScreen(allowed.has(route.screen) ? route.screen : "staff-home", route.date));
    return true;
  }
  const wantedRole = route.as === "executive" ? "executive" : "coach";
  let record = null;
  if (route.coach) {
    try {
      const snap = await getDoc(doc(db, "coaches", route.coach));
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() };
        if (data.team === route.team && data.role === wantedRole && data.status === "approved") record = data;
      }
    } catch (err) {
      console.error(err);
    }
  }
  const returnSection = route.ret === "coaches" ? adminCoachesSection : adminManageTeamSection;
  if (wantedRole === "executive") {
    const allowedExec = new Set(EXEC_TEAM_MENU.flatMap((m) => m.screens));
    await enterExecutiveViewMode(route.team, returnSection, record, () => openCoachScreen(allowedExec.has(route.screen) ? route.screen : "staff-home", route.date));
  } else {
    await enterTeamManagementMode(route.team, returnSection, record, () => openCoachScreen(route.screen, route.date));
  }
  return true;
}

// ---------- ล็อกอิน: แยกเส้นทางตามบทบาท (ผู้ดูแลระบบ / โค้ชที่อนุมัติแล้ว / รอการอนุมัติ) ----------
// เปิดเนื้อหาหน้า (เอา html.booting ออก) เมื่อการตรวจล็อกอินครั้งแรกและการกู้หน้าจอเดิมจาก URL เสร็จแล้ว ไม่ว่าจะสำเร็จหรือไม่
const onAuthChanged = (handler) =>
  onAuthStateChanged(auth, async (user) => {
    try {
      await handler(user);
    } finally {
      document.documentElement.classList.remove("booting");
    }
  });

onAuthChanged(async (user) => {
  const isCoachSession = !!user && !user.isAnonymous;
  loginSection.classList.toggle("hidden", isCoachSession);
  brandHero.classList.toggle("hidden", isCoachSession);
  coachBar.classList.toggle("hidden", !isCoachSession);
  hamburgerBtn.classList.add("hidden");
  notificationBellBtn.classList.add("hidden");
  document.body.classList.remove("team-top-nav", "top-nav-switch", "top-nav-back");
  if (!isCoachSession) {
    routeSyncEnabled = false;
    hideAllScreens();
    closeDrawer();
    renderCoachNav(); // ออกจากระบบแล้วต้องไม่เหลือแถบเมนู
    return;
  }

  // อ่านค่าก่อน await: ถ้ากำลังสมัคร/สร้างคำขออยู่ โปรไฟล์ที่ยังไม่มีคือ "กำลังบันทึก" ไม่ใช่ "ถูกลบ"
  const registeringNow = registrationInFlight;
  try {
    const coachDoc = await getDoc(doc(db, "coaches", user.uid));
    const data = coachDoc.exists() ? coachDoc.data() : null;

    if (!data || data.status !== "approved") {
      currentIsAdmin = false;
      currentStaffPerms = null;
      // ล็อกอินได้แต่ไม่มีโปรไฟล์เลย (ผู้ดูแลระบบลบไปแล้ว) → ให้ส่งคำขอใหม่เองได้ ไม่งั้นค้างหน้ารอโดยผู้ดูแลระบบไม่เห็นคำขอ
      showPendingPanel(!data && !registeringNow ? "reapply" : "waiting", user);
      renderCoachProfile(user, data, (data && data.team) || (data && data.role === "staff" ? "รอผู้ดูแลระบบอนุมัติและกำหนดสิทธิ์" : "รอผู้ดูแลระบบกำหนดทีม"));
      coachAgeGroupsWrap.classList.add("hidden");
      hideAllScreens();
      pendingSection.classList.remove("hidden");
      return;
    }

    // ตั้งแต่จุดนี้เป็นต้นไปบัญชีได้รับอนุมัติแล้ว (ทุกบทบาท) จึงแสดงปุ่มเมนู/แจ้งเตือนที่แถบด้านบน
    hamburgerBtn.classList.remove("hidden");
    notificationBellBtn.classList.remove("hidden");

    // ทีมหลังบ้านใช้หน้าจอแผงผู้ดูแลระบบร่วมกัน แต่เมนู/ปุ่มซ่อนตามสิทธิ์ที่ได้รับ (currentStaffPerms; null = แอดมินหลัก)
    const isStaffRole = data.role === "staff";
    currentStaffPerms = isStaffRole ? normalizePermissions(data.permissions) : null;
    currentIsAdmin = data.role === "admin" || isStaffRole;
    const staffHasBell = isStaffRole && staffCan(currentStaffPerms, "view"); // ทีมหลังบ้านได้การแจ้งเตือนเรื่องทีมไม่ส่งแผน
    if (isStaffRole && !staffHasBell) notificationBellBtn.classList.add("hidden");

    if (currentIsAdmin) {
      coachRoleBadgeEl.textContent = isStaffRole ? "ทีมหลังบ้าน" : "ผู้ดูแลระบบ";
      coachRoleBadgeEl.className = isStaffRole ? "badge badge-warning" : "badge badge-info";
      renderCoachProfile(user, data, isStaffRole ? "เข้าถึงตามสิทธิ์ที่ได้รับ" : "เข้าถึงได้ทุกทีม");
      coachAgeGroupsWrap.classList.add("hidden");
      // เก็บชื่อ/อีเมลของผู้ดูแลระบบเองไว้ใช้คืนค่ากลับตอนออกจากโหมดสวมบทบาท (ดู exitTeamManagementToAdminPanel)
      adminOwnName = coachNameEl.textContent;
      adminOwnEmail = coachEmailEl.textContent;
      myTeam = null;
      adminReturnSection = null;
      renderDrawerItems();
      if (!isStaffRole || staffHasBell) refreshNotifications();

      // หน้าแรกของผู้ดูแลระบบคือ Dashboard เสมอ — หน้านี้ (attendance.html) จะไม่แสดงแผงควบคุมเองโดย
      // อัตโนมัติอีกต่อไป เข้าถึงเครื่องมือแต่ละอย่างได้ผ่าน deep link #admin=... เท่านั้น (ลิงก์จากเมนู ☰
      // ในหน้า Dashboard หรือจากการ์ด/ปุ่มภายในหน้านี้เอง) เพื่อกันไม่ให้วน redirect ไปมา
      // ใช้ URL hash (#) แทน query string (?) เพราะเซิร์ฟเวอร์ทดสอบในเครื่อง (serve, clean-url) จะ redirect
      // "attendance.html" ไปเป็น "attendance" และตัด query string ทิ้งระหว่างทาง แต่ hash ไม่ถูกส่งไปเซิร์ฟเวอร์
      // เลยจึงไม่โดนตัด ใช้ได้ทั้งในเครื่องและบน Vercel เหมือนกัน
      const adminDeepLinks = {
        coaches: openAdminCoachesSection,
        coach: openAdminCoachDeepLink,
        progress: openAdminProgressSection,
        approvals: openAdminApprovalsSection,
        matches: openAdminMatchesSection,
        injuries: openAdminInjuriesSection,
        "manage-team": openAdminManageTeamSection,
        dashboard: openAdminDashboardSection,
        print: openAdminPrintSection,
        "player-audit": openAdminPlayerAuditSection,
        "report-card": openAdminReportCardSection,
        "masc-rounds": openAdminMascRoundsSection,
        meetings: openAdminMeetingsSection,
        "fitness-rounds": openAdminFitnessRoundsSection,
        "athlete-windows": openAdminAthleteWindowsSection,
        "training-library": () => openTrainingLibrary(),
        "staff-announcements": openAdminStaffAnnouncementsSection
      };
      const route = parseRouteHash(window.location.hash);
      const mayEnterTeam = adminCan("team") || (route.as === "staff" && isStaffRole && staffCan(currentStaffPerms, "view"));
      if (route.admin === "team" && mayEnterTeam && (await restoreAdminTeamContext(route))) {
        enableRouteSync();
        return;
      }
      const adminDeepLink = route.admin;
      // ลิงก์ตรงไปหน้าที่ไม่มีสิทธิ์ ถือเหมือนไม่ได้ระบุหน้า (ตกไปหน้าแรกของบัญชีนั้น) — เมนูที่ซ่อนไว้ก็เข้าทาง URL ไม่ได้ด้วย
      if (adminDeepLink && adminDeepLinks[adminDeepLink] && adminCan(adminDeepLink)) {
        adminDeepLinks[adminDeepLink]();
        enableRouteSync();
      } else if (!isStaffRole || staffLandingFeature(currentStaffPerms) === "dashboard") {
        window.location.href = `${window.location.origin}/`;
      } else {
        // ทีมหลังบ้านที่ไม่มีสิทธิ์ดู Dashboard: เปิดเครื่องมือแรกที่มีสิทธิ์ (ไม่มีสิทธิ์ใดเลย = หน้ารออนุมัติ)
        const landing = staffLandingFeature(currentStaffPerms);
        if (landing && adminDeepLinks[landing]) {
          adminDeepLinks[landing]();
          enableRouteSync();
        } else {
          showPendingPanel("waiting", user);
          hideAllScreens();
          pendingSection.classList.remove("hidden");
        }
      }
      return;
    }

    if (data.role === "executive") {
      coachRoleBadgeEl.textContent = "ผู้บริหารทีม";
      coachRoleBadgeEl.className = "badge badge-neutral";
      renderCoachProfile(user, data, data.team);
      coachAgeGroupsWrap.classList.add("hidden");
      // หน้าทีมของผู้บริหาร (เมนูเดียวกับทีมหลังบ้าน แต่ทีมเดียว ดูอย่างเดียว) — รีเฟรชแล้วกลับมาหน้าเดิมตาม screen ใน hash
      const restored = parseRouteHash(window.location.hash);
      const allowedExec = new Set(EXEC_TEAM_MENU.flatMap((m) => m.screens));
      await enterTeamSpace(data.team, "executive", () => openCoachScreen(allowedExec.has(restored.screen) ? restored.screen : "staff-home", restored.date));
      myCoachName = data.name || user.email;
      enableRouteSync();
      return;
    }
    coachRoleBadgeEl.textContent = "โค้ช";
    coachRoleBadgeEl.className = "badge badge-success";
    myTeam = data.team;
    myCoachName = data.name || user.email;
    myAgeGroups = data.ageGroups || [];
    myCoachPosition = data.coachPosition || null;
    renderCoachProfile(user, data, myTeam);
    currentCoachRecord = { id: user.uid, ...data };
    coachAgeGroupsWrap.classList.remove("hidden");
    coachAgeGroupsEl.textContent = myAgeGroups.length ? myAgeGroups.join(", ") : "-";
    adminReturnSection = null;
    if (!dateInput.value) {
      dateInput.value = todayBangkok();
    }
    await loadPlayers();
    renderDrawerItems();
    // รีเฟรชแล้วกลับมาจอเดิม (screen/d ใน hash) — ไม่มีหรือไม่รู้จักก็เปิด Daily เหมือนเดิม
    const restored = parseRouteHash(window.location.hash);
    openCoachScreen(restored.screen, restored.date);
    enableRouteSync();
    refreshCoachNotifications();
    refreshMeetingTaskCount();
  } catch (err) {
    console.error(err);
    setAttendanceStatus("โหลดข้อมูลโค้ชไม่สำเร็จ: " + err.message, true);
  }
});

// ---------- Players (เฉพาะทีมของโค้ชคนนี้) ----------
// ถ้ารู้รุ่นอายุที่รับผิดชอบแน่ชัด (myAgeGroups ไม่ว่าง — โค้ชจริงล็อกอินเอง หรือผู้ดูแลระบบสวมบทบาทเป็นโค้ช
// คนใดคนหนึ่งเจาะจง) กรองให้เห็นเฉพาะนักกีฬารุ่นที่ดูแลจริงเท่านั้น ส่วนโหมด "จัดการทีมนี้" แบบกว้าง (ไม่ผูกกับ
// โค้ชคนใดคนหนึ่ง) myAgeGroups จะว่างเปล่า จึงยังเห็นนักกีฬาทุกรุ่นของทีมเหมือนเดิม
// นักกีฬาที่โค้ชคนนี้ดูแล (รุ่นอายุ + ตำแหน่ง) เรียงตามเบอร์ — ใช้ทั้งหน้าเช็คชื่อ/แกลเลอรี และหน้า Home
async function fetchMyPlayers() {
  const clauses = [where("team", "==", myTeam)];
  if (myAgeGroups.length > 0) {
    clauses.push(where("ageGroup", "in", myAgeGroups));
  }
  const q = query(collection(db, "players"), ...clauses);
  const snapshot = await getDocs(q);
  let list = [];
  snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
  // GK Coach ดูแลเฉพาะผู้เล่นตำแหน่งผู้รักษาประตู (GK) ส่วน Head Coach/Assistant Coach จะไม่เห็นผู้เล่น
  // ตำแหน่ง GK เลย เพื่อไม่ให้ต้องเช็คชื่อ/ให้คะแนนซ้ำซ้อนกับ GK Coach
  if (myCoachPosition === "gk_coach") {
    list = list.filter((p) => p.position === "GK");
  } else if (myCoachPosition === "head_coach" || myCoachPosition === "assistant_coach") {
    list = list.filter((p) => p.position !== "GK");
  }
  return list.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
}

async function loadPlayers() {
  players = await fetchMyPlayers();
}

// ---------- Player Data (เมนู 2): แกลเลอรี → รายละเอียดรายคน → เพิ่ม/แก้ไข/ลบ ----------
// โค้ชเห็นเฉพาะนักกีฬาที่ loadPlayers() กรองให้แล้ว (รุ่นอายุ + ตำแหน่งตามที่รับผิดชอบ)
let galleryAgeGroup = "all";
// แกลเลอรีแสดงทีละ 24 คน แล้วกด "แสดงเพิ่ม" — ไม่ขอรูปของทั้งทีมพร้อมกัน (ทีมหนึ่งมีนักกีฬาหลายสิบคน)
const GALLERY_PAGE_SIZE = 24;
let galleryShown = GALLERY_PAGE_SIZE;
let detailPlayerId = null;

// big = หน้ารายละเอียด (ภาพใหญ่ ใช้รูปเต็มให้คม) · ไม่ใช่ = การ์ด/รายการ ใช้รูปย่อ (รูปเก่าก่อนมีรูปย่อใช้รูปเต็ม)
function playerPhotoHtml(p, { big = false } = {}) {
  const src = big ? photoFullSrc(p) : photoSrc(p);
  return src ? `<img src="${src}" alt="" loading="lazy" decoding="async" />` : teamLogoFallbackHtml(p.team) || icon("user");
}

// รูปกลมเล็ก + ตำแหน่ง ข้างชื่อในรายชื่อนักกีฬา (เช็คชื่อ) — ไม่มีรูปใช้โลโก้ทีม
function playerChipHtml(p) {
  const src = photoSrc(p);
  const avatar = src
    ? `<img class="roster-avatar" src="${src}" alt="" loading="lazy" decoding="async" />`
    : `<span class="roster-avatar roster-avatar-empty">${teamLogoFallbackHtml(p.team) || icon("user")}</span>`;
  return `<span class="roster-cell">${avatar}<span class="roster-name"><span>${escapeHtml(p.nickname ?? p.fullName ?? "-")}</span><span class="pos-tag">${escapeHtml(String(p.position ?? "").trim() || "ไม่ระบุตำแหน่ง")}</span></span></span>`;
}

function openPlayerGallery(message = "") {
  galleryShown = GALLERY_PAGE_SIZE;
  hideAllScreens();
  playerGallerySection.classList.remove("hidden");
  playerGalleryStatus.textContent = message;
  renderPlayerGallery();
}

function playerCardHtml(p) {
  return `<button type="button" class="player-card" data-player-id="${escapeHtml(p.id)}">
    <span class="player-card-photo">${playerPhotoHtml(p)}<span class="player-card-pos">${escapeHtml(String(p.position ?? "").trim() || "—")}</span></span>
    <span class="player-card-body">
      <span class="player-card-name">${escapeHtml(playerDisplayName(p))}${p.number != null ? ` <span class="badge badge-neutral">#${escapeHtml(p.number)}</span>` : ""}</span>
      <span class="player-card-label">POSITION (ตำแหน่ง)</span>
      <span class="player-card-value">${escapeHtml(positionText(p))}</span>
      <span class="player-card-label">FULL NAME (ชื่อจริง)</span>
      <span class="player-card-value">${escapeHtml(p.fullName ?? "-")}</span>
      <span class="player-card-label">AGE GROUP (รุ่นอายุ)</span>
      <span class="badge badge-neutral">${escapeHtml(p.ageGroup ?? "-")}</span>
      <span class="player-card-label">YEAR OF BIRTH (ปีเกิด)</span>
      <span class="badge badge-success">${escapeHtml(birthYearLabel(p.birthday))}</span>
    </span>
  </button>`;
}

function renderPlayerGallery() {
  const groups = ageGroupsOf(players);
  // หน้าทีมของทีมหลังบ้านกรองรุ่นอายุจากแถบตัวกรองด้านบนที่เดียว (players ถูกกรองมาแล้ว) — ไม่มีชิปรุ่นซ้ำในหน้านี้
  if (teamSpace()) galleryAgeGroup = "all";
  // หน้าทีม: ปุ่ม "เรียกดูตามรุ่นอายุ" ในหน้า (นับจากนักกีฬาทั้งทีมตอนที่ยังไม่กรองรุ่น)
  renderPlayerAgeBrowse(playerGalleryAge);
  if (galleryAgeGroup !== "all" && !groups.includes(galleryAgeGroup)) galleryAgeGroup = "all";
  // ปุ่มสลับรุ่นอายุ แสดงเมื่อโค้ชดูแลหลายรุ่น (รุ่นเดียวไม่ต้องมีตัวเลือก)
  playerGalleryChips.innerHTML =
    groups.length > 1
      ? ["all", ...groups]
          .map((g) => {
            const cls = g === galleryAgeGroup ? "chip-toggle active" : "chip-toggle";
            return `<button type="button" class="${cls}" data-gallery-group="${escapeHtml(g)}">${g === "all" ? "ทุกรุ่น" : escapeHtml(g)}</button>`;
          })
          .join("")
      : "";
  const list = filterAndSortPlayers(players, { ageGroup: galleryAgeGroup, query: playerGallerySearch.value, sort: playerGallerySort.value });
  playerGalleryCount.textContent = `${groups.length > 0 ? `${groups.join(" · ")} · ` : ""}${list.length} คน`;
  const more = list.length - galleryShown;
  playerGalleryGrid.innerHTML =
    list.length > 0
      ? list.slice(0, galleryShown).map(playerCardHtml).join("") +
        (more > 0 ? `<div style="grid-column:1/-1" class="text-center"><button type="button" class="btn btn-secondary" data-gallery-more>แสดงเพิ่ม (เหลืออีก ${more} คน)</button></div>` : "")
      : `<div class="card card-pad text-center text-slate-500" style="grid-column:1/-1">${players.length === 0 ? "ยังไม่มีนักกีฬาในความดูแล — กด \"+ เพิ่มนักกีฬา\" เพื่อเริ่มต้น" : "ไม่พบนักกีฬาตามเงื่อนไขที่เลือก"}</div>`;
}

playerGalleryChips.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-gallery-group]");
  if (!btn) return;
  galleryAgeGroup = btn.dataset.galleryGroup;
  galleryShown = GALLERY_PAGE_SIZE;
  renderPlayerGallery();
});
const restartGallery = () => {
  galleryShown = GALLERY_PAGE_SIZE;
  renderPlayerGallery();
};
playerGallerySearch.addEventListener("input", restartGallery);
playerGallerySort.addEventListener("change", restartGallery);
playerGalleryGrid.addEventListener("click", (e) => {
  if (e.target.closest("[data-gallery-more]")) {
    galleryShown += GALLERY_PAGE_SIZE;
    renderPlayerGallery();
    return;
  }
  const card = e.target.closest("[data-player-id]");
  if (card) openPlayerDetail(card.dataset.playerId);
});
playerGalleryAddBtn.addEventListener("click", () => openPlayerForm());

function playerDetailRows(p) {
  const heights = p.parentHeights;
  const parents =
    heights && (heights.father || heights.mother)
      ? `${heights.father ?? "-"} / ${heights.mother ?? "-"} ซม.${heights.source ? ` (${heights.source})` : ""}`
      : "-";
  // แถวที่ escape แล้ว: [ป้าย, HTML] — แถวใหม่จาก player-profile-fields.js มีลิงก์โทรจึงเป็น HTML อยู่แล้ว
  return [
    ["ชื่อ-นามสกุล", escapeHtml(p.fullName ?? "-")],
    ["รุ่นอายุ", escapeHtml(p.ageGroup ?? "-")],
    ["วันเกิด / ปีเกิด", escapeHtml(birthdayLabel(p.birthday))],
    ["ตำแหน่ง", escapeHtml(p.position ?? "-")],
    ...positionExtraRows(p),
    ["เพศ", escapeHtml(p.sex ?? "-")],
    ["ส่วนสูงพ่อ / แม่", escapeHtml(parents)],
    // ผู้ปกครอง/เบอร์ติดต่อเป็นข้อมูลส่วนบุคคล — หน้าทีมของทีมหลังบ้านไม่แสดง (ซ่อนที่หน้าจอ ยังไม่ใช่การจำกัดที่กฎ Firestore)
    ...(viewOnlySpace() ? [] : contactExtraRows(p))
  ]
    .map(([label, html]) => `<div class="player-detail-row"><dt>${label}</dt><dd>${html}</dd></div>`)
    .join("");
}

function openPlayerDetail(id) {
  const p = players.find((x) => x.id === id);
  if (!p) {
    openPlayerGallery();
    return;
  }
  detailPlayerId = id;
  hideAllScreens();
  playerDetailSection.classList.remove("hidden");
  playerDetailBody.innerHTML = `<div class="flex gap-5 flex-wrap">
    <div class="player-detail-photo">${playerPhotoHtml(p, { big: true })}</div>
    <div class="flex-1 min-w-[240px]">
      <h2 class="text-xl font-bold">${escapeHtml(playerDisplayName(p))}${p.number != null ? ` <span class="badge badge-neutral">เบอร์ ${escapeHtml(p.number)}</span>` : ""} <span class="badge badge-success">${escapeHtml(positionText(p))}</span></h2>
      ${viewOnlySpace() ? "" : healthAlertHtml(p)}
      <dl class="mt-2">${playerDetailRows(p)}</dl>
      <div class="flex gap-2 flex-wrap mt-4">
        <button type="button" class="btn btn-secondary" data-detail-action="edit">${icon("edit")} แก้ไขข้อมูล</button>
        <button type="button" class="btn btn-danger-soft" data-detail-action="delete">${icon("trash")} ลบนักกีฬา</button>
      </div>
    </div>
  </div>`;
  showPlayerProgress(p, myTeam); // Match Report + IDP / Progression ใต้โปรไฟล์
}
initPlayerDetailProgress();

playerDetailBody.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-detail-action]");
  const p = players.find((x) => x.id === detailPlayerId);
  if (!btn || !p) return;
  if (btn.dataset.detailAction === "edit") startEditPlayer(p);
  else deletePlayer(p);
});
playerDetailBackBtn.addEventListener("click", () => openPlayerGallery());

// ฟอร์มเพิ่ม/แก้ไข — ปุ่มกลับพาไปหน้ารายละเอียดถ้ากำลังแก้ไขอยู่ ไม่งั้นกลับแกลเลอรี
function openPlayerFormScreen() {
  hideAllScreens();
  addPlayerSection.classList.remove("hidden");
  applyAgeGroupLock();
}

function openPlayerForm() {
  stopEditPlayer();
  addPlayerStatus.textContent = "";
  openPlayerFormScreen();
}

function leavePlayerForm() {
  const editedId = editingPlayerId;
  stopEditPlayer();
  addPlayerStatus.textContent = "";
  if (editedId) openPlayerDetail(editedId);
  else openPlayerGallery();
}
playerFormBackBtn.addEventListener("click", leavePlayerForm);
// ตำแหน่งรอง (เลือกหลายค่า) และเท้าถนัด (เลือกค่าเดียว กดซ้ำเพื่อยกเลิก) — เก็บสถานะไว้ในตัวแปร ไม่ใช่ input
let playerFormFoot = "";
let playerFormSecondary = new Set();

function renderPlayerExtraControls() {
  const primary = document.getElementById("player-position").value;
  playerFormSecondary.delete(primary); // ตำแหน่งหลักห้ามซ้ำกับตำแหน่งรอง
  const secondaryBox = document.getElementById("player-secondary-positions");
  secondaryBox.innerHTML = "";
  secondaryBox.appendChild(
    createChipToggleGroup(PLAYER_POSITIONS.filter((pos) => pos !== primary), playerFormSecondary, (pos) => {
      if (playerFormSecondary.has(pos)) playerFormSecondary.delete(pos);
      else playerFormSecondary.add(pos);
      renderPlayerExtraControls();
    })
  );
  const footBox = document.getElementById("player-foot");
  footBox.innerHTML = "";
  footBox.appendChild(
    createSegmentedGroup(PLAYER_FEET, playerFormFoot, (foot) => {
      playerFormFoot = playerFormFoot === foot ? "" : foot;
      renderPlayerExtraControls();
    })
  );
}
document.getElementById("player-position").addEventListener("change", renderPlayerExtraControls);

function fillPlayerExtraFields(p) {
  playerFormFoot = p.foot ?? "";
  playerFormSecondary = new Set(Array.isArray(p.secondaryPositions) ? p.secondaryPositions : []);
  document.getElementById("player-health").value = p.healthNote ?? "";
  document.getElementById("player-guardian-name").value = p.guardian?.name ?? "";
  document.getElementById("player-guardian-relation").value = p.guardian?.relation ?? "";
  document.getElementById("player-guardian-phone").value = p.guardian?.phone ?? "";
  document.getElementById("player-backup-name").value = p.backupContact?.name ?? "";
  document.getElementById("player-backup-phone").value = p.backupContact?.phone ?? "";
  renderPlayerExtraControls();
}

function startEditPlayer(p) {
  openPlayerFormScreen();
  editingPlayerId = p.id;
  document.getElementById("player-number").value = p.number ?? "";
  document.getElementById("player-nickname").value = p.nickname ?? "";
  document.getElementById("player-fullname").value = p.fullName ?? "";
  document.getElementById("player-birthday").value = p.birthday ?? "";
  document.getElementById("player-age-group").value = p.ageGroup ?? "";
  document.getElementById("player-position").value = p.position ?? "";
  document.getElementById("player-sex").value = p.sex ?? "";
  document.getElementById("player-father-height").value = p.parentHeights?.father ?? "";
  document.getElementById("player-mother-height").value = p.parentHeights?.mother ?? "";
  document.getElementById("player-parent-height-source").value = p.parentHeights?.source ?? "แจ้งเอง";
  fillPlayerExtraFields(p);
  applyAgeGroupLock();
  playerPhotoInput.value = "";
  playerExistingPhotoUrl = p.photoUrl ?? null;
  playerExistingPhotoPath = p.photoPath ?? null;
  playerExistingThumbPath = p.photoThumbPath ?? null;
  playerRemoveExistingPhoto = false;
  renderPlayerPhotoStatus();
  addPlayerSubmitBtn.textContent = "บันทึกการแก้ไข";
  cancelEditPlayerBtn.classList.remove("hidden");
  addPlayerStatus.textContent = `กำลังแก้ไข "${p.nickname ?? p.fullName}"`;
  addPlayerStatus.className = "text-sm text-slate-500";
  addPlayerForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function stopEditPlayer() {
  editingPlayerId = null;
  addPlayerForm.reset();
  fillPlayerExtraFields({});
  applyAgeGroupLock();
  playerExistingPhotoUrl = null;
  playerExistingPhotoPath = null;
  playerExistingThumbPath = null;
  playerRemoveExistingPhoto = false;
  renderPlayerPhotoStatus();
  addPlayerSubmitBtn.textContent = "เพิ่มนักกีฬา";
  cancelEditPlayerBtn.classList.add("hidden");
}

cancelEditPlayerBtn.addEventListener("click", leavePlayerForm);

async function deletePlayer(p) {
  const ok = confirm(`ยืนยันลบนักกีฬา "${p.nickname ?? p.fullName}" ออกจากระบบ?\nข้อมูลเช็คชื่อและผลประเมินเดิมที่อ้างถึงนักกีฬาคนนี้จะไม่ถูกลบ และการลบนี้ไม่สามารถย้อนกลับได้`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "players", p.id));
    // ลบรูปนักกีฬาใน Storage ทิ้งด้วยแบบ best-effort กันไฟล์ค้าง (ไม่บล็อกการลบเอกสารหลักถ้าลบรูปไม่สำเร็จ)
    for (const path of photoPathsOf(p)) await deleteStorageFileBestEffort(path);
    if (editingPlayerId === p.id) stopEditPlayer();
    await loadPlayers();
    openPlayerGallery(`ลบ "${p.nickname ?? p.fullName}" แล้ว`);
    if (currentSessionId && currentSessionData && !currentSessionData.noTraining) {
      const existingMap = await loadExistingAttendance(currentSessionId);
      renderRoster(existingMap);
    }
  } catch (err) {
    console.error(err);
    openPlayerGallery("ลบไม่สำเร็จ: " + err.message);
  }
}

// ---------- เพิ่ม/แก้ไขนักกีฬาในทีมของโค้ช ----------
addPlayerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!myTeam) {
    addPlayerStatus.textContent = "ยังไม่ทราบทีมที่รับผิดชอบ";
    addPlayerStatus.className = "text-sm text-red-600";
    return;
  }
  const numberVal = document.getElementById("player-number").value;
  const nickname = document.getElementById("player-nickname").value.trim();
  const fullName = document.getElementById("player-fullname").value.trim();
  let birthday = document.getElementById("player-birthday").value;
  // ช่อง input[type=date] ของเบราว์เซอร์เก็บค่าเป็น ค.ศ. เสมอ แต่โค้ชบางคนพิมพ์ปี พ.ศ. เข้าไปตรงๆ (เช่น 2560
  // แทนที่จะเป็น 2017) ทำให้อายุคำนวณผิดเพี้ยน — เช็คทันทีตอนกรอก ไม่ต้องรอให้ผู้ดูแลระบบมาตรวจพบทีหลังผ่าน
  // เครื่องมือ "ตรวจสอบข้อมูลนักกีฬาที่ผิดปกติ" (ใช้ตรรกะเดียวกัน: ลองลบ 543 ออกจากปี ถ้าอายุที่ได้สมเหตุสมผล
  // ค่อยแก้ให้อัตโนมัติ ไม่ต้องรอโค้ชพิมพ์ใหม่เอง)
  let birthdayCorrectedNote = "";
  if (birthday) {
    const enteredAge = calcAge(birthday);
    if (enteredAge === null || enteredAge < PLAYER_AUDIT_MIN_AGE || enteredAge > PLAYER_AUDIT_MAX_AGE) {
      const fixed = suggestedBirthdayFix(birthday, enteredAge);
      if (fixed) {
        birthdayCorrectedNote = ` (ปรับปีเกิดจาก พ.ศ. ${birthday.slice(0, 4)} เป็น ค.ศ. ${fixed.slice(0, 4)} ให้อัตโนมัติ)`;
        birthday = fixed;
      }
    }
  }
  const ageGroup = document.getElementById("player-age-group").value;
  const position = document.getElementById("player-position").value.trim();
  const sex = document.getElementById("player-sex").value;
  const parentHeights = parseParentHeights({
    father: document.getElementById("player-father-height").value,
    mother: document.getElementById("player-mother-height").value,
    source: document.getElementById("player-parent-height-source").value
  });
  if (parentHeights.error) {
    addPlayerStatus.textContent = parentHeights.error;
    addPlayerStatus.className = "text-sm text-red-600";
    return;
  }
  const extras = parsePlayerExtras({
    position,
    foot: playerFormFoot,
    secondaryPositions: [...playerFormSecondary],
    health: document.getElementById("player-health").value,
    guardian: {
      name: document.getElementById("player-guardian-name").value,
      relation: document.getElementById("player-guardian-relation").value,
      phone: document.getElementById("player-guardian-phone").value
    },
    backup: {
      name: document.getElementById("player-backup-name").value,
      phone: document.getElementById("player-backup-phone").value
    }
  });
  if (extras.error) {
    addPlayerStatus.textContent = extras.error;
    addPlayerStatus.className = "text-sm text-red-600";
    return;
  }
  const numberNum = numberVal ? Number(numberVal) : null;

  // เบอร์/ลำดับห้ามซ้ำกันภายในรุ่นอายุเดียวกัน (ต่างรุ่นอายุใช้เบอร์เดียวกันได้ปกติ) — เช็คจากรายชื่อนักกีฬา
  // ของทีมนี้ที่โหลดไว้แล้ว ไม่รวมนักกีฬาที่กำลังแก้ไขอยู่เอง (ถ้ามี)
  if (numberNum !== null && ageGroup) {
    const duplicate = players.find(
      (p) => p.id !== editingPlayerId && p.ageGroup === ageGroup && p.number === numberNum
    );
    if (duplicate) {
      addPlayerStatus.textContent = `เบอร์/ลำดับ ${numberNum} ถูกใช้แล้วในรุ่นอายุ ${ageGroup} โดย "${duplicate.nickname ?? duplicate.fullName ?? "-"}" กรุณาเปลี่ยนเบอร์`;
      addPlayerStatus.className = "text-sm text-red-600";
      return;
    }
  }

  const selectedPhoto = playerPhotoInput.files[0] || null;
  if (selectedPhoto) {
    if (selectedPhoto.size > MAX_PLAYER_PHOTO_SIZE) {
      addPlayerStatus.textContent = "รูปใหญ่เกินไป (จำกัดไม่เกิน 5MB)";
      addPlayerStatus.className = "text-sm text-red-600";
      return;
    }
    if (!selectedPhoto.type.startsWith("image/")) {
      addPlayerStatus.textContent = "รองรับเฉพาะไฟล์รูปภาพเท่านั้น";
      addPlayerStatus.className = "text-sm text-red-600";
      return;
    }
  }

  const payload = {
    number: numberNum,
    nickname,
    fullName,
    birthday: birthday || null,
    ageGroup: ageGroup || null,
    position: position || null,
    sex: sex || null,
    parentHeights: parentHeights.value,
    ...extras.value,
    team: myTeam
  };

  addPlayerSubmitBtn.disabled = true;
  const oldPhotoPath = playerExistingPhotoPath;
  const oldThumbPath = playerExistingThumbPath;
  try {
    if (selectedPhoto) {
      addPlayerStatus.textContent = "กำลังอัปโหลดรูป...";
      addPlayerStatus.className = "text-sm text-slate-500";
      const uploaded = await uploadPlayerPhoto(selectedPhoto, myTeam);
      payload.photoUrl = uploaded.url;
      payload.photoPath = uploaded.path;
      payload.photoThumbUrl = uploaded.thumbUrl;
      payload.photoThumbPath = uploaded.thumbPath;
    } else if (playerRemoveExistingPhoto) {
      payload.photoUrl = null;
      payload.photoPath = null;
      payload.photoThumbUrl = null;
      payload.photoThumbPath = null;
    }
    // ถ้าไม่ได้เลือกรูปใหม่และไม่ได้กดลบรูปเดิม จะไม่ใส่ photoUrl/photoPath ใน payload เลย — updateDoc เป็น
    // partial update จึงไม่แตะฟิลด์เดิม รูปที่เพิ่มไว้ก่อนหน้ายังอยู่ครบตามเดิม

    addPlayerStatus.textContent = "กำลังบันทึก...";
    addPlayerStatus.className = "text-sm text-slate-500";

    const editedId = editingPlayerId;
    if (editingPlayerId) {
      await updateDoc(doc(db, "players", editingPlayerId), payload);
      // ย้ายไปรุ่นที่โค้ชคนนี้ไม่ได้ดูแล (ทำได้เฉพาะผู้ดูแลระบบ/ทีมหลังบ้าน) นักกีฬาจะไม่อยู่ในรายชื่อของโค้ชคนนี้อีก — บอกให้รู้ว่าไปไหน
      const movedOut = myAgeGroups.length > 0 && ageGroup && !myAgeGroups.includes(ageGroup) ? ` — ย้ายไปรุ่น ${ageGroup} แล้ว จึงไม่แสดงในรายชื่อของโค้ชคนนี้` : "";
      addPlayerStatus.innerHTML = `บันทึกการแก้ไข "${escapeHtml(nickname)}" สำเร็จ ${icon("check")}${escapeHtml(birthdayCorrectedNote)}${escapeHtml(movedOut)}`;
      addPlayerStatus.className = "text-sm text-emerald-600";
      stopEditPlayer();
    } else {
      await addDoc(collection(db, "players"), { ...payload, createdAt: serverTimestamp() });
      addPlayerForm.reset();
      applyAgeGroupLock();
      playerExistingPhotoUrl = null;
      playerExistingPhotoPath = null;
      playerExistingThumbPath = null;
      playerRemoveExistingPhoto = false;
      renderPlayerPhotoStatus();
      addPlayerStatus.innerHTML = `เพิ่ม "${escapeHtml(nickname)}" สำเร็จ ${icon("check")}${escapeHtml(birthdayCorrectedNote)}`;
      addPlayerStatus.className = "text-sm text-emerald-600";
    }

    // ลบรูปเก่าทิ้งแบบ best-effort หลังบันทึกสำเร็จแล้วเท่านั้น (เฉพาะตอนถูกแทนที่ด้วยรูปใหม่ หรือถูกลบทิ้ง)
    if (selectedPhoto || payload.photoPath === null) {
      for (const path of [oldPhotoPath, oldThumbPath]) if (path) await deleteStorageFileBestEffort(path);
    }

    await loadPlayers();
    renderPlayerGallery();
    if (currentSessionId && currentSessionData && !currentSessionData.noTraining) {
      const existingMap = await loadExistingAttendance(currentSessionId);
      renderRoster(existingMap);
    }
    if (editedId) openPlayerDetail(editedId);
  } catch (err) {
    console.error(err);
    addPlayerStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    addPlayerStatus.className = "text-sm text-red-600";
  } finally {
    addPlayerSubmitBtn.disabled = false;
  }
});

// ---------- Session (find-or-create by date + team) ----------
async function findOrCreateSession(dateStr) {
  const existing = await findSession(dateStr);
  if (existing) return existing;
  const newData = { date: dateStr, team: myTeam, createdAt: serverTimestamp() };
  const newDoc = await addDoc(collection(db, "sessions"), newData);
  return { id: newDoc.id, data: newData };
}

// ค้นหาวันซ้อมแบบอ่านอย่างเดียว ไม่สร้างเอกสารใหม่ถ้ายังไม่มี — ใช้กับปุ่ม "เรียกดู" เพื่อย้อนดูประวัติ
// โดยไม่ทิ้งเอกสาร sessions เปล่าๆ ไว้ในฐานข้อมูลสำหรับวันที่ยังไม่เคยเช็คชื่อจริง
async function findSession(dateStr) {
  const q = query(
    collection(db, "sessions"),
    where("date", "==", dateStr),
    where("team", "==", myTeam)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const docSnap = snapshot.docs[0];
  return { id: docSnap.id, data: docSnap.data() };
}

async function loadExistingAttendance(sessionId) {
  const q = query(
    collection(db, "attendance"),
    where("sessionId", "==", sessionId),
    where("team", "==", myTeam)
  );
  const snapshot = await getDocs(q);
  const map = new Map();
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    map.set(data.playerId, { status: data.status, scores: data.scores || {}, updatedAt: data.updatedAt, injuryReportId: data.injuryReportId ?? null });
  });
  return map;
}

function formatEvalTime(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== "function") return "";
  return timestamp.toDate().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
}

// สร้างกลุ่มปุ่มแบบ segmented control (กดเลือกได้ทีละค่า) ใช้ทั้งสถานะและคะแนนแต่ละด้าน
function createSegmentedGroup(options, activeValue, onSelect) {
  const group = document.createElement("div");
  group.className = "segmented";
  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(opt);
    btn.className = "segmented-btn" + (activeValue === opt ? " active" : "");
    btn.addEventListener("click", () => onSelect(opt));
    group.appendChild(btn);
  }
  return group;
}

// กลุ่มปุ่มแบบเลือกได้หลายค่าพร้อมกัน (ต่างจาก segmented ที่เลือกได้ค่าเดียว) ใช้กับตัวเลือกที่มีจำนวนมาก
// จนต้องขึ้นบรรทัดใหม่ได้ เช่น รุ่นอายุหลายรุ่น หรือจุดเน้นด้านฟิสิคอลหลายข้อ
function createChipToggleGroup(options, activeSet, onToggle) {
  const group = document.createElement("div");
  group.className = "chip-toggle-group";
  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(opt);
    btn.className = "chip-toggle" + (activeSet.has(opt) ? " active" : "");
    btn.addEventListener("click", () => onToggle(opt));
    group.appendChild(btn);
  }
  return group;
}

// ประเมินครบทุกคนแล้ว = ทุกคนมีสถานะ และถ้ามาซ้อม (A) ต้องให้คะแนนครบทั้ง 4 ด้าน
function isRosterComplete(existingMap) {
  return players.length > 0 && players.every((p) => isPlayerFullyEvaluated(existingMap.get(p.id)));
}

function renderRoster(existingMap) {
  currentAttendanceMap = existingMap;
  const lockState = rosterLockState({
    complete: isRosterComplete(existingMap),
    sessionDate: (currentSessionData && currentSessionData.date) || dateInput.value,
    today: todayBangkok(),
    isAdmin: currentIsAdmin
  });
  const locked = lockState === "locked";
  rosterLockedBanner.classList.toggle("hidden", !locked);
  rosterCompleteBanner.classList.toggle("hidden", lockState !== "complete-editable");

  rosterBody.innerHTML = "";
  if (players.length === 0) {
    rosterBody.innerHTML =
      '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ยังไม่มีผู้เล่นในทีมนี้</td></tr>';
    return;
  }
  for (const p of players) {
    const existing = existingMap.get(p.id) || {};
    const scores = existing.scores || {};
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.className = "emphasis";
    nameTd.innerHTML = playerChipHtml(p);
    tr.appendChild(nameTd);

    const statusTd = document.createElement("td");
    // ใช้คลาส space-x-2 เป็นตัวกระตุ้นให้เซลล์นี้ห่อบรรทัด/ชิดซ้ายบนมือถือ (ดู table.pro-table td.space-x-2
    // ใน styles.css) กันปุ่มสถานะ A/I/R/P ถูกบีบไปชิดขวาสุดจนล้นจอแคบ
    statusTd.className = "space-x-2";
    if (locked) {
      statusTd.innerHTML = existing.status
        ? `<span class="badge badge-neutral">${escapeHtml(existing.status)}</span>`
        : '<span class="text-slate-400">-</span>';
    } else {
      // ถ้าเปิดฟอร์มรายงานบาดเจ็บค้างอยู่ ให้ปุ่มที่กดไว้เป็นสีเต็มทันที (ยังไม่บันทึกสถานะจนกว่าจะกดบันทึก/ข้ามในฟอร์ม)
      const staged = injuryFormState && injuryFormState.playerId === p.id ? injuryFormState : null;
      statusTd.appendChild(
        createSegmentedGroup(STATUS_OPTIONS, staged ? staged.status : existing.status, (status) => onStatusTap(p, status))
      );
    }
    const injuryExtras = buildInjuryExtras(p, existing, locked);
    if (injuryExtras) statusTd.appendChild(injuryExtras);
    tr.appendChild(statusTd);

    // ให้คะแนนได้เฉพาะสถานะ "มา (A)" เท่านั้น — I (บาดเจ็บ) / R (พักฟื้น) / P (ลา) ไม่จำเป็นต้องให้คะแนน (ตรงกับ
    // isPlayerFullyEvaluated ใน ui-utils.js ที่ถือว่าประเมินครบแล้วถ้าไม่ใช่ A อยู่แล้ว) — แต่ถ้ายังไม่ได้เลือก
    // สถานะเลย ต้องไม่โชว์ข้อความ "ไม่ต้องให้คะแนน" ทันที เพราะจะดูเหมือนไม่ต้องให้คะแนนใครเลยทั้งตาราง ทำให้โค้ช
    // สับสน จึงแยกเป็น 3 สถานะ: ยังไม่เลือกสถานะ (รอ) / A (ให้คะแนนได้) / I,R,P (ไม่ต้องให้คะแนน)
    const scoringAllowed = existing.status === "A";
    const statusChosen = Boolean(existing.status);
    for (const category of SCORE_CATEGORIES) {
      const catTd = document.createElement("td");
      catTd.className = "space-x-2";
      if (locked) {
        const val = scores[category.key];
        catTd.innerHTML = val
          ? `<span class="badge badge-neutral">${val}</span>`
          : '<span class="text-slate-400">-</span>';
      } else if (!statusChosen) {
        catTd.innerHTML = '<span class="text-slate-300 text-xs">เลือกสถานะก่อน</span>';
      } else if (!scoringAllowed) {
        const val = scores[category.key];
        catTd.innerHTML = val
          ? `<span class="text-slate-500">${val}</span> <span class="text-slate-300 text-xs">(ไม่บังคับ)</span>`
          : '<span class="text-slate-300 text-xs" title="ให้คะแนนได้เฉพาะสถานะ มา (A) เท่านั้น">ไม่ต้องให้คะแนน</span>';
      } else {
        catTd.appendChild(
          createSegmentedGroup(SCORE_OPTIONS, scores[category.key], (score) =>
            saveScoreCategory(p.id, category.key, score)
          )
        );
      }
      tr.appendChild(catTd);
    }

    const avgTd = document.createElement("td");
    const avg = computeAvgScore(scores);
    const timeText = formatEvalTime(existing.updatedAt)
      ? `<span class="text-xs text-slate-400 ml-2">อัปเดตล่าสุด ${formatEvalTime(existing.updatedAt)} น.</span>`
      : "";
    avgTd.innerHTML = avg !== null
      ? `<span class="emphasis">${avg.toFixed(2)}</span>${timeText}`
      : '<span class="text-slate-400">-</span>';
    tr.appendChild(avgTd);

    rosterBody.appendChild(tr);
    if (!locked && injuryFormState && injuryFormState.playerId === p.id) {
      rosterBody.appendChild(buildInjuryFormRow(p, injuryFormState));
    }
  }
  applyDataLabels(rosterBody);
}

// ---------- เชื่อมรายงานบาดเจ็บกับเช็คชื่อ (ตรรกะล้วนอยู่ที่ injury-attendance.js) ----------
function currentSessionDate() {
  return (currentSessionData && currentSessionData.date) || dateInput.value;
}

async function loadTeamInjuries() {
  const snap = await getDocs(query(collection(db, "injuryReports"), where("team", "==", myTeam)));
  const list = [];
  snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
  return list;
}

function makeButton(text, className, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.textContent = text;
  btn.addEventListener("click", onClick);
  return btn;
}

// ข้อมูลเสริมใต้ปุ่มสถานะของแถว: รายงานที่ผูกอยู่ (I/R) / คำถาม "หายแล้วใช่ไหม" (กด A ทั้งที่ยังมีรายงานค้าง) / ลิงก์สร้างรายงาน (I/R ที่ยังไม่มีรายงาน)
function buildInjuryExtras(p, existing, locked) {
  const injury = activeInjuryMap.get(p.id);
  const status = existing.status;
  const wrap = document.createElement("div");
  wrap.className = "mt-2 space-y-1";
  if (injury && (status === "I" || status === "R")) {
    const info = describeInjury(injury, currentSessionDate());
    const line = document.createElement("p");
    line.className = "text-xs text-slate-600";
    line.innerHTML = `${icon("heart-pulse")} ${escapeHtml(info.text)}${info.overdue ? ' <span class="badge badge-warning">เลยวันคาดว่ากลับแล้ว</span>' : ""}`;
    const note = document.createElement("p");
    note.className = "text-xs text-slate-400";
    note.textContent = `${existing.injuryReportId ? "ผูกกับรายงานบาดเจ็บ · " : ""}แก้สถานะได้ถ้าไม่ตรงความจริง`;
    wrap.append(line, note);
    return wrap;
  }
  if (locked) return null;
  if (injury && status === "A" && !dismissedHealHints.has(p.id)) {
    const box = document.createElement("div");
    box.className = "rounded-lg bg-amber-50 text-amber-800 px-3 py-2 text-sm space-y-2";
    const msg = document.createElement("p");
    msg.textContent = `มีรายงานบาดเจ็บที่ยังไม่หาย: ${injury.description || "-"} · หายแล้วใช่ไหม?`;
    const actions = document.createElement("div");
    actions.className = "flex gap-2 flex-wrap";
    actions.append(
      makeButton("เปลี่ยนรายงานเป็นหายแล้ว", "btn btn-secondary btn-sm", () => healInjuryFromRoster(p)),
      makeButton("ยังไม่หาย (ปรับเป็น R)", "btn btn-secondary btn-sm", () =>
        commitAttendanceChange(p.id, { status: "R", injuryReportId: injury.id })
      ),
      makeButton("ซ่อน", "btn btn-ghost btn-sm", () => {
        dismissedHealHints.add(p.id);
        renderRoster(currentAttendanceMap);
      })
    );
    box.append(msg, actions);
    wrap.appendChild(box);
    return wrap;
  }
  if (!injury && (status === "I" || status === "R") && !(injuryFormState && injuryFormState.playerId === p.id)) {
    const row = document.createElement("div");
    row.className = "flex items-center gap-2 flex-wrap text-xs text-slate-500";
    row.append(
      "ยังไม่มีรายงานบาดเจ็บ",
      makeButton("สร้างรายงาน", "btn btn-ghost btn-sm", () => {
        injuryFormState = { playerId: p.id, status, description: "", severity: INJURY_SEVERITIES[0], error: "" };
        renderRoster(currentAttendanceMap);
      })
    );
    wrap.appendChild(row);
    return wrap;
  }
  return null;
}

// แตะปุ่มสถานะ: I/R ที่ยังไม่มีรายงานบาดเจ็บค้างอยู่ → เปิดฟอร์มสั้นก่อน (ยังไม่บันทึกสถานะ) ส่วนอื่นบันทึกทันทีเหมือนเดิม
function onStatusTap(p, status) {
  const prev = currentAttendanceMap.get(p.id) || {};
  const injury = activeInjuryMap.get(p.id);
  injuryFormState = null;
  if (status === "I" || status === "R") {
    if (injury) {
      commitAttendanceChange(p.id, { status, injuryReportId: injury.id });
      return;
    }
    injuryFormState = { playerId: p.id, status, description: "", severity: INJURY_SEVERITIES[0], error: "" };
    renderRoster(currentAttendanceMap);
    return;
  }
  // เปลี่ยนเป็น A/P: ล้างลิงก์รายงานเดิมของวันนี้ (ถ้ามี) — ตัวรายงานบาดเจ็บเองไม่ถูกแตะ
  commitAttendanceChange(p.id, prev.injuryReportId ? { status, injuryReportId: null } : { status });
}

function buildInjuryFormRow(p, st) {
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = 7;
  const box = document.createElement("div");
  box.className = "rounded-lg bg-slate-50 px-3 py-3 space-y-2";
  const title = document.createElement("p");
  title.className = "text-sm font-semibold text-slate-800";
  title.textContent = `${p.nickname ?? p.fullName ?? "นักกีฬา"} ยังไม่มีรายงานบาดเจ็บ — บันทึกสั้นๆ ตอนนี้เลย (แก้รายละเอียดเพิ่มได้ภายหลังที่หน้ารายงานอาการบาดเจ็บ)`;
  const fields = document.createElement("div");
  fields.className = "flex gap-3 flex-wrap items-end";
  const descWrap = document.createElement("div");
  descWrap.className = "flex-1 min-w-[200px]";
  descWrap.innerHTML = '<label class="field-label">อาการ</label>';
  const desc = document.createElement("input");
  desc.type = "text";
  desc.className = "field-input";
  desc.placeholder = "เช่น ข้อเท้าพลิก";
  desc.value = st.description;
  desc.addEventListener("input", () => {
    st.description = desc.value;
  });
  descWrap.appendChild(desc);
  const sevWrap = document.createElement("div");
  sevWrap.innerHTML = '<label class="field-label">ความรุนแรง</label>';
  const sev = document.createElement("select");
  sev.className = "field-input";
  sev.innerHTML = INJURY_SEVERITIES.map((s) => `<option value="${s}">${s}</option>`).join("");
  sev.value = st.severity;
  sev.addEventListener("change", () => {
    st.severity = sev.value;
  });
  sevWrap.appendChild(sev);
  fields.append(descWrap, sevWrap);
  const error = document.createElement("p");
  error.className = "text-xs text-red-600";
  error.textContent = st.error;
  const actions = document.createElement("div");
  actions.className = "flex gap-2 flex-wrap";
  actions.append(
    makeButton("บันทึกรายงานบาดเจ็บ", "btn btn-primary btn-sm", () => submitQuickInjury(p, true)),
    makeButton("บันทึกเฉพาะสถานะ", "btn btn-secondary btn-sm", () => submitQuickInjury(p, false)),
    makeButton("ยกเลิก", "btn btn-ghost btn-sm", () => {
      injuryFormState = null;
      renderRoster(currentAttendanceMap);
    })
  );
  box.append(title, fields, error, actions);
  td.appendChild(box);
  tr.appendChild(td);
  return tr;
}

// withReport = สร้างรายงานบาดเจ็บ + บันทึกสถานะที่ผูกกับรายงาน / ไม่ใช่ = บันทึกสถานะอย่างเดียว (กันไม่ให้ฟอร์มขวางโค้ชที่รีบ)
async function submitQuickInjury(p, withReport) {
  const st = injuryFormState;
  if (!st || st.playerId !== p.id) return;
  if (!withReport) {
    injuryFormState = null;
    commitAttendanceChange(p.id, { status: st.status });
    return;
  }
  const payload = buildQuickInjuryReport({
    team: myTeam,
    player: p,
    playerName: playerLabel(p),
    date: currentSessionDate(),
    description: st.description,
    severity: st.severity,
    attendanceStatus: st.status,
    coachId: auth.currentUser.uid,
    coachName: myCoachName || auth.currentUser.email
  });
  if (!payload) {
    st.error = "กรอกอาการสั้นๆ ก่อนบันทึก (หรือกด \"บันทึกเฉพาะสถานะ\")";
    renderRoster(currentAttendanceMap);
    return;
  }
  try {
    setAttendanceStatus("กำลังบันทึกรายงานบาดเจ็บ...");
    const ref = await addDoc(collection(db, "injuryReports"), { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    activeInjuryMap.set(p.id, { id: ref.id, ...payload });
    injuryFormState = null;
    commitAttendanceChange(p.id, { status: st.status, injuryReportId: ref.id });
  } catch (err) {
    console.error(err);
    st.error = "บันทึกรายงานไม่สำเร็จ: " + err.message;
    renderRoster(currentAttendanceMap);
    setAttendanceStatus("บันทึกรายงานบาดเจ็บไม่สำเร็จ: " + err.message, true);
  }
}

// กด A ให้คนที่ยังมีรายงานค้าง แล้วโค้ชยืนยันว่า "หายแล้ว" — วันนี้ถือเป็นวันกลับมาซ้อมจริง (actualReturnDate)
async function healInjuryFromRoster(p) {
  const injury = activeInjuryMap.get(p.id);
  if (!injury) return;
  try {
    await updateDoc(doc(db, "injuryReports", injury.id), {
      status: INJURY_STATUS_HEALED,
      actualReturnDate: currentSessionDate(),
      updatedAt: serverTimestamp()
    });
    activeInjuryMap.delete(p.id);
    renderRoster(currentAttendanceMap);
    setAttendanceStatus(`อัปเดตรายงานบาดเจ็บของ ${p.nickname ?? p.fullName ?? "นักกีฬา"} เป็น "หายแล้ว" ✓`);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("อัปเดตรายงานบาดเจ็บไม่สำเร็จ: " + err.message, true);
  }
}

// บันทึกการแตะสถานะ/คะแนน: อัปเดตหน้าจอทันทีจากสถานะปัจจุบัน แล้วต่อคิวเขียน Firestore เบื้องหลัง (ตรรกะอยู่ที่
// attendance-save.js) — ค่า session/วันที่/ทีมจับไว้ตอนแตะ ไม่อ่านตอนเขียน กันสลับวันที่ระหว่างที่ยังรอส่งแล้วไปเขียนผิดวัน
// ผลการเขียนที่ล้มเหลว (เช่น สิทธิ์ไม่พอ) จะโหลดข้อมูลล่าสุดกลับมาแสดงตอนคิวว่าง ส่วนตอนเน็ตหลุด Firestore ไม่ถือว่าล้มเหลว
// แต่เก็บรอส่งเมื่อกลับมาออนไลน์ — ตัวบอกจำนวนรอส่งและคำเตือนตอนปิดหน้า (beforeunload) จึงสำคัญ
let attendanceNeedsResync = false;
let attendanceSlowSaveTimer = null;
const ATTENDANCE_SLOW_SAVE_MS = 6000;

function renderAttendanceSaveIndicator(pending) {
  clearTimeout(attendanceSlowSaveTimer);
  attendanceSlowSaveTimer = null;
  if (pending > 0) {
    setAttendanceStatus(`กำลังบันทึก… (${pending} รายการ)`);
    attendanceSlowSaveTimer = setTimeout(() => {
      if (attendanceSaveQueue.pending > 0) {
        setAttendanceStatus(`สัญญาณอ่อน — ยังรอส่ง ${attendanceSaveQueue.pending} รายการ อย่าปิดหน้านี้จนกว่าจะขึ้น "บันทึกแล้ว ✓"`, true);
      }
    }, ATTENDANCE_SLOW_SAVE_MS);
    return;
  }
  if (attendanceNeedsResync) {
    attendanceNeedsResync = false;
    resyncRosterAfterSaveError();
    return;
  }
  setAttendanceStatus("บันทึกแล้ว ✓");
}

async function resyncRosterAfterSaveError() {
  if (!currentSessionId) return;
  try {
    renderRoster(await loadExistingAttendance(currentSessionId));
    setAttendanceStatus("บันทึกบางรายการไม่สำเร็จ — โหลดข้อมูลล่าสุดกลับมาแล้ว กรุณาตรวจสอบและแตะใหม่อีกครั้ง", true);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("บันทึกบางรายการไม่สำเร็จ และโหลดข้อมูลล่าสุดไม่ได้: " + err.message, true);
  }
}

const attendanceSaveQueue = createSaveQueue({
  onChange: renderAttendanceSaveIndicator,
  onError: (err) => {
    console.error(err);
    attendanceNeedsResync = true;
  }
});

// มีรายการรอส่งอยู่ = ปิดหน้าตอนนี้ข้อมูลที่แตะไว้จะหาย ให้เบราว์เซอร์ถามก่อน
window.addEventListener("beforeunload", (e) => {
  if (attendanceSaveQueue.pending > 0) {
    e.preventDefault();
    e.returnValue = "";
  }
});

function commitAttendanceChange(playerId, change) {
  if (!currentSessionId) return;
  const sessionId = currentSessionId;
  const date = dateInput.value;
  const team = myTeam;
  currentAttendanceMap.set(playerId, applyAttendanceChange(currentAttendanceMap.get(playerId), change));
  renderRoster(currentAttendanceMap);
  attendanceSaveQueue.enqueue(`${sessionId}_${playerId}`, () =>
    setDoc(
      doc(db, "attendance", `${playerId}_${sessionId}`),
      { playerId, sessionId, team, date, updatedAt: serverTimestamp(), ...firestoreFieldsForChange(change) },
      { merge: true }
    )
  );
}

function saveScoreCategory(playerId, categoryKey, value) {
  commitAttendanceChange(playerId, { category: categoryKey, value });
}
// ---------- ชนิดวันของหน้าเช็คชื่อ: วันซ้อมปกติ / วันไม่มีซ้อม / Match Day ----------
// วันไม่มีซ้อมใช้ตรรกะเดิมของปุ่ม "วันนี้ไม่มีฝึกซ้อม" (ซ่อนปุ่มเดิมไว้ ให้ตัวเลือกนี้เรียกแทน) Match Day = ฟอร์มใน match-day-ui.js แทนตารางเช็คชื่อ
const DAY_TYPES = [
  ["normal", "วันซ้อมปกติ"],
  ["no_training", "วันไม่มีซ้อม"],
  ["match", "Match Day"]
];
let dayType = "normal";
initMatchDay(matchDayPanel);

function renderDayTypeSegmented() {
  dayTypeSegmented.innerHTML = "";
  const active = DAY_TYPES.find(([key]) => key === dayType)[1];
  dayTypeSegmented.appendChild(
    createSegmentedGroup(
      DAY_TYPES.map(([, label]) => label),
      active,
      (label) => chooseDayType(DAY_TYPES.find(([, l]) => l === label)[0])
    )
  );
}

// แค่ปรับสถานะ/ปุ่มบนจอให้ตรง ไม่ทำงานอื่น (ใช้ตอนระบบเปลี่ยนมุมมองเอง เช่น โหลดวันที่ถูกบันทึกว่าไม่มีซ้อม)
function syncDayTypeUi(type) {
  dayType = type;
  renderDayTypeSegmented();
}

function setMatchDayVisible(on) {
  matchDayPanel.classList.toggle("hidden", !on);
  loadSessionBtn.classList.toggle("hidden", on);
  viewSessionBtn.classList.toggle("hidden", on);
  scoreLegend.classList.toggle("hidden", on); // เกณฑ์ 1-4 เป็นของตารางเช็คชื่อซ้อม ไม่เกี่ยวกับ Match Day
  if (on) {
    rosterWrap.classList.add("hidden");
    noTrainingBanner.classList.add("hidden");
    rosterLockedBanner.classList.add("hidden");
    rosterCompleteBanner.classList.add("hidden");
    setAttendanceStatus("");
  }
}

function resetDayType() {
  setMatchDayVisible(false);
  syncDayTypeUi("normal");
}

function startMatchDay() {
  return openMatchDay({
    team: myTeam,
    date: dateInput.value,
    ageGroups: myAgeGroups,
    initialAgeGroup: pendingMatchDayAgeGroup,
    coachId: auth.currentUser.uid,
    coachName: myCoachName || auth.currentUser.email,
    ensureSession: findOrCreateSession
  });
}

async function chooseDayType(type) {
  if (type === dayType) return;
  const dateStr = dateInput.value;
  if (!dateStr) {
    setAttendanceStatus("กรุณาเลือกวันที่ก่อน", true);
    return;
  }
  if (!myTeam) {
    setAttendanceStatus("ยังไม่ทราบทีมที่รับผิดชอบ", true);
    return;
  }
  if (type === "match") {
    syncDayTypeUi("match");
    setMatchDayVisible(true);
    await startMatchDay();
    return;
  }
  setMatchDayVisible(false);
  syncDayTypeUi(type);
  if (type === "no_training") await markNoTraining();
  else if (currentSessionData?.noTraining) undoNoTrainingBtn.click();
  else {
    try {
      await viewSessionForDate(dateStr);
    } catch (err) {
      console.error(err);
      setAttendanceStatus("เรียกดูไม่สำเร็จ: " + err.message, true);
    }
  }
}

// เปลี่ยนวันที่ระหว่างอยู่ใน Match Day = โหลดฟอร์มของวันใหม่ (รุ่นเดิม)
dateInput.addEventListener("change", () => {
  if (dayType === "match" && dateInput.value && myTeam) startMatchDay();
});

function showRosterView() {
  noTrainingBanner.classList.add("hidden");
  rosterWrap.classList.remove("hidden");
  if (dayType === "no_training") syncDayTypeUi("normal");
}

function showNoTrainingView() {
  syncDayTypeUi("no_training");
  noTrainingBanner.classList.remove("hidden");
  rosterLockedBanner.classList.add("hidden");
  rosterCompleteBanner.classList.add("hidden");
  rosterWrap.classList.add("hidden");
}

// ยังไม่เคยเช็คชื่อวันนี้เลย (ไม่มีเอกสาร sessions) และผู้ใช้แค่ "เรียกดู" ไม่ได้กด "โหลด/สร้าง" — ซ่อนทุกกล่องไว้
// ก่อน แล้วให้ attendance-status อธิบายว่ายังไม่มีข้อมูล กันสับสนกับ "วันนี้ไม่มีฝึกซ้อม" ซึ่งเป็นคนละสถานะกัน
function showNoSessionView() {
  noTrainingBanner.classList.add("hidden");
  rosterLockedBanner.classList.add("hidden");
  rosterCompleteBanner.classList.add("hidden");
  rosterWrap.classList.add("hidden");
}

async function renderSession(session, dateStr, { autoFill = false } = {}) {
  currentSessionId = session.id;
  currentSessionData = session.data;

  if (session.data.noTraining) {
    showNoTrainingView();
    setAttendanceStatus(`วันที่ ${dateStr} ถูกบันทึกว่าไม่มีฝึกซ้อม (ทีม ${myTeam})`);
    return;
  }
  showRosterView();
  const existingMap = await loadExistingAttendance(session.id);
  // รายงานบาดเจ็บเป็นข้อมูลเสริม — โหลดไม่ได้ก็ยังเช็คชื่อได้ตามปกติ (แค่ไม่มีการเติม I/R และคำเตือน)
  try {
    activeInjuryMap = activeInjuryByPlayer(await loadTeamInjuries(), dateStr);
  } catch (err) {
    console.error(err);
    activeInjuryMap = new Map();
  }
  injuryFormState = null;
  renderRoster(existingMap);
  setAttendanceStatus(`พร้อมเช็คชื่อวันที่ ${dateStr} (ทีม ${myTeam})`);
  // เติม I/R ให้นักกีฬาที่มีรายงานบาดเจ็บค้างอยู่และยังไม่มีสถานะของวันนั้น — เฉพาะตอนโค้ชกด "โหลด/สร้างวันซ้อมนี้" (ไม่เขียนข้อมูลตอนแค่เรียกดู)
  // และไม่เติมถ้าตารางล็อกแล้ว โค้ชแก้สถานะที่เติมให้ได้เองเหมือนปกติ
  const locked =
    rosterLockState({ complete: isRosterComplete(existingMap), sessionDate: dateStr, today: todayBangkok(), isAdmin: currentIsAdmin }) === "locked";
  if (autoFill && !locked) {
    for (const item of planInjuryAutoFill(players, existingMap, activeInjuryMap)) {
      commitAttendanceChange(item.playerId, { status: item.status, injuryReportId: item.injuryReportId });
    }
  }
}

async function loadSessionForDate(dateStr) {
  setAttendanceStatus("กำลังโหลด...");
  const session = await findOrCreateSession(dateStr);
  await renderSession(session, dateStr, { autoFill: true });
}

// เรียกดูวันที่ที่เลือกแบบอ่านอย่างเดียว (ไม่สร้างวันซ้อมใหม่ถ้ายังไม่เคยมี) — ใช้ตอนโค้ชแค่อยากย้อนดูประวัติว่า
// วันนั้นเช็คชื่อไว้หรือยัง โดยไม่ต้องกังวลว่าจะไปสร้างเอกสารเปล่าทิ้งไว้สำหรับวันที่ไม่มีการฝึกซ้อมจริง
async function viewSessionForDate(dateStr) {
  setAttendanceStatus("กำลังค้นหา...");
  const session = await findSession(dateStr);
  if (!session) {
    currentSessionId = null;
    currentSessionData = null;
    showNoSessionView();
    setAttendanceStatus(`ยังไม่มีข้อมูลวันที่ ${dateStr} (ทีม ${myTeam}) — ยังไม่เคยสร้างวันซ้อมนี้`);
    return;
  }
  await renderSession(session, dateStr);
}

loadSessionBtn.addEventListener("click", async () => {
  const dateStr = dateInput.value;
  if (!dateStr) {
    setAttendanceStatus("กรุณาเลือกวันที่ก่อน", true);
    return;
  }
  if (!myTeam) {
    setAttendanceStatus("ยังไม่ทราบทีมที่รับผิดชอบ", true);
    return;
  }
  try {
    await loadSessionForDate(dateStr);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("โหลดไม่สำเร็จ: " + err.message, true);
  }
});

viewSessionBtn.addEventListener("click", async () => {
  const dateStr = dateInput.value;
  if (!dateStr) {
    setAttendanceStatus("กรุณาเลือกวันที่ก่อน", true);
    return;
  }
  if (!myTeam) {
    setAttendanceStatus("ยังไม่ทราบทีมที่รับผิดชอบ", true);
    return;
  }
  try {
    await viewSessionForDate(dateStr);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("เรียกดูไม่สำเร็จ: " + err.message, true);
  }
});

// ทำเครื่องหมายวันที่เลือกว่า "ไม่มีฝึกซ้อม" (เรียกจากตัวเลือกประเภทวันในหน้าเช็คชื่อ)
async function markNoTraining() {
  const dateStr = dateInput.value;
  if (!dateStr) {
    setAttendanceStatus("กรุณาเลือกวันที่ก่อน", true);
    return;
  }
  if (!myTeam) {
    setAttendanceStatus("ยังไม่ทราบทีมที่รับผิดชอบ", true);
    return;
  }
  try {
    setAttendanceStatus("กำลังบันทึก...");
    const session = await findOrCreateSession(dateStr);
    await setDoc(
      doc(db, "sessions", session.id),
      { noTraining: true, updatedAt: serverTimestamp() },
      { merge: true }
    );
    currentSessionId = session.id;
    currentSessionData = { ...session.data, noTraining: true };
    await syncTrainingReportForNoTraining(dateStr, true);
    showNoTrainingView();
    setAttendanceStatus(`บันทึกวันที่ ${dateStr} เป็น "ไม่มีฝึกซ้อม" แล้ว ✓ (ซิงก์กับรายงานการฝึกซ้อมอัตโนมัติ)`);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("บันทึกไม่สำเร็จ: " + err.message, true);
  }
}

undoNoTrainingBtn.addEventListener("click", async () => {
  if (!currentSessionId) return;
  try {
    setAttendanceStatus("กำลังยกเลิก...");
    await setDoc(
      doc(db, "sessions", currentSessionId),
      { noTraining: false, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await syncTrainingReportForNoTraining(dateInput.value, false);
    await loadSessionForDate(dateInput.value);
  } catch (err) {
    console.error(err);
    setAttendanceStatus("ยกเลิกไม่สำเร็จ: " + err.message, true);
  }
});

// ---------- รายงานการฝึกซ้อม (ช่วงเวลาฝึกซ้อม + สถานะการฝึกซ้อม + หมายเหตุ + พิกัด GPS) ----------
// เชื่อมโยงกับปุ่ม "วันนี้ไม่มีฝึกซ้อม" ในหน้าเช็คชื่อ: เมื่อทำเครื่องหมายวันใดว่าไม่มีฝึกซ้อม
// ให้ซิงก์สถานะไปที่รายงานการฝึกซ้อมของวันนั้นอัตโนมัติ (attended: false) เพื่อไม่ให้ข้อมูล
// สองจุดขัดแย้งกัน — ถ้ายกเลิก "ไม่มีฝึกซ้อม" ในภายหลัง และรายงานยังเป็นค่าที่ซิงก์อัตโนมัติอยู่
// (โค้ชยังไม่เคยแก้ไขเอง) จะล้างค่ากลับเป็นค่าว่างให้โค้ชกรอกตามจริงอีกครั้ง
const AUTO_NO_TRAINING_NOTE = "ไม่มีฝึกซ้อม (บันทึกอัตโนมัติจากการทำเครื่องหมายวันไม่มีฝึกซ้อมในหน้าเช็คชื่อ)";

async function syncTrainingReportForNoTraining(dateStr, isNoTraining) {
  const q = query(
    collection(db, "trainingReports"),
    where("team", "==", myTeam),
    where("date", "==", dateStr)
  );
  const snap = await getDocs(q);
  const allReports = [];
  snap.forEach((d) => allReports.push({ id: d.id, ...d.data() }));
  // แก้ไข/สร้างรายงานของโค้ชคนนี้เองเท่านั้น กันไปทับ/แย่งรายงานของโค้ชคนอื่นในทีมเดียวกัน (ดู filterByMyCoachName)
  const myReports = filterByMyCoachName(allReports);
  const existing = myReports.length > 0 ? myReports[0] : null;

  if (isNoTraining) {
    const payload = {
      team: myTeam,
      date: dateStr,
      coachId: auth.currentUser.uid,
      coachName: myCoachName || auth.currentUser.email,
      periodType: null,
      periodStartTime: null,
      periodEndTime: null,
      periodOtherText: null,
      attended: false,
      notes: existing && existing.notes ? existing.notes : AUTO_NO_TRAINING_NOTE,
      autoFromNoTraining: true,
      location: existing ? existing.location ?? null : null,
      updatedAt: serverTimestamp()
    };
    if (existing) {
      await updateDoc(doc(db, "trainingReports", existing.id), payload);
    } else {
      await addDoc(collection(db, "trainingReports"), { ...payload, createdAt: serverTimestamp() });
    }
  } else if (existing && existing.autoFromNoTraining) {
    // เคยถูกซิงก์มาแบบอัตโนมัติเท่านั้น (โค้ชไม่เคยกรอกอะไรเองเลย) พอยกเลิก "ไม่มีฝึกซ้อม" แล้วจะไม่เหลือข้อมูล
    // อะไรที่มีความหมายอีกต่อไป — ลบเอกสารทิ้งไปเลยแทนการล้างค่าเป็น null ค้างไว้ (ไม่ถือว่าเป็นการส่งรายงาน)
    // กันหน้า Daily/ภาพรวมต่างๆ เข้าใจผิดว่ามีรายงานอยู่ทั้งที่ไม่มีข้อมูลจริง
    await deleteDoc(doc(db, "trainingReports", existing.id));
  }
}

// ทิศทางตรงข้ามกับ syncTrainingReportForNoTraining ด้านบน: เมื่อโค้ชกรอกฟอร์ม "รายงานการฝึกซ้อม" ด้วยตนเองว่า
// "ไม่มีการซ้อม" ให้ทำเครื่องหมายวันซ้อมนั้นเป็น noTraining ทันที (สร้างวันซ้อมใหม่ให้ถ้ายังไม่เคยมี) เพื่อให้หน้า
// เช็คชื่อรายวันเห็นสถานะนี้ทันทีโดยไม่ต้องรอโค้ชไปกดปุ่ม "วันนี้ไม่มีฝึกซ้อม" ซ้ำอีกรอบ — ถ้ารายงานบอกว่า
// "มีการซ้อม" และวันนั้นเคยถูกทำเครื่องหมายไม่มีฝึกซ้อมไว้ก่อน (จากหน้าเช็คชื่อหรือรายงานครั้งก่อน) ให้ยกเลิกสถานะ
// นั้นให้อัตโนมัติเช่นกัน (ไม่แตะต้องถ้ายังไม่เคยมีวันซ้อมมาก่อนเลย เพราะไม่มีอะไรต้องยกเลิก)
async function syncSessionForReportAttendance(dateStr, attended) {
  if (attended === true) {
    const existing = await findSession(dateStr);
    if (existing && existing.data.noTraining) {
      await setDoc(doc(db, "sessions", existing.id), { noTraining: false, updatedAt: serverTimestamp() }, { merge: true });
      if (currentSessionId === existing.id) {
        currentSessionData = { ...currentSessionData, noTraining: false };
      }
    }
    return;
  }
  const session = await findOrCreateSession(dateStr);
  await setDoc(doc(db, "sessions", session.id), { noTraining: true, updatedAt: serverTimestamp() }, { merge: true });
  if (currentSessionId === session.id) {
    currentSessionData = { ...currentSessionData, noTraining: true };
  }
}

const PERIOD_LABELS = { morning: "ซ้อมเช้า", evening: "ซ้อมเย็น", other: "อื่นๆ โปรดระบุ" };
const PERIOD_CODES_BY_LABEL = Object.fromEntries(
  Object.entries(PERIOD_LABELS).map(([code, label]) => [label, code])
);
// ใช้คำว่า "มีการซ้อม / ไม่มีการซ้อม" แทน "เข้า / ไม่เข้า" เพื่อไม่ให้ตีความผิดว่าโค้ชขาดงานเอง
// (สถานะนี้บันทึกว่า "วันนี้มีการฝึกซ้อมเกิดขึ้นหรือไม่" ไม่ใช่การประเมินตัวโค้ช)
const ATTEND_LABELS = { true: "มีการซ้อม", false: "ไม่มีการซ้อม" };

// แนบรูปภาพจากการฝึกซ้อมในรายงาน — เปิดใช้เฉพาะทีมนี้ตามคำขอ ทีมอื่นไม่แสดงช่องแนบรูปเลย
const REPORT_PHOTO_TEAM = "THAWEE SC";

let reportPeriodType = null; // "morning" | "evening" | "other"
let reportPeriodStartTime = "";
let reportPeriodEndTime = "";
let reportPeriodOtherText = "";
let reportAttended = null; // true | false
// รูปภาพที่แนบไว้ตอนโหลดรายงานขึ้นมา (ก่อนแก้ไข) กับสำเนาที่แก้ไขได้ (กดลบแล้วตัดออกจาก array นี้) — เทียบสอง
// อันนี้ตอนบันทึกเพื่อรู้ว่ารูปไหนถูกลบไปจริง จะได้ไปลบไฟล์ใน Storage ทิ้งด้วย (ดู deleteStorageFileBestEffort)
let reportOriginalPhotos = [];
let reportExistingPhotos = [];

function renderPeriodSegmented() {
  reportPeriodSegmentedWrap.innerHTML = "";
  reportPeriodSegmentedWrap.appendChild(
    createSegmentedGroup(
      Object.values(PERIOD_LABELS),
      reportPeriodType ? PERIOD_LABELS[reportPeriodType] : null,
      (label) => {
        reportPeriodType = PERIOD_CODES_BY_LABEL[label];
        renderPeriodSegmented();
        renderPeriodDetail();
      }
    )
  );
}

function renderPeriodDetail() {
  reportPeriodDetailWrap.innerHTML = "";
  if (!reportPeriodType) {
    reportPeriodDetailWrap.classList.add("hidden");
    return;
  }
  reportPeriodDetailWrap.classList.remove("hidden");

  if (reportPeriodType === "other") {
    const otherInput = document.createElement("input");
    otherInput.type = "text";
    otherInput.className = "field-input mb-3";
    otherInput.placeholder = "ระบุประเภทช่วงเวลาฝึกซ้อม เช่น ซ้อมบ่าย, ซ้อมพิเศษ";
    otherInput.value = reportPeriodOtherText;
    otherInput.addEventListener("input", () => {
      reportPeriodOtherText = otherInput.value;
    });
    reportPeriodDetailWrap.appendChild(otherInput);
  }

  const timeRow = document.createElement("div");
  timeRow.className = "flex items-center gap-3";

  const startWrap = document.createElement("div");
  startWrap.innerHTML = '<label class="field-label">เวลาเริ่ม</label>';
  const startInput = document.createElement("input");
  startInput.type = "time";
  startInput.className = "field-input w-40";
  startInput.value = reportPeriodStartTime;
  startInput.addEventListener("input", () => {
    reportPeriodStartTime = startInput.value;
  });
  startWrap.appendChild(startInput);

  const endWrap = document.createElement("div");
  endWrap.innerHTML = '<label class="field-label">เวลาสิ้นสุด</label>';
  const endInput = document.createElement("input");
  endInput.type = "time";
  endInput.className = "field-input w-40";
  endInput.value = reportPeriodEndTime;
  endInput.addEventListener("input", () => {
    reportPeriodEndTime = endInput.value;
  });
  endWrap.appendChild(endInput);

  timeRow.appendChild(startWrap);
  timeRow.appendChild(endWrap);
  reportPeriodDetailWrap.appendChild(timeRow);
}

// แสดงส่วน "ช่วงเวลาฝึกซ้อม" เฉพาะตอนสถานะเป็น "มีการซ้อม" เท่านั้น
// (ถ้า "ไม่มีการซ้อม" ไม่จำเป็นต้องระบุช่วงเวลา เพราะไม่มีการฝึกซ้อมเกิดขึ้นจริง)
function updatePeriodSectionVisibility() {
  reportPeriodSection.classList.toggle("hidden", reportAttended !== true);
}

function renderAttendSegmented() {
  reportAttendSegmentedWrap.innerHTML = "";
  reportAttendSegmentedWrap.appendChild(
    createSegmentedGroup(
      Object.values(ATTEND_LABELS),
      reportAttended === null ? null : ATTEND_LABELS[reportAttended],
      (label) => {
        reportAttended = label === ATTEND_LABELS.true;
        renderAttendSegmented();
        updatePeriodSectionVisibility();
      }
    )
  );
  updatePeriodSectionVisibility();
}

// แสดง/ซ่อนช่องแนบรูปภาพตามทีม (เฉพาะ THAWEE SC) — เรียกทุกครั้งที่เข้าหน้ารายงานหรือโหลดข้อมูลของวันที่เลือก
function updateReportPhotoWrapVisibility() {
  reportPhotoWrap.classList.toggle("hidden", myTeam !== REPORT_PHOTO_TEAM);
}

// แสดงรูปที่แนบไว้แล้ว (ของเดิม มีปุ่ม ✕ ลบทีละรูป) ต่อด้วยรูปที่เพิ่งเลือกใหม่จาก input (พรีวิวด้วย object URL
// ยังไม่อัปโหลดจริงจนกว่าจะกดส่งรายงาน)
function renderReportPhotoPreview() {
  reportPhotoPreview.innerHTML = "";
  for (const photo of reportExistingPhotos) {
    const wrap = document.createElement("div");
    wrap.className = "relative";
    wrap.innerHTML = `<a href="${safeHttpUrl(photo.url)}" target="_blank" rel="noopener"><img src="${safeHttpUrl(photo.url)}" class="w-16 h-16 object-cover rounded border border-slate-200" /></a>`;
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className =
      "absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs leading-none flex items-center justify-center";
    removeBtn.innerHTML = icon("close");
    removeBtn.title = "ลบรูปนี้";
    removeBtn.addEventListener("click", () => {
      reportExistingPhotos = reportExistingPhotos.filter((p) => p !== photo);
      renderReportPhotoPreview();
    });
    wrap.appendChild(removeBtn);
    reportPhotoPreview.appendChild(wrap);
  }
  for (const file of reportPhotoInput.files) {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.className = "w-16 h-16 object-cover rounded border border-dashed border-slate-300";
    img.title = `ใหม่: ${file.name}`;
    reportPhotoPreview.appendChild(img);
  }
}

reportPhotoInput.addEventListener("change", renderReportPhotoPreview);

// อัปโหลดรูปภาพแนบรายงานขึ้น Storage แล้วคืน {url, name, path} — path แยกตามทีม/วันที่/เวลาที่อัปโหลด
// เพื่อกันชื่อไฟล์ชนกัน (ใช้ path เดียวกับที่ storage.rules ล็อกไว้เฉพาะทีม THAWEE SC เท่านั้น)
async function uploadReportPhoto(file, team, dateStr) {
  const safeName = file.name.replace(/[^\w.\-ก-๙]/g, "_");
  const filePath = `trainingReports/${team}/${dateStr}/${Date.now()}_${safeName}`;
  const fileRef = storageRef(storage, filePath);
  await uploadBytes(fileRef, file);
  const url = await getDownloadURL(fileRef);
  return { url, name: file.name, path: filePath };
}

// แสดงเนื้อหารายงานที่มีอยู่แล้วแบบดูอย่างเดียว (การ์ดสรุป + ปุ่ม "แก้ไขรายงาน") แทนการเปิดฟอร์มที่กดส่งซ้ำ
// ได้ทันที เพื่อกันการส่งซ้ำ/แก้โดยไม่ตั้งใจ — headline ให้ระบุเองได้ (ใช้ข้อความต่างกันตอนโหลดข้อมูลเดิม
// เทียบกับตอนเพิ่งส่งรายงานสำเร็จ) ส่วนรายละเอียดใช้ textContent ล้วนเพื่อกัน XSS จากข้อความหมายเหตุที่โค้ชพิมพ์เอง
function renderReportSummary(dateStr, data, headline) {
  reportSummaryText.textContent =
    headline || `พบรายงานที่เคยส่งไว้สำหรับวันที่ ${dateStr} — ดูอย่างเดียว กดแก้ไขรายงานหากต้องการเปลี่ยนข้อมูล`;

  reportSummaryDetails.innerHTML = "";
  const attendedLabel = typeof data.attended === "boolean" ? ATTEND_LABELS[data.attended] : "-";
  const lines = [`สถานะการฝึกซ้อม: ${attendedLabel}`];
  if (data.attended === true) {
    const periodLabel =
      data.periodType === "other" ? data.periodOtherText || "อื่นๆ" : PERIOD_LABELS[data.periodType] || "-";
    const timeRange =
      data.periodStartTime && data.periodEndTime ? ` (${data.periodStartTime} - ${data.periodEndTime} น.)` : "";
    lines.push(`ช่วงเวลาฝึกซ้อม: ${periodLabel}${timeRange}`);
  }
  if (data.notes) lines.push(`หมายเหตุ: ${data.notes}`);
  for (const line of lines) {
    const p = document.createElement("p");
    p.textContent = line;
    reportSummaryDetails.appendChild(p);
  }
  reportSummaryPhotos.innerHTML = (data.photos || [])
    .map(
      (photo) =>
        `<a href="${safeHttpUrl(photo.url)}" target="_blank" rel="noopener"><img src="${safeHttpUrl(photo.url)}" class="w-16 h-16 object-cover rounded border border-slate-200" /></a>`
    )
    .join("");
}

async function loadReportForDate(dateStr) {
  const q = query(
    collection(db, "trainingReports"),
    where("team", "==", myTeam),
    where("date", "==", dateStr)
  );
  const snap = await getDocs(q);
  const allReports = [];
  snap.forEach((d) => allReports.push({ id: d.id, ...d.data() }));
  // กรองเอาเฉพาะรายงานของโค้ชคนนี้เอง ไม่เอารายงานของโค้ชคนอื่นในทีมเดียวกันมาปนกัน (ดู filterByMyCoachName)
  const myReports = filterByMyCoachName(allReports);
  const existing = myReports.length > 0 ? myReports[0] : null;

  currentReportId = existing ? existing.id : null;
  reportPeriodType = existing ? existing.periodType || null : null;
  reportPeriodStartTime = existing ? existing.periodStartTime || "" : "";
  reportPeriodEndTime = existing ? existing.periodEndTime || "" : "";
  reportPeriodOtherText = existing ? existing.periodOtherText || "" : "";
  reportAttended = existing && typeof existing.attended === "boolean" ? existing.attended : null;
  reportNotesInput.value = existing ? existing.notes || "" : "";
  reportOriginalPhotos = existing?.photos ? existing.photos.slice() : [];
  reportExistingPhotos = reportOriginalPhotos.slice();
  reportPhotoInput.value = "";
  updateReportPhotoWrapVisibility();
  renderReportPhotoPreview();

  renderPeriodSegmented();
  renderPeriodDetail();
  renderAttendSegmented();

  reportStatus.textContent = "";

  // มีรายงานที่โค้ชเคยกรอกจริงแล้ว (ไม่ใช่แค่ค่าที่ระบบซิงก์มาจากปุ่ม "วันนี้ไม่มีฝึกซ้อม") — ล็อกไว้เป็นดูอย่าง
  // เดียวก่อน กันส่งซ้ำ/แก้โดยไม่ตั้งใจ ต้องกดปุ่ม "แก้ไขรายงาน" เพื่อปลดล็อกฟอร์มเอง (ค่าที่กรอกไว้ในฟอร์มก็จะ
  // ถูกต้องอยู่แล้วเพราะ render* ด้านบนอ่านจาก state ที่ตั้งไว้แล้ว)
  if (existing && !existing.autoFromNoTraining) {
    reportForm.classList.add("hidden");
    renderReportSummary(dateStr, existing);
    reportSummary.classList.remove("hidden");
    reportLoadStatus.textContent = `พบรายงานที่เคยส่งไว้สำหรับวันที่ ${dateStr}`;
    reportLoadStatus.className = "text-sm text-slate-500 w-full";
    return;
  }

  reportSummary.classList.add("hidden");
  reportForm.classList.remove("hidden");
  if (existing && existing.autoFromNoTraining) {
    reportLoadStatus.textContent = `วันที่ ${dateStr} ถูกทำเครื่องหมายว่า "ไม่มีฝึกซ้อม" ไว้ในหน้าเช็คชื่อ — ระบบซิงก์สถานะมาให้อัตโนมัติ แก้ไขเพิ่มเติมได้ตามจริง`;
    reportLoadStatus.className = "text-sm text-amber-600 w-full";
  } else {
    reportLoadStatus.textContent = `ยังไม่มีรายงานสำหรับวันที่ ${dateStr} — กรอกข้อมูลด้านล่างเพื่อส่งรายงานใหม่`;
    reportLoadStatus.className = "text-sm text-slate-500 w-full";
  }
}

reportEditBtn.addEventListener("click", () => {
  reportSummary.classList.add("hidden");
  reportForm.classList.remove("hidden");
  reportStatus.textContent = "";
});

reportLoadBtn.addEventListener("click", async () => {
  const dateStr = reportDateInput.value;
  if (!dateStr) {
    reportLoadStatus.textContent = "กรุณาเลือกวันที่ก่อน";
    reportLoadStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  if (!myTeam) {
    reportLoadStatus.textContent = "ยังไม่ทราบทีมที่รับผิดชอบ";
    reportLoadStatus.className = "text-sm text-red-600 w-full";
    return;
  }
  try {
    reportLoadStatus.textContent = "กำลังโหลด...";
    reportLoadStatus.className = "text-sm text-slate-500 w-full";
    await loadReportForDate(dateStr);
  } catch (err) {
    console.error(err);
    reportLoadStatus.textContent = "โหลดไม่สำเร็จ: " + err.message;
    reportLoadStatus.className = "text-sm text-red-600 w-full";
  }
});

// ขอพิกัด GPS ปัจจุบัน ณ ขณะกดส่งรายงาน (ไม่ใช้ตำแหน่งเก่าที่ cache ไว้)
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("อุปกรณ์นี้ไม่รองรับการระบุพิกัด GPS"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos),
      (err) => reject(new Error(`ไม่สามารถระบุพิกัด GPS ได้ (${err.message}) กรุณาอนุญาตการเข้าถึงตำแหน่งของเบราว์เซอร์`)),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

reportForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const dateStr = reportDateInput.value;
  if (!myTeam) {
    reportStatus.textContent = "ยังไม่ทราบทีมที่รับผิดชอบ";
    reportStatus.className = "text-sm text-red-600";
    return;
  }
  if (!dateStr) {
    reportStatus.textContent = "กรุณาเลือกวันที่ก่อน";
    reportStatus.className = "text-sm text-red-600";
    return;
  }

  if (reportAttended === null) {
    reportStatus.textContent = "กรุณาเลือกสถานะการฝึกซ้อม";
    reportStatus.className = "text-sm text-red-600";
    return;
  }

  if (reportAttended === false && !reportNotesInput.value.trim()) {
    reportStatus.textContent = "กรุณาระบุเหตุผลที่ไม่มีการซ้อมในช่องหมายเหตุ";
    reportStatus.className = "text-sm text-red-600";
    return;
  }

  // ต้องระบุช่วงเวลาฝึกซ้อมเฉพาะตอน "มีการซ้อม" เท่านั้น
  if (reportAttended === true) {
    if (!reportPeriodType) {
      reportStatus.textContent = "กรุณาเลือกช่วงเวลาฝึกซ้อม";
      reportStatus.className = "text-sm text-red-600";
      return;
    }
    if (reportPeriodType === "other" && !reportPeriodOtherText.trim()) {
      reportStatus.textContent = "กรุณาระบุประเภทช่วงเวลาฝึกซ้อม";
      reportStatus.className = "text-sm text-red-600";
      return;
    }
    if (!reportPeriodStartTime || !reportPeriodEndTime) {
      reportStatus.textContent = "กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดการฝึกซ้อม";
      reportStatus.className = "text-sm text-red-600";
      return;
    }
    if (reportPeriodStartTime >= reportPeriodEndTime) {
      reportStatus.textContent = "เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม";
      reportStatus.className = "text-sm text-red-600";
      return;
    }
  }

  const newPhotoFiles = myTeam === REPORT_PHOTO_TEAM ? Array.from(reportPhotoInput.files) : [];
  for (const file of newPhotoFiles) {
    if (file.size > MAX_ATTACHMENT_FILE_SIZE) {
      reportStatus.textContent = `รูป "${file.name}" ใหญ่เกินไป (จำกัดไม่เกิน 10MB)`;
      reportStatus.className = "text-sm text-red-600";
      return;
    }
    if (!file.type.startsWith("image/")) {
      reportStatus.textContent = `"${file.name}" ไม่ใช่ไฟล์รูปภาพ`;
      reportStatus.className = "text-sm text-red-600";
      return;
    }
  }

  reportSubmitBtn.disabled = true;
  reportStatus.textContent = "กำลังส่งรายงาน...";
  reportStatus.className = "text-sm text-slate-500";

  try {
    let location = null;
    try {
      const pos = await getCurrentPosition();
      location = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy
      };
    } catch (gpsErr) {
      console.warn(gpsErr);
      // ไม่บล็อกการส่งรายงานหากขอพิกัดไม่สำเร็จ (เช่น ผู้ใช้ปฏิเสธสิทธิ์)
    }

    const payload = {
      team: myTeam,
      date: dateStr,
      coachId: auth.currentUser.uid,
      coachName: myCoachName || auth.currentUser.email,
      periodType: reportAttended === true ? reportPeriodType : null,
      periodStartTime: reportAttended === true ? reportPeriodStartTime : null,
      periodEndTime: reportAttended === true ? reportPeriodEndTime : null,
      periodOtherText: reportAttended === true && reportPeriodType === "other" ? reportPeriodOtherText.trim() : null,
      attended: reportAttended,
      notes: reportNotesInput.value.trim() || null,
      autoFromNoTraining: false,
      location,
      updatedAt: serverTimestamp()
    };

    const removedPhotos = reportOriginalPhotos.filter(
      (op) => !reportExistingPhotos.some((ep) => ep.path === op.path)
    );
    if (myTeam === REPORT_PHOTO_TEAM) {
      if (newPhotoFiles.length > 0) {
        reportStatus.textContent = "กำลังอัปโหลดรูปภาพ...";
      }
      const uploaded = await Promise.all(newPhotoFiles.map((f) => uploadReportPhoto(f, myTeam, dateStr)));
      payload.photos = [...reportExistingPhotos, ...uploaded];
      reportStatus.textContent = "กำลังส่งรายงาน...";
    }

    if (currentReportId) {
      await updateDoc(doc(db, "trainingReports", currentReportId), payload);
    } else {
      const newDoc = await addDoc(collection(db, "trainingReports"), { ...payload, createdAt: serverTimestamp() });
      currentReportId = newDoc.id;
    }
    await syncSessionForReportAttendance(dateStr, reportAttended);
    for (const photo of removedPhotos) {
      await deleteStorageFileBestEffort(photo.path);
    }
    // sync state ของรูปภาพให้ตรงกับที่เพิ่งบันทึกไปจริง กัน re-upload ไฟล์เดิมซ้ำถ้ากด "แก้ไขรายงาน" ต่อทันที
    // โดยไม่ได้กด "โหลดวันนี้" ใหม่ (ปุ่มแก้ไขแค่สลับการแสดงผล ไม่ได้เรียก loadReportForDate ซ้ำ)
    reportOriginalPhotos = payload.photos ? payload.photos.slice() : [];
    reportExistingPhotos = reportOriginalPhotos.slice();
    reportPhotoInput.value = "";
    renderReportPhotoPreview();

    reportStatus.textContent = "";
    // ล็อกกลับเป็นดูอย่างเดียวทันทีหลังส่งสำเร็จ กันกดส่งซ้ำโดยไม่ตั้งใจ — ต้องกด "แก้ไขรายงาน" เพื่อแก้ไขต่อ
    reportForm.classList.add("hidden");
    renderReportSummary(dateStr, payload, `ส่งรายงานสำหรับวันที่ ${dateStr} เรียบร้อย ✓ — ดูอย่างเดียว กดแก้ไขรายงานหากต้องการเปลี่ยนข้อมูล`);
    reportSummary.classList.remove("hidden");
    reportLoadStatus.innerHTML = `ส่งรายงานสำหรับวันที่ ${escapeHtml(dateStr)} เรียบร้อย ${icon("check")} (ซิงก์กับหน้าเช็คชื่อรายวันอัตโนมัติ)`;
    reportLoadStatus.className = "text-sm text-emerald-600 w-full";
  } catch (err) {
    console.error(err);
    reportStatus.textContent = "ส่งรายงานไม่สำเร็จ: " + err.message;
    reportStatus.className = "text-sm text-red-600";
  } finally {
    reportSubmitBtn.disabled = false;
  }
});

// ชื่อเรียกนักกีฬา (ใช้ร่วมกันหลายหน้า เช่น รายงานบาดเจ็บ)
function playerLabel(p) {
  return p.nickname ?? p.fullName ?? "-";
}
// ---------- รายงานอาการบาดเจ็บ ----------
let editingInjuryId = null;
let injurySelectedPlayerId = null;

// ---------- รายงานบาดเจ็บแบบละเอียด: ตำแหน่ง/ข้าง/ประเภท/กลไก/เกิดที่ไหน/บาดเจ็บซ้ำ/วันกลับมาซ้อมจริง/ความคืบหน้า (ตรรกะล้วนอยู่ที่ injury-form.js) ----------
// ทุกช่องใหม่เว้นว่างได้ — โค้ชที่รีบกรอกแค่อาการ+ความรุนแรงเหมือนเดิม และรายงานเก่าที่ไม่มีช่องเหล่านี้ยังเปิดแก้ไขได้ตามปกติ
let injuryReportsCache = []; // รายงานของทีม (โหลดตอนเปิดหน้ารายการ) ใช้ตรวจบาดเจ็บซ้ำและแสดงความคืบหน้า
let injuryRegion = null;
let injurySide = null;
let injuryMechanism = null;
let injuryContext = null;
let injuryRecurrenceTouched = false; // โค้ชติ๊ก/เอาติ๊ก "บาดเจ็บซ้ำ" เองแล้ว — ระบบไม่เปลี่ยนให้อีก
const injuryDateInput = document.getElementById("injury-date");
const injuryStatusSelect = document.getElementById("injury-status");
const injuryTypeSelect = document.getElementById("injury-type");
const injuryRegionChipsEl = document.getElementById("injury-region-chips");
const injurySideWrap = document.getElementById("injury-side-segmented");
const injuryMechanismWrap = document.getElementById("injury-mechanism-segmented");
const injuryContextWrap = document.getElementById("injury-context-segmented");
const injuryRecurrenceHint = document.getElementById("injury-recurrence-hint");
const injuryRecurrenceCheckbox = document.getElementById("injury-recurrence");
const injuryActualReturnWrap = document.getElementById("injury-actual-return-wrap");
const injuryActualReturnInput = document.getElementById("injury-actual-return");
const injuryDaysOutEl = document.getElementById("injury-days-out");
const injuryProgressSection = document.getElementById("injury-progress-section");
const injuryProgressList = document.getElementById("injury-progress-list");
const injuryProgressInput = document.getElementById("injury-progress-input");
const injuryProgressAddBtn = document.getElementById("injury-progress-add-btn");
const injuryProgressStatus = document.getElementById("injury-progress-status");

// กดตัวเลือกเดิมซ้ำ = ล้างค่า (ช่องเหล่านี้เว้นว่างได้)
function injuryChoiceGroup(wrap, options, active, onChange) {
  wrap.innerHTML = "";
  wrap.appendChild(createSegmentedGroup(options, active, (v) => onChange(active === v ? null : v)));
}

function renderInjuryChoiceControls() {
  injuryRegionChipsEl.innerHTML = "";
  injuryRegionChipsEl.appendChild(
    createChipToggleGroup(BODY_REGIONS, new Set(injuryRegion ? [injuryRegion] : []), (r) => {
      injuryRegion = injuryRegion === r ? null : r;
      renderInjuryChoiceControls();
      refreshInjuryRecurrence();
    })
  );
  injuryChoiceGroup(injurySideWrap, SIDES, injurySide, (v) => {
    injurySide = v;
    renderInjuryChoiceControls();
    refreshInjuryRecurrence();
  });
  injuryChoiceGroup(injuryMechanismWrap, MECHANISMS, injuryMechanism, (v) => {
    injuryMechanism = v;
    renderInjuryChoiceControls();
  });
  injuryChoiceGroup(injuryContextWrap, CONTEXTS, injuryContext, (v) => {
    injuryContext = v;
    renderInjuryChoiceControls();
  });
}

// เจอรายงานเก่าของนักกีฬาคนเดียวกัน ตำแหน่งและข้างเดียวกัน → ขึ้นข้อความและติ๊ก "บาดเจ็บซ้ำ" ให้ (ถ้าโค้ชยังไม่แตะเอง)
function refreshInjuryRecurrence() {
  const found = detectRecurrence(injuryReportsCache, {
    playerId: injurySelectedPlayerId,
    bodyRegion: injuryRegion,
    side: injurySide,
    date: injuryDateInput.value,
    excludeId: editingInjuryId
  });
  if (found) {
    const where = `${injuryRegion}${injurySide && injurySide !== "ไม่เกี่ยวข้อง" ? ` (${injurySide})` : ""}`;
    injuryRecurrenceHint.textContent = `เคยมีรายงานบาดเจ็บ ${where} ของนักกีฬาคนนี้เมื่อ ${found.date}${found.status === "หายแล้ว" ? " (หายแล้ว)" : ""} · ระบบทำเครื่องหมาย "บาดเจ็บซ้ำ" ให้ แก้ได้ถ้าไม่ใช่`;
    injuryRecurrenceHint.classList.remove("hidden");
  } else {
    injuryRecurrenceHint.classList.add("hidden");
  }
  if (!injuryRecurrenceTouched) injuryRecurrenceCheckbox.checked = !!found;
}
injuryRecurrenceCheckbox.addEventListener("change", () => {
  injuryRecurrenceTouched = true;
});

function updateInjuryDaysOut() {
  if (injuryStatusSelect.value === "หายแล้ว") {
    const n = diffDays(injuryDateInput.value, injuryActualReturnInput.value);
    injuryDaysOutEl.textContent = n === null ? "ใส่วันที่กลับมาซ้อมจริง ระบบจะนับจำนวนวันที่หยุดให้" : `หยุดไป ${n} วัน (นับจากวันบาดเจ็บถึงวันกลับมาซ้อมจริง ระบบคำนวณให้เอง)`;
  } else {
    injuryDaysOutEl.textContent = "ยังไม่หาย · พอกลับมาซ้อมแล้วเลือก \"หายแล้ว\" ระบบจะถามวันที่กลับมาซ้อมจริงและนับจำนวนวันที่หยุดให้";
  }
}

// prefill = เปลี่ยนสถานะเป็น "หายแล้ว" ด้วยมือ → ใส่วันนี้เป็นวันกลับมาซ้อมจริงให้ก่อน (ตอนเปิดแก้ไขรายงานเก่าไม่เติมให้ กันบันทึกวันผิดโดยไม่รู้ตัว)
function updateInjuryStatusFields(prefill = false) {
  const healed = injuryStatusSelect.value === "หายแล้ว";
  injuryActualReturnWrap.classList.toggle("hidden", !healed);
  if (healed && prefill && !injuryActualReturnInput.value) injuryActualReturnInput.value = todayBangkok();
  updateInjuryDaysOut();
}
injuryStatusSelect.addEventListener("change", () => updateInjuryStatusFields(true));
injuryActualReturnInput.addEventListener("change", updateInjuryDaysOut);
injuryDateInput.addEventListener("change", () => {
  refreshInjuryRecurrence();
  updateInjuryDaysOut();
});

function resetInjuryFormExtras() {
  injuryRegion = null;
  injurySide = null;
  injuryMechanism = null;
  injuryContext = null;
  injuryRecurrenceTouched = false;
  injuryTypeSelect.value = "";
  injuryRecurrenceCheckbox.checked = false;
  injuryRecurrenceHint.classList.add("hidden");
  injuryActualReturnInput.value = "";
  renderInjuryChoiceControls();
  updateInjuryStatusFields();
  renderInjuryProgress();
}

function loadInjuryFormExtras(inj) {
  injuryRegion = inj.bodyRegion ?? null;
  injurySide = inj.side ?? null;
  injuryMechanism = inj.mechanism ?? null;
  injuryContext = contextFor(inj);
  injuryTypeSelect.value = inj.injuryType ?? "";
  injuryRecurrenceCheckbox.checked = !!inj.isRecurrence;
  injuryRecurrenceTouched = true;
  injuryActualReturnInput.value = inj.actualReturnDate ?? "";
  renderInjuryChoiceControls();
  refreshInjuryRecurrence();
  updateInjuryStatusFields();
  renderInjuryProgress();
}

// ความคืบหน้าการรักษา (แสดงเฉพาะตอนเปิดแก้ไขรายงานที่บันทึกแล้ว)
function renderInjuryProgress() {
  const record = editingInjuryId ? injuryReportsCache.find((r) => r.id === editingInjuryId) : null;
  injuryProgressSection.classList.toggle("hidden", !record);
  injuryProgressStatus.textContent = "";
  if (!record) return;
  const notes = record.progressNotes || [];
  injuryProgressList.innerHTML =
    notes.length === 0
      ? '<p class="text-sm text-slate-400">ยังไม่มีบันทึกความคืบหน้า</p>'
      : notes
          .map(
            (n) =>
              `<p class="text-sm text-slate-700"><span class="font-semibold">${escapeHtml(n.date ?? "")}</span> · ${escapeHtml(n.note ?? "")} <span class="text-slate-400">— ${escapeHtml(n.by ?? "")}</span></p>`
          )
          .join("");
}

injuryProgressInput.addEventListener("input", () => {
  injuryProgressStatus.textContent = "";
});
injuryProgressAddBtn.addEventListener("click", async () => {
  const record = editingInjuryId ? injuryReportsCache.find((r) => r.id === editingInjuryId) : null;
  if (!record) return;
  const note = injuryProgressInput.value.trim();
  if (!note) {
    injuryProgressStatus.textContent = "พิมพ์ความคืบหน้าสั้นๆ ก่อนเพิ่ม";
    return;
  }
  injuryProgressAddBtn.disabled = true;
  try {
    const progressNotes = [
      ...(record.progressNotes || []),
      { date: todayBangkok(), note, by: myCoachName || auth.currentUser.email }
    ];
    await updateDoc(doc(db, "injuryReports", record.id), { progressNotes, updatedAt: serverTimestamp() });
    record.progressNotes = progressNotes;
    injuryProgressInput.value = "";
    renderInjuryProgress();
    await renderInjuryReportList();
  } catch (err) {
    console.error(err);
    injuryProgressStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
  } finally {
    injuryProgressAddBtn.disabled = false;
  }
});
renderInjuryChoiceControls();
updateInjuryStatusFields();
// เฉพาะนักกีฬารุ่นอายุเดียวกับที่เลือกไว้ (ใช้ playerLabel() ที่นิยามไว้แล้วในส่วนรายงานผลการแข่งขัน)
function eligibleInjuryPlayers() {
  const ageGroup = injuryAgeGroupSelect.value;
  if (!ageGroup) return [];
  return players.filter((p) => p.ageGroup === ageGroup);
}

function selectInjuryPlayer(p) {
  injurySelectedPlayerId = p.id;
  injuryPlayerSearchInput.value = playerLabel(p);
  injuryPlayerDropdown.classList.add("hidden");
  refreshInjuryRecurrence();
}

function renderInjuryPlayerDropdown(searchText) {
  const ageGroup = injuryAgeGroupSelect.value;
  if (!ageGroup) {
    injuryPlayerDropdown.innerHTML = '<p class="text-sm text-slate-400 px-3 py-2">กรุณาเลือกรุ่นอายุก่อน</p>';
    injuryPlayerDropdown.classList.remove("hidden");
    return;
  }
  const keyword = searchText.trim().toLowerCase();
  const candidates = eligibleInjuryPlayers().filter(
    (p) => !keyword || playerLabel(p).toLowerCase().includes(keyword) || (p.fullName ?? "").toLowerCase().includes(keyword)
  );
  if (candidates.length === 0) {
    injuryPlayerDropdown.innerHTML =
      `<p class="text-sm text-slate-400 px-3 py-2">${eligibleInjuryPlayers().length === 0 ? "ไม่มีนักกีฬารุ่นอายุนี้ในทีม" : "ไม่พบนักกีฬาที่ค้นหา"}</p>`;
    injuryPlayerDropdown.classList.remove("hidden");
    return;
  }
  injuryPlayerDropdown.innerHTML = "";
  for (const p of candidates) {
    const item = document.createElement("button");
    item.type = "button";
    item.textContent = `${playerLabel(p)}${p.fullName ? ` (${p.fullName})` : ""}`;
    item.className = "block w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-100";
    // ใช้ mousedown แทน click เพื่อให้ทำงานก่อน blur ของช่องค้นหา ไม่งั้น dropdown จะถูกซ่อนก่อนคลิกติด
    item.addEventListener("mousedown", (e) => {
      e.preventDefault();
      selectInjuryPlayer(p);
    });
    injuryPlayerDropdown.appendChild(item);
  }
  injuryPlayerDropdown.classList.remove("hidden");
}

injuryPlayerSearchInput.addEventListener("input", () => {
  injurySelectedPlayerId = null; // พิมพ์ใหม่ = ยกเลิกตัวที่เคยเลือกไว้ ต้องเลือกใหม่จาก dropdown
  refreshInjuryRecurrence();
  renderInjuryPlayerDropdown(injuryPlayerSearchInput.value);
});
injuryPlayerSearchInput.addEventListener("focus", () => {
  renderInjuryPlayerDropdown(injuryPlayerSearchInput.value);
});
injuryPlayerSearchInput.addEventListener("blur", () => {
  injuryPlayerDropdown.classList.add("hidden");
});
injuryAgeGroupSelect.addEventListener("change", () => {
  // เปลี่ยนรุ่นอายุแล้ว นักกีฬาที่เคยเลือกไว้อาจไม่ใช่รุ่นเดียวกันอีกต่อไป จึงล้างค่าเดิม
  injurySelectedPlayerId = null;
  injuryPlayerSearchInput.value = "";
  injuryPlayerDropdown.classList.add("hidden");
  refreshInjuryRecurrence();
});

// โหลดรายงานบาดเจ็บของทีมเข้า cache (ใช้ตรวจบาดเจ็บซ้ำและบันทึกความคืบหน้า) — หน้า Recording ไม่แสดงรายชื่อแล้ว ดู/แก้ไข/ลบรายการที่ Results
async function renderInjuryReportList() {
  const snap = await getDocs(query(collection(db, "injuryReports"), where("team", "==", myTeam)));
  const reports = [];
  snap.forEach((d) => reports.push({ id: d.id, ...d.data() }));
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  injuryReportsCache = reports;
}
function startEditInjury(inj) {
  editingInjuryId = inj.id;
  injuryAgeGroupSelect.value = inj.ageGroup ?? "";
  injurySelectedPlayerId = inj.playerId ?? null;
  injuryPlayerSearchInput.value = inj.playerName ?? "";
  document.getElementById("injury-date").value = inj.date ?? "";
  document.getElementById("injury-description").value = inj.description ?? "";
  document.getElementById("injury-severity").value = inj.severity ?? "เล็กน้อย";
  document.getElementById("injury-status").value = formStatusFor(inj.status);
  document.getElementById("injury-expected-return").value = inj.expectedReturn ?? "";
  loadInjuryFormExtras(inj);
  document.getElementById("injury-notes").value = inj.notes ?? "";
  injuryReportSubmitBtn.textContent = "บันทึกการแก้ไข";
  cancelEditInjuryBtn.classList.remove("hidden");
  injuryReportStatus.textContent = `กำลังแก้ไขรายการบาดเจ็บของ "${inj.playerName}"`;
  injuryReportStatus.className = "text-sm text-slate-500";
  injuryReportForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Results → "แก้ไข": เปิด Recording ในโหมดแก้ไขรายการนั้น
initResults({
  team: () => myTeam,
  ageGroups: () => myAgeGroups,
  ageLocked: () => teamSpace(),
  renderAge: (counts) => renderAgeBrowse(injuryResultsAge, counts, "ราย"),
  edit: (report) => {
    openInjuryReportSection();
    startEditInjury(report);
  },
  remove: async (report) => {
    await deleteInjuryReport(report);
    await showResults();
  }
});

initPerfPanel(); // ?perf=1 = แสดงเวลาเปิดเมนูแต่ละหน้า (ปิดด้วย ?perf=0)
initTeamEvents(document.getElementById("team-events-body"), {
  // โค้ช (หรือแอดมินที่สวมบทบาทโค้ชคนใดคนหนึ่ง) กรอกของตัวเองเฉพาะรุ่นที่ดูแล · หน้าทีมและโหมดจัดการทีมแบบกว้าง (ไม่ระบุโค้ช) ดูผลของทุกคน
  mode: () => (teamSpace() || !meetingCoachId() || myAgeGroups.length === 0 ? "view" : "fill"),
  team: () => myTeam,
  coachId: () => meetingCoachId(),
  ageGroups: () => myAgeGroups,
  coachName: () => myCoachName,
  coach: () => ({ name: currentCoachRecord?.fullName || currentCoachRecord?.name || "", phone: currentCoachRecord?.phone || "" }),
  uid: () => auth.currentUser.uid
});

function stopEditInjury() {
  editingInjuryId = null;
  injuryReportForm.reset();
  resetInjuryFormExtras();
  injurySelectedPlayerId = null;
  injuryPlayerDropdown.classList.add("hidden");
  injuryReportSubmitBtn.textContent = "บันทึกอาการบาดเจ็บ";
  cancelEditInjuryBtn.classList.add("hidden");
}

cancelEditInjuryBtn.addEventListener("click", () => {
  stopEditInjury();
  injuryReportStatus.textContent = "";
});

async function deleteInjuryReport(inj) {
  const ok = confirm(`ยืนยันลบรายการบาดเจ็บของ "${inj.playerName}"? การลบนี้ไม่สามารถย้อนกลับได้`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "injuryReports", inj.id));
    if (editingInjuryId === inj.id) stopEditInjury();
    injuryReportStatus.textContent = "ลบรายการแล้ว";
    injuryReportStatus.className = "text-sm text-slate-500";
    await renderInjuryReportList();
  } catch (err) {
    console.error(err);
    injuryReportStatus.textContent = "ลบไม่สำเร็จ: " + err.message;
    injuryReportStatus.className = "text-sm text-red-600";
  }
}

injuryReportForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!myTeam) {
    injuryReportStatus.textContent = "ยังไม่ทราบทีมที่รับผิดชอบ";
    injuryReportStatus.className = "text-sm text-red-600";
    return;
  }
  if (!injuryAgeGroupSelect.value) {
    injuryReportStatus.textContent = "กรุณาเลือกรุ่นอายุ";
    injuryReportStatus.className = "text-sm text-red-600";
    return;
  }
  if (!injurySelectedPlayerId) {
    injuryReportStatus.textContent = "กรุณาเลือกนักกีฬาจากรายการค้นหา";
    injuryReportStatus.className = "text-sm text-red-600";
    return;
  }
  const ageGroup = injuryAgeGroupSelect.value;
  const player = players.find((p) => p.id === injurySelectedPlayerId);
  const playerName = player ? playerLabel(player) : injuryPlayerSearchInput.value.trim();
  const date = document.getElementById("injury-date").value;
  const description = document.getElementById("injury-description").value.trim();
  const severity = document.getElementById("injury-severity").value;
  const formStatus = document.getElementById("injury-status").value;
  const status = storedStatusFor(formStatus, injuryContext);
  const actualReturn = document.getElementById("injury-actual-return").value;
  const expectedReturn = document.getElementById("injury-expected-return").value;
  const notes = document.getElementById("injury-notes").value.trim();

  const payload = {
    team: myTeam,
    playerId: injurySelectedPlayerId,
    playerName,
    ageGroup,
    date,
    description,
    severity,
    status,
    expectedReturn: expectedReturn || null,
    bodyRegion: injuryRegion,
    side: injurySide,
    injuryType: injuryTypeSelect.value || null,
    mechanism: injuryMechanism,
    context: injuryContext,
    isRecurrence: injuryRecurrenceCheckbox.checked,
    actualReturnDate: formStatus === "หายแล้ว" && actualReturn ? actualReturn : null,
    notes: notes || null,
    coachId: auth.currentUser.uid,
    coachName: myCoachName || auth.currentUser.email,
    updatedAt: serverTimestamp()
  };

  try {
    injuryReportStatus.textContent = "กำลังบันทึก...";
    injuryReportStatus.className = "text-sm text-slate-500";

    if (editingInjuryId) {
      await updateDoc(doc(db, "injuryReports", editingInjuryId), payload);
      injuryReportStatus.innerHTML = `บันทึกการแก้ไขสำเร็จ ${icon("check")}`;
      injuryReportStatus.className = "text-sm text-emerald-600";
      stopEditInjury();
    } else {
      await addDoc(collection(db, "injuryReports"), { ...payload, progressNotes: [], createdAt: serverTimestamp() });
      injuryReportForm.reset();
      resetInjuryFormExtras();
      injurySelectedPlayerId = null;
      injuryPlayerDropdown.classList.add("hidden");
      injuryReportStatus.innerHTML = `บันทึกอาการบาดเจ็บสำเร็จ ${icon("check")}`;
      injuryReportStatus.className = "text-sm text-emerald-600";
    }
    await renderInjuryReportList();
  } catch (err) {
    console.error(err);
    injuryReportStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    injuryReportStatus.className = "text-sm text-red-600";
  }
});

// ---------- แผนการฝึกซ้อมรายวัน ----------
// อ้างอิงรูปแบบจากตาราง "Training plan แผนรายวัน" ใน Airtable (Thawee SC Football 2026/2027)
const TRAINING_PLAN_AGE_GROUPS = ["U6", "U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];
const TRAINING_PLAN_PLAYER_GROUP_OPTIONS = ["A", "B", "ไม่ระบุ"];
const TRAINING_PLAN_TYPE_OPTIONS = ["Player", "Goalkeeper", "Circuit training"];
// Phase, จุดเน้นฟิสิคอล, หัวข้อหลักการฝึก (Main part) และหัวข้อผู้รักษาประตูอยู่ที่ training-plan-topics.js (คลังแผนกลางใช้ชุดเดียวกัน)

const MAX_ATTACHMENT_FILE_SIZE = 10 * 1024 * 1024; // ต้องตรงกับ storage.rules

// อัปโหลดไฟล์แนบแผนการฝึกซ้อมขึ้น Storage แล้วคืน {fileUrl, fileName, filePath} — path แยกตามทีม/วันที่/เวลา
// ที่อัปโหลด (timestamp) เพื่อกันชื่อไฟล์ชนกัน (สองแผนคนละวันแนบไฟล์ชื่อเดียวกันได้โดยไม่ทับกัน)
async function uploadTrainingPlanFile(file, team, dateStr) {
  const safeName = file.name.replace(/[^\w.\-ก-๙]/g, "_");
  const filePath = `trainingPlans/${team}/${dateStr}/${Date.now()}_${safeName}`;
  const fileRef = storageRef(storage, filePath);
  await uploadBytes(fileRef, file);
  const fileUrl = await getDownloadURL(fileRef);
  return { fileUrl, fileName: file.name, filePath };
}

let editingTrainingPlanId = null;
let trainingPlanAgeGroupsSelected = new Set();
let trainingPlanPlayerGroup = null;
let trainingPlanType = null;
let trainingPlanPhase = null;
let trainingPlanPhysicalSelected = new Set();
// ไฟล์แนบของแผนที่กำลังแก้ไขอยู่ (ถ้ามี) — เก็บไว้แยกจาก input[type=file] เพราะเลือกไฟล์ใหม่แล้วยังต้องรู้ว่า
// ของเดิมคืออะไร (โชว์ลิงก์เดิมไว้จนกว่าจะอัปโหลดไฟล์ใหม่ทับหรือกดลบ)
let trainingPlanExistingFileUrl = null;
let trainingPlanExistingFileName = null;
let trainingPlanExistingFilePath = null;
let trainingPlanRemoveExistingFile = false;
let trainingPlanExistingFileHash = null;

// ---------- เตือนไฟล์ซ้ำ (เทียบจากเนื้อหาไฟล์) ----------
// ดัชนี planFileHashes เป็นส่วนเสริม: อ่าน/เขียนไม่ได้ต้องไม่ทำให้ส่งแผนไม่ได้
const trainingPlanDuplicateBox = document.getElementById("training-plan-duplicate");
let answerDuplicate = null;
function closeDuplicateWarning(sendAnyway) {
  trainingPlanDuplicateBox.classList.add("hidden");
  const answer = answerDuplicate;
  answerDuplicate = null;
  answer?.(sendAnyway);
}
function askDuplicate(uses) {
  closeDuplicateWarning(false);
  document.getElementById("training-plan-duplicate-list").innerHTML = uses.slice(0, 5).map((u) => `<li>${escapeHtml(describeUse(u))}</li>`).join("");
  trainingPlanDuplicateBox.classList.remove("hidden");
  trainingPlanDuplicateBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return new Promise((resolve) => (answerDuplicate = resolve));
}
document.getElementById("training-plan-duplicate-cancel").addEventListener("click", () => closeDuplicateWarning(false));
document.getElementById("training-plan-duplicate-continue").addEventListener("click", () => closeDuplicateWarning(true));

async function findDuplicateUses(file, excludePlanId) {
  let hash = null;
  try {
    hash = await sha256Hex(await file.arrayBuffer());
    const snap = await getDocs(collection(db, "planFileHashes", hash, "uses"));
    return { hash, uses: otherUses(snap.docs.map((d) => ({ id: d.id, ...d.data() })), excludePlanId) };
  } catch (err) {
    console.warn("ตรวจไฟล์ซ้ำไม่สำเร็จ (ไม่บล็อกการส่ง):", err);
    return { hash, uses: [] };
  }
}

async function syncPlanFileUse(planId, { hash, oldHash, entry }) {
  try {
    if (oldHash && oldHash !== hash) await deleteDoc(doc(db, "planFileHashes", oldHash, "uses", planId));
    if (hash && entry) await setDoc(doc(db, "planFileHashes", hash, "uses", planId), entry, { merge: true });
  } catch (err) {
    console.warn("บันทึกดัชนีไฟล์ซ้ำไม่สำเร็จ (ไม่บล็อกการทำงานหลัก):", err);
  }
}

function renderTrainingPlanAgeGroupToggle() {
  trainingPlanAgeGroupToggleWrap.innerHTML = "";
  trainingPlanAgeGroupToggleWrap.appendChild(
    createChipToggleGroup(TRAINING_PLAN_AGE_GROUPS.filter((a) => libraryVisible() || Number(a.slice(1)) >= 9), trainingPlanAgeGroupsSelected, (ageGroup) => {
      if (trainingPlanAgeGroupsSelected.has(ageGroup)) {
        trainingPlanAgeGroupsSelected.delete(ageGroup);
      } else {
        trainingPlanAgeGroupsSelected.add(ageGroup);
      }
      renderTrainingPlanAgeGroupToggle();
      renderTrainingPlanMainPartOptions();
    })
  );
}

// อัปเดตตัวเลือกในช่อง Main part ตามรุ่นอายุ/ประเภทการฝึก — โค้ชผู้รักษาประตูเห็นเฉพาะหัวข้อ GK
// ถ้าค่าที่เลือกไว้ไม่อยู่ในชุดใหม่จะถูกล้าง (หัวข้อที่บันทึกไว้ของแผนที่กำลังแก้ยังอยู่ในชุดเสมอเมื่อรุ่นอายุช่วงเดิม)
let trainingPlanSavedTopic = null; // { mainPart, ageGroups } ของแผนที่กำลังแก้ไข
function renderTrainingPlanMainPartOptions() {
  const currentValue = trainingPlanMainPartSelect.value;
  const choices = mainPartChoices({
    ageGroups: trainingPlanAgeGroupsSelected,
    trainingType: trainingPlanType,
    gkCoach: myCoachPosition === "gk_coach",
    saved: trainingPlanSavedTopic
  });
  trainingPlanMainPartSelect.disabled = choices.disabled;
  trainingPlanMainPartSelect.innerHTML =
    `<option value="">${choices.placeholder}</option>` +
    choices.options.map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join("");
  if (choices.options.some((o) => o.value === currentValue)) trainingPlanMainPartSelect.value = currentValue;
  updateTrainingPlanSubmitState();
  updateTrainingPlanRound();
}

// กล่อง "รอบ/สัปดาห์/หัวข้อ/Day" เหนือช่อง Main part ตามวันที่ฝึกและรุ่นอายุที่เลือก + เติมหัวข้อ/Phase/Physical จากแผนกลาง (โค้ชเปลี่ยนได้)
// ไม่เติมตอนแก้แผนเดิม และไม่ใช้กับโค้ชผู้รักษาประตู (หัวข้อคนละชุด) — ค่าที่โค้ชเลือกเองไม่ถูกเขียนทับ
let trainingPlanAutoTopic = "";
let trainingPlanAutoPhase = null;
let trainingPlanAutoPhysical = "";
let trainingPlanDay = null; // Day 1-5 ของแผนกลางที่เลือก
let trainingPlanHint = null;
let trainingPlanRoundRequest = 0;
async function updateTrainingPlanRound() {
  const request = ++trainingPlanRoundRequest;
  const hint = myCoachPosition === "gk_coach" || !libraryVisible() ? null : await getPlanRoundHint({ date: trainingPlanDateInput.value, ageGroups: Array.from(trainingPlanAgeGroupsSelected) });
  if (request !== trainingPlanRoundRequest) return; // มีการเปลี่ยนใหม่กว่าแล้ว
  trainingPlanHint = hint;
  applyTrainingPlanRound();
}

const physicalKey = (values) => [...values].sort().join("|");

function applyTrainingPlanRound() {
  const hint = trainingPlanHint;
  trainingPlanRoundBox.innerHTML = planRoundHtml(hint, trainingPlanDay);
  trainingPlanRoundBox.classList.toggle("hidden", !hint);
  if (editingTrainingPlanId) return;

  const current = trainingPlanMainPartSelect.value;
  if (!current || current === trainingPlanAutoTopic) {
    const match = matchMainPart(hint?.topic, Array.from(trainingPlanMainPartSelect.options, (o) => o.value).filter(Boolean));
    if (match !== current) {
      trainingPlanMainPartSelect.value = match;
      updateTrainingPlanSubmitState();
    }
    trainingPlanAutoTopic = match;
  }

  const { phase, physical } = planPrefill(hint?.entry, trainingPlanDay);
  if (trainingPlanPhase === trainingPlanAutoPhase) {
    trainingPlanPhase = trainingPlanAutoPhase = phase;
    renderTrainingPlanPhaseSegmented();
  }
  if (physicalKey(trainingPlanPhysicalSelected) === trainingPlanAutoPhysical) {
    trainingPlanPhysicalSelected = new Set(physical);
    trainingPlanAutoPhysical = physicalKey(physical);
    renderTrainingPlanPhysicalToggle();
  }
}

trainingPlanDateInput.addEventListener("change", updateTrainingPlanRound);
trainingPlanRoundBox.addEventListener("click", (e) => {
  const day = e.target.closest("[data-library-day]");
  if (day) {
    const n = Number(day.dataset.libraryDay);
    trainingPlanDay = trainingPlanDay === n ? null : n;
    applyTrainingPlanRound();
    return;
  }
  const button = e.target.closest("[data-library-open]");
  if (button) openTrainingLibrary({ bracket: button.dataset.libraryOpen, week: Number(button.dataset.week) });
});

// Training Library: ส่วนอัปโหลด/ตั้งวันเริ่มรอบเฉพาะแอดมินหลัก (ไม่ใช่ตอนดูในมุมมองโค้ช/ผู้บริหาร)
function openTrainingLibrary(open = null) {
  if (!libraryVisible()) return openTrainingPlanLanding(); // ลิงก์ตรง/รีเฟรชของบัญชีที่ยังไม่เปิดให้ใช้
  hideAllScreens();
  trainingLibrarySection.classList.remove("hidden");
  for (const button of trainingLibrarySection.querySelectorAll("[data-library-back]")) button.classList.toggle("hidden", (button.dataset.libraryBack === "home") !== !myTeam);
  showTrainingLibrary(trainingLibrarySection.querySelector("#training-library-body"), {
    ages: myTeam ? myAgeGroups : [],
    isAdmin: currentIsAdmin && !isStaffSession() && (!myTeam || adminViewingAs === "admin-space"),
    canSubmit: !!myTeam && !viewOnlySpace(),
    open,
    onSubmit: openTrainingPlanSection
  });
}
for (const button of trainingLibrarySection.querySelectorAll("[data-library-back]")) {
  button.addEventListener("click", () => (button.dataset.libraryBack === "home" ? goToDashboard() : openTrainingPlanLanding()));
}

function renderTrainingPlanPhysicalToggle() {
  trainingPlanPhysicalToggleWrap.innerHTML = "";
  trainingPlanPhysicalToggleWrap.appendChild(
    createChipToggleGroup(PLAN_PHYSICAL_OPTIONS, trainingPlanPhysicalSelected, (opt) => {
      if (trainingPlanPhysicalSelected.has(opt)) {
        trainingPlanPhysicalSelected.delete(opt);
      } else {
        trainingPlanPhysicalSelected.add(opt);
      }
      renderTrainingPlanPhysicalToggle();
    })
  );
}

function renderTrainingPlanPlayerGroupSegmented() {
  trainingPlanPlayerGroupSegmentedWrap.innerHTML = "";
  trainingPlanPlayerGroupSegmentedWrap.appendChild(
    createSegmentedGroup(TRAINING_PLAN_PLAYER_GROUP_OPTIONS, trainingPlanPlayerGroup, (val) => {
      trainingPlanPlayerGroup = val;
      renderTrainingPlanPlayerGroupSegmented();
    })
  );
}

function renderTrainingPlanTypeSegmented() {
  trainingPlanTypeSegmentedWrap.innerHTML = "";
  trainingPlanTypeSegmentedWrap.appendChild(
    createSegmentedGroup(TRAINING_PLAN_TYPE_OPTIONS, trainingPlanType, (val) => {
      trainingPlanType = val;
      renderTrainingPlanTypeSegmented();
      // หัวข้อหลัก (Main part) มีตัวเลือกเพิ่มเติมเฉพาะตอนเลือกประเภท "Goalkeeper" ต้องอัปเดตช่องนี้ด้วยทุกครั้ง
      // ที่เปลี่ยนประเภทการฝึก ไม่ใช่แค่ตอนเปลี่ยนรุ่นอายุเหมือนเดิม
      renderTrainingPlanMainPartOptions();
    })
  );
}

// แสดงช่อง "หัวข้อ (สำหรับช่วงแข่งขัน)" เฉพาะตอนเลือก Phase เป็นช่วงแข่งขันเท่านั้น
function updateTrainingPlanCompetitionTopicVisibility() {
  trainingPlanCompetitionTopicWrap.classList.toggle("hidden", trainingPlanPhase !== "Competition Phase (ช่วงแข่งขัน)");
}

function renderTrainingPlanPhaseSegmented() {
  trainingPlanPhaseSegmentedWrap.innerHTML = "";
  trainingPlanPhaseSegmentedWrap.appendChild(
    createSegmentedGroup(PLAN_PHASE_OPTIONS, trainingPlanPhase, (val) => {
      trainingPlanPhase = val;
      renderTrainingPlanPhaseSegmented();
      updateTrainingPlanCompetitionTopicVisibility();
    })
  );
  updateTrainingPlanCompetitionTopicVisibility();
}

// แสดงสถานะไฟล์แนบปัจจุบันใต้ช่องเลือกไฟล์ — ของเดิม (ถ้ามีและยังไม่ถูกลบ) จะมีลิงก์เปิดดู + ปุ่ม "ลบไฟล์แนบ"
// เลือกไฟล์ใหม่แล้วจะถือว่าใช้ไฟล์ใหม่แทนตอนบันทึก โดยไม่ต้องกดลบของเดิมก่อน
// ต้องแนบไฟล์ทุกครั้งที่ส่งแผน — ปุ่มส่งจะกดไม่ได้จนกว่าจะมีไฟล์ (เลือกไฟล์ใหม่ หรือมีไฟล์เดิมที่ยังไม่ถูกลบ) ทุกจุดที่ไฟล์แนบ
// เปลี่ยน (เลือกไฟล์ / ลบไฟล์เดิม / เริ่มหรือยกเลิกการแก้ไข) เรียก renderTrainingPlanFileStatus ซึ่งเรียกฟังก์ชันนี้ต่อเสมอ
let trainingPlanSubmitting = false;
function trainingPlanCanSubmit() {
  return trainingPlanHasAttachment({
    hasNewFile: Boolean(trainingPlanFileInput.files[0]),
    existingFileUrl: trainingPlanExistingFileUrl,
    removeExisting: trainingPlanRemoveExistingFile
  });
}
function updateTrainingPlanSubmitState() {
  const hasFile = trainingPlanCanSubmit();
  const hasTopic = Boolean(trainingPlanMainPartSelect.value);
  trainingPlanSubmitBtn.disabled = trainingPlanSubmitting || !hasFile || !hasTopic;
  trainingPlanSubmitBtn.title = !hasTopic ? "เลือกหัวข้อหลักก่อนจึงจะส่งได้" : hasFile ? "" : "ต้องแนบไฟล์แผนการฝึก (รูป/PDF) ก่อนจึงจะส่งได้";
  trainingPlanMainPartHint.classList.toggle("hidden", hasTopic);
  trainingPlanFileStatus.classList.toggle("text-red-600", !hasFile);
  trainingPlanFileStatus.classList.toggle("text-slate-500", hasFile);
}

function renderTrainingPlanFileStatus() {
  renderTrainingPlanFileStatusText();
  updateTrainingPlanSubmitState();
}

function renderTrainingPlanFileStatusText() {
  trainingPlanFileStatus.innerHTML = "";
  if (trainingPlanFileInput.files[0]) {
    trainingPlanFileStatus.textContent = `เลือกไฟล์ใหม่: ${trainingPlanFileInput.files[0].name}`;
    return;
  }
  if (trainingPlanExistingFileUrl && !trainingPlanRemoveExistingFile) {
    trainingPlanFileStatus.innerHTML = `${icon("paperclip")} ไฟล์ที่แนบไว้: <a href="${trainingPlanExistingFileUrl}" target="_blank" rel="noopener" class="text-blue-600 hover:underline">${trainingPlanExistingFileName ?? "เปิดไฟล์"}</a> `;
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-ghost-danger btn-sm";
    removeBtn.textContent = "ลบไฟล์แนบ";
    removeBtn.addEventListener("click", () => {
      trainingPlanRemoveExistingFile = true;
      renderTrainingPlanFileStatus();
    });
    trainingPlanFileStatus.appendChild(removeBtn);
    return;
  }
  trainingPlanFileStatus.textContent = trainingPlanExistingFileUrl
    ? "ลบไฟล์เดิมแล้ว — ต้องแนบไฟล์ใหม่ก่อนจึงจะบันทึกได้"
    : "ยังไม่ได้แนบไฟล์ — ต้องแนบไฟล์แผนการฝึก (รูป/PDF) ก่อนจึงจะส่งแผนได้";
}

trainingPlanMainPartSelect.addEventListener("change", updateTrainingPlanSubmitState);
trainingPlanFileInput.addEventListener("change", () => {
  closeDuplicateWarning(false); // เปลี่ยนไฟล์ระหว่างถาม = ยกเลิกรอบนั้น
  trainingPlanRemoveExistingFile = false;
  renderTrainingPlanFileStatus();
});
renderTrainingPlanFileStatus(); // ตั้งสถานะปุ่มส่ง (ปิดไว้จนกว่าจะแนบไฟล์) ตั้งแต่โหลดหน้า

function stopEditTrainingPlan() {
  closeDuplicateWarning(false);
  editingTrainingPlanId = null;
  trainingPlanExistingFileHash = null;
  trainingPlanSavedTopic = null;
  trainingPlanDay = null;
  trainingPlanHint = null;
  trainingPlanAutoPhase = null;
  trainingPlanAutoPhysical = "";
  trainingPlanForm.reset();
  trainingPlanAgeGroupsSelected = new Set();
  trainingPlanPlayerGroup = null;
  trainingPlanType = myCoachPosition === "gk_coach" ? "Goalkeeper" : null; // โค้ชผู้รักษาประตูตั้งประเภทให้เลย เปลี่ยนได้
  trainingPlanPhase = null;
  trainingPlanPhysicalSelected = new Set();
  trainingPlanExistingFileUrl = null;
  trainingPlanExistingFileName = null;
  trainingPlanExistingFilePath = null;
  trainingPlanRemoveExistingFile = false;
  renderTrainingPlanAgeGroupToggle();
  renderTrainingPlanMainPartOptions();
  renderTrainingPlanPhysicalToggle();
  renderTrainingPlanPlayerGroupSegmented();
  renderTrainingPlanTypeSegmented();
  renderTrainingPlanPhaseSegmented();
  renderTrainingPlanFileStatus();
  trainingPlanAutoTopic = "";
  trainingPlanSubmitBtn.textContent = "ส่งแผนการฝึกซ้อม";
  cancelEditTrainingPlanBtn.classList.add("hidden");
}

cancelEditTrainingPlanBtn.addEventListener("click", () => {
  stopEditTrainingPlan();
  trainingPlanStatus.textContent = "";
});

function startEditTrainingPlan(plan) {
  editingTrainingPlanId = plan.id;
  trainingPlanSavedTopic = { mainPart: plan.mainPart ?? null, ageGroups: plan.ageGroups || [], date: plan.date ?? "", libraryWeek: plan.libraryWeek ?? null };
  trainingPlanDay = plan.libraryDay ?? null;
  trainingPlanDateInput.value = plan.date ?? "";
  trainingPlanAgeGroupsSelected = new Set(plan.ageGroups || []);
  trainingPlanPlayerGroup = plan.playerGroup ?? null;
  trainingPlanType = plan.trainingType ?? null;
  trainingPlanPhase = plan.phase ?? null;
  trainingPlanPhysicalSelected = new Set(plan.physicalFocus || []);
  trainingPlanCompetitionTopicInput.value = plan.competitionTopic ?? "";
  trainingPlanNotesInput.value = plan.notes ?? "";
  trainingPlanFileInput.value = "";
  trainingPlanExistingFileUrl = plan.fileUrl ?? null;
  trainingPlanExistingFileName = plan.fileName ?? null;
  trainingPlanExistingFilePath = plan.filePath ?? null;
  trainingPlanExistingFileHash = plan.fileHash ?? null;
  trainingPlanRemoveExistingFile = false;
  renderTrainingPlanAgeGroupToggle();
  renderTrainingPlanMainPartOptions();
  trainingPlanMainPartSelect.value = plan.mainPart ?? "";
  updateTrainingPlanSubmitState();
  renderTrainingPlanPhysicalToggle();
  renderTrainingPlanPlayerGroupSegmented();
  renderTrainingPlanTypeSegmented();
  renderTrainingPlanPhaseSegmented();
  renderTrainingPlanFileStatus();
  trainingPlanSubmitBtn.textContent = "บันทึกการแก้ไข";
  cancelEditTrainingPlanBtn.classList.remove("hidden");
  trainingPlanStatus.textContent = `กำลังแก้ไขแผนการฝึกซ้อมวันที่ ${plan.date}`;
  trainingPlanStatus.className = "text-sm text-slate-500";
  trainingPlanForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ลบไฟล์ใน Storage แบบ best-effort — ใช้ร่วมกันทั้งไฟล์แนบแผนการฝึกซ้อมและรูปภาพแนบรายงานการฝึกซ้อม
// ไม่ให้ error จุดนี้ไปบล็อกการลบ/แก้ไขเอกสารหลักใน Firestore (เช่นไฟล์ถูกลบไปแล้วจากรอบก่อน หรือ path เพี้ยน
// ก็ไม่ควรทำให้ผู้ใช้บันทึกข้อมูลหลักไม่ได้)
async function deleteStorageFileBestEffort(filePath) {
  if (!filePath) return;
  try {
    await deleteObject(storageRef(storage, filePath));
  } catch (err) {
    console.warn("ลบไฟล์เดิมไม่สำเร็จ (ไม่บล็อกการทำงานหลัก):", err);
  }
}

async function deleteTrainingPlan(plan) {
  const ok = confirm(`ยืนยันลบแผนการฝึกซ้อมวันที่ ${plan.date}? การลบนี้ไม่สามารถย้อนกลับได้`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "trainingPlans", plan.id));
    await deleteStorageFileBestEffort(plan.filePath);
    await syncPlanFileUse(plan.id, { hash: null, oldHash: plan.fileHash });
    if (editingTrainingPlanId === plan.id) stopEditTrainingPlan();
    trainingPlanStatus.textContent = "ลบแผนการฝึกซ้อมแล้ว";
    trainingPlanStatus.className = "text-sm text-slate-500";
    await renderTrainingPlanList();
    planDataStatus.textContent = "ลบแผนการฝึกซ้อมแล้ว";
    planDataStatus.className = "text-sm text-slate-500";
  } catch (err) {
    console.error(err);
    trainingPlanStatus.textContent = "ลบไม่สำเร็จ: " + err.message;
    trainingPlanStatus.className = "text-sm text-red-600";
    planDataStatus.textContent = "ลบไม่สำเร็จ: " + err.message;
    planDataStatus.className = "text-sm text-red-600";
  }
}

// สถานะการส่ง เทียบวันที่บันทึกล่าสุดกับวันที่ของแผน (แบบเดียวกับสูตรใน Airtable) — ส่งภายในหรือก่อนวันที่
// ของแผนถือว่า "ตรงเวลา" ถ้าส่ง/แก้ไขหลังวันที่ของแผนไปแล้วถือว่า "เลท"
function trainingPlanSubmissionStatus(plan) {
  if (!plan.updatedAt || !plan.date) return "-";
  return isTrainingPlanLate(plan)
    ? `<span class="badge badge-warning">${icon("clock")} เลท</span>`
    : `<span class="badge badge-success">${icon("check-circle")} ตรงเวลา</span>`;
}

// นับจำนวนครั้งที่ส่งสายในเดือนปัจจุบัน (ตามวันที่ในแผน ไม่ใช่วันที่ส่งจริง) ใช้เตือนโค้ชเมื่อเกินเกณฑ์
function countLateTrainingPlansThisMonth(plans) {
  const thisMonth = thisMonthBangkok(); // "YYYY-MM"
  return plans.filter((p) => (p.date || "").startsWith(thisMonth) && isTrainingPlanLate(p)).length;
}

// โหลดแผนของทีม (กรองตามรุ่นที่ดูแล) เก็บไว้ใน trainingPlansCache แล้ววาดตารางที่หน้า Training Plan Data + อัปเดตแจ้งเตือนส่งสาย
let trainingPlansCache = [];

async function renderTrainingPlanList() {
  const team = myTeam;
  const key = `plans:${team}`;
  if (!cacheHas(key)) {
    planDataStatus.textContent = "กำลังโหลด...";
    planDataStatus.className = "text-sm text-slate-500";
  }
  try {
    await swr(
      key,
      async () => {
        const rows = [];
        const snap = await getDocs(query(collection(db, "trainingPlans"), where("team", "==", team)));
        snap.forEach((d) => rows.push({ id: d.id, ...d.data() }));
        return rows;
      },
      (rows) => {
        if (team === myTeam) showTrainingPlanList(rows);
      }
    );
  } catch (err) {
    console.error(err);
    planDataStatus.textContent = "โหลดแผนไม่สำเร็จ: " + err.message;
    planDataStatus.className = "text-sm text-red-600";
  }
}

let allPlansCache = [];
function showTrainingPlanList(allPlans) {

  // แสดงเฉพาะแผนของรุ่นอายุที่ตัวเองรับผิดชอบ (ถ้ารู้ตัวโค้ชแน่ชัด — myAgeGroups ไม่ว่าง เช่นโค้ชจริงล็อกอินเอง
  // หรือผู้ดูแลระบบสวมบทบาทเป็นโค้ชคนใดคนหนึ่งเจาะจง) ไม่ปนกับแผนของโค้ชรุ่นอื่นในทีมเดียวกัน — trainingPlans
  // เก็บ ageGroups เป็น array (เลือกได้หลายรุ่นต่อแผน) จึงเช็คว่ามีรุ่นใดรุ่นหนึ่งตรงกับที่ดูแลหรือไม่ แทนที่จะ
  // เทียบค่าเดียวตรงๆ แบบ filterByMyAgeGroups — โหมด "จัดการทีมนี้" แบบกว้าง (myAgeGroups ว่าง) ยังเห็นทุกแผนเหมือนเดิม
  const plans = myAgeGroups.length > 0
    ? allPlans.filter((p) => (p.ageGroups || []).some((ag) => myAgeGroups.includes(ag)))
    : allPlans;
  plans.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  trainingPlansCache = plans;
  allPlansCache = allPlans; // ไม่ผ่านตัวกรองรุ่น ไว้นับจำนวนบนปุ่มเรียกดูตามรุ่นอายุ

  const lateCountThisMonth = countLateTrainingPlansThisMonth(plans);
  trainingPlanLateWarning.classList.toggle("hidden", lateCountThisMonth <= TRAINING_PLAN_LATE_WARNING_THRESHOLD);
  trainingPlanLateCountEl.textContent = lateCountThisMonth;

  planDataStatus.textContent = "";
  renderPlanData();
}

// ตาราง Training Plan Data: กรองตามเดือน/รุ่นอายุที่เลือก (ข้อมูลอยู่ใน trainingPlansCache ไม่ต้องโหลดใหม่)
function renderPlanData() {
  const thisMonth = thisMonthBangkok();
  const months = monthOptionsOf(trainingPlansCache, thisMonth);
  const month = months.includes(planDataMonthSelect.value) ? planDataMonthSelect.value : thisMonth;
  planDataMonthSelect.innerHTML = months.map((m) => `<option value="${m}">${escapeHtml(thaiMonthLabel(m))}</option>`).join("");
  planDataMonthSelect.value = month;

  const ages = planAgeGroupsOf(trainingPlansCache);
  // ทีมหลังบ้าน: รุ่นอายุมาจากแถบตัวกรองด้านบนที่เดียว ("" = ทุกรุ่น)
  const ageGroup = teamSpace() ? staffAgeFilter : ages.includes(planDataAgeSelect.value) ? planDataAgeSelect.value : "";
  planDataAgeSelect.innerHTML = '<option value="">ทุกรุ่น</option>' + ages.map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join("");
  planDataAgeSelect.value = ageGroup;

  // หน้าทีม: ปุ่มเรียกดูตามรุ่นอายุ นับแผนของเดือนที่เลือกต่อรุ่น (ทั้งทีม)
  renderAgeBrowse(planDataAge, { total: filterPlans(allPlansCache, { month }).length, byGroup: new Map(staffTeamAgeGroups.map((g) => [g, filterPlans(allPlansCache, { month, ageGroup: g }).length])) }, "แผน");
  const groups = groupByMonth(filterPlans(trainingPlansCache, { month, ageGroup }));
  planDataBody.innerHTML = planDataHtml(groups, { statusHtml: trainingPlanSubmissionStatus });
  applyDataLabels(planDataBody.querySelector("tbody"));
}

planDataMonthSelect.addEventListener("change", renderPlanData);
planDataAgeSelect.addEventListener("change", renderPlanData);
planDataBody.addEventListener("click", (e) => {
  const edit = e.target.closest("[data-plan-edit]");
  const del = e.target.closest("[data-plan-delete]");
  if (edit) {
    const plan = trainingPlansCache.find((p) => p.id === edit.dataset.planEdit);
    if (!plan) return;
    openTrainingPlanSection(); // ไปหน้า Upload ในโหมดแก้ไข (ฟอร์มเดิม)
    startEditTrainingPlan(plan);
  } else if (del) {
    const plan = trainingPlansCache.find((p) => p.id === del.dataset.planDelete);
    if (plan) deleteTrainingPlan(plan);
  }
});

function openTrainingPlanLanding() {
  trainingPlanMenuSection.querySelector('[data-plan-nav="training-library"]').classList.toggle("hidden", !libraryVisible());
  hideAllScreens();
  trainingPlanMenuSection.classList.remove("hidden");
}

const planHashBackfillBox = document.getElementById("plan-hash-backfill");
initPlanHashBackfill(planHashBackfillBox, {
  onDone: () => {
    invalidateCache();
    renderTrainingPlanList();
  }
});

function openPlanData() {
  hideAllScreens();
  planDataSection.classList.remove("hidden");
  planHashBackfillBox.classList.toggle("hidden", !(currentIsAdmin && !isStaffSession())); // เฉพาะแอดมินหลัก
  if (!ageFilterReopen) planDataMonthSelect.value = "";
  planDataAgeSelect.value = "";
  renderTrainingPlanList();
}

// เมนูที่ยังไม่เปิดใช้งานกดไม่ได้ (แสดงเป็น "เร็วๆ นี้" ที่ป้ายอยู่แล้ว)
for (const btn of document.querySelectorAll("[data-plan-nav]")) btn.addEventListener("click", () => COACH_SCREEN_OPENERS[btn.dataset.planNav]?.());
for (const btn of document.querySelectorAll("[data-training-plan-back]")) btn.addEventListener("click", openTrainingPlanLanding);

// ---------- ประวัติรายงานการฝึกซ้อม (Training Report ใต้ฟอร์ม + Training Report Data) ----------
// รายงานของโค้ชคนนี้ในช่วงเดือนที่ระบุ (เดือนแรก→เดือนสุดท้าย) — ใช้ฟิลเตอร์ฝั่งโค้ชเหมือนหน้ารายงานเดิม (filterByMyCoachName)
async function fetchMyReportsInMonths(months) {
  const sorted = [...months].sort();
  const snap = await getDocs(teamDateRangeQuery("trainingReports", myTeam, `${sorted[0]}-01`, `${sorted[sorted.length - 1]}-31`));
  const all = [];
  snap.forEach((d) => all.push({ id: d.id, ...d.data() }));
  return filterReportsByMonths(filterByMyCoachName(all), months);
}

// หน้าทีมเรียงได้ 3 แบบ (วันที่/ชื่อโค้ช/รุ่นอายุ) · บัญชีโค้ชเห็นแต่รายงานตัวเอง จึงเรียงตามวันที่อย่างเดียว
let reportDataRequest = 0;
let reportDataRows = [];
let reportDataCoaches = []; // null = โหลดข้อมูลโค้ชไม่สำเร็จ

async function fetchReportCoaches() {
  try {
    const snap = await getDocs(query(collection(db, "coaches"), where("team", "==", myTeam)));
    const coaches = [];
    snap.forEach((d) => coaches.push({ id: d.id, ...d.data() }));
    return coaches;
  } catch (err) {
    console.warn(err);
    return null;
  }
}

function showReportData() {
  const mode = teamSpace() ? reportDataSortSelect.value : "date";
  // หน้าทีม: รายงานไม่ได้เก็บรุ่น จึงดูรุ่นจากข้อมูลโค้ชปัจจุบัน (โค้ชที่ดูแลหลายรุ่นนับทุกรุ่นที่ดูแล) — โหลดข้อมูลโค้ชไม่ได้ = กรองรุ่นไม่ได้ ปุ่มไม่มีตัวเลข
  const coachesOk = teamSpace() && reportDataCoaches !== null;
  const ofAge = (g) => reportDataRows.filter((r) => agesOfReport(r, reportDataCoaches).includes(g));
  renderAgeBrowse(reportDataAge, coachesOk ? { total: reportDataRows.length, byGroup: new Map(staffTeamAgeGroups.map((g) => [g, ofAge(g).length])) } : null, "รายงาน");
  const rows = coachesOk && staffAgeFilter ? ofAge(staffAgeFilter) : reportDataRows;
  reportDataBody.innerHTML = reportHistoryHtml(groupReports(rows, mode, reportDataCoaches || []), { mode: "full" });
  applyDataLabels(reportDataBody.querySelector("tbody"));
  const noAges = mode === "age" && reportDataCoaches === null;
  reportDataStatus.textContent = noAges ? "โหลดข้อมูลโค้ชไม่สำเร็จ จึงยังแยกตามรุ่นอายุไม่ได้" : "";
  reportDataStatus.className = noAges ? "text-sm text-red-600" : "text-sm text-slate-500";
}

async function renderReportData() {
  const request = ++reportDataRequest;
  const month = reportDataMonthSelect.value || thisMonthBangkok();
  reportDataStatus.textContent = "กำลังโหลด...";
  reportDataStatus.className = "text-sm text-slate-500";
  try {
    const [reports, coaches] = await Promise.all([fetchMyReportsInMonths([month]), teamSpace() ? fetchReportCoaches() : []]);
    if (request !== reportDataRequest) return; // เปลี่ยนเดือนหรือสลับทีมไปแล้ว
    reportDataRows = reports;
    reportDataCoaches = coaches;
    showReportData();
  } catch (err) {
    console.error(err);
    reportDataStatus.textContent = "โหลดไม่สำเร็จ: " + err.message;
    reportDataStatus.className = "text-sm text-red-600";
  }
}

function openReportData() {
  const reportDataKeepMonth = reportDataMonthSelect.value; // เปลี่ยนรุ่นแล้วเปิดหน้าซ้ำ = คงเดือนที่เลือกไว้
  hideAllScreens();
  reportDataSection.classList.remove("hidden");
  const thisMonth = thisMonthBangkok();
  reportDataMonthSelect.innerHTML = monthsBack(thisMonth, 12).map((m) => `<option value="${m}">${escapeHtml(thaiMonthLabel(m))}</option>`).join("");
  reportDataMonthSelect.value = ageFilterReopen && monthsBack(thisMonth, 12).includes(reportDataKeepMonth) ? reportDataKeepMonth : thisMonth;
  reportDataSortSelect.value = "date"; // เปิดหน้ามาเรียงตามวันที่เสมอ
  reportDataSortWrap.classList.toggle("hidden", !teamSpace());
  reportDataRows = [];
  reportDataBody.innerHTML = "";
  renderReportData();
}
reportDataMonthSelect.addEventListener("change", renderReportData);
reportDataSortSelect.addEventListener("change", showReportData);

// กด "เปิด / แก้ไข" ที่แถวรายงาน → ไปหน้า Training Report ของวันนั้นแล้วโหลดรายงาน
function openReportOfDate(date) {
  openReportSection();
  reportDateInput.value = date;
  reportLoadBtn.click();
}
reportDataBody.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-report-open]");
  if (btn) openReportOfDate(btn.dataset.reportOpen);
});

function openTrainingPlanSection() {
  hideAllScreens();
  trainingPlanSection.classList.remove("hidden");
  stopEditTrainingPlan();
  trainingPlanDateInput.value = todayBangkok();
  updateTrainingPlanRound();
  renderTrainingPlanList();
}

trainingPlanForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!myTeam) {
    trainingPlanStatus.textContent = "ยังไม่ทราบทีมที่รับผิดชอบ";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }
  const dateStr = trainingPlanDateInput.value;
  if (!dateStr) {
    trainingPlanStatus.textContent = "กรุณาเลือกวันที่";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }
  if (trainingPlanAgeGroupsSelected.size === 0) {
    trainingPlanStatus.textContent = "กรุณาเลือกรุ่นอายุอย่างน้อย 1 รุ่น";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }
  if (!trainingPlanType) {
    trainingPlanStatus.textContent = "กรุณาเลือกประเภทการฝึก";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }
  if (!trainingPlanPhase) {
    trainingPlanStatus.textContent = "กรุณาเลือก Phase (ช่วงการซ้อม)";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }

  if (!trainingPlanMainPartSelect.value) {
    trainingPlanStatus.textContent = "กรุณาเลือกหัวข้อหลักการฝึก";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }

  const selectedFile = trainingPlanFileInput.files[0] || null;
  // ปุ่มส่งถูกปิดอยู่แล้วเมื่อไม่มีไฟล์ — กันไว้อีกชั้นเผื่อฟอร์มถูกส่งโดยทางอื่น
  if (!trainingPlanCanSubmit()) {
    trainingPlanStatus.textContent = "กรุณาแนบไฟล์แผนการฝึก (รูป/PDF) ก่อนส่ง";
    trainingPlanStatus.className = "text-sm text-red-600";
    return;
  }
  if (selectedFile) {
    if (selectedFile.size > MAX_ATTACHMENT_FILE_SIZE) {
      trainingPlanStatus.textContent = "ไฟล์ใหญ่เกินไป (จำกัดไม่เกิน 10MB)";
      trainingPlanStatus.className = "text-sm text-red-600";
      return;
    }
    if (!/^image\/|^application\/pdf$/.test(selectedFile.type)) {
      trainingPlanStatus.textContent = "รองรับเฉพาะไฟล์รูปภาพหรือ PDF เท่านั้น";
      trainingPlanStatus.className = "text-sm text-red-600";
      return;
    }
  }

  const payload = {
    team: myTeam,
    date: dateStr,
    ageGroups: Array.from(trainingPlanAgeGroupsSelected),
    playerGroup: trainingPlanPlayerGroup && trainingPlanPlayerGroup !== "ไม่ระบุ" ? trainingPlanPlayerGroup : null,
    trainingType: trainingPlanType,
    phase: trainingPlanPhase,
    competitionTopic:
      trainingPlanPhase === "Competition Phase (ช่วงแข่งขัน)" ? trainingPlanCompetitionTopicInput.value.trim() || null : null,
    mainPart: trainingPlanMainPartSelect.value || null,
    physicalFocus: Array.from(trainingPlanPhysicalSelected),
    notes: trainingPlanNotesInput.value.trim() || null,
    coachId: auth.currentUser.uid,
    coachName: myCoachName || auth.currentUser.email,
    updatedAt: serverTimestamp()
  };

  // ผูกแผนที่ส่งกับแผนกลาง (รอบ/สัปดาห์/Day) เฉพาะเมื่อมีรอบกำลังดำเนินอยู่ — ย้ายวันของแผนเดิมออกนอกรอบ = ล้างค่าเดิม
  if (trainingPlanHint) {
    Object.assign(payload, { libraryBracket: trainingPlanHint.bracket, libraryRound: trainingPlanHint.round.phase, libraryWeek: trainingPlanHint.week, libraryDay: trainingPlanDay });
  } else if (editingTrainingPlanId && libraryVisible() && trainingPlanSavedTopic?.libraryWeek && trainingPlanSavedTopic.date !== dateStr) {
    Object.assign(payload, { libraryBracket: null, libraryRound: null, libraryWeek: null, libraryDay: null });
  }

  trainingPlanSubmitting = true;
  updateTrainingPlanSubmitState();
  const oldFilePath = trainingPlanExistingFilePath;
  const oldHash = trainingPlanExistingFileHash;
  const oldFileName = trainingPlanExistingFileName;
  const editingId = editingTrainingPlanId;
  try {
    if (selectedFile) {
      trainingPlanStatus.textContent = "กำลังตรวจไฟล์ซ้ำ...";
      trainingPlanStatus.className = "text-sm text-slate-500";
      const { hash, uses } = await findDuplicateUses(selectedFile, editingId);
      if (uses.length > 0) {
        trainingPlanStatus.textContent = "ยังไม่ได้ส่ง — เลือกยกเลิกหรือส่งต่อ";
        if (!(await askDuplicate(uses))) {
          trainingPlanStatus.textContent = "ยกเลิกการส่งแล้ว — ยังไม่ได้บันทึก";
          return;
        }
      }
      Object.assign(payload, duplicateFields(hash, uses));
      trainingPlanStatus.textContent = "กำลังอัปโหลดไฟล์แนบ...";
      trainingPlanStatus.className = "text-sm text-slate-500";
      const uploaded = await uploadTrainingPlanFile(selectedFile, myTeam, dateStr);
      payload.fileUrl = uploaded.fileUrl;
      payload.fileName = uploaded.fileName;
      payload.filePath = uploaded.filePath;
    } else if (trainingPlanRemoveExistingFile) {
      payload.fileUrl = null;
      payload.fileName = null;
      payload.filePath = null;
    }
    // ถ้าไม่ได้เลือกไฟล์ใหม่และไม่ได้กดลบไฟล์เดิม จะไม่ใส่ fileUrl/fileName/filePath ใน payload เลย —
    // updateDoc เป็น partial update จึงไม่แตะฟิลด์เดิม ไฟล์ที่แนบไว้ก่อนหน้ายังอยู่ครบตามเดิม

    trainingPlanStatus.textContent = "กำลังบันทึก...";
    trainingPlanStatus.className = "text-sm text-slate-500";

    let planId = editingId;
    if (editingId) {
      await updateDoc(doc(db, "trainingPlans", editingId), payload);
      trainingPlanStatus.innerHTML = `บันทึกการแก้ไขสำเร็จ ${icon("check")}`;
      trainingPlanStatus.className = "text-sm text-emerald-600";
      stopEditTrainingPlan();
    } else {
      planId = (await addDoc(collection(db, "trainingPlans"), { ...payload, createdAt: serverTimestamp() })).id;
      stopEditTrainingPlan();
      trainingPlanDateInput.value = dateStr;
      trainingPlanStatus.innerHTML = `ส่งแผนการฝึกซ้อมสำเร็จ ${icon("check")}`;
      trainingPlanStatus.className = "text-sm text-emerald-600";
    }
    // ดัชนีไฟล์ซ้ำ: ไฟล์ใหม่ = บันทึกครั้งส่งนี้ · แก้เฉพาะข้อมูล = อัปเดตวันที่ของรายการเดิม
    const newHash = selectedFile ? payload.fileHash : oldHash;
    const entry = { team: payload.team, date: payload.date, coachName: payload.coachName, fileName: selectedFile ? selectedFile.name : oldFileName };
    await syncPlanFileUse(planId, { hash: newHash, oldHash, entry: selectedFile ? { ...entry, submittedAt: serverTimestamp() } : entry });
    // ลบไฟล์เก่าทิ้งแบบ best-effort หลังบันทึกสำเร็จแล้วเท่านั้น (เฉพาะตอนถูกแทนที่ด้วยไฟล์ใหม่ หรือถูกลบทิ้ง)
    if (oldFilePath && (selectedFile || payload.filePath === null)) {
      await deleteStorageFileBestEffort(oldFilePath);
    }
    await renderTrainingPlanList();
  } catch (err) {
    console.error(err);
    trainingPlanStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    trainingPlanStatus.className = "text-sm text-red-600";
  } finally {
    trainingPlanSubmitting = false;
    updateTrainingPlanSubmitState();
  }
});

// กรอง "รายงานการฝึกซ้อม" (trainingReports) ให้เหลือเฉพาะของโค้ชคนนี้ — รายงานไม่มีฟิลด์ ageGroup ให้กรอง (ทีมหนึ่งมีหลายโค้ชคนละรุ่น
// จึงเห็นรายงานของโค้ชคนอื่นปนกันได้) myAgeGroups.length > 0 = รู้ตัวโค้ชแน่ชัดแล้ว (โค้ชจริงล็อกอินเอง หรือผู้ดูแลระบบสวมบทบาทเจาะจงคนใดคนหนึ่ง)
// โหมด "จัดการทีมนี้" แบบกว้าง (myAgeGroups ว่าง) ยังเห็นรายงานของทุกโค้ชในทีมเหมือนเดิม
function filterByMyCoachName(reports) {
  // หน้าทีม: myAgeGroups มาจากปุ่มกรองรุ่น ไม่ได้บอกว่าเป็นโค้ชคนไหน (รายงานไม่แยกรุ่น) จึงต้องเห็นทุกรายงาน
  return !teamSpace() && myAgeGroups.length > 0 ? reports.filter((r) => r.coachName === myCoachName) : reports;
}

// ---------- รายงานการฝึกซ้อม: ข้อความช่วงเวลา ----------
function formatReportPeriodForDaily(r) {
  if (!r.periodType) return "-";
  const labels = { morning: "ซ้อมเช้า", evening: "ซ้อมเย็น" };
  const label = r.periodType === "other" ? r.periodOtherText || "อื่นๆ" : labels[r.periodType] || r.periodType;
  const timeRange = r.periodStartTime && r.periodEndTime ? `${r.periodStartTime} - ${r.periodEndTime} น.` : "";
  return timeRange ? `${label} (${timeRange})` : label;
}
