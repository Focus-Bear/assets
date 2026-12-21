/************** var **********************/

const urlParams = new URLSearchParams(window.location.search);
let toast = document.getElementById('toast');
let cuddlyBearBtn = document.getElementById('cuddlyBearBtn');
let privacyBtn = document.getElementById('privacyBtn');
let unblockBtn = document.getElementById('popupUnblockBtn');
let goalsContainer = document.getElementById('goals');
let focusRemainingSeconds = 0;
let focusTitle = document.getElementById('focusTitle');
let focusSubtitle = document.getElementById('focusSubTitle');
let focusAdditionalInfo = document.getElementById('focusAdditionalInfo');
let focusProgressWrapper = document.getElementById('progressWrapper');
let focusBlockedOriginalUrl = document.getElementById('originalUrl');
let longTermGoalsTitle = document.getElementById('longTermGoalsTitle');
let longTermGoalsContainer = document.getElementById('longTermGoalsContainer');
let focusTipWrapper = document.getElementById('focusTipWrapper');
let focusTitleWrapper = document.getElementById('focusTitleWrapper');
let mainContainer = document.getElementById('container');
const lang = urlParams?.get('lang') === LANGUAGE.ES ? LANGUAGE.ES : LANGUAGE.EN;
const selected_lang = locale[lang];
let isExternalHintRequired = false;
let old_url = '';
let domain = '';

let current_url = urlParams.get('old_url') || '';

if (current_url && typeof isValidUrl !== 'undefined') {
  current_url = current_url?.startsWith('http')
    ? current_url
    : `https://${current_url}`;

  if (isValidUrl(current_url)) {
    old_url = current_url?.substring(
      0,
      current_url.indexOf('?') === -1
        ? current_url.length
        : current_url.indexOf('?')
    );

    domain = new URL(old_url).hostname;
    isExternalHintRequired = Object.values(EXTERNAL_HINT_DOMAINS).includes(
      domain
    );
  } else {
    logError({ old_url: current_url });
  }
}

const focus_mode = urlParams.get('focus_mode') ?? null;
const block_type = urlParams.get('block_type') ?? null;
const isManagedSafetyBlock = block_type === FOCUS_BLOCK_OPTION.MANAGED_SAFETY;
const blocked_reason = urlParams.get('reason');
// Set by the Mac app's AI check-in when the user saved what they were doing as a task for later. The
// headline arrives already translated; the task name is the user's own text.
const saved_task = urlParams.get('saved_task');
const saved_task_headline = urlParams.get('saved_task_headline') ?? '';
const strict_blocking = urlParams.get('strict_blocking') === 'true';
const font = urlParams.get('font');
const isonboarding = !isManagedSafetyBlock && (urlParams.get('isonboarding') === 'true');

let encouraging_info = {};
try {
  encouraging_info = JSON.parse(urlParams.get('encouraging_info'));
} catch (error) {
  logError(error, 'invalid encouraging_info', 'warning');
}
const longTermGoals = encouraging_info?.long_term_goals ?? [];
const focusedTime = encouraging_info?.focused_time ?? 0;
const focusBlocksCompleted = urlParams.get('focusBlocksCompleted');
const totalFocusBlocksCompleted = urlParams.get('totalFocusBlocksCompleted');

const focus_mode_end_time = moment(urlParams.get('focus_mode_end_time'));
const focus_blocked_message = getFocusTitle(block_type);
const isPageLoaded = Boolean(
  localStorage.getItem(LOCAL_STORAGE.IS_PAGE_LOADED)
);
const isPageReloaded = Boolean(
  localStorage.getItem(LOCAL_STORAGE.IS_PAGE_RELOADED)
);
const version = urlParams.get('version');
const show_tour = !isManagedSafetyBlock && (urlParams.get('show_tour') === 'true');
const confirmSuperDistracting =
  !isManagedSafetyBlock && (urlParams.get('confirm_super_distracting') === 'true');
const confirmAIDistractingURL =
  !isManagedSafetyBlock && (urlParams.get('confirm_ai_distracting_url') === 'true');
const focusModeIntention = urlParams.get('focus_mode_intention') ?? '';
const shouldActivateSuperDistractionBlock = [
  FOCUS_BLOCK_OPTION.FOCUS_BLOCK_ALWAYS_OLD,
  FOCUS_BLOCK_OPTION.FOCUS_BLOCK_ALWAYS,
].includes(block_type);
const isMorningOrEveningBlock = [
  FOCUS_BLOCK_OPTION.MORNING,
  FOCUS_BLOCK_OPTION.MORNING_HABIT,
  FOCUS_BLOCK_OPTION.EVENING,
  FOCUS_BLOCK_OPTION.EVENING_HABIT,
].includes(block_type);
// A habit, break or routine activity that blocks everything outside its allowed URLs. The app
// only honours "unblock it" there when the activity runs a focus mode in Cuddly Bear mode, and
// it says so with cuddly_bear_mode=true; otherwise the button did nothing (#291).
const isHabitActivityBlock = [
  FOCUS_BLOCK_OPTION.MORNING_HABIT,
  FOCUS_BLOCK_OPTION.EVENING_HABIT,
  FOCUS_BLOCK_OPTION.BREAK_ACTIVITY,
  FOCUS_BLOCK_OPTION.SPECIAL_ACTIVITY,
  FOCUS_BLOCK_OPTION.CUSTOM_ROUTINE,
].includes(block_type);
const isCuddlyBearModeActivity = urlParams.get('cuddly_bear_mode') === 'true';
const isUnblockUnavailableForActivity =
  isHabitActivityBlock && !isCuddlyBearModeActivity;
const flags = urlParams.get('flags') ?? [];
const focusBlockMode =
  urlParams.get('block_mode') === FOCUS_BLOCK_MODE.GRIZZLY
    ? FOCUS_BLOCK_MODE.GRIZZLY
    : FOCUS_BLOCK_MODE.CUDDLY;

const aiFocusBlockVerificationEnabled =
  !isManagedSafetyBlock && (urlParams.get('ai-focus-block-verification-enabled') === 'true');
const aiFocusBlockEnabled = !isManagedSafetyBlock && (urlParams.get('ai-focus-block-enabled') === 'true');
const aiRelevanceScore = urlParams.get('ai-relevance-score') || 0;
const aiRelevanceExplanation = urlParams.get('ai-relevance-explanation') || '';
const aiConvinceResponse = urlParams.get('ai-convince-response') || '';
const aiReaskIntent = urlParams.get('ai-reask-intention') === 'true';

const focusVerifyModal = document.getElementById('focus-verify-modal');
const aiFocusBlockConfirmActionBtn =
  document.getElementById('confirm-action-btn');
const aiFocusBlockCancelActionBtn =
  document.getElementById('cancel-action-btn');
const convinceReason = document.getElementById('convince-reason');
const setTimeLimitReason = document.getElementById('limit-time-reason');
const timeOptions = document.querySelectorAll('.time-option');

const initialQuestionState = document.getElementById('initial-question-state');
const lowRelevanceState = document.getElementById('low-relevance-state');
const convinceAiState = document.getElementById('convince-ai-state');
const aiResponseState = document.getElementById('ai-response-state');
const setTimeLimitState = document.getElementById('set-time-limit-state');

const timerInitialQuestion = document.getElementById('timer-initial-question');
const timerLowRelevance = document.getElementById('timer-low-relevance');
const timerConvinceAi = document.getElementById('timer-convince-ai');
const timerAiResponse = document.getElementById('timer-ai-response');
const timerSetTimeLimit = document.getElementById('timer-set-time-limit');

const isBrainDumpMode = urlParams.get('braindump') === URL_TRUE;
// A class session would only block the page again, so the page leaves out the way back to it and talks
// about the lesson rather than a focus session.
const isClassSession =
  urlParams.get(CLASS_SESSION_PARAM.NAME) === CLASS_SESSION_PARAM.PRESENT;
/************** var **********************/

/************** font **********************/
const devicePlatform =
  window.navigator.userAgent.indexOf('Win') > -1 ? 'win' : 'mac';
const defaultFont =
  devicePlatform === 'win' ? FONT.SEGEO_UI : FONT.SAN_FRANCISCO;
document.body.style.fontFamily = font ?? defaultFont;
/************** font **********************/
