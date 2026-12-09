window.__ModuleLoader__.load({ id: "dsh-plugin-subscriptions", factory: (require) => { var module = { exports: {} }; var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// plugins/subscriptions-upstream/lib/client/index.js
var index_exports = {};
__export(index_exports, {
  SubscriptionsPage: () => SubscriptionsPage,
  UsageDashboard: () => UsageDashboard,
  UsageDashboardView: () => UsageDashboardView,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// plugins/subscriptions-upstream/lib/client/SubscriptionsSection.js
var import_jsx_runtime10 = require("react/jsx-runtime");

// plugins/subscriptions-upstream/lib/client/quota-display.js
var import_jsx_runtime = require("react/jsx-runtime");
var import_react = require("react");
function quotaPercent(used, mode) {
  if (typeof used !== "number" || !Number.isFinite(used))
    return void 0;
  const percent = Math.min(100, Math.max(0, used));
  return Math.round(mode === "remaining" ? 100 - percent : percent);
}
function formatCreditBalance(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount))
    return value;
  const negative = amount < 0;
  const [whole, fraction] = Math.abs(amount).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = fraction === "00" ? grouped : `${grouped}.${fraction.replace(/0$/, "")}`;
  return negative ? `-${text}` : text;
}
function creditBalanceText(credits, t) {
  if (credits === void 0)
    return void 0;
  if (credits.overageLimitReached === true)
    return t("creditsOverage");
  if (credits.unlimited)
    return t("creditsUnlimited");
  if (credits.balance !== void 0) {
    const amount = Number(credits.balance);
    return Number.isFinite(amount) && amount > 0 ? t("creditsBalance", { balance: formatCreditBalance(credits.balance) }) : void 0;
  }
  return credits.hasCredits ? t("creditsAvailableUnknown") : void 0;
}
function quotaText(used, mode, t) {
  const percent = quotaPercent(used, mode);
  return percent === void 0 ? t("quotaUnknown") : t(mode === "remaining" ? "quotaRemainingPercent" : "quotaUsedPercent", { percent });
}
function quotaIsStale(usage, now = Date.now()) {
  return usage.stale === true || usage.refreshFailed === true || validTimestamp(usage.staleAt) && now >= usage.staleAt;
}
function useQuotaClock() {
  const [now, setNow] = (0, import_react.useState)(Date.now);
  (0, import_react.useEffect)(() => {
    const timer = setInterval(() => setNow(Date.now()), 3e4);
    return () => clearInterval(timer);
  }, []);
  return now;
}
function quotaUnavailableText(usage, failed, t) {
  if (usage?.supported === false)
    return t("quotaUnsupported");
  if (usage?.windows?.length)
    return void 0;
  if (failed || usage?.refreshFailed)
    return t("quotaFailedNoData");
  return t("usageEmpty");
}
function validTimestamp(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && !Number.isNaN(new Date(value).getTime());
}
function usageFreshnessText(usage, failed, t, now = Date.now()) {
  const unavailable = quotaUnavailableText(usage, failed, t);
  if (unavailable !== void 0)
    return unavailable;
  const snapshot = usage;
  const time = validTimestamp(snapshot.fetchedAt) ? t("quotaFetchedAt", { date: new Date(snapshot.fetchedAt).toLocaleString() }) : validTimestamp(snapshot.receivedAt) ? t("quotaReceivedAt", { date: new Date(snapshot.receivedAt).toLocaleString() }) : t("quotaUpdateTimeMissing");
  return [
    failed || snapshot.refreshFailed ? t("quotaRefreshFailed") : quotaIsStale(snapshot, now) ? t("quotaStale") : void 0,
    time,
    validTimestamp(snapshot.retryAt) ? t("quotaRetryAt", { date: new Date(snapshot.retryAt).toLocaleString() }) : void 0
  ].filter(Boolean).join(" \xB7 ");
}
function UsageFreshness({ usage, failed = false, t }) {
  const now = useQuotaClock();
  return (0, import_jsx_runtime.jsx)("p", { style: { margin: "4px 0", fontSize: 12, color: "var(--dsw-alias-label-tertiary)" }, children: usageFreshnessText(usage, failed, t, now) });
}

// plugins/subscriptions-upstream/lib/client/usage-badge-preferences.js
var import_react2 = require("react");
var MODE_KEY = "dsh.subscriptions.usageBadgeMode";
var MODE_EVENT = "dsh:subscriptions:usage-badge-mode";
function readUsageBadgeMode() {
  if (typeof window === "undefined")
    return "recent";
  try {
    return window.localStorage.getItem(MODE_KEY) === "hidden" ? "hidden" : "recent";
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
    return "recent";
  }
}
function setUsageBadgeMode(mode) {
  if (mode !== "recent" && mode !== "hidden")
    throw new TypeError("Invalid subscription usage display mode");
  window.localStorage.setItem(MODE_KEY, mode);
  window.dispatchEvent(new Event(MODE_EVENT));
}
function subscribeUsageBadgeMode(notify) {
  const onStorage = (event) => {
    if (event.key === MODE_KEY || event.key === null)
      notify();
  };
  window.addEventListener(MODE_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(MODE_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useUsageBadgeMode() {
  return (0, import_react2.useSyncExternalStore)(subscribeUsageBadgeMode, readUsageBadgeMode, () => "recent");
}
var QUOTA_KEY = "dsh.subscriptions.quotaDisplayMode";
var QUOTA_EVENT = "dsh:subscriptions:quota-display-mode";
function readQuotaDisplayMode() {
  if (typeof window === "undefined")
    return "used";
  try {
    return window.localStorage.getItem(QUOTA_KEY) === "remaining" ? "remaining" : "used";
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
    return "used";
  }
}
function setQuotaDisplayMode(mode) {
  if (mode !== "used" && mode !== "remaining")
    throw new TypeError("Invalid subscription usage display mode");
  window.localStorage.setItem(QUOTA_KEY, mode);
  window.dispatchEvent(new Event(QUOTA_EVENT));
}
function subscribeQuotaDisplayMode(notify) {
  const onStorage = (event) => {
    if (event.key === QUOTA_KEY || event.key === null)
      notify();
  };
  window.addEventListener(QUOTA_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(QUOTA_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useQuotaDisplayMode() {
  return (0, import_react2.useSyncExternalStore)(subscribeQuotaDisplayMode, readQuotaDisplayMode, () => "used");
}
var SIDEBAR_KEY = "dsh.subscriptions.sidebarEntry";
var SIDEBAR_EVENT = "dsh:subscriptions:sidebar-entry";
function readSidebarEntry() {
  if (typeof window === "undefined")
    return "shown";
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === "hidden" ? "hidden" : "shown";
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
    return "shown";
  }
}
function setSidebarEntry(mode) {
  if (mode !== "shown" && mode !== "hidden")
    throw new TypeError("Invalid subscription sidebar entry mode");
  window.localStorage.setItem(SIDEBAR_KEY, mode);
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
}
function subscribeSidebarEntry(notify) {
  const onStorage = (event) => {
    if (event.key === SIDEBAR_KEY || event.key === null)
      notify();
  };
  window.addEventListener(SIDEBAR_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useSidebarEntry() {
  return (0, import_react2.useSyncExternalStore)(subscribeSidebarEntry, readSidebarEntry, () => "shown");
}

// plugins/subscriptions-upstream/lib/client/usage-cache.js
var caches = /* @__PURE__ */ new WeakMap();
function cache(rpc) {
  let value = caches.get(rpc);
  if (!value) {
    value = { values: /* @__PURE__ */ new Map(), listeners: /* @__PURE__ */ new Set() };
    caches.set(rpc, value);
  }
  return value;
}
function readUsageCache(rpc, key) {
  return cache(rpc).values.get(key);
}
function publishUsage(rpc, key, usage) {
  const state = cache(rpc);
  state.values.set(key, usage);
  for (const listener of state.listeners)
    listener(key, usage);
}
function failUsage(rpc, key) {
  const previous = readUsageCache(rpc, key);
  if (previous)
    publishUsage(rpc, key, { ...previous, stale: true, refreshFailed: true });
}
function subscribeUsage(rpc, listener) {
  cache(rpc).listeners.add(listener);
  return () => {
    cache(rpc).listeners.delete(listener);
  };
}
function retainUsageAccounts(rpc, live) {
  for (const key of cache(rpc).values.keys())
    if (!live.has(key))
      cache(rpc).values.delete(key);
}

// plugins/subscriptions-upstream/lib/client/SubscriptionsSection.js
var import_react8 = require("react");

// plugins/subscriptions-upstream/lib/client/locales.js
var en = {
  accountsManage: "Manage",
  accountsTitle: "Manage {provider}",
  subscriptionDisplayName: "Subscription display name",
  subscriptionDisplayNameHint: "Used in the quota bar and subscription headings. Leave blank for the default.",
  modelDisplayName: "Model display name",
  modelDisplayNameHint: "Leave blank for the original name. Reasoning effort stays separate.",
  displayNameReset: "Restore default",
  codexModelDefaults: "Model defaults",
  codexGlobalContext: "Global local context window (tokens)",
  codexGlobalContextHint: "Optional Codex-wide default for local history and compaction. Model-specific settings take precedence; the account\u2019s reported maximum still applies. Leave blank to use existing model and provider defaults.",
  codexOutputReserve: "Global output reserve (tokens)",
  codexOutputReserveHint: "Optional Codex-wide default reservation for local context budgeting; model-specific settings take precedence. Leave blank for existing defaults. This is not an API response limit.",
  codexContextDefault: "Use model default",
  codexBudgetDefault: "Use existing default: {value}",
  codexBudgetInvalid: "Enter a positive whole number within the safe integer range, or leave blank.",
  claudePromptCacheTtl: "Prompt cache lifetime",
  claudePromptCacheTtlHint: "How long Anthropic keeps the conversation cache after its last use. Cache reads cost the same either way; a one-hour cache write costs 2\xD7 base input instead of 1.25\xD7. Applies from the next turn.",
  claudePromptCacheTtlDefault: "Follow config ({ttl})",
  claudePromptCacheTtl5m: "5 minutes",
  claudePromptCacheTtl1h: "1 hour",
  accountsHint: "Choose which accounts serve pooled LLM requests. Pool exclusion applies only to LLM routing, not tools or session-wide isolation.",
  accountsTabs: "Connected accounts",
  scrollProvidersLeft: "Scroll providers left",
  scrollProvidersRight: "Scroll providers right",
  scrollAccountsLeft: "Scroll accounts left",
  scrollAccountsRight: "Scroll accounts right",
  accountsLoading: "Loading accounts\u2026",
  accountsLoadFailed: "Could not load account settings: {message}",
  accountsSaveFailed: "Could not save changes: {message}",
  accountsEmpty: "No connected accounts. Add an account on the provider card first.",
  accountsAlias: "Alias (optional)",
  accountsPoolEnabled: "Include in the LLM account pool",
  accountsIndependent: "Show an independent entry in the model picker",
  accountsIndependentHint: "Independent LLM routes use only this account, with no fallback to another account. This does not isolate tools or the whole session.",
  accountsModels: "Pool model allowlist",
  accountsModelsAll: "All models",
  accountsModelsCount: "{count} selected",
  accountsModelsHint: "Applies only to pooled LLM routing, not independent entries. An empty selection allows no models. Turning off pool participation keeps this selection for later.",
  accountsModelsAutomatic: "Allow all models, including future models",
  accountsNoModels: "No models reported for this account.",
  accountsCatalogUnavailable: "Model discovery is currently unavailable. Saved model selections are preserved.",
  modelsPartialSave: "Some reasoning defaults were saved. Remaining changes are still in the draft; retry to finish.",
  modelsEdit: "Edit model list",
  modelsExpand: "Expand",
  modelsCollapse: "Collapse",
  modelsHint: "Configure model visibility, default reasoning effort, subagent speed, context and tools here; Save changes below submits them together with the account settings. Hidden models remain usable by existing sessions; tool changes apply to new sessions.",
  modelsAutomatic: "Automatically show all models, including new models",
  modelsSelectAll: "Select all",
  modelsSelectNone: "Clear selection",
  modelsContext: "Context (tokens)",
  modelsContextBounds: "Default {default} \xB7 Maximum {max}",
  modelsGlobalContextBounds: "Global default {default} \xB7 Maximum {max}",
  modelsContextHint: "Leave blank to inherit the global context window, or the model default when unset. The requested window is capped by the account\u2019s advertised maximum; account pools use the smallest member window. This controls local history and compaction, not the API\u2019s capacity.",
  modelsContextWindow: "Context window",
  modelsContextFollow: "Follow provider ({default})",
  modelsContextUnavailableOption: "{value} (not offered now)",
  modelsContextGrokHint: "Tiers come from the provider\u2019s live model catalog and stay capped at the advertised maximum. A larger window raises the local history budget and delays compaction; the provider decides actual capacity and billing. New sessions pick it up right away; existing sessions update on the next message.",
  modelsContextInvalid: "Enter a positive whole number of tokens for {model}.",
  modelsSubagentSpeed: "Subagent default speed",
  modelsSubagentSpeedHint: "Applies to subsequent subagent requests using this model, regardless of the parent model. Main conversations keep their own Speed setting. Fast requires model support.",
  modelsTools: "Provider tools",
  modelsToolsHint: "Changes apply only to sessions created after saving. Existing sessions keep their tools. Shared tools remain available if any supporting provider is enabled.",
  modelsImage: "Image generation",
  modelsVideo: "Video generation",
  modelsSearch: "X search",
  modelsWebSearch: "Web search",
  modelsSave: "Save changes",
  modelsUnavailable: "Currently unavailable",
  nav: "Subscriptions",
  providerTabs: "Subscription providers",
  intro: "Log a subscription provider in or out. Login opens the provider\u2019s authorization page in a new tab; headless setups can paste the callback URL or code instead.",
  unavailable: "Connection unavailable; subscription status cannot be loaded.",
  checking: "Checking\u2026",
  loginInProgress: "Login in progress\u2026",
  notLoggedIn: "Not logged in",
  loggedInCount: "{count} account(s) connected",
  antigravityDisabledStatus: "Disabled (off by default)",
  antigravitySavedAccounts: "{count} saved account(s) kept locally; enable to view usage or manage them.",
  antigravityNoticeTitle: "Google Antigravity is disabled by default",
  antigravityNoticeBody: "Direct access to upstream private endpoints carries a high risk of account suspension (ToS), and upstream currently rejects native DSH chat requests with HTTP 429. Google Antigravity is disabled by default while we wait for an official approach. Even if enabled manually, models currently cannot be used \u2014 it is effectively limited to checking account usage.",
  antigravityEnable: "Enable manually",
  antigravityDisable: "Disable",
  antigravityEnableConfirmTitle: "Confirm enabling Google Antigravity",
  antigravityEnableConfirmBody: "Enabling this provider resumes requests to Google Antigravity endpoints, which still carries a high risk of account or model restriction and suspension. Because this plugin does not ship client-identity workarounds, models currently cannot be used even after enabling \u2014 you can only check account usage.",
  antigravityEnableAcknowledge: "I understand the suspension risk and that enabling currently only allows checking usage, not using models.",
  antigravityEnableConfirm: "Enable anyway",
  clientVersion: "CLI {version} \xB7 {source}",
  clientVersionNpm: "latest on npm",
  clientVersionLocal: "local CLI",
  clientVersionFallback: "built-in",
  clientVersionConfig: "configured",
  clientVersionHint: "Requests present this CLI version, and newer models may require a recent one. It is the latest release on npm, or the local CLI / built-in version while npm is unreachable. Refreshing the model list checks again.",
  accountExpires: "expires {date}",
  defaultBadge: "Default",
  setDefault: "Set as default",
  addAccount: "Add account",
  addAccountOAuth: "Browser authorization",
  addAccountKeychain: "Import Claude Code",
  addAccountHint: "Browser authorization signs in whichever account the browser currently uses \u2014 switch accounts there first (or use an incognito window with the manual code below) to add a different one.",
  login: "Log in",
  cancel: "Cancel",
  logout: "Log out",
  logoutAccountConfirm: "Log out {account} of {provider}?",
  manualSummary: "Browser flow not working? Paste the callback URL or code",
  manualPlaceholder: "Paste the callback URL or code",
  submit: "Submit",
  loginMissingUrl: "login answered without an authorizeUrl",
  deviceCodePrompt: "Enter this code on the GitHub verification page:",
  deviceCodeCopy: "Copy code",
  deviceCodeCopied: "Copied",
  deviceCodeOpenPage: "Open GitHub verification page",
  usageOpen: "Usage",
  usageDialogTitle: "{provider} usage",
  usageAccount: "Account",
  usageAccountLoggedOut: "{account} \xB7 Logged out",
  usageKind: "Window",
  usageMonthly: "Monthly",
  usageNotObservedYet: "Not observed yet",
  usagePrevious: "Previous",
  usageNext: "Next",
  usageRange: "{start} \u2013 {end}",
  usageRangeOpen: "From {start}",
  usageCurrentWindow: "Current window",
  usageViewLoading: "Loading usage\u2026",
  usageViewFailed: "Could not load usage: {message}",
  usageRetry: "Retry",
  usageTokens: "{count} tokens",
  usageTotalTokens: "Total: {count} tokens",
  usageTokenBuckets: "Input {input} \xB7 Output {output} \xB7 Cache read {read} \xB7 Cache write {write}",
  usageDailyUtc: "By day within this window (UTC)",
  usageReasoningTokens: "{count} reasoning tokens, included in output",
  usageMarkerWindow0TrackingStart: "Window 0: since tracking started, before the first observed quota window",
  usageMarkerWindow0Cleared: "Window 0: since history was cleared, before the first observed quota window",
  usageMarkerWindow0Pending: "Window 0: since tracking started \u2014 quota windows not observed yet",
  usageMarkerSinceFirstObserved: "Since the first observed quota window",
  usageMarkerSinceTracking: "Since per-account tracking started",
  usageMarkerSinceCleared: "Since history was cleared",
  usageMarkerEndedEarly: "Ended early",
  usageMarkerEndedEarlyLaterUsage: "May include up to one quota-refresh interval of later usage",
  usageMarkerResetNotReported: "Reset time not reported",
  usageMarkerBoundariesUnknown: "Boundaries not known yet",
  usageEmptyAccount: "No usage recorded for this account yet.",
  usageEmptyNoAccounts: "No usage recorded. Log in to start tracking.",
  usageEmptyCleared: "Usage history for {provider} was cleared on {date}. New usage will appear here.",
  usageEmptyNotObserved: "Quota windows not observed yet. Usage will show once the provider reports a known window.",
  usageNoWindow: "No stored window at this time.",
  usageTotalTitle: "All accounts \u2014 before per-account tracking",
  usageTotalNotComputed: "Earlier history not computed yet",
  usageTotalUnavailable: "Earlier history unavailable in this profile",
  usageDataErrors: "Some stored usage could not be read and was skipped: {list}",
  usageClear: "Clear {provider} usage history",
  usageClearTitle: "Clear {provider} usage history?",
  usageClearRemoved: "Removed",
  usageClearRemovedWindows: "Stored usage windows of {count} account(s), {from} \u2013 {to}",
  usageClearRemovedEarlier: "Earlier history (before per-account tracking)",
  usageClearNothingStored: "Nothing stored",
  usageClearKept: "Not touched",
  usageClearKeptList: "DSH sessions, accounts and logins, other providers and the live quota",
  usageClearIrreversible: "This cannot be undone.",
  usageClearConfirm: "Clear history",
  usageClearing: "Clearing\u2026",
  usageClearFailed: "Could not clear usage history: {message}",
  usageClearPartial: "History was cleared, but some stored files could not be removed yet; they stay hidden and are removed later: {list}",
  usageNavigation: "Window navigation",
  usageNav: "Usage",
  usageTabSettings: "Settings",
  usageDashboardTitle: "Subscription Usage",
  usageDashboardSubtitle: "Token activity across connected subscription providers and accounts (UTC daily totals).",
  usageDashboardUnavailable: "Connection unavailable; usage dashboard cannot be loaded.",
  usageSettingsHint: "Detailed token trends, calendar heatmap, and active quota cycles live in the usage dashboard; open it with the button below.",
  usageProviderAll: "All",
  usageAccountAll: "All accounts",
  usageRange7d: "7D",
  usageRange30d: "30D",
  usageRange90d: "90D",
  usageRangeAll: "All",
  usageLastUpdated: "Updated {time}",
  usageKpiTotal: "Total tokens",
  usageKpiExact: "{count} exact tokens",
  usageKpiInputOutput: "Input / Output",
  usageKpiCache: "Cache read / write",
  usageKpiCacheHit: "{percent}% cache read share",
  usageKpiActivity: "Active scope",
  usageKpiModelsCount: "{count} models",
  usageKpiDaysCount: "{days} active days",
  usageKpiAccountsCount: "{accounts} accounts",
  usageKpiReasoning: "Incl. {count} reasoning",
  usageKpiInputShort: "In",
  usageKpiOutputShort: "Out",
  usageKpiCacheReadShort: "Read",
  usageKpiCacheWriteShort: "Write",
  usageHeatmapTitle: "Activity heatmap",
  usageHeatmapSubtitle: "Last 26 weeks (UTC) \xB7 Click a day to inspect breakdown",
  usageHeatmapLess: "Less",
  usageHeatmapMore: "More",
  usageHeatmapEmptyDay: "No tokens recorded",
  usageHeatmapSelectedDay: "{date} (UTC)",
  usageHeatmapClearDay: "Clear",
  usageHeatmapHint: "Hover or click any day cell to inspect its per-model and per-provider token breakdown.",
  usageHeatmapPeakDay: "Peak day",
  usageHeatmapAvgDay: "Avg / active day",
  usageHeatmapActiveDays: "Active days (26w)",
  usageTrendTitle: "Daily token trend",
  usageTrendSubtitle: "Stacked by token type (UTC)",
  usageTrendEmpty: "No token activity in this time range.",
  usageLegendInput: "Input",
  usageLegendOutput: "Output",
  usageLegendCacheRead: "Cache read",
  usageLegendCacheWrite: "Cache write",
  usageDistributionTitle: "Distribution",
  usageByModel: "By Model",
  usageByProvider: "By Provider",
  usageDistributionEmpty: "No model or provider usage in this range.",
  usageDistributionShowMore: "Show {count} more",
  usageDistributionShowLess: "Show less",
  usageActiveWindowsTitle: "Quota cycles",
  usageActiveWindowsNote: "Bars: cycle token usage (left axis) \xB7 Line: quota utilization % (right axis). Separate from deduplicated daily totals above.",
  usageActiveWindowsEmpty: "No quota cycles match this filter yet.",
  usageCyclesFilterCurrent: "Current ({count})",
  usageCyclesFilterHistory: "History ({count})",
  usageCyclesFilterAll: "All ({count})",
  usageCyclesKindAll: "All ({count})",
  usageCyclesKind5h: "5h ({count})",
  usageCyclesKindWeekly: "Weekly ({count})",
  usageCyclesLegendTokens: "Cycle tokens",
  usageCyclesLegendActive: "Active cycle",
  usageCyclesLegendQuota: "Quota used %",
  usageCyclesLegendNa: "Quota % n/a",
  usageCyclesAxisTokens: "Tokens",
  usageCyclesAxisQuota: "Quota %",
  usageCyclesActiveStripLabel: "Active now",
  usageCyclesInspectorHint: "Click any bar or active cycle pill above to pin its full token breakdown, quota bar, and model shares.",
  usageCyclesClearSelection: "Clear",
  usageCycleTokensLabel: "Cycle tokens",
  usageCycleQuotaLabel: "Quota used",
  usageCycleQuotaUsed: "{percent}% used",
  usageCycleQuotaPeak: "Peak {percent}%",
  usageCycleQuotaNa: "Quota % n/a",
  usageCycleResetsIn: "Resets in {time}",
  usageWindowStatusOpen: "Open",
  usageWindowStatusClosed: "Closed",
  usageWindowStatusEndedEarly: "Ended early",
  usageWindowResetAt: "Resets {date}",
  usageEmptyDashboard: "No subscription usage recorded yet.",
  usageEmptyDashboardHint: "Start chatting with a connected Codex, Claude, Grok, or Antigravity model and your token activity will appear here automatically.",
  usageEmptyDashboardCleared: "Usage history was cleared. New token activity will appear here as you use connected subscriptions.",
  usageEmptyFilter: "No usage recorded for this filter.",
  usageEmptyResetFilter: "Show all usage",
  usageClearOpen: "Clear history\u2026",
  usageClearAllProviders: "All providers",
  usageClearScopeLabel: "Provider to clear",
  usageTitle: "Usage",
  usageGeminiModels: "Gemini Models",
  usageClaudeGptModels: "Claude and GPT models",
  usageArgon: "Gemini 4 Argon",
  usageWeeklyLimit: "Weekly limit",
  usageFiveHourLimit: "5h limit",
  usageRemaining: "{percent}% left",
  usageResetsIn: "Resets in {time}",
  usageRefresh: "Refresh",
  usageLoading: "Loading usage\u2026",
  usageEmpty: "No usage windows reported.",
  usageNoVisibleModels: "No quota windows match the selected models.",
  usageError: "Usage lookup failed: {message}",
  usageSession: "5-hour window",
  usageWeekly: "Weekly",
  usageWindow: "Window",
  usageResets: "resets {date}",
  usagePlan: "Plan: {plan}",
  creditsBalance: "Credits: {balance}",
  creditsUnlimited: "Credits: unlimited",
  creditsAvailableUnknown: "Credits available",
  creditsOverage: "Credit spending limit reached",
  resetCreditAvailable: "1 available reset",
  resetCreditsAvailable: "{count} available resets",
  resetCreditsError: "Usage limit resets unavailable: {message}",
  resetUseButton: "Use full reset\u2026",
  resetUseChecking: "Checking\u2026",
  resetUseGuard: "You can use this reset when weekly usage reaches at least 80%.",
  resetUseRestart: "Reset details are missing. Restart DSH, reload this page, then refresh usage.",
  resetUseRefresh: "Refresh usage to verify current limits and reset availability.",
  resetUseReady: "Use this reset \u2014 the earliest-expiring credit. Confirmation required.",
  resetUseConfirmTitle: "Confirm full reset",
  resetUseWarning: "This consumes one credit and resets weekly + 5-hour limits. This interface cannot undo it. Confirmation expires in 60 seconds.",
  resetUseAcknowledge: "I understand that one credit will be consumed.",
  resetUseConfirm: "Consume 1 reset",
  resetUseSuccess: "Reset confirmed. Usage refreshed.",
  resetCreditExpires: "Expires {date}",
  resetCreditExpiryUnknown: "Expiry date unavailable",
  modelDefaultsTitle: "Default reasoning effort",
  modelDefaultsHint: "The model picker preselects this level when you switch to the model; models without levels always follow the provider.",
  modelDefaultsFollowProvider: "Follow provider",
  modelDefaultsNoLevels: "{count} model(s) advertise no reasoning levels and always follow the provider.",
  modelDefaultsLoading: "Loading models\u2026",
  modelDefaultsLoadFailed: "Failed to load models: {message}",
  modelDefaultsRetry: "Retry",
  modelDefaultsRefresh: "Refresh model lists (all subscriptions)",
  modelDefaultsSaving: "Saving\u2026",
  modelDefaultsSaveFailedNamed: "Save failed for {model}: {message}",
  modelDefaultsSummary: "{total} model(s) \xB7 {configured} overridden",
  modelDefaultsSummaryNone: "{total} model(s) \xB7 following the provider",
  modelDefaultsSummaryEmpty: "No model advertises reasoning levels",
  modelDefaultsFilterPlaceholder: "Filter models",
  modelDefaultsFilterEmpty: "No model matches \u201C{query}\u201D.",
  modelDefaultsNoModels: "This provider reports no models.",
  modelDefaultsNoAccount: "No connected accounts. Connect one on the provider card first.",
  modelDefaultsDiscoveryFailed: "Model discovery failed or timed out. Use Refresh to try again.",
  generating: "Generating image\u2026",
  image: "image",
  viewImage: "View image",
  viewImageNamed: "View {name}",
  imageLoading: "Loading\u2026",
  imageLoadFailed: "Retry",
  imagePreview: "Image preview",
  imageClose: "Close",
  generatingVideo: "Generating video\u2026",
  videoLoading: "Loading video\u2026",
  videoLoadFailed: "Video failed to load: {message}",
  quotaDisplay: "Quota percentages",
  quotaUsed: "Used (default)",
  quotaRemaining: "Remaining",
  settingsHelpLabel: "About {setting}",
  quotaDisplayHint: "Applies to Settings and the status bar, independently of hiding. Warning colors always indicate high usage.",
  quotaUsedPercent: "{percent}% used",
  quotaRemainingPercent: "{percent}% remaining",
  quotaUnknown: "Unknown quota",
  quotaStale: "Last known usage (stale)",
  quotaRefreshFailed: "Last known usage; refresh unavailable",
  quotaUnsupported: "Quota queries are not supported for this provider.",
  quotaFailedNoData: "Quota refresh failed; no previous quota data is available.",
  quotaReceivedAt: "Response received: {date}; quota update time was not provided. Receiving a response does not confirm fresh quota.",
  quotaUpdateTimeMissing: "Quota update time was not provided.",
  quotaFetchedAt: "Fetched: {date}",
  quotaRetryAt: "Retry allowed after: {date}",
  quotaSignedIn: "{count} signed-in accounts",
  quotaDefaultAccount: "Default account",
  quotaAccountsHint: "Signed-in accounts are not necessarily members of the current model pool. Default does not identify the account serving this session.",
  quotaExpiredWindow: "Reset time passed; awaiting refresh",
  usageBadgeTitle: "Subscription usage",
  usageBadgeDisplay: "Status-bar quota display",
  usageBadgeDisplayRecent: "Current subscription only",
  usageBadgeDisplayHidden: "Hidden",
  usageBadgeDisplayHint: "Saved automatically in this browser. At most one subscription is shown, and only while the session uses a subscription model; a non-subscription model shows nothing instead of the last subscription used here. Hiding does not affect usage details here.",
  usageBadgeDisplaySaveFailed: "Could not save the display preference. Check browser storage permissions.",
  sidebarEntry: "Left sidebar entry",
  sidebarEntryShown: "Shown (default)",
  sidebarEntryHidden: "Hidden",
  sidebarEntryHint: "Saved automatically in this browser. Hiding removes only the sidebar row; Settings \u2192 Subscriptions stays available and can still open the dashboard.",
  openUsageDashboard: "Open usage dashboard",
  usageBadgeAllCodexExhausted: "All displayed Codex accounts last reported an exhausted subscription window and no remaining credits. The model pool skips those accounts and stops if no candidate remains. Based on cached usage; refresh in Settings \u2192 Subscriptions after adding credits or using a reset card. A failed lookup may delay updates.",
  usageBadgeCodexCreditsFallback: "All displayed Codex accounts have used 100% of an included window. Accounts with remaining credits stay available, and requests spend those credits. Based on cached usage; refresh in Settings \u2192 Subscriptions if this looks stale.",
  usageBadgeCurrent: "current",
  usageBadgeModelCount: "{count} model quotas",
  usageBadgeModelUnavailable: "Current model quota unavailable",
  usageBadgeMoreWindows: "More quota windows ({count})",
  speed: "Speed",
  speedStandard: "Standard",
  speedStandardDescription: "Default speed",
  speedFast: "Fast",
  speedFastDescription: "1.5x speed, more usage",
  commandFast: "Switch the Codex speed tier (Standard/Fast)",
  commandFastUnavailable: "The current model has no fast tier; /fast only works on Codex models whose catalog advertises one",
  proxyTitle: "Proxy",
  proxyStatusNone: "Plugin proxy disabled \u2014 using DSH network settings.",
  proxyStatusEnabled: "Enabled \xB7 {url}",
  proxyStatusError: "Config error: {message}",
  proxyConfigure: "Configure\u2026",
  proxyDialogTitle: "Proxy settings",
  proxyDialogClose: "Close",
  proxyEnabled: "Route subscription requests through a proxy",
  proxyUrl: "Proxy URL",
  proxyUrlPlaceholder: "http://localhost:7890",
  proxyUrlHint: "HTTP or HTTPS proxy only (Clash/mihomo, v2rayN\u2026); socks is not supported.",
  proxyUsername: "Username (optional)",
  proxyUsernamePlaceholder: "Proxy username",
  proxyPassword: "Password",
  proxyPasswordPlaceholder: "Leave blank to keep the saved password",
  proxyClearPassword: "Clear the saved password",
  proxyBypass: "Bypass hosts",
  proxyBypassPlaceholder: "127.0.0.1, localhost, *.example.com",
  proxyBypassHint: "Comma-separated hostnames that skip this plugin proxy and use DSH network settings.",
  proxyTest: "Test",
  proxyTesting: "Testing\u2026",
  proxyTestOk: "OK \xB7 HTTP {status} \xB7 {ms} ms",
  proxyTestOkDirect: "OK (DSH network settings) \xB7 HTTP {status} \xB7 {ms} ms",
  proxyTestFail: "Failed: {message}",
  proxySave: "Save",
  proxyCancel: "Cancel",
  proxySaving: "Saving\u2026",
  proxyLoading: "Loading proxy settings\u2026",
  proxyLoadFailed: "Failed to load proxy settings: {message}",
  proxySaved: "Saved \u2014 new requests use the updated network settings.",
  proxySaveFailed: "Save failed: {message}",
  proxyNote: "On DSH v0.1.3-alpha.1, prefer the host HTTP_PROXY / HTTPS_PROXY / ALL_PROXY / NO_PROXY settings and leave this plugin proxy disabled. This optional override is retained for older hosts and subscription-only routing. Disabled or bypassed requests use DSH network settings; they are not necessarily direct. Applies to token exchange, model APIs, usage and tools. Browser OAuth follows the browser/system proxy."
};
var zh = {
  accountsManage: "\u7BA1\u7406",
  accountsTitle: "\u7BA1\u7406 {provider}",
  subscriptionDisplayName: "\u8BA2\u9605\u663E\u793A\u540D",
  subscriptionDisplayNameHint: "\u7528\u4E8E\u5E95\u90E8\u989D\u5EA6\u680F\u4E0E\u8BA2\u9605\u6807\u9898\uFF0C\u7559\u7A7A\u4F7F\u7528\u9ED8\u8BA4\u540D\u79F0\u3002",
  modelDisplayName: "\u6A21\u578B\u663E\u793A\u540D",
  modelDisplayNameHint: "\u7559\u7A7A\u4F7F\u7528\u539F\u540D\uFF0C\u63A8\u7406\u6863\u4F4D\u4ECD\u5355\u72EC\u663E\u793A\u3002",
  displayNameReset: "\u6062\u590D\u9ED8\u8BA4",
  codexModelDefaults: "\u6A21\u578B\u9ED8\u8BA4\u8BBE\u7F6E",
  codexGlobalContext: "\u5168\u5C40\u672C\u5730\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF08token\uFF09",
  codexGlobalContextHint: "\u53EF\u9009\u7684 Codex \u5168\u5C40\u9ED8\u8BA4\u503C\uFF0C\u63A7\u5236\u672C\u5730\u5386\u53F2\u548C\u538B\u7F29\u3002\u6A21\u578B\u4E13\u5C5E\u8BBE\u7F6E\u4F18\u5148\uFF0C\u4ECD\u53D7\u8D26\u53F7\u62A5\u544A\u7684\u6700\u5927\u503C\u9650\u5236\u3002\u7559\u7A7A\u4F7F\u7528\u73B0\u6709\u6A21\u578B\u548C\u670D\u52A1\u5546\u9ED8\u8BA4\u503C\u3002",
  codexOutputReserve: "\u5168\u5C40\u8F93\u51FA\u9884\u7559\uFF08token\uFF09",
  codexOutputReserveHint: "\u53EF\u9009\u7684 Codex \u5168\u5C40\u9ED8\u8BA4\u503C\uFF0C\u7528\u4E8E\u672C\u5730\u4E0A\u4E0B\u6587\u9884\u7B97\u4E2D\u7684\u8F93\u51FA\u9884\u7559\uFF1B\u6A21\u578B\u4E13\u5C5E\u8BBE\u7F6E\u4F18\u5148\u3002\u7559\u7A7A\u4F7F\u7528\u73B0\u6709\u9ED8\u8BA4\u503C\u3002\u8FD9\u4E0D\u662F API \u54CD\u5E94\u957F\u5EA6\u9650\u5236\u3002",
  codexContextDefault: "\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u503C",
  codexBudgetDefault: "\u4F7F\u7528\u73B0\u6709\u9ED8\u8BA4\u503C\uFF1A{value}",
  codexBudgetInvalid: "\u8BF7\u8F93\u5165\u5B89\u5168\u6574\u6570\u8303\u56F4\u5185\u7684\u6B63\u6574\u6570\uFF0C\u6216\u7559\u7A7A\u3002",
  claudePromptCacheTtl: "\u63D0\u793A\u7F13\u5B58\u6709\u6548\u671F",
  claudePromptCacheTtlHint: "Anthropic \u5728\u6700\u540E\u4E00\u6B21\u4F7F\u7528\u540E\u4FDD\u7559\u5BF9\u8BDD\u7F13\u5B58\u7684\u65F6\u957F\u3002\u4E24\u79CD\u65F6\u957F\u7684\u7F13\u5B58\u8BFB\u53D6\u4EF7\u683C\u76F8\u540C\uFF1B1 \u5C0F\u65F6\u7684\u7F13\u5B58\u5199\u5165\u6309\u57FA\u7840\u8F93\u5165\u4EF7\u7684 2 \u500D\u8BA1\u8D39\uFF085 \u5206\u949F\u4E3A 1.25 \u500D\uFF09\u3002\u4FDD\u5B58\u540E\u4ECE\u4E0B\u4E00\u8F6E\u5BF9\u8BDD\u751F\u6548\u3002",
  claudePromptCacheTtlDefault: "\u8DDF\u968F\u914D\u7F6E\uFF08{ttl}\uFF09",
  claudePromptCacheTtl5m: "5 \u5206\u949F",
  claudePromptCacheTtl1h: "1 \u5C0F\u65F6",
  accountsHint: "\u9009\u62E9\u53C2\u4E0E\u8D26\u53F7\u6C60 LLM \u8BF7\u6C42\u7684\u8D26\u53F7\u3002\u9000\u51FA\u8D26\u53F7\u6C60\u4EC5\u5F71\u54CD LLM \u8DEF\u7531\uFF0C\u4E0D\u5F71\u54CD\u5DE5\u5177\uFF0C\u4E5F\u4E0D\u4EE3\u8868\u6574\u4E2A\u4F1A\u8BDD\u9694\u79BB\u3002",
  accountsTabs: "\u5DF2\u8FDE\u63A5\u8D26\u53F7",
  scrollProvidersLeft: "\u5411\u5DE6\u6EDA\u52A8\u670D\u52A1\u5546",
  scrollProvidersRight: "\u5411\u53F3\u6EDA\u52A8\u670D\u52A1\u5546",
  scrollAccountsLeft: "\u5411\u5DE6\u6EDA\u52A8\u8D26\u53F7",
  scrollAccountsRight: "\u5411\u53F3\u6EDA\u52A8\u8D26\u53F7",
  accountsLoading: "\u52A0\u8F7D\u8D26\u53F7\u4E2D\u2026",
  accountsLoadFailed: "\u8D26\u53F7\u8BBE\u7F6E\u52A0\u8F7D\u5931\u8D25\uFF1A{message}",
  accountsSaveFailed: "\u4FDD\u5B58\u5931\u8D25\uFF1A{message}",
  accountsEmpty: "\u6682\u65E0\u5DF2\u8FDE\u63A5\u8D26\u53F7\uFF0C\u8BF7\u5148\u5728\u670D\u52A1\u5546\u5361\u7247\u4E2D\u6DFB\u52A0\u8D26\u53F7\u3002",
  accountsAlias: "\u522B\u540D\uFF08\u53EF\u9009\uFF09",
  accountsPoolEnabled: "\u53C2\u4E0E LLM \u8D26\u53F7\u6C60",
  accountsIndependent: "\u5728\u6A21\u578B\u9009\u62E9\u5668\u4E2D\u663E\u793A\u72EC\u7ACB\u5165\u53E3",
  accountsIndependentHint: "\u72EC\u7ACB LLM \u8DEF\u7531\u4EC5\u4F7F\u7528\u6B64\u8D26\u53F7\uFF0C\u5931\u8D25\u65F6\u4E0D\u4F1A\u56DE\u9000\u5230\u5176\u4ED6\u8D26\u53F7\u3002\u8FD9\u4E0D\u4EE3\u8868\u5DE5\u5177\u6216\u6574\u4E2A\u4F1A\u8BDD\u7684\u9694\u79BB\u3002",
  accountsModels: "\u8D26\u53F7\u6C60\u6A21\u578B\u767D\u540D\u5355",
  accountsModelsAll: "\u5168\u90E8\u6A21\u578B",
  accountsModelsCount: "\u5DF2\u9009 {count} \u4E2A",
  accountsModelsHint: "\u4EC5\u5F71\u54CD\u8D26\u53F7\u6C60 LLM \u8DEF\u7531\uFF0C\u4E0D\u9650\u5236\u72EC\u7ACB\u5165\u53E3\u3002\u6E05\u7A7A\u9009\u62E9\u8868\u793A\u4E0D\u5141\u8BB8\u4EFB\u4F55\u6A21\u578B\u3002\u5173\u95ED\u53C2\u4E0E\u8D26\u53F7\u6C60\u540E\u4ECD\u4FDD\u7559\u6B64\u9009\u62E9\u3002",
  accountsModelsAutomatic: "\u5141\u8BB8\u5168\u90E8\u6A21\u578B\uFF08\u5305\u542B\u4EE5\u540E\u65B0\u589E\u7684\u6A21\u578B\uFF09",
  accountsNoModels: "\u6B64\u8D26\u53F7\u6682\u672A\u8FD4\u56DE\u6A21\u578B\u3002",
  accountsCatalogUnavailable: "\u6682\u65F6\u65E0\u6CD5\u83B7\u53D6\u6A21\u578B\u76EE\u5F55\uFF0C\u5DF2\u4FDD\u5B58\u7684\u6A21\u578B\u9009\u62E9\u4F1A\u88AB\u4FDD\u7559\u3002",
  modelsPartialSave: "\u90E8\u5206\u63A8\u7406\u6863\u5DF2\u4FDD\u5B58\uFF0C\u5176\u4F59\u66F4\u6539\u4ECD\u4FDD\u7559\u5728\u8349\u7A3F\u4E2D\uFF0C\u8BF7\u91CD\u8BD5\u5B8C\u6210\u4FDD\u5B58\u3002",
  modelsEdit: "\u7F16\u8F91\u6A21\u578B\u5217\u8868",
  modelsExpand: "\u5C55\u5F00",
  modelsCollapse: "\u6536\u8D77",
  modelsHint: "\u5728\u6B64\u914D\u7F6E\u6A21\u578B\u663E\u793A\u3001\u9ED8\u8BA4\u63A8\u7406\u6863\u3001\u5B50\u4EE3\u7406\u901F\u5EA6\u3001\u4E0A\u4E0B\u6587\u4E0E\u5DE5\u5177\uFF0C\u5E95\u90E8\u7684\u300C\u4FDD\u5B58\u66F4\u6539\u300D\u4F1A\u8FDE\u540C\u8D26\u53F7\u8BBE\u7F6E\u4E00\u8D77\u63D0\u4EA4\u3002\u9690\u85CF\u6A21\u578B\u4E0D\u5F71\u54CD\u5DF2\u6709\u4F1A\u8BDD\uFF1B\u5DE5\u5177\u5F00\u5173\u5BF9\u65B0\u5EFA\u4F1A\u8BDD\u751F\u6548\u3002",
  modelsAutomatic: "\u81EA\u52A8\u663E\u793A\u5168\u90E8\u6A21\u578B\uFF08\u5305\u542B\u4EE5\u540E\u65B0\u589E\u7684\u6A21\u578B\uFF09",
  modelsSelectAll: "\u5168\u9009",
  modelsSelectNone: "\u6E05\u7A7A\u9009\u62E9",
  modelsContext: "\u4E0A\u4E0B\u6587\uFF08token\uFF09",
  modelsContextBounds: "\u9ED8\u8BA4 {default} \xB7 \u6700\u5927 {max}",
  modelsGlobalContextBounds: "\u5168\u5C40\u9ED8\u8BA4 {default} \xB7 \u6700\u5927 {max}",
  modelsContextHint: "\u7559\u7A7A\u65F6\u7EE7\u627F\u5168\u5C40\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF1B\u82E5\u672A\u8BBE\u7F6E\u5168\u5C40\u503C\uFF0C\u5219\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u503C\u3002\u914D\u7F6E\u503C\u6309\u8D26\u53F7\u8FD4\u56DE\u7684\u6700\u5927\u7A97\u53E3\u9650\u5236\uFF1B\u8D26\u53F7\u6C60\u53D6\u5404\u6210\u5458\u7684\u6700\u5C0F\u7A97\u53E3\u3002\u6B64\u8BBE\u7F6E\u63A7\u5236\u672C\u5730\u5386\u53F2\u4FDD\u7559\u548C\u538B\u7F29\u65F6\u673A\uFF0C\u4E0D\u4F1A\u6269\u5927 API \u672C\u8EAB\u7684\u5BB9\u91CF\u3002",
  modelsContextWindow: "\u4E0A\u4E0B\u6587\u7A97\u53E3",
  modelsContextFollow: "\u8DDF\u968F\u670D\u52A1\u5546\uFF08{default}\uFF09",
  modelsContextUnavailableOption: "{value}\uFF08\u5F53\u524D\u76EE\u5F55\u672A\u63D0\u4F9B\uFF09",
  modelsContextGrokHint: "\u53EF\u9009\u6863\u4F4D\u6765\u81EA\u670D\u52A1\u5546\u7684\u5B9E\u65F6\u6A21\u578B\u76EE\u5F55\uFF0C\u5B9E\u9645\u503C\u4E0D\u4F1A\u8D85\u8FC7\u76EE\u5F55\u516C\u5E03\u7684\u6700\u5927\u7A97\u53E3\u3002\u8C03\u5927\u7A97\u53E3\u53EA\u4F1A\u589E\u52A0\u672C\u5730\u5386\u53F2\u9884\u7B97\u3001\u63A8\u8FDF\u538B\u7F29\uFF1B\u771F\u5B9E\u5BB9\u91CF\u4E0E\u8BA1\u8D39\u7531\u670D\u52A1\u5546\u51B3\u5B9A\u3002\u65B0\u5EFA\u4F1A\u8BDD\u4F1A\u7ACB\u5373\u751F\u6548\uFF1B\u5DF2\u6709\u4F1A\u8BDD\u4F1A\u5728\u4E0B\u4E00\u6761\u6D88\u606F\u66F4\u65B0\u4E0A\u4E0B\u6587\u9884\u7B97\u3002",
  modelsContextInvalid: "\u8BF7\u4E3A {model} \u8F93\u5165\u6B63\u6574\u6570 token \u6570\u3002",
  modelsSubagentSpeed: "\u5B50\u4EE3\u7406\u9ED8\u8BA4\u901F\u5EA6",
  modelsSubagentSpeedHint: "\u5BF9\u4F7F\u7528\u6B64\u6A21\u578B\u7684\u5B50\u4EE3\u7406\u540E\u7EED\u8BF7\u6C42\u751F\u6548\uFF0C\u4E0E\u7236\u4F1A\u8BDD\u6A21\u578B\u65E0\u5173\u3002\u4E3B\u4F1A\u8BDD\u4ECD\u4F7F\u7528\u81EA\u5DF1\u7684\u901F\u5EA6\u8BBE\u7F6E\uFF1B\u5FEB\u901F\u6863\u4EC5\u5728\u6A21\u578B\u652F\u6301\u65F6\u751F\u6548\u3002",
  modelsTools: "Provider \u5DE5\u5177",
  modelsToolsHint: "\u4EC5\u5BF9\u4FDD\u5B58\u540E\u65B0\u5EFA\u7684\u4F1A\u8BDD\u751F\u6548\uFF0C\u5DF2\u6709\u4F1A\u8BDD\u4FDD\u7559\u539F\u5DE5\u5177\u3002\u4EFB\u4E00\u652F\u6301\u7684\u670D\u52A1\u5546\u542F\u7528\u5171\u4EAB\u5DE5\u5177\u65F6\uFF0C\u8BE5\u5DE5\u5177\u4ECD\u4F1A\u663E\u793A\u3002",
  modelsImage: "\u56FE\u7247\u751F\u6210",
  modelsVideo: "\u89C6\u9891\u751F\u6210",
  modelsSearch: "X \u641C\u7D22",
  modelsWebSearch: "\u7F51\u9875\u641C\u7D22",
  modelsSave: "\u4FDD\u5B58\u66F4\u6539",
  modelsUnavailable: "\u5F53\u524D\u4E0D\u53EF\u7528",
  nav: "\u8BA2\u9605",
  providerTabs: "\u8BA2\u9605\u670D\u52A1\u5546",
  intro: "\u5728\u6B64\u767B\u5F55\u6216\u9000\u51FA\u8BA2\u9605\u670D\u52A1\u5546\u3002\u70B9\u51FB\u767B\u5F55\u4F1A\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00\u670D\u52A1\u5546\u7684\u6388\u6743\u9875\u9762\uFF1B\u65E0\u6D4F\u89C8\u5668\u73AF\u5883\u53EF\u6539\u4E3A\u7C98\u8D34\u56DE\u8C03 URL \u6216\u6388\u6743\u7801\u3002",
  unavailable: "\u8FDE\u63A5\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u52A0\u8F7D\u8BA2\u9605\u72B6\u6001\u3002",
  checking: "\u67E5\u8BE2\u4E2D\u2026",
  loginInProgress: "\u767B\u5F55\u4E2D\u2026",
  notLoggedIn: "\u672A\u767B\u5F55",
  loggedInCount: "\u5DF2\u8FDE\u63A5 {count} \u4E2A\u8D26\u53F7",
  antigravityDisabledStatus: "\u5DF2\u7981\u7528\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09",
  antigravitySavedAccounts: "\u672C\u5730\u4FDD\u7559\u4E86 {count} \u4E2A\u5DF2\u767B\u5F55\u8D26\u53F7\uFF0C\u542F\u7528\u540E\u53EF\u67E5\u770B\u7528\u91CF\u6216\u7BA1\u7406\u3002",
  antigravityNoticeTitle: "Google Antigravity \u5F53\u524D\u9ED8\u8BA4\u7981\u7528",
  antigravityNoticeBody: "\u7531\u4E8E\u76F4\u8FDE\u4E0A\u6E38\u79C1\u6709\u7AEF\u70B9\u5B58\u5728\u8F83\u9AD8\u7684\u8D26\u53F7\u5C01\u7981\uFF08ToS\uFF09\u98CE\u63A7\uFF0C\u4E14\u4E0A\u6E38\u4F1A\u76F4\u63A5\u62E6\u622A DSH \u539F\u751F\u5BF9\u8BDD\u8BF7\u6C42\u5E76\u8FD4\u56DE 429\uFF0C\u672C\u63D2\u4EF6\u5DF2\u9ED8\u8BA4\u7981\u7528 Google Antigravity\uFF0C\u7B49\u5F85\u5B98\u65B9\u65B9\u6848\u516C\u5E03\u540E\u518D\u505A\u8BC4\u4F30\u3002\u5373\u4F7F\u624B\u52A8\u542F\u7528\uFF0C\u76EE\u524D\u4E5F\u4EC5\u53EF\u67E5\u770B\u8D26\u53F7\u7528\u91CF\uFF0C\u65E0\u6CD5\u6B63\u5E38\u4F7F\u7528\u6A21\u578B\u3002",
  antigravityEnable: "\u624B\u52A8\u542F\u7528",
  antigravityDisable: "\u505C\u7528",
  antigravityEnableConfirmTitle: "\u786E\u8BA4\u624B\u52A8\u542F\u7528 Google Antigravity",
  antigravityEnableConfirmBody: "\u542F\u7528\u540E\u672C\u63D2\u4EF6\u5C06\u6062\u590D\u8BBF\u95EE Google Antigravity \u63A5\u53E3\uFF0C\u8FD9\u4ECD\u4F34\u968F\u8F83\u9AD8\u7684\u8D26\u53F7\u6216\u6A21\u578B\u53D7\u9650\u4E0E\u5C01\u7981\u98CE\u9669\u3002\u6B64\u5916\uFF0C\u7531\u4E8E\u672C\u63D2\u4EF6\u4E0D\u4F1A\u5408\u5165\u89C4\u907F\u4E0A\u6E38\u9650\u5236\u7684\u6539\u5199\uFF0C\u76EE\u524D\u5373\u4F7F\u542F\u7528\u4E5F\u53EA\u80FD\u67E5\u770B\u8D26\u53F7\u7528\u91CF\uFF0C\u65E0\u6CD5\u6B63\u5E38\u4F7F\u7528\u6A21\u578B\u3002",
  antigravityEnableAcknowledge: "\u6211\u5DF2\u4E86\u89E3\u5C01\u53F7\u98CE\u9669\uFF0C\u5E76\u77E5\u6653\u5F53\u524D\u542F\u7528\u540E\u4E5F\u4EC5\u53EF\u67E5\u770B\u7528\u91CF\u3001\u65E0\u6CD5\u6B63\u5E38\u4F7F\u7528\u6A21\u578B\u3002",
  antigravityEnableConfirm: "\u786E\u8BA4\u542F\u7528",
  clientVersion: "CLI {version} \xB7 {source}",
  clientVersionNpm: "npm \u6700\u65B0",
  clientVersionLocal: "\u672C\u673A CLI",
  clientVersionFallback: "\u5185\u7F6E\u7248\u672C",
  clientVersionConfig: "\u624B\u52A8\u914D\u7F6E",
  clientVersionHint: "\u8BF7\u6C42\u4EE5\u8FD9\u4E2A CLI \u7248\u672C\u53F7\u53D1\u51FA\uFF0C\u65B0\u6A21\u578B\u53EF\u80FD\u8981\u6C42\u8F83\u65B0\u7684\u7248\u672C\u3002\u9ED8\u8BA4\u4F7F\u7528 npm \u4E0A\u7684\u6700\u65B0\u7248\u672C\uFF1Bnpm \u65E0\u6CD5\u8BBF\u95EE\u65F6\u4F7F\u7528\u672C\u673A CLI \u6216\u5185\u7F6E\u7248\u672C\u3002\u5237\u65B0\u6A21\u578B\u5217\u8868\u4F1A\u91CD\u65B0\u68C0\u67E5\u3002",
  accountExpires: "\u8FC7\u671F\u65F6\u95F4 {date}",
  defaultBadge: "\u9ED8\u8BA4",
  setDefault: "\u8BBE\u4E3A\u9ED8\u8BA4",
  addAccount: "\u6DFB\u52A0\u8D26\u53F7",
  addAccountOAuth: "\u6D4F\u89C8\u5668\u6388\u6743",
  addAccountKeychain: "\u5BFC\u5165 Claude Code",
  addAccountHint: "\u6D4F\u89C8\u5668\u6388\u6743\u4EE5\u6D4F\u89C8\u5668\u5F53\u524D\u767B\u5F55\u7684\u8D26\u53F7\u4E3A\u51C6\uFF1B\u8981\u6DFB\u52A0\u4E0D\u540C\u8D26\u53F7\uFF0C\u8BF7\u5148\u5728\u6D4F\u89C8\u5668\u91CC\u5207\u6362\u8D26\u53F7\uFF0C\u6216\u7528\u65E0\u75D5\u7A97\u53E3\u8D70\u4E0B\u65B9\u624B\u52A8\u6388\u6743\u7801\u3002",
  login: "\u767B\u5F55",
  cancel: "\u53D6\u6D88",
  logout: "\u9000\u51FA\u767B\u5F55",
  logoutAccountConfirm: "\u786E\u5B9A\u9000\u51FA {provider} \u7684\u8D26\u53F7 {account} \u5417\uFF1F",
  manualSummary: "\u6D4F\u89C8\u5668\u6D41\u7A0B\u65E0\u6CD5\u5B8C\u6210\uFF1F\u7C98\u8D34\u56DE\u8C03 URL \u6216\u6388\u6743\u7801",
  manualPlaceholder: "\u7C98\u8D34\u56DE\u8C03 URL \u6216\u6388\u6743\u7801",
  submit: "\u63D0\u4EA4",
  loginMissingUrl: "login \u54CD\u5E94\u7F3A\u5C11 authorizeUrl",
  deviceCodePrompt: "\u5728 GitHub \u9A8C\u8BC1\u9875\u9762\u8F93\u5165\u6B64\u9A8C\u8BC1\u7801\uFF1A",
  deviceCodeCopy: "\u590D\u5236\u9A8C\u8BC1\u7801",
  deviceCodeCopied: "\u5DF2\u590D\u5236",
  deviceCodeOpenPage: "\u6253\u5F00 GitHub \u9A8C\u8BC1\u9875\u9762",
  usageOpen: "\u7528\u91CF",
  usageDialogTitle: "{provider} \u7528\u91CF",
  usageAccount: "\u8D26\u53F7",
  usageAccountLoggedOut: "{account} \xB7 \u5DF2\u9000\u51FA\u767B\u5F55",
  usageKind: "\u7A97\u53E3",
  usageMonthly: "\u6BCF\u6708",
  usageNotObservedYet: "\u5C1A\u672A\u89C2\u5BDF\u5230",
  usagePrevious: "\u4E0A\u4E00\u4E2A",
  usageNext: "\u4E0B\u4E00\u4E2A",
  usageRange: "{start} \u2013 {end}",
  usageRangeOpen: "\u81EA {start} \u8D77",
  usageCurrentWindow: "\u5F53\u524D\u7A97\u53E3",
  usageViewLoading: "\u6B63\u5728\u52A0\u8F7D\u7528\u91CF\u2026",
  usageViewFailed: "\u65E0\u6CD5\u52A0\u8F7D\u7528\u91CF\uFF1A{message}",
  usageRetry: "\u91CD\u8BD5",
  usageTokens: "{count} \u4E2A token",
  usageTotalTokens: "\u5408\u8BA1\uFF1A{count} \u4E2A token",
  usageTokenBuckets: "\u8F93\u5165 {input} \xB7 \u8F93\u51FA {output} \xB7 \u7F13\u5B58\u8BFB\u53D6 {read} \xB7 \u7F13\u5B58\u5199\u5165 {write}",
  usageDailyUtc: "\u6B64\u7A97\u53E3\u5185\u6309\u65E5\u7EDF\u8BA1\uFF08UTC\uFF09",
  usageReasoningTokens: "\u5176\u4E2D {count} \u4E2A\u63A8\u7406 token\uFF0C\u5DF2\u542B\u5728\u8F93\u51FA\u4E2D",
  usageMarkerWindow0TrackingStart: "\u7A97\u53E3 0\uFF1A\u81EA\u5F00\u59CB\u8FFD\u8E2A\u8D77\uFF0C\u81F3\u9996\u6B21\u89C2\u5BDF\u5230\u989D\u5EA6\u7A97\u53E3\u524D",
  usageMarkerWindow0Cleared: "\u7A97\u53E3 0\uFF1A\u81EA\u6E05\u7A7A\u5386\u53F2\u8D77\uFF0C\u81F3\u9996\u6B21\u89C2\u5BDF\u5230\u989D\u5EA6\u7A97\u53E3\u524D",
  usageMarkerWindow0Pending: "\u7A97\u53E3 0\uFF1A\u81EA\u5F00\u59CB\u8FFD\u8E2A\u8D77 \u2014 \u5C1A\u672A\u89C2\u5BDF\u5230\u989D\u5EA6\u7A97\u53E3",
  usageMarkerSinceFirstObserved: "\u81EA\u9996\u6B21\u89C2\u5BDF\u5230\u989D\u5EA6\u7A97\u53E3\u8D77",
  usageMarkerSinceTracking: "\u81EA\u5F00\u59CB\u6309\u8D26\u53F7\u8FFD\u8E2A\u8D77",
  usageMarkerSinceCleared: "\u81EA\u6E05\u7A7A\u5386\u53F2\u8D77",
  usageMarkerEndedEarly: "\u63D0\u524D\u7ED3\u675F",
  usageMarkerEndedEarlyLaterUsage: "\u53EF\u80FD\u5305\u542B\u6700\u591A\u4E00\u4E2A\u989D\u5EA6\u5237\u65B0\u95F4\u9694\u5185\u7684\u540E\u7EED\u7528\u91CF",
  usageMarkerResetNotReported: "\u672A\u62A5\u544A\u91CD\u7F6E\u65F6\u95F4",
  usageMarkerBoundariesUnknown: "\u7A97\u53E3\u8FB9\u754C\u6682\u672A\u77E5",
  usageEmptyAccount: "\u6B64\u8D26\u53F7\u5C1A\u65E0\u7528\u91CF\u8BB0\u5F55\u3002",
  usageEmptyNoAccounts: "\u5C1A\u65E0\u7528\u91CF\u8BB0\u5F55\u3002\u767B\u5F55\u540E\u5F00\u59CB\u8FFD\u8E2A\u3002",
  usageEmptyCleared: "{provider} \u7684\u7528\u91CF\u5386\u53F2\u5DF2\u4E8E {date} \u6E05\u7A7A\u3002\u65B0\u7684\u7528\u91CF\u5C06\u663E\u793A\u5728\u8FD9\u91CC\u3002",
  usageEmptyNotObserved: "\u5C1A\u672A\u89C2\u5BDF\u5230\u989D\u5EA6\u7A97\u53E3\u3002\u670D\u52A1\u5546\u62A5\u544A\u5DF2\u77E5\u7A97\u53E3\u540E\u5C06\u663E\u793A\u7528\u91CF\u3002",
  usageNoWindow: "\u6B64\u65F6\u95F4\u6CA1\u6709\u5DF2\u4FDD\u5B58\u7684\u7A97\u53E3\u3002",
  usageTotalTitle: "\u6240\u6709\u8D26\u53F7 \u2014 \u6309\u8D26\u53F7\u8FFD\u8E2A\u4E4B\u524D",
  usageTotalNotComputed: "\u66F4\u65E9\u7684\u5386\u53F2\u5C1A\u672A\u8BA1\u7B97",
  usageTotalUnavailable: "\u6B64\u914D\u7F6E\u65E0\u6CD5\u83B7\u53D6\u66F4\u65E9\u7684\u5386\u53F2",
  usageDataErrors: "\u90E8\u5206\u5DF2\u4FDD\u5B58\u7684\u7528\u91CF\u65E0\u6CD5\u8BFB\u53D6\uFF0C\u5DF2\u8DF3\u8FC7\uFF1A{list}",
  usageClear: "\u6E05\u7A7A {provider} \u7528\u91CF\u5386\u53F2",
  usageClearTitle: "\u6E05\u7A7A {provider} \u7528\u91CF\u5386\u53F2\uFF1F",
  usageClearRemoved: "\u5C06\u5220\u9664",
  usageClearRemovedWindows: "{count} \u4E2A\u8D26\u53F7\u5DF2\u4FDD\u5B58\u7684\u7528\u91CF\u7A97\u53E3\uFF0C{from} \u2013 {to}",
  usageClearRemovedEarlier: "\u66F4\u65E9\u7684\u5386\u53F2\uFF08\u6309\u8D26\u53F7\u8FFD\u8E2A\u4E4B\u524D\uFF09",
  usageClearNothingStored: "\u6CA1\u6709\u5DF2\u4FDD\u5B58\u7684\u6570\u636E",
  usageClearKept: "\u4E0D\u53D7\u5F71\u54CD",
  usageClearKeptList: "DSH \u4F1A\u8BDD\u3001\u8D26\u53F7\u4E0E\u767B\u5F55\u3001\u5176\u4ED6\u670D\u52A1\u5546\u4EE5\u53CA\u5B9E\u65F6\u989D\u5EA6",
  usageClearIrreversible: "\u6B64\u64CD\u4F5C\u65E0\u6CD5\u64A4\u9500\u3002",
  usageClearConfirm: "\u6E05\u7A7A\u5386\u53F2",
  usageClearing: "\u6B63\u5728\u6E05\u7A7A\u2026",
  usageClearFailed: "\u65E0\u6CD5\u6E05\u7A7A\u7528\u91CF\u5386\u53F2\uFF1A{message}",
  usageClearPartial: "\u5386\u53F2\u5DF2\u6E05\u7A7A\uFF0C\u4F46\u90E8\u5206\u5DF2\u4FDD\u5B58\u7684\u6587\u4EF6\u6682\u65F6\u65E0\u6CD5\u5220\u9664\uFF1B\u5B83\u4EEC\u4E0D\u4F1A\u518D\u663E\u793A\uFF0C\u4E4B\u540E\u4F1A\u88AB\u5220\u9664\uFF1A{list}",
  usageNavigation: "\u7A97\u53E3\u5BFC\u822A",
  usageNav: "\u7528\u91CF",
  usageTabSettings: "\u8BBE\u7F6E",
  usageDashboardTitle: "\u8BA2\u9605\u7528\u91CF",
  usageDashboardSubtitle: "\u8DE8\u8BA2\u9605\u670D\u52A1\u5546\u4E0E\u8D26\u53F7\u7684 Token \u6D88\u8017\u6982\u89C8\uFF08\u6309 UTC \u65E5\u671F\u7EDF\u8BA1\uFF09\u3002",
  usageDashboardUnavailable: "\u8FDE\u63A5\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u52A0\u8F7D\u7528\u91CF\u4EEA\u8868\u76D8\u3002",
  usageSettingsHint: "\u5B8C\u6574\u7684 Token \u8D8B\u52BF\u3001\u65E5\u5386\u70ED\u529B\u56FE\u4E0E\u6D3B\u8DC3\u989D\u5EA6\u5468\u671F\u5728\u7528\u91CF\u770B\u677F\u4E2D\u67E5\u770B\uFF1B\u53EF\u7528\u4E0B\u65B9\u6309\u94AE\u76F4\u63A5\u8FDB\u5165\u3002",
  usageProviderAll: "\u5168\u90E8",
  usageAccountAll: "\u5168\u90E8\u8D26\u53F7",
  usageRange7d: "7 \u5929",
  usageRange30d: "30 \u5929",
  usageRange90d: "90 \u5929",
  usageRangeAll: "\u5168\u90E8",
  usageLastUpdated: "\u66F4\u65B0\u4E8E {time}",
  usageKpiTotal: "\u603B Token",
  usageKpiExact: "\u7CBE\u786E {count} tokens",
  usageKpiInputOutput: "\u8F93\u5165 / \u8F93\u51FA",
  usageKpiCache: "\u7F13\u5B58\u8BFB\u53D6 / \u5199\u5165",
  usageKpiCacheHit: "\u7F13\u5B58\u8BFB\u53D6\u5360\u6BD4 {percent}%",
  usageKpiActivity: "\u6D3B\u8DC3\u8303\u56F4",
  usageKpiModelsCount: "{count} \u4E2A\u6A21\u578B",
  usageKpiDaysCount: "{days} \u4E2A\u6D3B\u8DC3\u65E5",
  usageKpiAccountsCount: "{accounts} \u4E2A\u8D26\u53F7",
  usageKpiReasoning: "\u542B {count} \u63A8\u7406",
  usageKpiInputShort: "\u8F93\u5165",
  usageKpiOutputShort: "\u8F93\u51FA",
  usageKpiCacheReadShort: "\u8BFB\u53D6",
  usageKpiCacheWriteShort: "\u5199\u5165",
  usageHeatmapTitle: "\u6D3B\u8DC3\u70ED\u529B\u56FE",
  usageHeatmapSubtitle: "\u8FD1 26 \u5468\uFF08UTC\uFF09\xB7 \u70B9\u51FB\u65E5\u671F\u67E5\u770B\u5F53\u65E5\u660E\u7EC6",
  usageHeatmapLess: "\u5C11",
  usageHeatmapMore: "\u591A",
  usageHeatmapEmptyDay: "\u65E0\u7528\u91CF\u8BB0\u5F55",
  usageHeatmapSelectedDay: "{date}\uFF08UTC\uFF09",
  usageHeatmapClearDay: "\u6E05\u9664\u9009\u4E2D",
  usageHeatmapHint: "\u60AC\u505C\u6216\u70B9\u51FB\u4EFB\u610F\u65E5\u671F\u65B9\u5757\uFF0C\u67E5\u770B\u5F53\u65E5\u6309\u6A21\u578B\u4E0E\u670D\u52A1\u5546\u62C6\u5206\u7684 Token \u660E\u7EC6\u3002",
  usageHeatmapPeakDay: "\u5CF0\u503C\u5355\u65E5",
  usageHeatmapAvgDay: "\u6D3B\u8DC3\u65E5\u5747",
  usageHeatmapActiveDays: "\u6D3B\u8DC3\u5929\u6570\uFF0826 \u5468\uFF09",
  usageTrendTitle: "\u6BCF\u65E5 Token \u8D8B\u52BF",
  usageTrendSubtitle: "\u6309 Token \u7C7B\u578B\u5806\u53E0\uFF08UTC\uFF09",
  usageTrendEmpty: "\u5F53\u524D\u65F6\u95F4\u8303\u56F4\u5185\u6682\u65E0\u7528\u91CF\u6570\u636E\u3002",
  usageLegendInput: "\u8F93\u5165",
  usageLegendOutput: "\u8F93\u51FA",
  usageLegendCacheRead: "\u7F13\u5B58\u8BFB\u53D6",
  usageLegendCacheWrite: "\u7F13\u5B58\u5199\u5165",
  usageDistributionTitle: "\u7528\u91CF\u5206\u5E03",
  usageByModel: "\u6309\u6A21\u578B",
  usageByProvider: "\u6309\u670D\u52A1\u5546",
  usageDistributionEmpty: "\u5F53\u524D\u7B5B\u9009\u8303\u56F4\u5185\u6682\u65E0\u6A21\u578B\u6216\u670D\u52A1\u5546\u7528\u91CF\u3002",
  usageDistributionShowMore: "\u5C55\u5F00\u5176\u4F59 {count} \u9879",
  usageDistributionShowLess: "\u6536\u8D77",
  usageActiveWindowsTitle: "\u989D\u5EA6\u5468\u671F\u7EDF\u8BA1",
  usageActiveWindowsNote: "\u67F1\u72B6\uFF1A\u5468\u671F Token \u7528\u91CF\uFF08\u5DE6\u8F74\uFF09\xB7 \u6298\u7EBF\uFF1A\u989D\u5EA6\u6D88\u8017\u767E\u5206\u6BD4\uFF08\u53F3\u8F74\uFF09\u3002\u4E0E\u4E0A\u65B9\u53BB\u91CD\u540E\u7684\u6309\u65E5\u603B\u8BA1\u76F8\u4E92\u72EC\u7ACB\u3002",
  usageActiveWindowsEmpty: "\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u4E0B\u6682\u65E0\u989D\u5EA6\u5468\u671F\u8BB0\u5F55\u3002",
  usageCyclesFilterCurrent: "\u5F53\u524D\u5468\u671F\uFF08{count}\uFF09",
  usageCyclesFilterHistory: "\u5386\u53F2\u5468\u671F\uFF08{count}\uFF09",
  usageCyclesFilterAll: "\u5168\u90E8\u5468\u671F\uFF08{count}\uFF09",
  usageCyclesKindAll: "\u5168\u90E8\uFF08{count}\uFF09",
  usageCyclesKind5h: "5 \u5C0F\u65F6\uFF08{count}\uFF09",
  usageCyclesKindWeekly: "\u6BCF\u5468\uFF08{count}\uFF09",
  usageCyclesLegendTokens: "\u5468\u671F Token \u7528\u91CF",
  usageCyclesLegendActive: "\u5F53\u524D\u8FDB\u884C\u4E2D",
  usageCyclesLegendQuota: "\u989D\u5EA6\u6D88\u8017 %",
  usageCyclesLegendNa: "\u672A\u91C7\u96C6 %",
  usageCyclesAxisTokens: "Token \u7528\u91CF",
  usageCyclesAxisQuota: "\u989D\u5EA6 %",
  usageCyclesActiveStripLabel: "\u8FDB\u884C\u4E2D",
  usageCyclesInspectorHint: "\u70B9\u51FB\u4EFB\u610F\u5468\u671F\u67F1\u72B6\u6761\u6216\u4E0A\u65B9\u8FDB\u884C\u4E2D\u80F6\u56CA\uFF0C\u56FA\u5B9A\u67E5\u770B\u8BE5\u5468\u671F\u7684\u5B8C\u6574\u6A21\u578B\u5360\u6BD4\u4E0E\u989D\u5EA6\u8BE6\u60C5\u3002",
  usageCyclesClearSelection: "\u6E05\u9664\u9009\u4E2D",
  usageCycleTokensLabel: "\u672C\u5468\u671F\u7528\u91CF",
  usageCycleQuotaLabel: "\u989D\u5EA6\u6D88\u8017",
  usageCycleQuotaUsed: "\u5DF2\u7528 {percent}%",
  usageCycleQuotaPeak: "\u5CF0\u503C {percent}%",
  usageCycleQuotaNa: "\u672A\u91C7\u96C6\u989D\u5EA6\u5360\u6BD4",
  usageCycleResetsIn: "{time} \u540E\u91CD\u7F6E",
  usageWindowStatusOpen: "\u8FDB\u884C\u4E2D",
  usageWindowStatusClosed: "\u5DF2\u7ED3\u675F",
  usageWindowStatusEndedEarly: "\u63D0\u524D\u7ED3\u675F",
  usageWindowResetAt: "{date} \u91CD\u7F6E",
  usageEmptyDashboard: "\u5C1A\u65E0\u8BA2\u9605\u7528\u91CF\u8BB0\u5F55\u3002",
  usageEmptyDashboardHint: "\u4F7F\u7528\u5DF2\u8FDE\u63A5\u7684 Codex\u3001Claude\u3001Grok \u6216 Antigravity \u6A21\u578B\u5F00\u59CB\u5BF9\u8BDD\u540E\uFF0CToken \u6D88\u8017\u5C06\u81EA\u52A8\u5728\u6B64\u7EDF\u8BA1\u3002",
  usageEmptyDashboardCleared: "\u7528\u91CF\u5386\u53F2\u5DF2\u6E05\u7A7A\u3002\u7EE7\u7EED\u4F7F\u7528\u5DF2\u8FDE\u63A5\u7684\u8BA2\u9605\u6A21\u578B\u540E\uFF0C\u65B0\u7684\u7528\u91CF\u5C06\u81EA\u52A8\u663E\u793A\u5728\u6B64\u5904\u3002",
  usageEmptyFilter: "\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u4E0B\u6682\u65E0\u7528\u91CF\u8BB0\u5F55\u3002",
  usageEmptyResetFilter: "\u67E5\u770B\u5168\u90E8\u7528\u91CF",
  usageClearOpen: "\u6E05\u7A7A\u5386\u53F2\u2026",
  usageClearAllProviders: "\u5168\u90E8\u670D\u52A1\u5546",
  usageClearScopeLabel: "\u6E05\u7A7A\u8303\u56F4",
  usageTitle: "\u7528\u91CF",
  usageGeminiModels: "Gemini \u6A21\u578B",
  usageClaudeGptModels: "Claude \u548C GPT \u6A21\u578B",
  usageArgon: "Gemini 4 Argon",
  usageWeeklyLimit: "\u6BCF\u5468\u9650\u989D",
  usageFiveHourLimit: "5 \u5C0F\u65F6\u9650\u989D",
  usageRemaining: "\u5269\u4F59 {percent}%",
  usageResetsIn: "{time} \u540E\u91CD\u7F6E",
  usageRefresh: "\u5237\u65B0",
  usageLoading: "\u7528\u91CF\u52A0\u8F7D\u4E2D\u2026",
  usageEmpty: "\u670D\u52A1\u5546\u672A\u8FD4\u56DE\u4EFB\u4F55\u7528\u91CF\u7A97\u53E3\u3002",
  usageNoVisibleModels: "\u5F53\u524D\u9009\u4E2D\u7684\u6A21\u578B\u6CA1\u6709\u53EF\u663E\u793A\u7684\u7528\u91CF\u7A97\u53E3\u3002",
  usageError: "\u7528\u91CF\u67E5\u8BE2\u5931\u8D25\uFF1A{message}",
  usageSession: "5 \u5C0F\u65F6\u7A97\u53E3",
  usageWeekly: "\u6BCF\u5468",
  usageWindow: "\u7A97\u53E3",
  usageResets: "{date} \u91CD\u7F6E",
  usagePlan: "\u8BA1\u5212\uFF1A{plan}",
  creditsBalance: "\u5269\u4F59 credits\uFF1A{balance}",
  creditsUnlimited: "credits\uFF1A\u65E0\u9650\u5236",
  creditsAvailableUnknown: "\u4ECD\u6709\u53EF\u7528 credits",
  creditsOverage: "credits \u6D88\u8D39\u5DF2\u8FBE\u4E0A\u9650",
  resetCreditAvailable: "\u53EF\u7528 1 \u6B21\u91CD\u7F6E",
  resetCreditsAvailable: "\u53EF\u7528 {count} \u6B21\u91CD\u7F6E",
  resetCreditsError: "\u7528\u91CF\u9650\u5236\u91CD\u7F6E\u67E5\u8BE2\u5931\u8D25\uFF1A{message}",
  resetUseButton: "\u4F7F\u7528\u5B8C\u6574\u91CD\u7F6E\u2026",
  resetUseChecking: "\u6B63\u5728\u68C0\u67E5\u2026",
  resetUseGuard: "\u6BCF\u5468\u7528\u91CF\u8FBE\u5230 80% \u540E\u624D\u53EF\u4F7F\u7528\u6B64\u91CD\u7F6E\u3002",
  resetUseRestart: "\u7F3A\u5C11\u91CD\u7F6E\u8BE6\u60C5\u3002\u8BF7\u91CD\u542F DSH\u3001\u91CD\u65B0\u52A0\u8F7D\u9875\u9762\u5E76\u5237\u65B0\u7528\u91CF\u3002",
  resetUseRefresh: "\u8BF7\u5237\u65B0\u7528\u91CF\u4EE5\u9A8C\u8BC1\u5F53\u524D\u9650\u5236\u548C\u91CD\u7F6E\u53EF\u7528\u6027\u3002",
  resetUseReady: "\u4F7F\u7528\u6B64\u6700\u65E9\u5230\u671F\u7684\u91CD\u7F6E\u989D\u5EA6\uFF0C\u64CD\u4F5C\u524D\u9700\u8981\u786E\u8BA4\u3002",
  resetUseConfirmTitle: "\u786E\u8BA4\u5B8C\u6574\u91CD\u7F6E",
  resetUseWarning: "\u5C06\u6D88\u8017\u4E00\u6B21\u989D\u5EA6\u5E76\u91CD\u7F6E\u6BCF\u5468\u548C 5 \u5C0F\u65F6\u9650\u5236\uFF0C\u65E0\u6CD5\u64A4\u9500\u3002\u786E\u8BA4\u5C06\u5728 60 \u79D2\u540E\u8FC7\u671F\u3002",
  resetUseAcknowledge: "\u6211\u7406\u89E3\u5C06\u6D88\u8017\u4E00\u6B21\u989D\u5EA6\u3002",
  resetUseConfirm: "\u6D88\u8017\u4E00\u6B21\u91CD\u7F6E",
  resetUseSuccess: "\u91CD\u7F6E\u5DF2\u786E\u8BA4\uFF0C\u7528\u91CF\u5DF2\u5237\u65B0\u3002",
  resetCreditExpires: "{date} \u5230\u671F",
  resetCreditExpiryUnknown: "\u5230\u671F\u65F6\u95F4\u4E0D\u53EF\u7528",
  modelDefaultsTitle: "\u9ED8\u8BA4\u63A8\u7406\u6863",
  modelDefaultsHint: "\u5207\u6362\u5230\u8BE5\u6A21\u578B\u65F6\uFF0C\u6A21\u578B\u9009\u62E9\u5668\u4F1A\u9884\u9009\u6B64\u6863\u4F4D\uFF1B\u6CA1\u6709\u63A8\u7406\u6863\u7684\u6A21\u578B\u59CB\u7EC8\u8DDF\u968F\u670D\u52A1\u5546\u9ED8\u8BA4\u3002",
  modelDefaultsFollowProvider: "\u8DDF\u968F\u670D\u52A1\u5546",
  modelDefaultsNoLevels: "{count} \u4E2A\u6A21\u578B\u672A\u58F0\u660E\u63A8\u7406\u6863\uFF0C\u59CB\u7EC8\u8DDF\u968F\u670D\u52A1\u5546\u9ED8\u8BA4\u3002",
  modelDefaultsLoading: "\u52A0\u8F7D\u6A21\u578B\u4E2D\u2026",
  modelDefaultsLoadFailed: "\u6A21\u578B\u52A0\u8F7D\u5931\u8D25\uFF1A{message}",
  modelDefaultsRetry: "\u91CD\u8BD5",
  modelDefaultsRefresh: "\u5237\u65B0\u6A21\u578B\u5217\u8868\uFF08\u5168\u90E8\u8BA2\u9605\uFF09",
  modelDefaultsSaving: "\u4FDD\u5B58\u4E2D\u2026",
  modelDefaultsSaveFailedNamed: "{model} \u4FDD\u5B58\u5931\u8D25\uFF1A{message}",
  modelDefaultsSummary: "{total} \u4E2A\u6A21\u578B \xB7 {configured} \u4E2A\u5DF2\u8986\u76D6",
  modelDefaultsSummaryNone: "{total} \u4E2A\u6A21\u578B \xB7 \u5168\u90E8\u8DDF\u968F\u670D\u52A1\u5546",
  modelDefaultsSummaryEmpty: "\u6CA1\u6709\u6A21\u578B\u58F0\u660E\u63A8\u7406\u6863",
  modelDefaultsFilterPlaceholder: "\u7B5B\u9009\u6A21\u578B",
  modelDefaultsFilterEmpty: "\u6CA1\u6709\u5339\u914D\u300C{query}\u300D\u7684\u6A21\u578B\u3002",
  modelDefaultsNoModels: "\u8FD9\u4E2A\u670D\u52A1\u5546\u6CA1\u6709\u62A5\u544A\u4EFB\u4F55\u6A21\u578B\u3002",
  modelDefaultsNoAccount: "\u8FD8\u6CA1\u6709\u8FDE\u63A5\u8D26\u53F7\u3002\u8BF7\u5148\u5728\u5361\u7247\u4E0A\u8FDE\u63A5\u4E00\u4E2A\u8D26\u53F7\u3002",
  modelDefaultsDiscoveryFailed: "\u6A21\u578B\u5217\u8868\u53D1\u73B0\u5931\u8D25\u6216\u8D85\u65F6\u3002\u53EF\u4EE5\u70B9\u300C\u5237\u65B0\u300D\u91CD\u8BD5\u3002",
  generating: "\u6B63\u5728\u751F\u6210\u56FE\u7247\u2026",
  image: "\u56FE\u7247",
  viewImage: "\u67E5\u770B\u56FE\u7247",
  viewImageNamed: "\u67E5\u770B {name}",
  imageLoading: "\u52A0\u8F7D\u4E2D\u2026",
  imageLoadFailed: "\u91CD\u8BD5",
  imagePreview: "\u56FE\u7247\u9884\u89C8",
  imageClose: "\u5173\u95ED",
  generatingVideo: "\u6B63\u5728\u751F\u6210\u89C6\u9891\u2026",
  videoLoading: "\u89C6\u9891\u52A0\u8F7D\u4E2D\u2026",
  videoLoadFailed: "\u89C6\u9891\u52A0\u8F7D\u5931\u8D25\uFF1A{message}",
  quotaDisplay: "\u989D\u5EA6\u767E\u5206\u6BD4",
  quotaUsed: "\u5DF2\u7528\uFF08\u9ED8\u8BA4\uFF09",
  quotaRemaining: "\u5269\u4F59",
  settingsHelpLabel: "\u5173\u4E8E{setting}",
  quotaDisplayHint: "\u5E94\u7528\u4E8E\u8BBE\u7F6E\u9875\u548C\u72B6\u6001\u680F\uFF0C\u4E0E\u9690\u85CF\u9009\u9879\u72EC\u7ACB\u3002\u544A\u8B66\u989C\u8272\u59CB\u7EC8\u8868\u793A\u7528\u91CF\u504F\u9AD8\u3002",
  quotaUsedPercent: "\u5DF2\u7528 {percent}%",
  quotaRemainingPercent: "\u5269\u4F59 {percent}%",
  quotaUnknown: "\u989D\u5EA6\u672A\u77E5",
  quotaStale: "\u6700\u540E\u5DF2\u77E5\u989D\u5EA6\uFF08\u5DF2\u8FC7\u671F\uFF09",
  quotaRefreshFailed: "\u6700\u540E\u5DF2\u77E5\u989D\u5EA6\uFF1B\u5237\u65B0\u6682\u4E0D\u53EF\u7528",
  quotaUnsupported: "\u6B64\u670D\u52A1\u5546\u4E0D\u652F\u6301\u989D\u5EA6\u67E5\u8BE2\u3002",
  quotaFailedNoData: "\u989D\u5EA6\u5237\u65B0\u5931\u8D25\uFF0C\u6682\u65E0\u5386\u53F2\u989D\u5EA6\u6570\u636E\u3002",
  quotaReceivedAt: "\u6536\u5230\u54CD\u5E94\uFF1A{date}\uFF1B\u672A\u63D0\u4F9B\u989D\u5EA6\u66F4\u65B0\u65F6\u95F4\u3002\u6536\u5230\u54CD\u5E94\u4E0D\u4EE3\u8868\u989D\u5EA6\u5DF2\u5237\u65B0\u3002",
  quotaUpdateTimeMissing: "\u672A\u63D0\u4F9B\u989D\u5EA6\u66F4\u65B0\u65F6\u95F4\u3002",
  quotaFetchedAt: "\u83B7\u53D6\u65F6\u95F4\uFF1A{date}",
  quotaRetryAt: "\u53EF\u91CD\u8BD5\u65F6\u95F4\uFF1A{date}",
  quotaSignedIn: "{count} \u4E2A\u5DF2\u767B\u5F55\u8D26\u53F7",
  quotaDefaultAccount: "\u9ED8\u8BA4\u8D26\u53F7",
  quotaAccountsHint: "\u5DF2\u767B\u5F55\u8D26\u53F7\u4E0D\u4E00\u5B9A\u5C5E\u4E8E\u5F53\u524D\u6A21\u578B\u7684\u8D26\u53F7\u6C60\u3002\u9ED8\u8BA4\u8D26\u53F7\u4E0D\u4EE3\u8868\u672C\u4F1A\u8BDD\u5B9E\u9645\u670D\u52A1\u8D26\u53F7\u3002",
  quotaExpiredWindow: "\u91CD\u7F6E\u65F6\u95F4\u5DF2\u8FC7\uFF0C\u7B49\u5F85\u5237\u65B0",
  usageBadgeTitle: "\u8BA2\u9605\u7528\u91CF",
  usageBadgeDisplay: "\u72B6\u6001\u680F\u989D\u5EA6\u663E\u793A",
  usageBadgeDisplayRecent: "\u4EC5\u663E\u793A\u5F53\u524D\u8BA2\u9605",
  usageBadgeDisplayHidden: "\u4E0D\u663E\u793A",
  usageBadgeDisplayHint: "\u81EA\u52A8\u4FDD\u5B58\u5230\u5F53\u524D\u6D4F\u89C8\u5668\u3002\u72B6\u6001\u680F\u6700\u591A\u663E\u793A\u4E00\u5BB6\uFF0C\u4E14\u4EC5\u5F53\u4F1A\u8BDD\u4F7F\u7528\u8BA2\u9605\u6A21\u578B\u65F6\u663E\u793A\uFF1B\u5207\u5230\u975E\u8BA2\u9605\u6A21\u578B\u5373\u9690\u85CF\uFF0C\u4E0D\u4FDD\u7559\u4E0A\u4E00\u6B21\u7684\u8BA2\u9605\u3002\u5173\u95ED\u4E0D\u5F71\u54CD\u672C\u9875\u7684\u989D\u5EA6\u8BE6\u60C5\u3002",
  usageBadgeDisplaySaveFailed: "\u663E\u793A\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6D4F\u89C8\u5668\u5B58\u50A8\u6743\u9650\u3002",
  sidebarEntry: "\u5DE6\u4FA7\u8FB9\u680F\u5165\u53E3",
  sidebarEntryShown: "\u663E\u793A\uFF08\u9ED8\u8BA4\uFF09",
  sidebarEntryHidden: "\u4E0D\u663E\u793A",
  sidebarEntryHint: "\u81EA\u52A8\u4FDD\u5B58\u5230\u5F53\u524D\u6D4F\u89C8\u5668\u3002\u5173\u95ED\u540E\u53EA\u9690\u85CF\u4FA7\u8FB9\u680F\u90A3\u4E00\u884C\uFF1B\u8BBE\u7F6E \u2192 \u8BA2\u9605 \u4ECD\u7136\u4FDD\u7559\uFF0C\u53EF\u968F\u65F6\u4ECE\u672C\u9875\u6253\u5F00\u7528\u91CF\u770B\u677F\u3002",
  openUsageDashboard: "\u6253\u5F00\u7528\u91CF\u770B\u677F",
  usageBadgeAllCodexExhausted: "\u5F53\u524D\u663E\u793A\u7684 Codex \u8D26\u53F7\u8BA2\u9605\u7A97\u53E3\u5747\u5DF2\u8017\u5C3D\uFF0C\u4E14\u6CA1\u6709\u5269\u4F59 credits\u3002\u6A21\u578B\u8D26\u53F7\u6C60\u4F1A\u8DF3\u8FC7\u8FD9\u4E9B\u8D26\u53F7\uFF0C\u6CA1\u6709\u5269\u4F59\u5019\u9009\u65F6\u505C\u6B62\u8BF7\u6C42\u3002\u6B64\u63D0\u793A\u57FA\u4E8E\u7F13\u5B58\u7528\u91CF\uFF1B\u8865\u5145 credits \u6216\u4F7F\u7528\u91CD\u7F6E\u5361\u540E\uFF0C\u8BF7\u5728\u8BBE\u7F6E \u2192 \u8BA2\u9605\u4E2D\u5237\u65B0\u5BF9\u5E94\u8D26\u53F7\uFF0C\u67E5\u8BE2\u5931\u8D25\u65F6\u66F4\u65B0\u53EF\u80FD\u5EF6\u8FDF\u3002",
  usageBadgeCodexCreditsFallback: "\u5F53\u524D\u663E\u793A\u7684 Codex \u8D26\u53F7\u8BA2\u9605\u7A97\u53E3\u5747\u5DF2\u7528\u5B8C\uFF08100%\uFF09\u3002\u4ECD\u6709\u5269\u4F59 credits \u7684\u8D26\u53F7\u4F1A\u7EE7\u7EED\u4F7F\u7528\uFF0C\u8BF7\u6C42\u5C06\u6D88\u8017\u8FD9\u4E9B credits\u3002\u6B64\u63D0\u793A\u57FA\u4E8E\u7F13\u5B58\u7528\u91CF\uFF1B\u5982\u4E0E\u5B9E\u9645\u4E0D\u7B26\uFF0C\u8BF7\u5728\u8BBE\u7F6E \u2192 \u8BA2\u9605\u4E2D\u5237\u65B0\u3002",
  usageBadgeCurrent: "\u5F53\u524D",
  usageBadgeModelCount: "{count} \u4E2A\u6A21\u578B\u914D\u989D",
  usageBadgeModelUnavailable: "\u5F53\u524D\u6A21\u578B\u6682\u65E0\u914D\u989D\u6570\u636E",
  usageBadgeMoreWindows: "\u66F4\u591A\u914D\u989D\u7A97\u53E3\uFF08{count}\uFF09",
  speed: "\u901F\u5EA6",
  speedStandard: "\u6807\u51C6",
  speedStandardDescription: "\u9ED8\u8BA4\u901F\u5EA6",
  speedFast: "\u5FEB\u901F",
  speedFastDescription: "\u7EA6 1.5 \u500D\u901F\u5EA6\uFF0C\u6D88\u8017\u66F4\u591A\u7528\u91CF",
  commandFast: "\u5207\u6362 Codex \u901F\u5EA6\u6863\uFF08\u6807\u51C6/\u5FEB\u901F\uFF09",
  commandFastUnavailable: "\u5F53\u524D\u6A21\u578B\u4E0D\u652F\u6301\u5FEB\u901F\u6863\uFF1B/fast \u4EC5\u5BF9\u76EE\u5F55\u58F0\u660E\u4E86 fast tier \u7684 Codex \u6A21\u578B\u53EF\u7528",
  proxyTitle: "\u4EE3\u7406",
  proxyStatusNone: "\u63D2\u4EF6\u4EE3\u7406\u672A\u542F\u7528 \u2014\u2014 \u4F7F\u7528 DSH \u7F51\u7EDC\u8BBE\u7F6E\u3002",
  proxyStatusEnabled: "\u5DF2\u542F\u7528 \xB7 {url}",
  proxyStatusError: "\u914D\u7F6E\u9519\u8BEF\uFF1A{message}",
  proxyConfigure: "\u914D\u7F6E\u2026",
  proxyDialogTitle: "\u4EE3\u7406\u8BBE\u7F6E",
  proxyDialogClose: "\u5173\u95ED",
  proxyEnabled: "\u8BA9\u8BA2\u9605\u76F8\u5173\u8BF7\u6C42\u8D70\u4EE3\u7406",
  proxyUrl: "\u4EE3\u7406\u5730\u5740",
  proxyUrlPlaceholder: "http://localhost:7890",
  proxyUrlHint: "\u4EC5\u652F\u6301 HTTP/HTTPS \u4EE3\u7406\uFF08Clash/mihomo\u3001v2rayN \u7B49\uFF09\uFF1B\u4E0D\u652F\u6301 socks\u3002",
  proxyUsername: "\u7528\u6237\u540D\uFF08\u53EF\u9009\uFF09",
  proxyUsernamePlaceholder: "\u4EE3\u7406\u7528\u6237\u540D",
  proxyPassword: "\u5BC6\u7801",
  proxyPasswordPlaceholder: "\u7559\u7A7A\u5219\u4FDD\u7559\u5DF2\u4FDD\u5B58\u7684\u5BC6\u7801",
  proxyClearPassword: "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u5BC6\u7801",
  proxyBypass: "\u7ED5\u8FC7\u4E3B\u673A",
  proxyBypassPlaceholder: "127.0.0.1, localhost, *.example.com",
  proxyBypassHint: "\u9017\u53F7\u5206\u9694\u7684\u4E3B\u673A\u540D\uFF0C\u547D\u4E2D\u5219\u8DF3\u8FC7\u63D2\u4EF6\u4EE3\u7406\uFF0C\u4F7F\u7528 DSH \u7F51\u7EDC\u8BBE\u7F6E\u3002",
  proxyTest: "\u6D4B\u8BD5",
  proxyTesting: "\u6D4B\u8BD5\u4E2D\u2026",
  proxyTestOk: "\u6210\u529F \xB7 HTTP {status} \xB7 {ms} ms",
  proxyTestOkDirect: "\u6210\u529F\uFF08DSH \u7F51\u7EDC\u8BBE\u7F6E\uFF09\xB7 HTTP {status} \xB7 {ms} ms",
  proxyTestFail: "\u5931\u8D25\uFF1A{message}",
  proxySave: "\u4FDD\u5B58",
  proxyCancel: "\u53D6\u6D88",
  proxySaving: "\u4FDD\u5B58\u4E2D\u2026",
  proxyLoading: "\u4EE3\u7406\u8BBE\u7F6E\u52A0\u8F7D\u4E2D\u2026",
  proxyLoadFailed: "\u4EE3\u7406\u8BBE\u7F6E\u52A0\u8F7D\u5931\u8D25\uFF1A{message}",
  proxySaved: "\u5DF2\u4FDD\u5B58 \u2014\u2014 \u540E\u7EED\u8BF7\u6C42\u4F7F\u7528\u66F4\u65B0\u540E\u7684\u7F51\u7EDC\u8BBE\u7F6E\u3002",
  proxySaveFailed: "\u4FDD\u5B58\u5931\u8D25\uFF1A{message}",
  proxyNote: "DSH v0.1.3-alpha.1 \u5EFA\u8BAE\u4F7F\u7528\u5BBF\u4E3B\u7684 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY / NO_PROXY \u8BBE\u7F6E\uFF0C\u5E76\u5173\u95ED\u63D2\u4EF6\u4EE3\u7406\u3002\u6B64\u53EF\u9009\u8986\u76D6\u8BBE\u7F6E\u4E3A\u65E7\u7248\u5BBF\u4E3B\u53CA\u4EC5\u8BA2\u9605\u8BF7\u6C42\u4F7F\u7528\u72EC\u7ACB\u4EE3\u7406\u7684\u573A\u666F\u4FDD\u7559\u3002\u5173\u95ED\u6216\u7ED5\u8FC7\u63D2\u4EF6\u4EE3\u7406\u540E\u4F7F\u7528 DSH \u7F51\u7EDC\u8BBE\u7F6E\uFF0C\u4E0D\u4E00\u5B9A\u76F4\u8FDE\u3002\u4F5C\u7528\u4E8E token \u4EA4\u6362\u3001\u6A21\u578B API\u3001\u7528\u91CF\u548C\u5DE5\u5177\u8BF7\u6C42\uFF1B\u6D4F\u89C8\u5668 OAuth \u4F7F\u7528\u6D4F\u89C8\u5668/\u7CFB\u7EDF\u4EE3\u7406\u3002"
};

// plugins/subscriptions-upstream/lib/client/reset-action.js
function resetActionBlock(usage, now = Date.now()) {
  const weekly = usage.windows?.find((w) => w.kind === "weekly" && w.scope === void 0);
  if (!weekly || !Number.isFinite(weekly.usedPercent))
    return "resetUseRefresh";
  if (weekly.usedPercent < 80)
    return "resetUseGuard";
  if (weekly.resetsAt === void 0 || weekly.resetsAt <= now || usage.resetCreditsError)
    return "resetUseRefresh";
  if (!usage.resetCredits?.some((c) => c.id))
    return "resetUseRestart";
  if (!usage.resetCredits.some((c) => c.id && (c.expiresAt === void 0 || c.expiresAt > now)))
    return "resetUseRefresh";
  return void 0;
}

// plugins/subscriptions-upstream/lib/client/AntigravityQuotaSummary.js
var import_jsx_runtime2 = require("react/jsx-runtime");

// plugins/subscriptions-upstream/lib/antigravity-model-id.js
function antigravityModelId(id) {
  return id.replace(/^((?:gemini|claude|gpt-oss)-.+)-(?:low|medium|high|xhigh)$/, "$1");
}
function antigravitySelectionId(id, models) {
  if (models.some((model) => model.id === id))
    return id;
  const family = antigravityModelId(id);
  return models.some((model) => model.id === family) ? family : id;
}
function sameAntigravityModel(left, right) {
  return left !== void 0 && right !== void 0 && antigravityModelId(left) === antigravityModelId(right);
}
var ANTIGRAVITY_QUOTA_SCOPES = ["Gemini Models", "Claude and GPT models", "Gemini 4 Argon"];
function antigravityQuotaScope(value) {
  return ANTIGRAVITY_QUOTA_SCOPES.find((scope) => scope.toLowerCase() === value?.trim().toLowerCase());
}
function antigravityQuotaApplies(scope, model) {
  if (model === void 0)
    return false;
  switch (antigravityQuotaScope(scope)) {
    case "Gemini Models":
      return /^gemini-/.test(model);
    case "Claude and GPT models":
      return /^(?:claude-|gpt-oss-)/.test(model);
    case "Gemini 4 Argon":
      return /^gemini-4-argon(?:-|$)/.test(model);
    default:
      return sameAntigravityModel(scope, model);
  }
}

// plugins/subscriptions-upstream/lib/client/AntigravityQuotaSummary.js
function QuotaBar({ label, percent, color }) {
  const width = percent ?? 0;
  return (0, import_jsx_runtime2.jsx)("div", { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": width, style: { height: 4, borderRadius: 2, overflow: "hidden", background: "var(--dsw-alias-border-l2)", marginBottom: 2 }, children: (0, import_jsx_runtime2.jsx)("div", { style: { width: `${width}%`, height: "100%", borderRadius: 2, background: color } }) });
}
function resetDuration(at) {
  const minutes = Math.max(1, Math.ceil((at - Date.now()) / 6e4));
  const hours = Math.floor(minutes / 60);
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
function AntigravityQuotaSummary({ windows, t, mode }) {
  const selectedMode = useQuotaDisplayMode();
  const quotaMode = mode ?? selectedMode;
  const titles = ["usageGeminiModels", "usageClaudeGptModels", "usageArgon"];
  return (0, import_jsx_runtime2.jsxs)("div", { style: { display: "grid", gap: 22, paddingTop: 10 }, children: [ANTIGRAVITY_QUOTA_SCOPES.map((scope, index) => {
    const rows = windows.filter((window2) => window2.scope === scope).sort((a, b) => (a.kind === "weekly" ? 0 : 1) - (b.kind === "weekly" ? 0 : 1));
    if (!rows.length)
      return null;
    const title = t(titles[index]);
    return (0, import_jsx_runtime2.jsxs)("section", { "aria-label": title, children: [(0, import_jsx_runtime2.jsx)("h4", { style: { margin: "0 0 10px", fontSize: 13, fontWeight: 600 }, children: title }), (0, import_jsx_runtime2.jsx)("div", { style: { display: "grid", gap: 14 }, children: rows.map((window2, index2) => {
      const percent = quotaPercent(window2.usedPercent, quotaMode);
      const color = usageBarColor(window2.usedPercent);
      const label = t(window2.kind === "weekly" ? "usageWeeklyLimit" : "usageFiveHourLimit");
      return (0, import_jsx_runtime2.jsxs)("div", { style: { display: "grid", gap: 4 }, children: [(0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, fontSize: 12 }, children: [(0, import_jsx_runtime2.jsx)("span", { style: { color: "var(--dsw-alias-label-secondary)" }, children: label }), (0, import_jsx_runtime2.jsxs)("span", { style: { textAlign: "right", fontVariantNumeric: "tabular-nums", color }, children: [quotaText(window2.usedPercent, quotaMode, t), window2.resetsAt !== void 0 && (0, import_jsx_runtime2.jsx)("span", { style: { color: "var(--dsw-alias-label-tertiary)" }, children: ` \xB7 ${window2.resetsAt <= Date.now() ? t("quotaExpiredWindow") : resetDuration(window2.resetsAt)}` })] })] }), (0, import_jsx_runtime2.jsx)(QuotaBar, { label: `${title} \xB7 ${label}`, percent, color })] }, `${window2.kind}-${index2}`);
    }) })] }, scope);
  }), windows.filter((window2) => !antigravityQuotaScope(window2.scope)).map((window2, index) => {
    const percent = quotaPercent(window2.usedPercent, quotaMode);
    const color = usageBarColor(window2.usedPercent);
    const label = t(window2.kind === "weekly" ? "usageWeeklyLimit" : window2.kind === "session" ? "usageFiveHourLimit" : "usageWindow");
    return (0, import_jsx_runtime2.jsxs)("section", { "aria-label": `${window2.scope ?? ""} \xB7 ${label}`, children: [(0, import_jsx_runtime2.jsx)("h4", { style: { margin: "0 0 10px", fontSize: 13, fontWeight: 600 }, children: window2.scope }), (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", gap: 16, fontSize: 12 }, children: [(0, import_jsx_runtime2.jsx)("span", { children: label }), (0, import_jsx_runtime2.jsx)("span", { style: { color }, children: quotaText(window2.usedPercent, quotaMode, t) })] }), (0, import_jsx_runtime2.jsx)("div", { style: { marginTop: 4 }, children: (0, import_jsx_runtime2.jsx)(QuotaBar, { label: `${window2.scope ?? ""} \xB7 ${label}`, percent, color }) }), window2.resetsAt !== void 0 && (0, import_jsx_runtime2.jsx)("div", { style: { marginTop: 4, textAlign: "right", fontSize: 12, color: "var(--dsw-alias-label-tertiary)" }, children: window2.resetsAt <= Date.now() ? t("quotaExpiredWindow") : t("usageResetsIn", { time: resetDuration(window2.resetsAt) }) })] }, `model-${index}`);
  })] });
}

// plugins/subscriptions-upstream/lib/client/usage-window-filter.js
function visibleUsageWindows(provider, windows, visibleModels) {
  const all = windows ?? [];
  if (provider !== "antigravity" || visibleModels === void 0)
    return all;
  return all.filter((window2) => !window2.scope || antigravityQuotaScope(window2.scope) || visibleModels.some((model) => antigravityQuotaApplies(window2.scope, model)));
}

// plugins/subscriptions-upstream/lib/client/ProviderAccountManager.js
var import_jsx_runtime8 = require("react/jsx-runtime");
var import_react5 = require("react");

// plugins/subscriptions-upstream/lib/client/subscriptions-rpc.js
var SUBSCRIPTIONS_AUTH_CHANNEL = "/api";
var SUBSCRIPTIONS_AUTH_PREFIX = "subscriptions-auth.";
var SubscriptionsAuthError = class extends Error {
};
async function callSubscriptionsAuth(rpc, endpoint, payload) {
  const request = payload;
  const usageKey = endpoint === "usage" && request?.provider && request.account ? `${request.provider}:${request.account}` : void 0;
  let result;
  try {
    result = await rpc.call(SUBSCRIPTIONS_AUTH_CHANNEL, `${SUBSCRIPTIONS_AUTH_PREFIX}${endpoint}`, payload);
  } catch (error) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(error instanceof Error ? error.message : String(error));
  }
  if (!result.ok) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(result.error.message);
  }
  let value = result.value;
  if (usageKey) {
    value = { ...value, receivedAt: Date.now() };
    publishUsage(rpc, usageKey, value);
  }
  if (endpoint === "status") {
    const status = result.value;
    retainUsageAccounts(rpc, new Set(Object.entries(status.providers).flatMap(([provider, state]) => state.accounts.map((account) => `${provider}:${account.key}`))));
  }
  return value;
}

// plugins/subscriptions-upstream/lib/client/account-preferences.js
function accountPoolSelection(account, models, provider) {
  const selected = account.poolModels ?? models.map((model) => model.id);
  return new Set(provider === "antigravity" ? selected.map((id) => antigravitySelectionId(id, models)) : selected);
}
function accountModelRows(account, preferences, provider) {
  const known = new Set(account.models.map((model) => model.id));
  return [
    ...account.models.map((model) => ({ ...model, unavailable: false })),
    ...[...accountPoolSelection(preferences, account.models, provider)].filter((id) => !known.has(id)).map((id) => ({ id, name: id, unavailable: true }))
  ];
}
function mergeLatestAccounts(draft, latest) {
  const { accounts: _stale, ...settings } = draft;
  return { ...settings, ...latest.accounts === void 0 ? {} : { accounts: latest.accounts } };
}
function mergeAccountChanges(latest, changes) {
  return { ...latest, accounts: { ...latest.accounts, ...changes } };
}

// plugins/subscriptions-upstream/lib/client/ProviderModelEditor.js
var import_jsx_runtime6 = require("react/jsx-runtime");
var import_react3 = require("react");

// plugins/subscriptions-upstream/lib/client/model-filter.js
function modelListState(total, matched) {
  if (total === 0)
    return "provider-empty";
  return matched === 0 ? "filter-empty" : "rows";
}
function savedModelIds(visibleModels, displayNames, subagentSpeeds = void 0) {
  return [.../* @__PURE__ */ new Set([...visibleModels ?? [], ...Object.keys(displayNames ?? {}), ...Object.keys(subagentSpeeds ?? {})])];
}
function modelEditorNotice(accounts) {
  if (accounts.length === 0)
    return "noAccount";
  return accounts.every((account) => account.unavailable === true) ? "discoveryFailed" : "noModels";
}
var NOTICE_KEYS = {
  noAccount: "modelDefaultsNoAccount",
  discoveryFailed: "modelDefaultsDiscoveryFailed",
  noModels: "modelDefaultsNoModels"
};
function modelEditorState(input) {
  return {
    listState: modelListState(input.discovered + input.saved, input.matched),
    noticeKey: NOTICE_KEYS[modelEditorNotice(input.accounts)]
  };
}
function formatWindowLabel(tokens) {
  if (tokens === void 0)
    return "";
  if (tokens >= 1e6 && tokens % 1e6 === 0)
    return `${tokens / 1e6}M`;
  if (tokens >= 1e3 && tokens % 1e3 === 0)
    return `${tokens / 1e3}K`;
  return String(tokens);
}
function contextWindowTiers(model) {
  return (model.contextWindowOptions ?? []).filter((tier) => tier !== model.defaultContextWindow);
}
function contextWindowChoice(saved, model) {
  const tiers = contextWindowTiers(model);
  const trimmed = saved.trim();
  const savedValue = trimmed === "" ? void 0 : Number(trimmed);
  if (savedValue === void 0 || !Number.isSafeInteger(savedValue) || savedValue <= 0)
    return { value: "", tiers };
  if (savedValue === model.defaultContextWindow)
    return { value: "", tiers };
  if (tiers.includes(savedValue))
    return { value: String(savedValue), tiers };
  return { value: String(savedValue), tiers, unavailable: savedValue };
}
function pruneDefaultContextOverrides(windows, models) {
  const defaults = new Map(models.map((model) => [model.id, model.defaultContextWindow]));
  const kept = /* @__PURE__ */ Object.create(null);
  for (const [model, value] of Object.entries(windows)) {
    if (defaults.get(model) === value)
      continue;
    kept[model] = value;
  }
  return kept;
}

// plugins/subscriptions-upstream/lib/client/SettingHelp.js
var import_jsx_runtime3 = require("react/jsx-runtime");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
function SettingHelp({ title, hint, t, portal = true }) {
  return (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: hint, side: "bottom", portal, openOnClick: true, maxWidth: 340, children: (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-subscription-setting-help", "aria-label": t("settingsHelpLabel", { setting: title }), children: (0, import_jsx_runtime3.jsxs)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", children: [(0, import_jsx_runtime3.jsx)("circle", { cx: "8", cy: "8", r: "6.25", stroke: "currentColor", strokeWidth: "1.3" }), (0, import_jsx_runtime3.jsx)("path", { d: "M8 7v4M8 4.75v.1", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })] }) }) });
}

// plugins/subscriptions-upstream/lib/client/ProviderRefreshButton.js
var import_jsx_runtime5 = require("react/jsx-runtime");

// plugins/subscriptions-upstream/lib/client/ProviderActionIcon.js
var import_jsx_runtime4 = require("react/jsx-runtime");
function ProviderActionIcon({ icon }) {
  return (0, import_jsx_runtime4.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: icon === "add" ? (0, import_jsx_runtime4.jsx)("path", { d: "M12 5v14M5 12h14" }) : icon === "refresh" ? (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [(0, import_jsx_runtime4.jsx)("path", { d: "M20 7v5h-5M4 17v-5h5" }), (0, import_jsx_runtime4.jsx)("path", { d: "M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2" })] }) : (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [(0, import_jsx_runtime4.jsx)("path", { d: "M10 3h4l.6 2.6 1.5.9 2.6-.8 2 3.5-2 1.8v2l2 1.8-2 3.5-2.6-.8-1.5.9L14 21h-4l-.6-2.6-1.5-.9-2.6.8-2-3.5 2-1.8v-2l-2-1.8 2-3.5 2.6.8 1.5-.9z" }), (0, import_jsx_runtime4.jsx)("circle", { cx: "12", cy: "12", r: "2.7" })] }) });
}

// plugins/subscriptions-upstream/lib/client/ProviderRefreshButton.js
function ProviderRefreshButton({ label, disabled, onClick }) {
  return (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "dsh-subscription-quiet", style: { gap: 6, marginLeft: "auto" }, disabled, onClick, children: [(0, import_jsx_runtime5.jsx)(ProviderActionIcon, { icon: "refresh" }), label] });
}

// plugins/subscriptions-upstream/lib/client/ProviderModelEditor.js
var border = "0.5px solid var(--dsw-alias-border-l2, #ddd)";
var actions = { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" };
function ToolIcon({ tool }) {
  return (0, import_jsx_runtime6.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "0 0 auto", marginTop: 2 }, children: tool === "image_generate" ? (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }), (0, import_jsx_runtime6.jsx)("circle", { cx: "8", cy: "9", r: "1.5" }), (0, import_jsx_runtime6.jsx)("path", { d: "m4 18 5-5 3 3 3-4 5 6" })] }) : tool === "video_generate" ? (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("rect", { x: "3", y: "5", width: "13", height: "14", rx: "2" }), (0, import_jsx_runtime6.jsx)("path", { d: "m16 10 5-3v10l-5-3z" })] }) : tool === "web_search" ? (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("circle", { cx: "12", cy: "12", r: "9" }), (0, import_jsx_runtime6.jsx)("path", { d: "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" })] }) : (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("path", { d: "M5 4 19 20M19 4 5 20" }), (0, import_jsx_runtime6.jsx)("circle", { cx: "18", cy: "18", r: "3" }), (0, import_jsx_runtime6.jsx)("path", { d: "m20.2 20.2 1.8 1.8" })] }) });
}
var ProviderModelEditor = (0, import_react3.forwardRef)(function ProviderModelEditor2({ provider, rpc, t, disabled = false, globalContextWindow, onDirtyChange }, ref) {
  const [catalog, setCatalog] = (0, import_react3.useState)();
  const [draft, setDraft] = (0, import_react3.useState)({});
  const [contexts, setContexts] = (0, import_react3.useState)({});
  const [efforts, setEfforts] = (0, import_react3.useState)({});
  const [query, setQuery] = (0, import_react3.useState)("");
  const [expanded, setExpanded] = (0, import_react3.useState)(() => /* @__PURE__ */ new Set());
  const [revealedInvalidModel, setRevealedInvalidModel] = (0, import_react3.useState)();
  const [editingName, setEditingName] = (0, import_react3.useState)();
  const idPrefix = (0, import_react3.useId)();
  const [busy, setBusy] = (0, import_react3.useState)(false);
  const [dirty, setDirty] = (0, import_react3.useState)(false);
  const [error, setError] = (0, import_react3.useState)("");
  const generation = (0, import_react3.useRef)(0);
  (0, import_react3.useEffect)(() => () => {
    generation.current++;
  }, []);
  (0, import_react3.useEffect)(() => {
    onDirtyChange?.(dirty);
  }, [dirty]);
  function reset(data) {
    setCatalog(data);
    setExpanded(/* @__PURE__ */ new Set());
    setRevealedInvalidModel(void 0);
    setDraft(data.settings);
    setEfforts(Object.fromEntries(data.models.map((model) => [model.id, model.configured ?? ""])));
    setContexts(Object.fromEntries(Object.entries(data.settings.contextWindows ?? {}).map(([id, value]) => [id, String(value)])));
    setDirty(false);
  }
  async function load(force = false) {
    const request = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const data = await callSubscriptionsAuth(rpc, "providerSettings", { provider, force });
      if (generation.current === request)
        reset(data);
    } catch (error2) {
      if (generation.current === request)
        setError(String(error2 instanceof Error ? error2.message : error2));
    } finally {
      if (generation.current === request)
        setBusy(false);
    }
  }
  function edit(next) {
    setDraft(next);
    setDirty(true);
  }
  function hasGrokContextOverride(model) {
    const saved = Object.hasOwn(draft.contextWindows ?? {}, model.id) ? draft.contextWindows[model.id] : void 0;
    return saved !== void 0 && saved !== model.defaultContextWindow;
  }
  function grokContextPicker(model) {
    const choice = contextWindowChoice(contexts[model.id] ?? "", model);
    return (0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime6.jsxs)("label", { style: actions, children: [t("modelsContextWindow"), (0, import_jsx_runtime6.jsxs)("select", { "aria-label": `${model.name} ${t("modelsContextWindow")}`, value: choice.value, onChange: (event) => {
      setContexts({ ...contexts, [model.id]: event.target.value });
      setDirty(true);
    }, children: [(0, import_jsx_runtime6.jsx)("option", { value: "", children: t("modelsContextFollow", { default: formatWindowLabel(model.defaultContextWindow) }) }), choice.tiers.map((tier) => (0, import_jsx_runtime6.jsx)("option", { value: String(tier), children: formatWindowLabel(tier) }, tier)), choice.unavailable !== void 0 && (0, import_jsx_runtime6.jsx)("option", { value: String(choice.unavailable), disabled: true, children: t("modelsContextUnavailableOption", { value: formatWindowLabel(choice.unavailable) }) })] })] }), (0, import_jsx_runtime6.jsx)("small", { children: t("modelsContextBounds", {
      default: formatWindowLabel(model.defaultContextWindow),
      max: formatWindowLabel(model.maxContextWindow)
    }) })] });
  }
  (0, import_react3.useEffect)(() => {
    void load();
  }, [provider, rpc]);
  (0, import_react3.useImperativeHandle)(ref, () => ({
    collect() {
      if (!catalog || !dirty)
        return { efforts: [] };
      const windows = /* @__PURE__ */ Object.create(null);
      for (const [model, text] of Object.entries(contexts)) {
        if (!text.trim())
          continue;
        const value = Number(text);
        if (!/^\d+$/.test(text.trim()) || !Number.isSafeInteger(value) || value <= 0) {
          setExpanded((previous) => new Set(previous).add(model));
          setRevealedInvalidModel(model);
          setError(t("modelsContextInvalid", { model }));
          return void 0;
        }
        windows[model] = value;
      }
      setError("");
      setRevealedInvalidModel(void 0);
      const keptWindows = provider === "grok" ? pruneDefaultContextOverrides(windows, catalog.models) : windows;
      const { accounts: _accounts, ...settings } = { ...draft, ...provider === "codex" || provider === "grok" ? { contextWindows: keptWindows } : {} };
      return {
        settings,
        efforts: catalog.models.flatMap((model) => {
          const effort = efforts[model.id] ?? "";
          return effort === (model.configured ?? "") || !model.efforts?.length ? [] : [{ model: model.id, effort }];
        })
      };
    }
  }), [catalog, dirty, draft, contexts, efforts, provider]);
  const allModels = catalog?.models ?? [];
  const known = new Set(allModels.map((model) => model.id));
  const savedIds = savedModelIds(draft.visibleModels, draft.modelDisplayNames, draft.subagentSpeeds);
  const missing = savedIds.filter((id) => !known.has(id)).map((id) => ({ id, name: id }));
  const customName = (id) => Object.hasOwn(draft.modelDisplayNames ?? {}, id) ? draft.modelDisplayNames[id] : "";
  const editName = (id, value) => {
    const names = Object.assign(/* @__PURE__ */ Object.create(null), draft.modelDisplayNames);
    if (value.trim())
      names[id] = value;
    else
      delete names[id];
    edit({ ...draft, modelDisplayNames: names });
  };
  const displayName = (model) => customName(model.id).trim() || model.name;
  const models = [...allModels, ...missing].filter((model) => model.id === editingName || model.id === revealedInvalidModel || `${model.name} ${model.id} ${customName(model.id)}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => displayName(b).localeCompare(displayName(a), void 0, { sensitivity: "base", numeric: true }) || b.id.localeCompare(a.id));
  const editorState = modelEditorState({
    discovered: allModels.length,
    saved: missing.length,
    matched: models.length,
    accounts: catalog?.accounts ?? []
  });
  const selected = new Set(draft.visibleModels ?? allModels.map((model) => model.id));
  const modelDescriptionId = (id) => idPrefix + "-model-id-" + Array.from({ length: id.length }, (_, i) => id.charCodeAt(i).toString(16).padStart(4, "0")).join("");
  return (0, import_jsx_runtime6.jsxs)("div", { style: { borderTop: border, marginTop: 12, paddingTop: 12 }, children: [(0, import_jsx_runtime6.jsxs)("div", { style: { ...actions, gap: 4 }, children: [(0, import_jsx_runtime6.jsx)("h3", { style: { margin: 0 }, children: t("modelsEdit") }), (0, import_jsx_runtime6.jsx)(SettingHelp, { title: t("modelsEdit"), hint: t("modelsHint"), t, portal: false }), (0, import_jsx_runtime6.jsx)(ProviderRefreshButton, { label: t("usageRefresh"), disabled: busy || disabled || dirty, onClick: () => {
    void load(true);
  } }), busy && (0, import_jsx_runtime6.jsx)("span", { role: "status", children: t("modelDefaultsLoading") })] }), (0, import_jsx_runtime6.jsxs)("div", { style: { display: "grid", gap: 12, marginTop: 12 }, children: [error && (0, import_jsx_runtime6.jsx)("p", { role: "alert", children: error }), catalog && (0, import_jsx_runtime6.jsxs)("fieldset", { disabled: busy || disabled, style: { border: 0, padding: 0, margin: 0, minWidth: 0, display: "grid", gap: 12 }, children: [(0, import_jsx_runtime6.jsxs)("label", { children: [(0, import_jsx_runtime6.jsx)("input", { type: "checkbox", checked: draft.visibleModels === void 0, onChange: (event) => {
    const next = { ...draft };
    if (event.target.checked)
      delete next.visibleModels;
    else
      next.visibleModels = allModels.map((model) => model.id);
    edit(next);
  } }), " ", t("modelsAutomatic")] }), editorState.listState === "provider-empty" ? (0, import_jsx_runtime6.jsx)("p", { className: "dsh-subscription-hint", children: t(editorState.noticeKey) }) : (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime6.jsx)("input", { style: { flex: "1 1 180px" }, value: query, onChange: (event) => {
    setQuery(event.target.value);
    setRevealedInvalidModel(void 0);
  }, placeholder: t("modelDefaultsFilterPlaceholder"), "aria-label": t("modelDefaultsFilterPlaceholder") }), (0, import_jsx_runtime6.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: allModels.map((model) => model.id) }), children: t("modelsSelectAll") }), (0, import_jsx_runtime6.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: [] }), children: t("modelsSelectNone") })] }), (0, import_jsx_runtime6.jsxs)("div", { style: { maxHeight: 360, overflowY: "auto", display: "grid", gap: 0, alignContent: "start" }, children: [models.map((model) => (0, import_jsx_runtime6.jsxs)("div", { style: { borderBottom: expanded.has(model.id) ? border : "none", padding: expanded.has(model.id) ? "2px 2px 10px" : "2px", display: "grid", gap: expanded.has(model.id) ? 8 : 0 }, children: [(0, import_jsx_runtime6.jsxs)("div", { style: { ...actions, flexWrap: "nowrap", minWidth: 0 }, children: [(0, import_jsx_runtime6.jsx)("input", { type: "checkbox", "aria-describedby": modelDescriptionId(model.id), "aria-label": `${displayName(model)}${!known.has(model.id) ? ` (${t("modelsUnavailable")})` : ""}`, checked: selected.has(model.id), onChange: (event) => {
    const next = new Set(selected);
    if (event.target.checked)
      next.add(model.id);
    else
      next.delete(model.id);
    edit({ ...draft, visibleModels: [...next] });
  } }), (0, import_jsx_runtime6.jsxs)("button", { type: "button", "aria-labelledby": modelDescriptionId(model.id) + "-name", "aria-describedby": modelDescriptionId(model.id), "aria-expanded": expanded.has(model.id), onClick: () => setExpanded((previous) => {
    const next = new Set(previous);
    if (next.has(model.id))
      next.delete(model.id);
    else
      next.add(model.id);
    return next;
  }), className: "dsh-subscription-model-toggle", children: [(0, import_jsx_runtime6.jsxs)("span", { className: "dsh-subscription-model-name", id: modelDescriptionId(model.id) + "-name", children: [displayName(model), !known.has(model.id) && ` (${t("modelsUnavailable")})`] }), (0, import_jsx_runtime6.jsxs)("span", { className: "dsh-subscription-model-id", id: modelDescriptionId(model.id), children: ["ID: ", model.id] }), (0, import_jsx_runtime6.jsxs)("span", { className: "dsh-subscription-model-action", "aria-hidden": "true", children: [t(expanded.has(model.id) ? "modelsCollapse" : "modelsExpand"), (0, import_jsx_runtime6.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime6.jsx)("path", { d: expanded.has(model.id) ? "m4 10 4-4 4 4" : "m4 6 4 4 4-4" }) })] })] })] }), expanded.has(model.id) && (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime6.jsxs)("label", { style: { display: "grid", gap: 6, flex: "1 1 200px", minWidth: 0 }, children: [(0, import_jsx_runtime6.jsx)("span", { style: { fontSize: 12 }, children: t("modelDisplayName") }), (0, import_jsx_runtime6.jsx)("input", { maxLength: 80, "aria-label": `${model.name} ${t("modelDisplayName")}`, placeholder: model.name, value: customName(model.id), onFocus: () => setEditingName(model.id), onBlur: () => setEditingName(void 0), onChange: (event) => editName(model.id, event.target.value) })] }), (0, import_jsx_runtime6.jsx)("button", { type: "button", style: { alignSelf: "end" }, "aria-label": `${model.name} ${t("displayNameReset")}`, disabled: !customName(model.id), onClick: () => editName(model.id, ""), children: t("displayNameReset") })] }), (0, import_jsx_runtime6.jsx)("small", { style: { color: "var(--dsw-alias-label-tertiary)" }, children: t("modelDisplayNameHint") }), (0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(model.efforts?.length ?? 0) > 0 && (0, import_jsx_runtime6.jsxs)("label", { style: actions, children: [t("modelDefaultsTitle"), (0, import_jsx_runtime6.jsxs)("select", { "aria-label": `${model.name} ${t("modelDefaultsTitle")}`, value: efforts[model.id] ?? "", onChange: (event) => {
    setEfforts({ ...efforts, [model.id]: event.target.value });
    setDirty(true);
  }, children: [(0, import_jsx_runtime6.jsx)("option", { value: "", children: t("modelDefaultsFollowProvider") }), model.configured && !model.efforts?.some((effort) => effort.id === model.configured) && (0, import_jsx_runtime6.jsxs)("option", { value: model.configured, disabled: true, children: [model.configured, " (", t("modelsUnavailable"), ")"] }), model.efforts?.map((effort) => (0, import_jsx_runtime6.jsx)("option", { value: effort.id, children: effort.name }, effort.id))] })] }), provider === "codex" && model.maxContextWindow !== void 0 && (0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime6.jsxs)("label", { style: actions, children: [t("modelsContext"), (0, import_jsx_runtime6.jsx)("input", { style: { width: 140 }, inputMode: "numeric", value: contexts[model.id] ?? "", "aria-label": `${model.name} ${t("modelsContext")}`, placeholder: globalContextWindow === void 0 ? String(model.defaultContextWindow ?? "") : String(Math.min(globalContextWindow, model.maxContextWindow)), onChange: (event) => {
    setContexts({ ...contexts, [model.id]: event.target.value });
    setDirty(true);
  } })] }), (0, import_jsx_runtime6.jsx)("small", { children: globalContextWindow === void 0 ? t("modelsContextBounds", { default: model.defaultContextWindow, max: model.maxContextWindow }) : t("modelsGlobalContextBounds", { default: Math.min(globalContextWindow, model.maxContextWindow), max: model.maxContextWindow }) })] }), provider === "grok" && model.defaultContextWindow !== void 0 && ((model.contextWindowOptions?.length ?? 0) > 1 || hasGrokContextOverride(model)) && grokContextPicker(model)] }), provider === "codex" && (model.fastTier || Object.hasOwn(draft.subagentSpeeds ?? {}, model.id)) && (0, import_jsx_runtime6.jsx)("div", { style: { display: "grid", gap: 6 }, children: (0, import_jsx_runtime6.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime6.jsxs)("label", { style: actions, children: [t("modelsSubagentSpeed"), (0, import_jsx_runtime6.jsxs)("select", { "aria-label": `${model.name} ${t("modelsSubagentSpeed")}`, value: Object.hasOwn(draft.subagentSpeeds ?? {}, model.id) ? draft.subagentSpeeds[model.id] : "standard", onChange: (event) => edit({ ...draft, subagentSpeeds: {
    ...draft.subagentSpeeds,
    [model.id]: event.target.value
  } }), children: [(0, import_jsx_runtime6.jsx)("option", { value: "standard", children: t("speedStandard") }), (0, import_jsx_runtime6.jsxs)("option", { value: "fast", disabled: !model.fastTier, children: [t("speedFast"), !model.fastTier && ` (${t("modelsUnavailable")})`] })] })] }), (0, import_jsx_runtime6.jsx)(SettingHelp, { title: `${model.name} ${t("modelsSubagentSpeed")}`, hint: t("modelsSubagentSpeedHint"), t, portal: false })] }) })] })] }, model.id)), models.length === 0 && (0, import_jsx_runtime6.jsx)("span", { children: t("modelDefaultsFilterEmpty", { query }) })] })] }), provider === "codex" && (0, import_jsx_runtime6.jsx)("small", { children: t("modelsContextHint") }), provider === "grok" && (0, import_jsx_runtime6.jsx)("small", { children: t("modelsContextGrokHint") }), catalog.tools.length > 0 && (0, import_jsx_runtime6.jsxs)("div", { style: { display: "grid", gap: 8 }, children: [(0, import_jsx_runtime6.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [(0, import_jsx_runtime6.jsx)("strong", { children: t("modelsTools") }), (0, import_jsx_runtime6.jsx)(SettingHelp, { title: t("modelsTools"), hint: t("modelsToolsHint"), t, portal: false })] }), (0, import_jsx_runtime6.jsx)("div", { className: "dsh-subscription-tools", children: catalog.tools.map((tool) => (0, import_jsx_runtime6.jsxs)("label", { children: [(0, import_jsx_runtime6.jsx)("input", { type: "checkbox", checked: draft.tools?.[tool] !== false, onChange: (event) => edit({
    ...draft,
    tools: { ...draft.tools, [tool]: event.target.checked }
  }) }), (0, import_jsx_runtime6.jsx)(ToolIcon, { tool }), (0, import_jsx_runtime6.jsx)("span", { children: t(tool === "image_generate" ? "modelsImage" : tool === "video_generate" ? "modelsVideo" : tool === "web_search" ? "modelsWebSearch" : "modelsSearch") })] }, tool)) })] })] })] })] });
});

// plugins/subscriptions-upstream/lib/client/display-name-events.js
var DISPLAY_NAME_CHANGED = "dsh-subscriptions-display-name-changed";
function notifyDisplayNameChange(provider, displayName) {
  window.dispatchEvent(new CustomEvent(DISPLAY_NAME_CHANGED, {
    detail: { provider, ...displayName?.trim() ? { displayName: displayName.trim() } : {} }
  }));
}

// plugins/subscriptions-upstream/lib/client/provider-settings-styles.js
var formScope = ":is(.dsh-subscription-manager, .dsh-subscriptions-settings)";
var dialogLayout = {
  border: "0.5px solid var(--dsw-alias-border-l2)",
  stack: { display: "grid", gap: 12, minWidth: 0 },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }
};
var providerSettingsCss = `
.dsh-subscription-manager {
  box-sizing: border-box;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, 0 20px 70px #0004);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscriptions-settings {
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscription-provider-area { min-width: 0; }
.dsh-subscription-provider-header {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.dsh-subscription-provider-identity { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-provider-actions,
.dsh-subscription-add-account {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscription-provider-actions { margin-left: auto; }
.dsh-subscription-add-account { gap: 2px; }
.dsh-subscription-provider-actions button { gap: 5px; }
.subscriptions-credit-summary { padding-top: 8px; }
.subscriptions-credit-line,
.subscriptions-reset-credits > summary {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.subscriptions-reset-count {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.subscriptions-credit-line > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count,
.subscriptions-reset-credits > summary > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count {
  margin-inline-start: auto;
}
.subscriptions-reset-credits > summary { list-style: none; cursor: pointer; }
.subscriptions-reset-credits > summary::-webkit-details-marker { display: none; }
.subscriptions-reset-disclosure { display: inline-flex; align-items: center; gap: 3px; }
.subscriptions-reset-credits:not([open]) .subscriptions-reset-collapse,
.subscriptions-reset-credits[open] .subscriptions-reset-expand { display: none; }
.subscriptions-reset-credits[open] .subscriptions-reset-disclosure svg { transform: rotate(180deg); }
.subscriptions-reset-list { display: grid; gap: 4px; margin-top: 6px; }
.subscriptions-reset-row { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.subscriptions-reset-row > span { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-tabs-shell {
  position: relative;
  min-width: 0;
  margin-bottom: 4px;
  --tabs-surface: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, Canvas));
}
.dsh-subscription-tabs {
  overflow-x: auto;
  scrollbar-width: none;
}
.dsh-subscription-tabs::-webkit-scrollbar { display: none; }
.dsh-subscription-tabs-track {
  display: flex;
  width: max-content;
  gap: 6px;
  padding: 4px 4px 10px;
}
.dsh-subscription-tabs-shell::before,
.dsh-subscription-tabs-shell::after {
  position: absolute;
  z-index: 1;
  top: 4px;
  bottom: 10px;
  width: 44px;
  content: '';
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease;
}
.dsh-subscription-tabs-shell::before {
  left: 0;
  background: linear-gradient(to right, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell::after {
  right: 0;
  background: linear-gradient(to left, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell[data-left]::before,
.dsh-subscription-tabs-shell[data-right]::after { opacity: 1; }
${formScope} button.dsh-subscription-tabs-arrow {
  position: absolute;
  z-index: 2;
  top: 6px;
  width: 24px;
  height: 24px;
  min-height: 24px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, #8884);
  border-radius: 9px;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--tabs-surface);
  box-shadow: 0 1px 3px #0002;
  transition: opacity 120ms ease, visibility 120ms;
}
${formScope} button.dsh-subscription-tabs-arrow-left { left: 0; }
${formScope} button.dsh-subscription-tabs-arrow-right { right: 0; }
${formScope} button.dsh-subscription-tabs-arrow:disabled {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
${formScope} .dsh-subscription-tabs button {
  gap: 6px;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease;
}
${formScope} .dsh-subscription-tabs button:focus-visible { outline-offset: -2px; }
@media (prefers-reduced-motion: reduce) {
  .dsh-subscription-tabs-shell::before,
  .dsh-subscription-tabs-shell::after,
  ${formScope} button.dsh-subscription-tabs-arrow,
  ${formScope} .dsh-subscription-tabs button { transition: none; }
}
${formScope} .dsh-subscription-tabs button[aria-selected="true"] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
body[data-ds-dark-theme] ${formScope} {
  color-scheme: dark;
}
.dsh-subscription-manager::backdrop {
  background: var(--dsw-alias-bg-mask-1, #0006);
  backdrop-filter: var(--dsw-mask-blur, none);
}
${formScope} h2 {
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
}
${formScope} h3 {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} strong,
${formScope} .dsh-subscription-label {
  font-size: 13px;
  line-height: 1.5;
  font-weight: 500;
}
${formScope} legend {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} small,
${formScope} .dsh-subscription-hint,
${formScope} [role="status"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} [role="alert"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} input:not([type="checkbox"]),
${formScope} select {
  box-sizing: border-box;
  min-width: 0;
  height: 34px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
}
.dsh-subscription-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
${formScope} select.dsh-subscription-select {
  appearance: none;
  -webkit-appearance: none;
  height: 36px;
  padding: 0 34px 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  cursor: pointer;
}
.dsh-subscription-select-chevron {
  position: absolute;
  right: 11px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} input::placeholder {
  color: var(--dsw-alias-label-tertiary);
  opacity: 1;
}
${formScope} input:not([type="checkbox"]):focus-visible,
${formScope} select:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
${formScope} input:not([type="checkbox"]):disabled,
${formScope} select:disabled {
  color: var(--dsw-alias-label-tertiary);
  cursor: default;
}
${formScope} input[aria-invalid="true"] {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} option {
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}
${formScope} label:has(> input[type="checkbox"]) {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;
}
${formScope} input[type="checkbox"] {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin: 2px 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: inherit;
}
${formScope} label:has(> input[type="checkbox"]:disabled) {
  cursor: default;
  opacity: 0.5;
}
${formScope} button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-height: 28px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
${formScope} button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-3));
}
${formScope} button:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
}
${formScope} button:disabled {
  opacity: 0.4;
  cursor: default;
}
${formScope} button.dsh-subscription-setting-help {
  min-height: 24px;
  width: 24px;
  padding: 4px;
  border: 0;
  border-radius: 50%;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} button.dsh-subscription-setting-help:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  outline-offset: 2px;
}

${formScope} button.dsh-subscription-model-toggle {
  flex: 1 1 0;
  min-width: 0;
  justify-content: flex-start;
  gap: 6px;
  padding: 4px 6px;
  border: 0;
  text-align: left;
  overflow-wrap: anywhere;
  font-size: 13px;
}
.dsh-subscription-model-name { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-model-id {
  min-width: 0;
  padding-left: 6px;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-subscription-model-action {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
}
.dsh-subscription-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  min-width: 0;
}
.dsh-subscription-tools label { min-width: 0; overflow-wrap: anywhere; }

${formScope} button.dsh-subscription-quiet {
  border-color: transparent;
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
${formScope} :is(footer, .dsh-subscription-dialog-actions) button {
  min-height: 34px;
  padding: 0 14px;
  border-radius: var(--dsw-radius-md, 8px);
  font-size: 13px;
  line-height: 1.5;
}
${formScope} button.dsh-subscription-primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-layer-1));
  font-weight: 500;
}
${formScope} button.dsh-subscription-primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-secondary));
}
${formScope} button:focus-visible,
${formScope} input[type="checkbox"]:focus-visible,
${formScope} summary:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
${formScope} summary {
  border-radius: var(--dsw-radius-sm, 6px);
}
${formScope} summary:hover {
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
`;
var subscriptionChromeCss = `
.dsh-subscription-usage-pill { corner-shape: round; }
.dsh-subscription-usage-panel {
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
}
.dsh-subscription-speed button:hover:not(:disabled) {
  --dsh-subscription-speed-hover: var(--dsw-alias-interactive-bg-hover);
}
.dsh-subscription-speed button:active:not(:disabled) {
  --dsh-subscription-speed-hover: var(--dsw-alias-interactive-bg-active);
}
.dsh-subscription-speed button:disabled { opacity: 0.4; cursor: default; }
.dsh-subscription-speed button:focus-visible,
.dsh-subscription-usage-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
`;

// plugins/subscriptions-upstream/lib/client/SubscriptionTabs.js
var import_jsx_runtime7 = require("react/jsx-runtime");
var import_react4 = require("react");
var EDGE = 44;
var EPSILON = 1;
function revealDelta(el, tab) {
  const viewport = el.getBoundingClientRect();
  const item = tab.getBoundingClientRect();
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  const overflow = maxScroll > EPSILON;
  if (overflow && !tab.previousElementSibling)
    return -el.scrollLeft;
  if (overflow && !tab.nextElementSibling)
    return maxScroll - el.scrollLeft;
  const inset = overflow ? Math.min(EDGE + 4, Math.max(4, (viewport.width - item.width) / 2)) : 4;
  const left = item.left - viewport.left - inset;
  const right = item.right - viewport.right + inset;
  const raw = left < -EPSILON ? left : right > EPSILON ? right : 0;
  return Math.max(-el.scrollLeft, Math.min(maxScroll - el.scrollLeft, raw));
}
function Chevron({ direction }) {
  return (0, import_jsx_runtime7.jsx)("svg", { "aria-hidden": "true", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime7.jsx)("path", { d: direction === -1 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5" }) });
}
function SubscriptionTabs({ tabs, active, onSelect, prefix, label, scrollLeftLabel, scrollRightLabel, tabRefs }) {
  const internalRefs = (0, import_react4.useRef)({});
  const refs = tabRefs ?? internalRefs;
  const list = (0, import_react4.useRef)(null);
  const track = (0, import_react4.useRef)(null);
  const [edges, setEdges] = (0, import_react4.useState)({ left: false, right: false });
  const updateEdges = (0, import_react4.useCallback)(() => {
    const el = list.current;
    if (!el)
      return;
    const left = el.scrollLeft > EPSILON;
    const right = el.scrollWidth - el.clientWidth - el.scrollLeft > EPSILON;
    setEdges((previous) => previous.left === left && previous.right === right ? previous : { left, right });
  }, []);
  const activeRef = (0, import_react4.useRef)(active);
  activeRef.current = active;
  const tabOrder = tabs.map((tab) => tab.key).join("\0");
  const lastOrderRef = (0, import_react4.useRef)(tabOrder);
  const reveal = (0, import_react4.useCallback)((tab, behavior = "auto") => {
    const el = list.current;
    if (!el || !tab)
      return;
    const delta = revealDelta(el, tab);
    if (Math.abs(delta) > EPSILON)
      el.scrollBy({ left: delta, behavior });
  }, []);
  (0, import_react4.useLayoutEffect)(() => {
    updateEdges();
    let lastWidth = list.current?.clientWidth ?? 0;
    const observer = new ResizeObserver(() => {
      const width = list.current?.clientWidth ?? 0;
      if (width !== lastWidth) {
        lastWidth = width;
        const tab = activeRef.current === void 0 ? void 0 : refs.current?.[activeRef.current];
        if (tab)
          reveal(tab);
      }
      updateEdges();
    });
    if (list.current)
      observer.observe(list.current);
    if (track.current)
      observer.observe(track.current);
    return () => observer.disconnect();
  }, [refs, reveal, updateEdges]);
  (0, import_react4.useLayoutEffect)(() => {
    const orderChanged = lastOrderRef.current !== tabOrder;
    lastOrderRef.current = tabOrder;
    const tab = active === void 0 ? void 0 : refs.current?.[active];
    if (orderChanged || tab !== document.activeElement)
      reveal(tab);
  }, [active, tabOrder, refs, reveal]);
  const scrollTab = (direction) => {
    const el = list.current;
    if (!el || !track.current)
      return;
    const viewport = el.getBoundingClientRect();
    const buttons = Array.from(track.current.children);
    const ordered = direction === 1 ? buttons : buttons.reverse();
    const next = ordered.find((tab) => {
      const rect = tab.getBoundingClientRect();
      const overflows = direction === 1 ? rect.right > viewport.right - EDGE + EPSILON : rect.left < viewport.left + EDGE - EPSILON;
      if (!overflows)
        return false;
      const delta = revealDelta(el, tab);
      return direction === 1 ? delta > EPSILON : delta < -EPSILON;
    });
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (next)
      reveal(next, behavior);
    else
      el.scrollTo({ left: direction === 1 ? el.scrollWidth - el.clientWidth : 0, behavior });
  };
  return (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-subscription-tabs-shell", "data-left": edges.left || void 0, "data-right": edges.right || void 0, children: [(0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-subscription-tabs-arrow dsh-subscription-tabs-arrow-left", "aria-label": scrollLeftLabel, disabled: !edges.left, onClick: () => scrollTab(-1), children: (0, import_jsx_runtime7.jsx)(Chevron, { direction: -1 }) }), (0, import_jsx_runtime7.jsx)("div", { className: "dsh-subscription-tabs", ref: list, role: "tablist", "aria-label": label, onScroll: updateEdges, children: (0, import_jsx_runtime7.jsx)("div", { className: "dsh-subscription-tabs-track", role: "presentation", ref: track, children: tabs.map((tab, index) => (0, import_jsx_runtime7.jsx)("button", { type: "button", role: "tab", "data-subscription-provider": tab.provider, id: prefix + "-tab-" + tab.id, ref: (node) => {
    if (node)
      refs.current[tab.key] = node;
    else
      delete refs.current[tab.key];
  }, "aria-controls": prefix + "-panel-" + tab.id, "aria-selected": active === tab.key, "aria-label": tab.ariaLabel, tabIndex: active === tab.key ? 0 : -1, onFocus: (event) => {
    onSelect(tab.key);
    reveal(event.currentTarget, event.currentTarget.matches(":focus-visible") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto");
  }, onClick: () => onSelect(tab.key), onKeyDown: (event) => {
    let next = index;
    if (event.key === "ArrowRight")
      next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home")
      next = 0;
    else if (event.key === "End")
      next = tabs.length - 1;
    else
      return;
    event.preventDefault();
    refs.current?.[tabs[next].key]?.focus({ preventScroll: true });
  }, children: tab.content ?? tab.label }, tab.key)) }) }), (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-subscription-tabs-arrow dsh-subscription-tabs-arrow-right", "aria-label": scrollRightLabel, disabled: !edges.right, onClick: () => scrollTab(1), children: (0, import_jsx_runtime7.jsx)(Chevron, { direction: 1 }) })] });
}

// plugins/subscriptions-upstream/lib/codex-budget-defaults.js
var CODEX_DEFAULT_MAX_TOKENS = 8192;

// plugins/subscriptions-upstream/lib/client/ProviderAccountManager.js
var PROMPT_CACHE_TTLS = ["5m", "1h"];
var { border: border2, stack, actions: actions2 } = dialogLayout;
function ProviderAccountManager({ provider, name, accountsVersion, rpc, t, onClose }) {
  const dialog = (0, import_react5.useRef)(null);
  const title = (0, import_react5.useId)();
  const description = (0, import_react5.useId)();
  const cacheTtlId = (0, import_react5.useId)();
  const displayNameId = (0, import_react5.useId)();
  const tabIdPrefix = (0, import_react5.useId)();
  const [selectedAccount, setSelectedAccount] = (0, import_react5.useState)();
  const selectedAccountRef = (0, import_react5.useRef)();
  selectedAccountRef.current = selectedAccount;
  const tabRefs = (0, import_react5.useRef)({});
  const restoreAccountFocus = (0, import_react5.useRef)(false);
  const initialized = (0, import_react5.useRef)(false);
  const contextWindowId = (0, import_react5.useId)();
  const outputReserveId = (0, import_react5.useId)();
  const [catalog, setCatalog] = (0, import_react5.useState)();
  const [changes, setChanges] = (0, import_react5.useState)({});
  const [loading, setLoading] = (0, import_react5.useState)(true);
  const [saving, setSaving] = (0, import_react5.useState)(false);
  const [error, setError] = (0, import_react5.useState)("");
  const [saveError, setSaveError] = (0, import_react5.useState)("");
  const [attempt, setAttempt] = (0, import_react5.useState)(0);
  const [modelsDirty, setModelsDirty] = (0, import_react5.useState)(false);
  const [displayName, setDisplayName] = (0, import_react5.useState)("");
  const [nameDirty, setNameDirty] = (0, import_react5.useState)(false);
  const [cacheTtl, setCacheTtl] = (0, import_react5.useState)("");
  const [cacheTtlDirty, setCacheTtlDirty] = (0, import_react5.useState)(false);
  const [contextWindow, setContextWindow] = (0, import_react5.useState)("");
  const [outputReserve, setOutputReserve] = (0, import_react5.useState)("");
  const [contextDirty, setContextDirty] = (0, import_react5.useState)(false);
  const [reserveDirty, setReserveDirty] = (0, import_react5.useState)(false);
  const [budgetSubmitted, setBudgetSubmitted] = (0, import_react5.useState)(false);
  const alive = (0, import_react5.useRef)(true);
  const saveLock = (0, import_react5.useRef)(false);
  const editor = (0, import_react5.useRef)(null);
  (0, import_react5.useEffect)(() => {
    alive.current = true;
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      alive.current = false;
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  (0, import_react5.useEffect)(() => {
    let current = true;
    setLoading(true);
    setError("");
    void callSubscriptionsAuth(rpc, "providerSettings", { provider }).then((data) => {
      if (current) {
        if (!initialized.current) {
          setDisplayName(data.settings.displayName ?? "");
          setCacheTtl(data.settings.promptCacheTtl ?? "");
          setContextWindow(data.settings.contextWindow?.toString() ?? "");
          setOutputReserve(data.settings.defaultMaxTokens?.toString() ?? "");
          initialized.current = true;
        }
        const previous = selectedAccountRef.current;
        if (previous !== void 0 && !data.accounts.some((account) => account.key === previous)) {
          const focus = document.activeElement;
          const oldTab = tabRefs.current[previous];
          const oldPanel = oldTab?.getAttribute("aria-controls");
          restoreAccountFocus.current = focus === oldTab || !!(oldPanel && document.getElementById(oldPanel)?.contains(focus));
          setSelectedAccount(data.accounts[0]?.key);
        } else if (previous === void 0)
          setSelectedAccount(data.accounts[0]?.key);
        setCatalog(data);
      }
    }).catch((error2) => {
      if (current)
        setError(t("accountsLoadFailed", { message: error2 instanceof Error ? error2.message : String(error2) }));
    }).finally(() => {
      if (current)
        setLoading(false);
    });
    return () => {
      current = false;
    };
  }, [provider, rpc, attempt, accountsVersion]);
  (0, import_react5.useLayoutEffect)(() => {
    if (!restoreAccountFocus.current)
      return;
    restoreAccountFocus.current = false;
    if (selectedAccount !== void 0 && tabRefs.current[selectedAccount])
      tabRefs.current[selectedAccount].focus();
    else
      dialog.current?.querySelector("header button")?.focus();
  }, [catalog, selectedAccount]);
  function parseBudget(value) {
    if (!/^[0-9]+$/.test(value))
      return void 0;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : void 0;
  }
  const contextInvalid = contextWindow !== "" && parseBudget(contextWindow) === void 0;
  const reserveInvalid = outputReserve !== "" && parseBudget(outputReserve) === void 0;
  function edit(key, next) {
    setChanges((current) => ({ ...current, [key]: next }));
  }
  async function save() {
    if (saveLock.current)
      return;
    if (provider === "codex" && (contextInvalid || reserveInvalid)) {
      setBudgetSubmitted(true);
      return;
    }
    const models = editor.current === null ? { efforts: [] } : editor.current.collect();
    if (models === void 0)
      return;
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    let savedEfforts = 0;
    try {
      for (const { model, effort } of models.efforts) {
        await callSubscriptionsAuth(rpc, "setModelDefault", { provider, model, ...effort ? { effort } : {} });
        savedEfforts++;
        if (!alive.current)
          return;
      }
      const latest = await callSubscriptionsAuth(rpc, "providerSettings", { provider });
      if (!alive.current)
        return;
      const base = models.settings === void 0 ? latest.settings : mergeLatestAccounts(models.settings, latest.settings);
      const { displayName: _staleName, promptCacheTtl: _staleTtl, contextWindow: _staleContext, defaultMaxTokens: _staleReserve, enabled: _staleEnabled, ...rest } = mergeAccountChanges(base, changes);
      const savedName = nameDirty ? displayName.trim() : latest.settings.displayName;
      const savedTtl = cacheTtlDirty ? cacheTtl : latest.settings.promptCacheTtl;
      const savedContext = contextDirty ? parseBudget(contextWindow) : latest.settings.contextWindow;
      const savedReserve = reserveDirty ? parseBudget(outputReserve) : latest.settings.defaultMaxTokens;
      const settings = {
        ...rest,
        ...latest.settings.enabled === true ? { enabled: true } : {},
        ...savedName ? { displayName: savedName } : {},
        ...savedTtl ? { promptCacheTtl: savedTtl } : {},
        ...savedContext === void 0 ? {} : { contextWindow: savedContext },
        ...savedReserve === void 0 ? {} : { defaultMaxTokens: savedReserve }
      };
      await callSubscriptionsAuth(rpc, "setProviderSettings", { provider, settings });
      notifyDisplayNameChange(provider, settings.displayName);
      if (alive.current)
        onClose();
    } catch (error2) {
      if (alive.current) {
        const message = error2 instanceof Error ? error2.message : String(error2);
        setSaveError((savedEfforts ? t("modelsPartialSave") + " " : "") + t("accountsSaveFailed", { message }));
      }
    } finally {
      saveLock.current = false;
      if (alive.current)
        setSaving(false);
    }
  }
  const activeAccount = catalog?.accounts.some((account) => account.key === selectedAccount) ? selectedAccount : catalog?.accounts[0]?.key;
  const accountId = (key) => Array.from({ length: key.length }, (_, index) => key.charCodeAt(index).toString(16).padStart(4, "0")).join("") || "empty";
  return (0, import_jsx_runtime8.jsxs)("dialog", { className: "dsh-subscription-manager", ref: dialog, "aria-labelledby": title, "aria-describedby": description, onCancel: (event) => {
    if (saveLock.current)
      event.preventDefault();
  }, onClose, style: { width: 900, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100dvh - 32px)", overflow: "auto" }, children: [(0, import_jsx_runtime8.jsx)("style", { children: providerSettingsCss }), (0, import_jsx_runtime8.jsxs)("div", { style: { ...stack, padding: 20 }, children: [(0, import_jsx_runtime8.jsxs)("header", { style: { ...actions2, justifyContent: "space-between" }, children: [(0, import_jsx_runtime8.jsx)("h2", { id: title, style: { margin: 0 }, children: t("accountsTitle", { provider: name }) }), (0, import_jsx_runtime8.jsx)("button", { type: "button", autoFocus: true, disabled: saving, onClick: onClose, children: t("imageClose") })] }), (0, import_jsx_runtime8.jsx)("p", { id: description, className: "dsh-subscription-hint", children: t("accountsHint") }), error && (0, import_jsx_runtime8.jsx)("p", { role: "alert", children: error }), loading && (0, import_jsx_runtime8.jsx)("p", { role: "status", className: "dsh-subscription-hint", children: t("accountsLoading") }), !loading && (!catalog || !!error) && (0, import_jsx_runtime8.jsx)("button", { type: "button", onClick: () => setAttempt((value) => value + 1), children: t("modelDefaultsRetry") }), catalog && (0, import_jsx_runtime8.jsxs)("fieldset", { disabled: saving, style: { ...stack, border: 0, margin: 0, padding: 0 }, children: [(0, import_jsx_runtime8.jsxs)("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime8.jsx)("label", { htmlFor: displayNameId, children: (0, import_jsx_runtime8.jsx)("strong", { children: t("subscriptionDisplayName") }) }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: t("subscriptionDisplayName"), hint: t("subscriptionDisplayNameHint"), t, portal: false })] }), (0, import_jsx_runtime8.jsxs)("div", { style: actions2, children: [(0, import_jsx_runtime8.jsx)("input", { id: displayNameId, maxLength: 80, value: displayName, placeholder: name, style: { flex: "1 1 200px" }, onChange: (event) => {
    setDisplayName(event.target.value);
    setNameDirty(true);
  } }), (0, import_jsx_runtime8.jsx)("button", { type: "button", disabled: !displayName, onClick: () => {
    setDisplayName("");
    setNameDirty(true);
  }, children: t("displayNameReset") })] })] }), provider === "claude" && (0, import_jsx_runtime8.jsxs)("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [(0, import_jsx_runtime8.jsx)("label", { htmlFor: cacheTtlId, children: (0, import_jsx_runtime8.jsx)("strong", { children: t("claudePromptCacheTtl") }) }), (0, import_jsx_runtime8.jsxs)("select", { id: cacheTtlId, value: cacheTtl, style: { justifySelf: "start" }, onChange: (event) => {
    setCacheTtl(event.target.value);
    setCacheTtlDirty(true);
  }, children: [(0, import_jsx_runtime8.jsx)("option", { value: "", children: t("claudePromptCacheTtlDefault", { ttl: catalog.promptCacheTtlDefault ?? "5m" }) }), PROMPT_CACHE_TTLS.map((ttl) => (0, import_jsx_runtime8.jsx)("option", { value: ttl, children: t(`claudePromptCacheTtl${ttl}`) }, ttl))] }), (0, import_jsx_runtime8.jsx)("small", { className: "dsh-subscription-hint", children: t("claudePromptCacheTtlHint") })] }), catalog.accounts.length === 0 && (0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsEmpty") }), catalog.accounts.length > 0 && (0, import_jsx_runtime8.jsx)(SubscriptionTabs, { prefix: tabIdPrefix, label: t("accountsTabs"), scrollLeftLabel: t("scrollAccountsLeft"), scrollRightLabel: t("scrollAccountsRight"), active: activeAccount, onSelect: setSelectedAccount, tabRefs, tabs: catalog.accounts.map((account) => {
    const alias = (changes[account.key] ?? catalog.settings.accounts?.[account.key])?.alias?.trim();
    return {
      key: account.key,
      id: accountId(account.key),
      label: alias || account.label,
      ariaLabel: alias ? alias + " \u2014 " + account.label : account.label
    };
  }) }), catalog.accounts.map((account) => {
    const preferences = changes[account.key] ?? catalog.settings.accounts?.[account.key] ?? {};
    const selected = accountPoolSelection(preferences, account.models, provider);
    const models = accountModelRows(account, preferences, provider).sort((a, b) => b.name.localeCompare(a.name, void 0, { sensitivity: "base", numeric: true }) || b.id.localeCompare(a.id));
    return (0, import_jsx_runtime8.jsx)("div", { role: "tabpanel", id: `${tabIdPrefix}-panel-${accountId(account.key)}`, "aria-labelledby": `${tabIdPrefix}-tab-${accountId(account.key)}`, hidden: activeAccount !== account.key, tabIndex: 0, children: (0, import_jsx_runtime8.jsxs)("fieldset", { style: { ...stack, border: border2, borderRadius: "var(--dsw-radius-lg, 12px)", padding: 14, margin: 0 }, children: [(0, import_jsx_runtime8.jsx)("legend", { style: { padding: "0 6px", overflowWrap: "anywhere", maxWidth: "100%" }, children: account.label }), account.unavailable && (0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsCatalogUnavailable") }), (0, import_jsx_runtime8.jsxs)("label", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime8.jsx)("span", { className: "dsh-subscription-label", children: t("accountsAlias") }), (0, import_jsx_runtime8.jsx)("input", { value: preferences.alias ?? "", placeholder: account.label, onChange: (event) => {
      const next = { ...preferences };
      if (event.target.value.trim())
        next.alias = event.target.value;
      else
        delete next.alias;
      edit(account.key, next);
    } })] }), (0, import_jsx_runtime8.jsxs)("label", { children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: preferences.poolEnabled !== false, onChange: (event) => edit(account.key, { ...preferences, poolEnabled: event.target.checked }) }), " ", t("accountsPoolEnabled")] }), (0, import_jsx_runtime8.jsxs)("label", { children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: preferences.independentEntry === true, onChange: (event) => edit(account.key, { ...preferences, independentEntry: event.target.checked }) }), " ", t("accountsIndependent")] }), (0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsIndependentHint") }), (0, import_jsx_runtime8.jsxs)("details", { children: [(0, import_jsx_runtime8.jsxs)("summary", { style: { cursor: "pointer", fontSize: 13 }, children: [t("accountsModels"), " \xB7 ", preferences.poolModels === void 0 ? t("accountsModelsAll") : t("accountsModelsCount", { count: selected.size })] }), (0, import_jsx_runtime8.jsxs)("div", { style: { ...stack, marginTop: 12 }, children: [(0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsModelsHint") }), (0, import_jsx_runtime8.jsxs)("label", { children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: preferences.poolModels === void 0, onChange: (event) => {
      const next = { ...preferences };
      if (event.target.checked)
        delete next.poolModels;
      else
        next.poolModels = account.models.map((model) => model.id);
      edit(account.key, next);
    } }), " ", t("accountsModelsAutomatic")] }), (0, import_jsx_runtime8.jsxs)("div", { style: actions2, children: [(0, import_jsx_runtime8.jsx)("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: models.map((model) => model.id) }), children: t("modelsSelectAll") }), (0, import_jsx_runtime8.jsx)("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: [] }), children: t("modelsSelectNone") })] }), (0, import_jsx_runtime8.jsxs)("div", { style: { ...stack, gap: 8, maxHeight: 240, overflowY: "auto" }, children: [models.map((model) => (0, import_jsx_runtime8.jsxs)("label", { style: { overflowWrap: "anywhere" }, children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: selected.has(model.id), onChange: (event) => {
      const next = new Set(selected);
      if (event.target.checked)
        next.add(model.id);
      else
        next.delete(model.id);
      edit(account.key, { ...preferences, poolModels: [...next] });
    } }), " ", model.name, model.unavailable && ` (${t("modelsUnavailable")})`] }, model.id)), models.length === 0 && (0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsNoModels") })] })] })] })] }) }, account.key);
  }), provider === "codex" && (0, import_jsx_runtime8.jsxs)("section", { style: { ...stack, gap: 10, paddingBottom: 8 }, children: [(0, import_jsx_runtime8.jsx)("h3", { style: { margin: 0 }, children: t("codexModelDefaults") }), (0, import_jsx_runtime8.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, alignItems: "start" }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime8.jsx)("label", { htmlFor: contextWindowId, children: t("codexGlobalContext") }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: t("codexGlobalContext"), hint: t("codexGlobalContextHint"), t, portal: false })] }), (0, import_jsx_runtime8.jsx)("input", { id: contextWindowId, type: "text", inputMode: "numeric", value: contextWindow, placeholder: t("codexContextDefault"), "aria-describedby": budgetSubmitted && contextInvalid ? contextWindowId + "-error" : void 0, "aria-invalid": budgetSubmitted && contextInvalid || void 0, onChange: (event) => {
    setContextWindow(event.target.value);
    setContextDirty(true);
  } }), budgetSubmitted && contextInvalid && (0, import_jsx_runtime8.jsx)("small", { id: contextWindowId + "-error", role: "alert", children: t("codexBudgetInvalid") })] }), (0, import_jsx_runtime8.jsxs)("div", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime8.jsx)("label", { htmlFor: outputReserveId, children: t("codexOutputReserve") }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: t("codexOutputReserve"), hint: t("codexOutputReserveHint"), t, portal: false })] }), (0, import_jsx_runtime8.jsx)("input", { id: outputReserveId, type: "text", inputMode: "numeric", value: outputReserve, placeholder: t("codexBudgetDefault", { value: CODEX_DEFAULT_MAX_TOKENS.toLocaleString() }), "aria-describedby": budgetSubmitted && reserveInvalid ? outputReserveId + "-error" : void 0, "aria-invalid": budgetSubmitted && reserveInvalid || void 0, onChange: (event) => {
    setOutputReserve(event.target.value);
    setReserveDirty(true);
  } }), budgetSubmitted && reserveInvalid && (0, import_jsx_runtime8.jsx)("small", { id: outputReserveId + "-error", role: "alert", children: t("codexBudgetInvalid") })] })] })] })] }), (0, import_jsx_runtime8.jsx)(ProviderModelEditor, { ref: editor, provider, rpc, t, disabled: saving, globalContextWindow: parseBudget(contextWindow), onDirtyChange: setModelsDirty }), (0, import_jsx_runtime8.jsxs)("footer", { style: {
    ...stack,
    gap: 8,
    borderTop: border2,
    padding: "14px 0 8px",
    position: "sticky",
    bottom: 0,
    background: "var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))"
  }, children: [saveError && (0, import_jsx_runtime8.jsx)("p", { role: "alert", children: saveError }), (0, import_jsx_runtime8.jsxs)("div", { style: { ...actions2, justifyContent: "flex-end" }, children: [(0, import_jsx_runtime8.jsx)("button", { type: "button", disabled: saving, onClick: onClose, children: t("cancel") }), (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: loading || saving || !Object.keys(changes).length && !modelsDirty && !nameDirty && !cacheTtlDirty && !contextDirty && !reserveDirty, onClick: () => {
    void save();
  }, children: saving ? t("modelDefaultsSaving") : t("modelsSave") })] })] })] })] });
}

// plugins/subscriptions-upstream/lib/client/SubscriptionKeyPanel.js
var import_react6 = require("react");
var KEY_SUBSCRIPTION_PROVIDERS = Object.freeze([
  Object.freeze({ id: "qwen", name: "Qwen" }),
  Object.freeze({ id: "kimi", name: "Kimi", console: "https://www.kimi.com/code/console" }),
  Object.freeze({ id: "glm", name: "Z.ai (GLM)", console: "https://z.ai/manage-apikey/apikey-list" })
]);
var REQUEST_FAILED = "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u043E\u043F\u044B\u0442\u043A\u0443.";
var PublicKeyPanelError = class extends Error {
};
async function callSubscriptionRpc(rpc, namespace, endpoint, payload) {
  let result;
  try {
    result = await rpc.call("/api", `${namespace}.${endpoint}`, payload);
  } catch {
    throw new PublicKeyPanelError(REQUEST_FAILED);
  }
  if (result?.ok !== true) {
    throw new PublicKeyPanelError(typeof result?.error?.message === "string" ? result.error.message : REQUEST_FAILED);
  }
  return result.value;
}
function callSubscriptionKeys(rpc, endpoint, payload) {
  return callSubscriptionRpc(rpc, "subscriptions-keys", endpoint, payload);
}
function callSubscriptionQwen(rpc, endpoint, payload = {}) {
  return callSubscriptionRpc(rpc, "subscriptions-qwen", endpoint, payload);
}
var styles = {
  card: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: 12, minWidth: 0, border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))", borderRadius: "var(--dsw-radius-xl, 20px)", background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))", color: "var(--dsw-alias-label-primary)" },
  header: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  title: { margin: 0, fontSize: 14, fontWeight: 500, lineHeight: "22px" },
  hint: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)", overflowWrap: "anywhere" },
  field: { display: "flex", flexDirection: "column", gap: 4, fontSize: 13, lineHeight: "20px", minWidth: 0 },
  control: { width: "100%", boxSizing: "border-box", minWidth: 0 },
  actions: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }
};
function SubscriptionKeyPanel({ rpc, provider }) {
  return provider === "qwen" ? (0, import_react6.createElement)(QwenSubscriptionPanel, { rpc }) : (0, import_react6.createElement)(KeySubscriptionPanel, { rpc, provider });
}
function KeySubscriptionPanel({ rpc, provider }) {
  const metadata = KEY_SUBSCRIPTION_PROVIDERS.find((item) => item.id === provider);
  const [status, setStatus] = (0, import_react6.useState)();
  const [hasKey, setHasKey] = (0, import_react6.useState)(false);
  const [loading, setLoading] = (0, import_react6.useState)(true);
  const [busy, setBusy] = (0, import_react6.useState)(false);
  const [feedback, setFeedback] = (0, import_react6.useState)();
  const keyInput = (0, import_react6.useRef)(null);
  const generation = (0, import_react6.useRef)(0);
  const inflight = (0, import_react6.useRef)(false);
  function applyStatus(view) {
    const next = view?.providers?.[provider];
    if (!next)
      throw new PublicKeyPanelError("\u0421\u0442\u0430\u0442\u0443\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.");
    setStatus({ configured: next.configured === true, writable: next.writable === true });
  }
  (0, import_react6.useEffect)(() => {
    const current = ++generation.current;
    const input = keyInput.current;
    setLoading(true);
    setStatus(void 0);
    setFeedback(void 0);
    setHasKey(false);
    setBusy(false);
    inflight.current = false;
    if (input)
      input.value = "";
    void callSubscriptionKeys(rpc, "status", {}).then((view) => {
      if (generation.current === current)
        applyStatus(view);
    }).catch((error) => {
      if (generation.current === current)
        setFeedback({ ok: false, message: error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED });
    }).finally(() => {
      if (generation.current === current)
        setLoading(false);
    });
    return () => {
      ++generation.current;
      if (input)
        input.value = "";
    };
  }, [rpc, provider]);
  async function run(action) {
    if (inflight.current || loading || !status?.writable || action === "save" && !keyInput.current?.value.trim())
      return;
    const current = generation.current;
    inflight.current = true;
    setBusy(true);
    setFeedback(void 0);
    const payload = action === "save" ? { provider, key: keyInput.current.value.trim() } : { provider };
    if (keyInput.current)
      keyInput.current.value = "";
    setHasKey(false);
    try {
      await callSubscriptionKeys(rpc, action, payload);
      if (generation.current !== current)
        return;
      const view = await callSubscriptionKeys(rpc, "status", {});
      if (generation.current === current)
        applyStatus(view);
    } catch (error) {
      if (generation.current === current)
        setFeedback({ ok: false, message: error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED });
    } finally {
      if (generation.current === current) {
        inflight.current = false;
        setBusy(false);
      }
    }
  }
  const disabled = loading || busy || !status?.writable;
  return (0, import_react6.createElement)(
    "div",
    { className: "dsh-subscription-settings-card dsh-subscription-key-panel", style: styles.card },
    (0, import_react6.createElement)(
      "div",
      { style: styles.header },
      (0, import_react6.createElement)("span", { "aria-hidden": true, style: { ...styles.dot, background: status?.configured ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)" } }),
      (0, import_react6.createElement)("h3", { style: styles.title }, metadata.name),
      (0, import_react6.createElement)("span", { style: styles.hint, role: "status" }, loading ? "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0441\u0442\u0430\u0442\u0443\u0441\u0430\u2026" : status ? status.configured ? "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u041D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u0421\u0442\u0430\u0442\u0443\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D")
    ),
    (0, import_react6.createElement)(
      "label",
      { style: styles.field },
      "\u041A\u043B\u044E\u0447 \u043F\u043E\u0434\u043F\u0438\u0441\u043A\u0438",
      (0, import_react6.createElement)("input", { ref: keyInput, type: "password", autoComplete: "off", spellCheck: false, autoCapitalize: "none", disabled, style: styles.control, onChange: (event) => setHasKey(event.target.value.trim() !== "") })
    ),
    (0, import_react6.createElement)(
      "div",
      { style: styles.actions },
      (0, import_react6.createElement)("button", { type: "button", className: "dsh-subscription-primary", disabled: disabled || !hasKey, onClick: () => {
        void run("save");
      } }, "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C"),
      status?.configured && (0, import_react6.createElement)("button", { type: "button", disabled, onClick: () => {
        void run("remove");
      } }, "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C"),
      metadata.console && (0, import_react6.createElement)("a", { href: metadata.console, target: "_blank", rel: "noopener noreferrer", style: { ...styles.hint, color: "var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary))" } }, "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u043A\u043B\u044E\u0447")
    ),
    feedback && (0, import_react6.createElement)("p", { role: "alert", style: { ...styles.hint, color: "var(--dsw-alias-state-error-primary)" } }, feedback.message)
  );
}
function verificationUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && ["auth.qwen.ai", "chat.qwen.ai"].includes(url.hostname) && !url.username && !url.password && !url.port)
      return url.href;
  } catch {
  }
  throw new PublicKeyPanelError("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0432\u0445\u043E\u0434\u0430 Qwen.");
}
function QwenSubscriptionPanel({ rpc }) {
  const [status, setStatus] = (0, import_react6.useState)();
  const [loading, setLoading] = (0, import_react6.useState)(true);
  const [busy, setBusy] = (0, import_react6.useState)(false);
  const [flow, setFlow] = (0, import_react6.useState)();
  const [feedback, setFeedback] = (0, import_react6.useState)();
  const generation = (0, import_react6.useRef)(0);
  const timer = (0, import_react6.useRef)();
  const interval = (0, import_react6.useRef)(5);
  const inflight = (0, import_react6.useRef)(false);
  function stopPolling() {
    clearTimeout(timer.current);
    timer.current = void 0;
  }
  function applyStatus(view, current) {
    if (!view || typeof view.configured !== "boolean" || !["idle", "pending", "connected", "expired"].includes(view.state))
      throw new PublicKeyPanelError("\u0421\u0442\u0430\u0442\u0443\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.");
    setStatus({ configured: view.configured, writable: view.writable === true, state: view.state });
    if (view.state === "pending") {
      if (Number.isFinite(view.interval) && view.interval > 0)
        interval.current = Math.max(1, view.interval);
      stopPolling();
      timer.current = setTimeout(() => {
        void poll(current);
      }, interval.current * 1e3);
    } else {
      stopPolling();
      setFlow(void 0);
      if (view.state === "expired")
        setFeedback("\u0412\u0440\u0435\u043C\u044F \u0432\u0445\u043E\u0434\u0430 \u0438\u0441\u0442\u0435\u043A\u043B\u043E. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0441\u043D\u043E\u0432\u0430.");
    }
  }
  async function poll(current) {
    try {
      const view = await callSubscriptionQwen(rpc, "poll");
      if (generation.current === current)
        applyStatus(view, current);
    } catch (error) {
      if (generation.current === current) {
        stopPolling();
        setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
      }
    }
  }
  (0, import_react6.useEffect)(() => {
    const current = ++generation.current;
    setStatus(void 0);
    setFlow(void 0);
    setFeedback(void 0);
    setLoading(true);
    setBusy(false);
    inflight.current = false;
    interval.current = 5;
    void callSubscriptionQwen(rpc, "status").then((view) => {
      if (generation.current === current)
        applyStatus(view, current);
    }).catch((error) => {
      if (generation.current === current)
        setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
    }).finally(() => {
      if (generation.current === current)
        setLoading(false);
    });
    return () => {
      ++generation.current;
      stopPolling();
    };
  }, [rpc]);
  async function run(action) {
    if (inflight.current || loading || !status?.writable)
      return;
    const current = ++generation.current;
    inflight.current = true;
    stopPolling();
    setBusy(true);
    setFeedback(void 0);
    try {
      const view = await callSubscriptionQwen(rpc, action);
      if (generation.current !== current)
        return;
      if (action === "start") {
        const url = verificationUrl(view.verificationUrl);
        setFlow({ url, code: typeof view.userCode === "string" ? view.userCode : "" });
        window.open(url, "_blank", "noopener,noreferrer");
      }
      applyStatus(view, current);
    } catch (error) {
      if (generation.current === current)
        setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
    } finally {
      if (generation.current === current) {
        inflight.current = false;
        setBusy(false);
      }
    }
  }
  const pending = status?.state === "pending";
  const disabled = loading || busy || !status?.writable;
  return (0, import_react6.createElement)(
    "div",
    { className: "dsh-subscription-settings-card dsh-subscription-qwen-panel", style: styles.card },
    (0, import_react6.createElement)(
      "div",
      { style: styles.header },
      (0, import_react6.createElement)("span", { "aria-hidden": true, style: { ...styles.dot, background: status?.configured ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)" } }),
      (0, import_react6.createElement)("h3", { style: styles.title }, "Qwen"),
      (0, import_react6.createElement)("span", { role: "status", style: styles.hint }, loading ? "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0441\u0442\u0430\u0442\u0443\u0441\u0430\u2026" : pending ? "\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u0432\u0445\u043E\u0434\u0430\u2026" : status ? status.configured ? "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u041D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u0421\u0442\u0430\u0442\u0443\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D")
    ),
    flow && (0, import_react6.createElement)(
      "div",
      { style: styles.actions },
      flow.code && (0, import_react6.createElement)("span", { style: styles.hint }, "\u041A\u043E\u0434: ", (0, import_react6.createElement)("strong", null, flow.code)),
      (0, import_react6.createElement)("a", { href: flow.url, target: "_blank", rel: "noopener noreferrer", style: styles.hint }, "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0432\u0445\u043E\u0434\u0430")
    ),
    (0, import_react6.createElement)(
      "div",
      { style: styles.actions },
      (0, import_react6.createElement)("button", { type: "button", className: "dsh-subscription-primary", disabled: disabled || pending, onClick: () => {
        void run("start");
      } }, "\u0412\u043E\u0439\u0442\u0438 \u0447\u0435\u0440\u0435\u0437 \u0431\u0440\u0430\u0443\u0437\u0435\u0440"),
      pending && (0, import_react6.createElement)("button", { type: "button", disabled, onClick: () => {
        void run("cancel");
      } }, "\u041E\u0442\u043C\u0435\u043D\u0430"),
      status?.configured && (0, import_react6.createElement)("button", { type: "button", disabled, onClick: () => {
        void run("remove");
      } }, "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C")
    ),
    feedback && (0, import_react6.createElement)("p", { role: "alert", style: { ...styles.hint, color: "var(--dsw-alias-state-error-primary)" } }, feedback)
  );
}

// plugins/subscriptions-upstream/lib/client/UsageBadgeDisplaySetting.js
var import_jsx_runtime9 = require("react/jsx-runtime");
var import_react7 = require("react");
function SelectChevron() {
  return (0, import_jsx_runtime9.jsx)("svg", { "aria-hidden": "true", className: "dsh-subscription-select-chevron", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime9.jsx)("path", { d: "m4 6 4 4 4-4" }) });
}
function UsageBadgeDisplaySetting({ t, onOpenUsageDashboard }) {
  const mode = useUsageBadgeMode();
  const quotaMode = useQuotaDisplayMode();
  const sidebarMode = useSidebarEntry();
  const [failed, setFailed] = (0, import_react7.useState)(false);
  const badgeId = (0, import_react7.useId)();
  const quotaId = (0, import_react7.useId)();
  const sidebarId = (0, import_react7.useId)();
  return (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-subscription-settings-card", style: styles2.card, children: [(0, import_jsx_runtime9.jsxs)("div", { style: styles2.field, children: [(0, import_jsx_runtime9.jsxs)("div", { style: styles2.labelRow, children: [(0, import_jsx_runtime9.jsx)("label", { htmlFor: badgeId, children: t("usageBadgeDisplay") }), (0, import_jsx_runtime9.jsx)(SettingHelp, { title: t("usageBadgeDisplay"), hint: t("usageBadgeDisplayHint"), t })] }), (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-subscription-select-wrap", children: [(0, import_jsx_runtime9.jsxs)("select", { id: badgeId, className: "dsh-subscription-select", style: styles2.select, "aria-label": t("usageBadgeDisplay"), value: mode, onChange: (event) => {
    const value = event.currentTarget.value;
    if (value !== "recent" && value !== "hidden")
      return;
    try {
      setUsageBadgeMode(value);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException) || !["SecurityError", "QuotaExceededError"].includes(error.name))
        throw error;
      setFailed(true);
    }
  }, children: [(0, import_jsx_runtime9.jsx)("option", { value: "recent", children: t("usageBadgeDisplayRecent") }), (0, import_jsx_runtime9.jsx)("option", { value: "hidden", children: t("usageBadgeDisplayHidden") })] }), (0, import_jsx_runtime9.jsx)(SelectChevron, {})] })] }), (0, import_jsx_runtime9.jsxs)("div", { style: styles2.field, children: [(0, import_jsx_runtime9.jsxs)("div", { style: styles2.labelRow, children: [(0, import_jsx_runtime9.jsx)("label", { htmlFor: quotaId, children: t("quotaDisplay") }), (0, import_jsx_runtime9.jsx)(SettingHelp, { title: t("quotaDisplay"), hint: t("quotaDisplayHint"), t })] }), (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-subscription-select-wrap", children: [(0, import_jsx_runtime9.jsxs)("select", { id: quotaId, className: "dsh-subscription-select", style: styles2.select, "aria-label": t("quotaDisplay"), value: quotaMode, onChange: (event) => {
    const value = event.currentTarget.value;
    if (value !== "used" && value !== "remaining")
      return;
    try {
      setQuotaDisplayMode(value);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException) || !["SecurityError", "QuotaExceededError"].includes(error.name))
        throw error;
      setFailed(true);
    }
  }, children: [(0, import_jsx_runtime9.jsx)("option", { value: "used", children: t("quotaUsed") }), (0, import_jsx_runtime9.jsx)("option", { value: "remaining", children: t("quotaRemaining") })] }), (0, import_jsx_runtime9.jsx)(SelectChevron, {})] })] }), (0, import_jsx_runtime9.jsxs)("div", { style: styles2.field, children: [(0, import_jsx_runtime9.jsxs)("div", { style: styles2.labelRow, children: [(0, import_jsx_runtime9.jsx)("label", { htmlFor: sidebarId, children: t("sidebarEntry") }), (0, import_jsx_runtime9.jsx)(SettingHelp, { title: t("sidebarEntry"), hint: t("sidebarEntryHint"), t })] }), (0, import_jsx_runtime9.jsxs)("div", { style: styles2.sidebarRow, children: [(0, import_jsx_runtime9.jsxs)("div", { className: "dsh-subscription-select-wrap", style: styles2.sidebarSelect, children: [(0, import_jsx_runtime9.jsxs)("select", { id: sidebarId, className: "dsh-subscription-select", style: styles2.select, "aria-label": t("sidebarEntry"), value: sidebarMode, onChange: (event) => {
    const value = event.currentTarget.value;
    if (value !== "shown" && value !== "hidden")
      return;
    try {
      setSidebarEntry(value);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException) || !["SecurityError", "QuotaExceededError"].includes(error.name))
        throw error;
      setFailed(true);
    }
  }, children: [(0, import_jsx_runtime9.jsx)("option", { value: "shown", children: t("sidebarEntryShown") }), (0, import_jsx_runtime9.jsx)("option", { value: "hidden", children: t("sidebarEntryHidden") })] }), (0, import_jsx_runtime9.jsx)(SelectChevron, {})] }), onOpenUsageDashboard !== void 0 && (0, import_jsx_runtime9.jsx)("button", { type: "button", style: styles2.openDashboard, onClick: onOpenUsageDashboard, children: t("openUsageDashboard") })] })] }), failed && (0, import_jsx_runtime9.jsx)("p", { role: "alert", style: { ...styles2.hint, color: "var(--dsw-alias-state-error-primary)" }, children: t("usageBadgeDisplaySaveFailed") })] });
}
var styles2 = {
  card: {
    border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))",
    borderRadius: "var(--dsw-radius-xl, 20px)",
    background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))",
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 12
  },
  field: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 500, lineHeight: "20px" },
  labelRow: { display: "flex", alignItems: "center", gap: 4 },
  sidebarRow: { display: "flex", alignItems: "center", gap: 8 },
  sidebarSelect: { flex: "1 1 auto", minWidth: 0 },
  openDashboard: { whiteSpace: "nowrap" },
  select: { width: "100%" },
  hint: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" }
};

// plugins/subscriptions-upstream/lib/client/SubscriptionsSection.js
var POLL_INTERVAL_MS = 2e3;
var CLIENT_VERSION_SOURCES = {
  npm: "clientVersionNpm",
  local: "clientVersionLocal",
  fallback: "clientVersionFallback",
  config: "clientVersionConfig"
};
var PROVIDERS = [
  { id: "codex", name: "Codex (ChatGPT)" },
  { id: "claude", name: "Claude" },
  { id: "grok", name: "Grok (X Premium)" },
  { id: "copilot", name: "GitHub Copilot" },
  { id: "antigravity", name: "Google Antigravity" }
];
function isProviderDisabled(status) {
  return status?.enabled === false;
}
function sortedSubscriptionProviders(statuses) {
  const rank = (status) => {
    if (isProviderDisabled(status))
      return 2;
    return hasAccount(status) ? 0 : 1;
  };
  return [...PROVIDERS].sort((a, b) => {
    const order = rank(statuses[a.id]) - rank(statuses[b.id]);
    return order || (statuses[a.id]?.displayName || a.name).localeCompare(statuses[b.id]?.displayName || b.name) || a.id.localeCompare(b.id);
  });
}
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
function dropStale(map, live) {
  const stale = Object.keys(map).filter((key) => !live.has(key));
  if (stale.length === 0)
    return map;
  const next = { ...map };
  for (const key of stale)
    delete next[key];
  return next;
}
function fallbackTranslate(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
var styles3 = {
  section: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    maxWidth: 560,
    color: "var(--dsw-alias-label-primary)"
  },
  intro: { margin: 0, color: "var(--dsw-alias-label-tertiary)", fontSize: 14, lineHeight: "22px" },
  card: {
    border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))",
    borderRadius: "var(--dsw-radius-xl, 20px)",
    background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))",
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 6
  },
  proxyCard: {
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 6
  },
  separator: { borderTop: "0.5px solid var(--dsw-alias-border-l2)" },
  cardHeader: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  name: { fontWeight: 500, fontSize: 14, lineHeight: "22px", color: "var(--dsw-alias-label-primary)" },
  statusLine: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  clientVersion: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)", fontVariantNumeric: "tabular-nums" },
  errorLine: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" },
  actions: { display: "flex", gap: 8, marginTop: 4, alignItems: "center", flexWrap: "wrap" },
  usage: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginTop: 4,
    borderTop: "0.5px solid var(--dsw-alias-border-l2)",
    paddingTop: 8
  },
  usageHeader: { display: "flex", alignItems: "center", gap: 8 },
  usageTitle: { fontSize: 12, lineHeight: "18px", fontWeight: 500, color: "var(--dsw-alias-label-secondary)" },
  usagePlan: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  usageRow: { display: "flex", flexDirection: "column", gap: 3 },
  usageMeta: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-tertiary)"
  },
  accountRow: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    borderRadius: "var(--dsw-radius-lg, 16px)",
    padding: "8px 10px",
    marginTop: 4
  },
  accountHeader: { display: "flex", alignItems: "center", gap: 8 },
  accountName: { fontSize: 13, lineHeight: "20px", color: "var(--dsw-alias-label-primary)", userSelect: "all" },
  starButton: {
    border: "none",
    padding: 0,
    width: 28,
    font: "inherit",
    fontSize: 14,
    lineHeight: "20px",
    cursor: "pointer",
    color: "var(--dsw-alias-state-warn-label)"
  },
  usageTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    background: "var(--dsw-alias-bg-layer-1)",
    border: "0.5px solid var(--dsw-alias-border-l2)"
  },
  usageFill: { height: "100%", borderRadius: 3 },
  deviceCode: {
    marginTop: 4,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    borderRadius: "var(--dsw-radius-lg, 16px)",
    padding: "10px 12px",
    background: "var(--dsw-alias-bg-layer-1)"
  },
  deviceCodeText: {
    fontFamily: "monospace",
    fontSize: 18,
    lineHeight: "24px",
    letterSpacing: 2,
    color: "var(--dsw-alias-label-primary)",
    userSelect: "all"
  },
  proxyField: { display: "flex", flexDirection: "column", gap: 4 },
  proxyLabel: { fontSize: 13, fontWeight: 500, lineHeight: "20px", color: "var(--dsw-alias-label-primary)" },
  proxyInput: { width: "100%" },
  manual: { fontSize: 13, lineHeight: "20px" },
  manualRow: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 8 },
  manualInput: { flex: "1 1 200px", minWidth: 0 },
  proxyHint: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-tertiary)"
  },
  proxyCheck: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    cursor: "pointer"
  },
  proxyMessage: { margin: 0, fontSize: 12, lineHeight: "18px" },
  proxyActions: { display: "flex", gap: 8, alignItems: "center", justifyContent: "flex-end", marginTop: 2 },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1e3,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    background: "var(--dsw-alias-bg-mask-1, #0006)",
    backdropFilter: "var(--dsw-mask-blur, none)"
  },
  modal: {
    width: 460,
    maxWidth: "100%",
    maxHeight: "90vh",
    overflowY: "auto",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: "16px 18px",
    borderRadius: "var(--dsw-radius-panel, 28px)",
    background: "var(--dsw-alias-bg-layer-2)",
    border: 0,
    boxShadow: "var(--dsw-elevation-prominent)"
  },
  modalHeader: { display: "flex", alignItems: "center", gap: 8 },
  modalTitle: { fontWeight: 500, fontSize: 16, lineHeight: "24px", color: "var(--dsw-alias-label-primary)" },
  warnBanner: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    marginTop: 4,
    padding: "10px 12px",
    borderRadius: "var(--dsw-radius-lg, 12px)",
    border: "0.5px solid var(--dsw-alias-state-warn-label, #d97706)",
    background: "color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 8%, transparent)"
  },
  warnBannerTitle: {
    fontSize: 12,
    lineHeight: "18px",
    fontWeight: 600,
    color: "var(--dsw-alias-state-warn-label, #b45309)"
  },
  warnBannerBody: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)"
  }
};
function dotColor(status) {
  if (isProviderDisabled(status))
    return "var(--dsw-alias-label-dimmed)";
  if (status?.busy === true)
    return "var(--dsw-alias-state-warn-label)";
  if ((status?.accounts.length ?? 0) > 0)
    return "var(--dsw-alias-state-success-primary)";
  return "var(--dsw-alias-label-dimmed)";
}
function hasAccount(status) {
  return !isProviderDisabled(status) && (status?.accounts.length ?? 0) > 0;
}
function AntigravityRiskNotice({ t }) {
  return (0, import_jsx_runtime10.jsxs)("div", { role: "note", className: "dsh-subscription-antigravity-notice", style: styles3.warnBanner, children: [(0, import_jsx_runtime10.jsx)("strong", { style: styles3.warnBannerTitle, children: t("antigravityNoticeTitle") }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.warnBannerBody, children: t("antigravityNoticeBody") })] });
}
function ClientVersionTag({ clientVersion, t }) {
  if (clientVersion === void 0)
    return null;
  return (0, import_jsx_runtime10.jsx)("span", { style: styles3.clientVersion, title: t("clientVersionHint"), children: t("clientVersion", { version: clientVersion.version, source: t(CLIENT_VERSION_SOURCES[clientVersion.source]) }) });
}
function statusText(t, status) {
  if (status === void 0)
    return t("checking");
  if (isProviderDisabled(status))
    return t("antigravityDisabledStatus");
  if (status.busy)
    return t("loginInProgress");
  if (status.accounts.length > 0)
    return t("loggedInCount", { count: status.accounts.length });
  return t("notLoggedIn");
}
function usageWindowLabel(t, window2) {
  const base = window2.kind === "session" ? t("usageSession") : window2.kind === "weekly" ? t("usageWeekly") : t("usageWindow");
  return window2.scope !== void 0 && window2.scope !== "" ? `${base} \xB7 ${window2.scope}` : base;
}
function usageBarColor(usedPercent) {
  if (!Number.isFinite(usedPercent))
    return "var(--dsw-alias-label-dimmed)";
  if (usedPercent >= 95)
    return "var(--dsw-alias-state-error-primary)";
  if (usedPercent >= 80)
    return "var(--dsw-alias-state-warn-label)";
  return "var(--dsw-alias-state-success-primary)";
}
function proxyStatusText(t, proxy, loadError) {
  if (loadError !== void 0)
    return t("proxyLoadFailed", { message: loadError });
  if (proxy === void 0)
    return t("proxyLoading");
  if (proxy.error !== void 0)
    return t("proxyStatusError", { message: proxy.error });
  if (proxy.enabled)
    return t("proxyStatusEnabled", { url: proxy.url });
  return t("proxyStatusNone");
}
function messageColor(tone) {
  return tone === "error" ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-state-success-primary)";
}
function SubscriptionsSection(props) {
  const quotaMode = useQuotaDisplayMode();
  const quotaNow = useQuotaClock();
  const { rpc, hideUsageHint = false, embedded = false, close, openUsageDashboard } = props;
  const t = props.t ?? fallbackTranslate;
  const openDashboard = openUsageDashboard === void 0 || embedded ? void 0 : () => {
    openUsageDashboard();
    close?.();
  };
  const [statuses, setStatuses] = (0, import_react8.useState)({});
  const [selectedProvider, setSelectedProvider] = (0, import_react8.useState)();
  const tabIdPrefix = (0, import_react8.useId)();
  const tabRefs = (0, import_react8.useRef)({});
  const focusToRestore = (0, import_react8.useRef)(null);
  (0, import_react8.useLayoutEffect)(() => {
    const previous = focusToRestore.current;
    focusToRestore.current = null;
    if (!previous || document.activeElement !== document.body && document.activeElement !== previous.element)
      return;
    if (previous.element.isConnected)
      previous.element.focus();
    else
      tabRefs.current[previous.provider]?.focus();
  }, [statuses]);
  const sortedProviders = sortedSubscriptionProviders(statuses);
  const activeProvider = selectedProvider ?? sortedProviders[0].id;
  const [errors, setErrors] = (0, import_react8.useState)({});
  const [manualDrafts, setManualDrafts] = (0, import_react8.useState)({
    codex: "",
    claude: "",
    grok: "",
    copilot: "",
    antigravity: ""
  });
  const [deviceCodes, setDeviceCodes] = (0, import_react8.useState)({});
  const [copiedCode, setCopiedCode] = (0, import_react8.useState)(void 0);
  const [usages, setUsages] = (0, import_react8.useState)({});
  const [usageErrors, setUsageErrors] = (0, import_react8.useState)({});
  const [usageLoading, setUsageLoading] = (0, import_react8.useState)({});
  const [resetConfirmation, setResetConfirmation] = (0, import_react8.useState)();
  const [resetBusy, setResetBusy] = (0, import_react8.useState)(false);
  const [resetAcknowledged, setResetAcknowledged] = (0, import_react8.useState)(false);
  const [resetMessage, setResetMessage] = (0, import_react8.useState)("");
  const [resetAccount, setResetAccount] = (0, import_react8.useState)();
  const resetDialogRef = (0, import_react8.useRef)(null);
  (0, import_react8.useEffect)(() => {
    if (resetConfirmation)
      resetDialogRef.current?.showModal();
    else
      resetDialogRef.current?.close();
  }, [resetConfirmation]);
  const [antigravityConfirmOpen, setAntigravityConfirmOpen] = (0, import_react8.useState)(false);
  const [antigravityAcknowledged, setAntigravityAcknowledged] = (0, import_react8.useState)(false);
  const [antigravityToggleBusy, setAntigravityToggleBusy] = (0, import_react8.useState)(false);
  const antigravityDialogRef = (0, import_react8.useRef)(null);
  (0, import_react8.useEffect)(() => {
    if (antigravityConfirmOpen)
      antigravityDialogRef.current?.showModal();
    else
      antigravityDialogRef.current?.close();
  }, [antigravityConfirmOpen]);
  const resetInflight = (0, import_react8.useRef)(false);
  const mountedRef = (0, import_react8.useRef)(true);
  const pollersRef = (0, import_react8.useRef)(/* @__PURE__ */ new Map());
  const usageInflightRef = (0, import_react8.useRef)(/* @__PURE__ */ new Set());
  const [proxy, setProxy] = (0, import_react8.useState)(void 0);
  const [proxyLoadError, setProxyLoadError] = (0, import_react8.useState)(void 0);
  const [proxyOpen, setProxyOpen] = (0, import_react8.useState)(false);
  const [managedProvider, setManagedProvider] = (0, import_react8.useState)();
  const [proxyEnabled, setProxyEnabled] = (0, import_react8.useState)(false);
  const [proxyUrl, setProxyUrl] = (0, import_react8.useState)("");
  const [proxyUsername, setProxyUsername] = (0, import_react8.useState)("");
  const [proxyPassword, setProxyPassword] = (0, import_react8.useState)("");
  const [proxyClearPassword, setProxyClearPassword] = (0, import_react8.useState)(false);
  const [proxyBypass, setProxyBypass] = (0, import_react8.useState)("");
  const [proxySaving, setProxySaving] = (0, import_react8.useState)(false);
  const [proxyTesting, setProxyTesting] = (0, import_react8.useState)(false);
  const [proxyMessage, setProxyMessage] = (0, import_react8.useState)(void 0);
  const [proxyTestResult, setProxyTestResult] = (0, import_react8.useState)(void 0);
  const setProviderError = (0, import_react8.useCallback)((provider, message) => {
    if (!mountedRef.current)
      return;
    setErrors((prev) => {
      const next = { ...prev };
      if (message === void 0)
        delete next[provider];
      else
        next[provider] = message;
      return next;
    });
  }, []);
  const stopPolling = (0, import_react8.useCallback)((provider) => {
    const poller = pollersRef.current.get(provider);
    if (poller !== void 0) {
      clearInterval(poller);
      pollersRef.current.delete(provider);
    }
  }, []);
  const refresh = (0, import_react8.useCallback)(async () => {
    if (rpc === void 0)
      return;
    let response;
    try {
      response = await callSubscriptionsAuth(rpc, "status", {});
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      for (const { id } of PROVIDERS)
        setProviderError(id, message);
      return;
    }
    if (!mountedRef.current)
      return;
    const focused = document.activeElement;
    const provider = focused instanceof HTMLElement ? focused.closest("[data-subscription-provider]")?.dataset.subscriptionProvider : void 0;
    focusToRestore.current = focused instanceof HTMLElement && provider ? { element: focused, provider } : null;
    setStatuses(response.providers);
    setSelectedProvider((current) => current ?? sortedSubscriptionProviders(response.providers)[0].id);
    for (const { id } of PROVIDERS)
      setProviderError(id, void 0);
    for (const { id } of PROVIDERS) {
      const status = response.providers[id];
      if (status.accounts.length > 0 || !status.busy) {
        stopPolling(id);
        setDeviceCodes((prev) => {
          if (prev[id] === void 0)
            return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    }
  }, [rpc, stopPolling, setProviderError]);
  const startPolling = (0, import_react8.useCallback)((provider) => {
    if (pollersRef.current.has(provider))
      return;
    pollersRef.current.set(provider, setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS));
  }, [refresh]);
  (0, import_react8.useEffect)(() => {
    mountedRef.current = true;
    void refresh().then(() => {
      if (!mountedRef.current)
        return;
      setStatuses((current) => {
        for (const { id } of PROVIDERS) {
          if (current[id]?.busy === true)
            startPolling(id);
        }
        return current;
      });
    });
    return () => {
      mountedRef.current = false;
      for (const poller of pollersRef.current.values())
        clearInterval(poller);
      pollersRef.current.clear();
    };
  }, [refresh, startPolling]);
  const loadUsage = (0, import_react8.useCallback)(async (provider, account, force = false) => {
    const key = `${provider}:${account}`;
    if (rpc === void 0 || usageInflightRef.current.has(key))
      return;
    usageInflightRef.current.add(key);
    setUsageLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const usage = await callSubscriptionsAuth(rpc, "usage", { provider, account, ...force ? { force: true } : {} });
      if (!mountedRef.current)
        return;
      setUsages((prev) => ({ ...prev, [key]: usage }));
      setUsageErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } catch (error) {
      if (mountedRef.current)
        setUsageErrors((prev) => ({ ...prev, [key]: messageOf(error) }));
    } finally {
      usageInflightRef.current.delete(key);
      if (mountedRef.current)
        setUsageLoading((prev) => ({ ...prev, [key]: false }));
    }
  }, [rpc]);
  (0, import_react8.useEffect)(() => {
    if (!rpc)
      return;
    const sync = (key, usage) => {
      const live = PROVIDERS.some(({ id }) => statuses[id]?.accounts.some((account) => `${id}:${account.key}` === key));
      if (!live)
        return;
      setUsages((previous) => ({ ...previous, [key]: usage }));
      if (!usage.refreshFailed)
        setUsageErrors((previous) => {
          const next = { ...previous };
          delete next[key];
          return next;
        });
    };
    const focus = () => {
      for (const { id } of PROVIDERS)
        for (const account of statuses[id]?.accounts ?? []) {
          const key = `${id}:${account.key}`;
          const usage = readUsageCache(rpc, key);
          if (usage)
            sync(key, usage);
        }
    };
    const unsubscribe = subscribeUsage(rpc, sync);
    focus();
    window.addEventListener("focus", focus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", focus);
    };
  }, [rpc, statuses]);
  async function prepareReset(account) {
    if (!rpc || resetInflight.current)
      return;
    resetInflight.current = true;
    setResetBusy(true);
    setResetAccount(account);
    setResetConfirmation(void 0);
    setResetMessage("");
    try {
      const result = await callSubscriptionsAuth(rpc, "prepareReset", { account });
      setResetAcknowledged(false);
      setResetConfirmation({ ...result, account });
    } catch (error) {
      setResetMessage(messageOf(error));
    } finally {
      resetInflight.current = false;
      setResetBusy(false);
    }
  }
  async function consumeReset() {
    if (!rpc || !resetConfirmation || !resetAcknowledged || resetInflight.current)
      return;
    const { account, ticket } = resetConfirmation;
    resetInflight.current = true;
    setResetBusy(true);
    setResetConfirmation(void 0);
    try {
      await callSubscriptionsAuth(rpc, "consumeReset", { account, ticket });
      setResetMessage(t("resetUseSuccess"));
    } catch (error) {
      setResetMessage(messageOf(error));
    } finally {
      await loadUsage("codex", account, true);
      resetInflight.current = false;
      setResetBusy(false);
    }
  }
  (0, import_react8.useEffect)(() => {
    const live = /* @__PURE__ */ new Set();
    for (const { id } of PROVIDERS) {
      if (isProviderDisabled(statuses[id]))
        continue;
      for (const account of statuses[id]?.accounts ?? []) {
        const key = `${id}:${account.key}`;
        live.add(key);
        if (usages[key] === void 0 && usageErrors[key] === void 0)
          void loadUsage(id, account.key);
      }
    }
    setUsages((prev) => dropStale(prev, live));
    setUsageErrors((prev) => dropStale(prev, live));
  }, [statuses, usages, usageErrors, loadUsage]);
  const toggleProviderEnabled = (0, import_react8.useCallback)(async (provider, enabled) => {
    if (rpc === void 0 || antigravityToggleBusy)
      return;
    setAntigravityToggleBusy(true);
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "setProviderEnabled", { provider, enabled });
      if (mountedRef.current)
        setAntigravityConfirmOpen(false);
      await refresh();
    } catch (error) {
      setProviderError(provider, messageOf(error));
    } finally {
      if (mountedRef.current)
        setAntigravityToggleBusy(false);
    }
  }, [rpc, antigravityToggleBusy, setProviderError, refresh]);
  const login = (0, import_react8.useCallback)(async (provider, method) => {
    if (rpc === void 0)
      return;
    setProviderError(provider, void 0);
    try {
      const response = await callSubscriptionsAuth(rpc, "login", {
        provider,
        ...method === void 0 ? {} : { method }
      });
      if (typeof response.authorizeUrl === "string" && response.authorizeUrl === "") {
        await refresh();
        return;
      }
      if (typeof response.authorizeUrl !== "string") {
        throw new SubscriptionsAuthError(t("loginMissingUrl"));
      }
      if (!mountedRef.current)
        return;
      setStatuses((prev) => ({
        ...prev,
        [provider]: { accounts: prev[provider]?.accounts ?? [], ...prev[provider], busy: true }
      }));
      if (typeof response.userCode === "string" && response.userCode.length > 0) {
        setDeviceCodes((prev) => ({ ...prev, [provider]: { userCode: response.userCode, verificationUrl: response.authorizeUrl } }));
      } else {
        window.open(response.authorizeUrl, "_blank", "noopener");
      }
      startPolling(provider);
    } catch (error) {
      setProviderError(provider, messageOf(error));
    }
  }, [rpc, t, setProviderError, startPolling]);
  const cancel = (0, import_react8.useCallback)(async (provider) => {
    if (rpc === void 0)
      return;
    stopPolling(provider);
    try {
      await callSubscriptionsAuth(rpc, "cancel", { provider });
    } catch (error) {
      setProviderError(provider, messageOf(error));
    }
    await refresh();
  }, [rpc, stopPolling, setProviderError, refresh]);
  const submitManual = (0, import_react8.useCallback)(async (provider) => {
    if (rpc === void 0)
      return;
    const input = manualDrafts[provider].trim();
    if (input === "")
      return;
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "manual", { provider, input });
      if (mountedRef.current)
        setManualDrafts((prev) => ({ ...prev, [provider]: "" }));
    } catch (error) {
      setProviderError(provider, messageOf(error));
    }
    await refresh();
  }, [rpc, manualDrafts, setProviderError, refresh]);
  const logout = (0, import_react8.useCallback)(async (provider, account, display, name) => {
    if (rpc === void 0)
      return;
    if (!window.confirm(t("logoutAccountConfirm", { provider: name, account: display })))
      return;
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "logout", { provider, account });
    } catch (error) {
      setProviderError(provider, messageOf(error));
    }
    await refresh();
  }, [rpc, t, setProviderError, refresh]);
  const setDefault = (0, import_react8.useCallback)(async (provider, account) => {
    if (rpc === void 0)
      return;
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "setDefault", { provider, account });
    } catch (error) {
      setProviderError(provider, messageOf(error));
    }
    await refresh();
  }, [rpc, setProviderError, refresh]);
  const copyDeviceCode = (0, import_react8.useCallback)((provider, userCode) => {
    void navigator.clipboard?.writeText(userCode).then(() => {
      if (!mountedRef.current)
        return;
      setCopiedCode(provider);
      setTimeout(() => {
        if (mountedRef.current) {
          setCopiedCode((current) => current === provider ? void 0 : current);
        }
      }, 1500);
    }).catch(() => void 0);
  }, []);
  (0, import_react8.useEffect)(() => {
    if (rpc === void 0)
      return;
    let alive = true;
    void callSubscriptionsAuth(rpc, "proxyGet", {}).then((view) => {
      if (!alive)
        return;
      setProxy(view);
      setProxyLoadError(void 0);
    }).catch((error) => {
      if (alive)
        setProxyLoadError(messageOf(error));
    });
    return () => {
      alive = false;
    };
  }, [rpc]);
  (0, import_react8.useEffect)(() => {
    if (!proxyOpen)
      return;
    const onKey = (event) => {
      if (event.key === "Escape")
        setProxyOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [proxyOpen]);
  const openProxyDialog = (0, import_react8.useCallback)(() => {
    if (proxy === void 0)
      return;
    setProxyEnabled(proxy.enabled);
    setProxyUrl(proxy.url);
    setProxyUsername(proxy.username ?? "");
    setProxyPassword("");
    setProxyClearPassword(false);
    setProxyBypass(proxy.bypass.join(", "));
    setProxyMessage(void 0);
    setProxyTestResult(void 0);
    setProxyOpen(true);
  }, [proxy]);
  const saveProxy = (0, import_react8.useCallback)(async () => {
    if (rpc === void 0)
      return;
    setProxySaving(true);
    setProxyMessage(void 0);
    try {
      const view = await callSubscriptionsAuth(rpc, "proxySet", {
        enabled: proxyEnabled,
        url: proxyUrl.trim(),
        username: proxyUsername,
        ...proxyClearPassword ? { password: null } : proxyPassword !== "" ? { password: proxyPassword } : {},
        bypass: proxyBypass.split(/[,\n]/).map((entry) => entry.trim()).filter((entry) => entry !== "")
      });
      setProxy(view);
      setProxyLoadError(void 0);
      setProxyMessage({ tone: "success", text: t("proxySaved") });
      setProxyOpen(false);
    } catch (error) {
      setProxyMessage({ tone: "error", text: t("proxySaveFailed", { message: messageOf(error) }) });
    } finally {
      setProxySaving(false);
    }
  }, [rpc, proxyEnabled, proxyUrl, proxyUsername, proxyPassword, proxyClearPassword, proxyBypass, t]);
  const testProxy = (0, import_react8.useCallback)(async () => {
    if (rpc === void 0 || proxyTesting)
      return;
    setProxyTesting(true);
    setProxyTestResult(void 0);
    try {
      setProxyTestResult(await callSubscriptionsAuth(rpc, "proxyTest", {
        proxy: {
          url: proxyUrl.trim(),
          ...proxyUsername.trim() !== "" ? { username: proxyUsername.trim() } : {},
          ...proxyPassword !== "" ? { password: proxyPassword } : {}
        }
      }));
    } catch (error) {
      setProxyTestResult({ ok: false, viaProxy: false, error: messageOf(error) });
    } finally {
      setProxyTesting(false);
    }
  }, [rpc, proxyTesting, proxyUrl, proxyUsername, proxyPassword]);
  if (rpc === void 0) {
    return (0, import_jsx_runtime10.jsx)("p", { style: styles3.intro, children: t("unavailable") });
  }
  const providerPanels = sortedProviders.map(({ id, name }) => {
    const status = statuses[id];
    const providerDisabled = isProviderDisabled(status);
    const busy = !providerDisabled && status?.busy === true;
    const deviceCode = deviceCodes[id];
    const accounts = status?.accounts ?? [];
    return (0, import_jsx_runtime10.jsx)("div", { role: "tabpanel", "data-subscription-provider": id, id: `${tabIdPrefix}-panel-${id}`, "aria-labelledby": `${tabIdPrefix}-tab-${id}`, hidden: activeProvider !== id, tabIndex: 0, children: (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-settings-card", style: styles3.card, children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-provider-header", children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-provider-identity", children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...styles3.cardHeader, flexWrap: "wrap" }, children: [(0, import_jsx_runtime10.jsx)("span", { style: { ...styles3.dot, background: dotColor(status) } }), (0, import_jsx_runtime10.jsx)("span", { style: styles3.name, children: status?.displayName || name }), status?.displayName && (0, import_jsx_runtime10.jsx)("small", { style: styles3.statusLine, children: name }), (0, import_jsx_runtime10.jsx)(ClientVersionTag, { clientVersion: status?.clientVersion, t })] }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: statusText(t, status) })] }), (0, import_jsx_runtime10.jsx)("div", { className: "dsh-subscription-provider-actions", children: providerDisabled ? (0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: antigravityToggleBusy, "aria-haspopup": "dialog", onClick: () => {
      setAntigravityAcknowledged(false);
      setAntigravityConfirmOpen(true);
    }, children: t("antigravityEnable") }) : (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [!busy && accounts.length === 0 && (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      void login(id);
    }, children: t("login") }), !busy && accounts.length > 0 && id === "claude" && (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-add-account", children: [(0, import_jsx_runtime10.jsx)(SettingHelp, { title: t("addAccountOAuth"), hint: t("addAccountHint"), t }), (0, import_jsx_runtime10.jsxs)("button", { type: "button", onClick: () => {
      void login(id, "oauth");
    }, children: [(0, import_jsx_runtime10.jsx)(ProviderActionIcon, { icon: "add" }), t("addAccountOAuth")] })] }), (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      void login(id, "keychain");
    }, children: t("addAccountKeychain") })] }), !busy && accounts.length > 0 && id !== "claude" && (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-add-account", children: [(0, import_jsx_runtime10.jsx)(SettingHelp, { title: t("addAccount"), hint: t("addAccountHint"), t }), (0, import_jsx_runtime10.jsxs)("button", { type: "button", onClick: () => {
      void login(id);
    }, children: [(0, import_jsx_runtime10.jsx)(ProviderActionIcon, { icon: "add" }), t("addAccount")] })] }), !busy && (0, import_jsx_runtime10.jsxs)("button", { type: "button", "aria-haspopup": "dialog", onClick: () => setManagedProvider({ id, name }), children: [(0, import_jsx_runtime10.jsx)(ProviderActionIcon, { icon: "manage" }), t("accountsManage")] }), !busy && id === "antigravity" && (0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: antigravityToggleBusy, onClick: () => {
      void toggleProviderEnabled("antigravity", false);
    }, children: t("antigravityDisable") }), busy && (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      void cancel(id);
    }, children: t("cancel") })] }) })] }), id === "antigravity" && (0, import_jsx_runtime10.jsx)(AntigravityRiskNotice, { t }), !providerDisabled && status?.detail !== void 0 && status.detail !== "" && (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: status.detail }), errors[id] !== void 0 && (0, import_jsx_runtime10.jsx)("p", { style: styles3.errorLine, children: errors[id] }), providerDisabled && accounts.length > 0 && (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: t("antigravitySavedAccounts", { count: accounts.length }) }), accounts.map((account) => {
      const display = account.account ?? account.key;
      return (0, import_jsx_runtime10.jsx)("div", { style: styles3.accountRow, children: (0, import_jsx_runtime10.jsxs)("div", { style: styles3.accountHeader, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.accountName, children: display }), (0, import_jsx_runtime10.jsx)("button", { type: "button", style: { marginLeft: "auto", flexShrink: 0 }, onClick: () => {
        void logout(id, account.key, display, name);
      }, children: t("logout") })] }) }, account.key);
    })] }), !providerDisabled && accounts.map((account) => {
      const usageKey = `${id}:${account.key}`;
      const usage = usages[usageKey];
      const shownWindows = visibleUsageWindows(id, usage?.windows, status?.visibleModels);
      const usageError = usageErrors[usageKey];
      const display = account.account ?? account.key;
      const sortedCredits = [...usage?.resetCredits ?? []].sort((a, b) => (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity));
      const balance = id === "codex" ? creditBalanceText(usage?.credits, t) : void 0;
      const resetCount = sortedCredits.length === 1 ? t("resetCreditAvailable") : t("resetCreditsAvailable", { count: sortedCredits.length });
      const nextReset = sortedCredits.find((c) => c.expiresAt === void 0 || c.expiresAt > Date.now());
      const resetBlock = usage ? resetActionBlock(usage) : "resetUseRefresh";
      const resetDisabled = resetBusy || resetBlock !== void 0;
      const showUsage = usage !== void 0 || usageError !== void 0 || usageLoading[usageKey] === true;
      return (0, import_jsx_runtime10.jsxs)("div", { style: styles3.accountRow, children: [(0, import_jsx_runtime10.jsxs)("div", { style: styles3.accountHeader, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", style: styles3.starButton, title: account.isDefault ? t("defaultBadge") : t("setDefault"), onClick: () => {
        if (!account.isDefault)
          void setDefault(id, account.key);
      }, children: account.isDefault ? "\u2605" : "\u2606" }), (0, import_jsx_runtime10.jsx)("span", { style: styles3.accountName, children: display }), account.plan !== void 0 && (0, import_jsx_runtime10.jsx)("span", { style: styles3.usagePlan, children: account.plan }), account.expiresAt !== void 0 && (0, import_jsx_runtime10.jsx)("span", { style: styles3.statusLine, children: t("accountExpires", { date: new Date(account.expiresAt).toLocaleString() }) }), (0, import_jsx_runtime10.jsx)("button", { type: "button", style: { marginLeft: "auto", flexShrink: 0 }, onClick: () => {
        void logout(id, account.key, display, name);
      }, children: t("logout") })] }), showUsage && (0, import_jsx_runtime10.jsxs)("div", { style: styles3.usage, children: [(0, import_jsx_runtime10.jsxs)("div", { style: styles3.usageHeader, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.usageTitle, children: t("usageTitle") }), usage?.plan !== void 0 && (0, import_jsx_runtime10.jsx)("span", { style: styles3.usagePlan, children: t("usagePlan", { plan: usage.plan }) }), usage?.supported !== false && (0, import_jsx_runtime10.jsx)(ProviderRefreshButton, { label: t("usageRefresh"), disabled: usageLoading[usageKey] === true, onClick: () => {
        void loadUsage(id, account.key, true);
      } })] }), usage && (0, import_jsx_runtime10.jsx)(UsageFreshness, { usage, t }), usage === void 0 && usageError === void 0 && (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: t("usageLoading") }), usageError !== void 0 && (0, import_jsx_runtime10.jsx)("p", { style: styles3.errorLine, children: t("usageError", { message: usageError }) }), usage?.windows !== void 0 && usage.windows.length > 0 && shownWindows.length === 0 && (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: t("usageNoVisibleModels") }), id === "antigravity" && shownWindows.some((window2) => antigravityQuotaScope(window2.scope)) ? (0, import_jsx_runtime10.jsx)(AntigravityQuotaSummary, { windows: shownWindows, t, mode: quotaMode }) : shownWindows.map((window2, index) => {
        const percent = quotaPercent(window2.usedPercent, quotaMode);
        return (0, import_jsx_runtime10.jsxs)("div", { style: styles3.usageRow, children: [(0, import_jsx_runtime10.jsxs)("div", { style: styles3.usageMeta, children: [(0, import_jsx_runtime10.jsx)("span", { children: usageWindowLabel(t, window2) }), (0, import_jsx_runtime10.jsxs)("span", { style: { color: usageBarColor(window2.usedPercent) }, children: [quotaText(window2.usedPercent, quotaMode, t), window2.resetsAt !== void 0 && ` \xB7 ${t("usageResets", { date: new Date(window2.resetsAt).toLocaleString() })}${window2.resetsAt <= quotaNow ? ` \xB7 ${t("quotaExpiredWindow")}` : ""}`] })] }), (0, import_jsx_runtime10.jsx)("div", { style: styles3.usageTrack, "aria-hidden": true, children: (0, import_jsx_runtime10.jsx)("div", { style: { ...styles3.usageFill, width: `${percent ?? 0}%`, background: usageBarColor(window2.usedPercent) } }) })] }, index);
      }), id === "codex" && (balance !== void 0 || usage?.resetCredits !== void 0 || resetAccount === account.key && !!resetMessage) && (0, import_jsx_runtime10.jsxs)("div", { className: "subscriptions-credit-summary", style: styles3.statusLine, children: [sortedCredits.length > 0 ? (0, import_jsx_runtime10.jsxs)("details", { className: "subscriptions-reset-credits", children: [(0, import_jsx_runtime10.jsxs)("summary", { children: [balance !== void 0 && (0, import_jsx_runtime10.jsx)("span", { children: balance }), (0, import_jsx_runtime10.jsxs)("span", { className: "subscriptions-reset-count", children: [(0, import_jsx_runtime10.jsx)("span", { children: resetCount }), (0, import_jsx_runtime10.jsxs)("span", { className: "subscriptions-reset-disclosure", children: [(0, import_jsx_runtime10.jsx)("span", { className: "subscriptions-reset-expand", children: t("modelsExpand") }), (0, import_jsx_runtime10.jsx)("span", { className: "subscriptions-reset-collapse", children: t("modelsCollapse") }), (0, import_jsx_runtime10.jsx)("svg", { "aria-hidden": "true", width: "12", height: "12", viewBox: "0 0 16 16", children: (0, import_jsx_runtime10.jsx)("path", { d: "m4 6 4 4 4-4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] })] }), (0, import_jsx_runtime10.jsx)("div", { className: "subscriptions-reset-list", children: sortedCredits.map((credit, index) => (0, import_jsx_runtime10.jsxs)("div", { className: "subscriptions-reset-row", children: [(0, import_jsx_runtime10.jsx)("span", { children: credit.expiresAt === void 0 ? t("resetCreditExpiryUnknown") : t("resetCreditExpires", { date: new Date(credit.expiresAt).toLocaleString() }) }), credit === nextReset && (0, import_jsx_runtime10.jsx)("button", { type: "button", "aria-disabled": resetDisabled, title: t(resetBusy ? "resetUseChecking" : resetBlock ?? "resetUseReady"), style: {
        height: 22,
        minHeight: 22,
        padding: "0 7px",
        opacity: resetDisabled ? 0.35 : 1,
        cursor: resetDisabled ? "not-allowed" : "pointer"
      }, onClick: () => {
        if (!resetDisabled)
          void prepareReset(account.key);
      }, children: resetBusy && resetAccount === account.key ? t("resetUseChecking") : t("resetUseButton") })] }, credit.id ?? index)) })] }) : (balance !== void 0 || usage?.resetCredits !== void 0) && (0, import_jsx_runtime10.jsxs)("div", { className: "subscriptions-credit-line", children: [balance !== void 0 && (0, import_jsx_runtime10.jsx)("span", { children: balance }), usage?.resetCredits !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: "subscriptions-reset-count", children: resetCount })] }), resetAccount === account.key && resetMessage && (0, import_jsx_runtime10.jsx)("p", { role: "status", style: styles3.statusLine, children: resetMessage })] }), id === "codex" && usage?.resetCreditsError !== void 0 && (0, import_jsx_runtime10.jsx)("p", { style: styles3.errorLine, children: t("resetCreditsError", { message: usage.resetCreditsError }) })] })] }, account.key);
    }), busy && deviceCode !== void 0 && (0, import_jsx_runtime10.jsxs)("div", { style: styles3.deviceCode, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.statusLine, children: t("deviceCodePrompt") }), (0, import_jsx_runtime10.jsx)("span", { style: styles3.deviceCodeText, children: deviceCode.userCode }), (0, import_jsx_runtime10.jsxs)("div", { style: styles3.actions, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      copyDeviceCode(id, deviceCode.userCode);
    }, children: copiedCode === id ? t("deviceCodeCopied") : t("deviceCodeCopy") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      window.open(deviceCode.verificationUrl, "_blank", "noopener");
    }, children: t("deviceCodeOpenPage") })] })] }), busy && deviceCode === void 0 && (0, import_jsx_runtime10.jsxs)("details", { style: styles3.manual, children: [(0, import_jsx_runtime10.jsx)("summary", { children: t("manualSummary") }), (0, import_jsx_runtime10.jsxs)("div", { style: styles3.manualRow, children: [(0, import_jsx_runtime10.jsx)("input", { style: styles3.manualInput, value: manualDrafts[id], placeholder: t("manualPlaceholder"), onChange: (event) => setManualDrafts((prev) => ({ ...prev, [id]: event.target.value })) }), (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => {
      void submitManual(id);
    }, children: t("submit") })] })] })] }) }, id);
  });
  providerPanels.push(...KEY_SUBSCRIPTION_PROVIDERS.map(({ id }) => (0, import_jsx_runtime10.jsx)("div", {
    role: "tabpanel",
    "data-subscription-provider": id,
    id: `${tabIdPrefix}-panel-${id}`,
    "aria-labelledby": `${tabIdPrefix}-tab-${id}`,
    hidden: activeProvider !== id,
    tabIndex: 0,
    children: activeProvider === id ? (0, import_jsx_runtime10.jsx)(SubscriptionKeyPanel, { rpc, provider: id }, id) : null
  }, id)));
  const proxyCardNode = (0, import_jsx_runtime10.jsxs)("div", { className: embedded ? "dsh-subscription-settings-card" : void 0, style: embedded ? { ...styles3.card, padding: "14px 16px", gap: 8 } : styles3.proxyCard, children: [(0, import_jsx_runtime10.jsxs)("div", { style: styles3.cardHeader, children: [(0, import_jsx_runtime10.jsx)("span", { style: {
    ...styles3.dot,
    background: proxy?.enabled === true ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)"
  } }), (0, import_jsx_runtime10.jsx)("span", { style: styles3.name, children: t("proxyTitle") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", style: { marginLeft: "auto", flexShrink: 0 }, onClick: openProxyDialog, children: t("proxyConfigure") })] }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: proxyStatusText(t, proxy, proxyLoadError) })] });
  const providerTabsNode = (0, import_jsx_runtime10.jsx)(SubscriptionTabs, { prefix: tabIdPrefix, label: t("providerTabs"), active: activeProvider, scrollLeftLabel: t("scrollProvidersLeft"), scrollRightLabel: t("scrollProvidersRight"), onSelect: setSelectedProvider, tabRefs, tabs: sortedProviders.map(({ id, name }) => {
    const status = statuses[id];
    const displayName = status?.displayName || name;
    return {
      key: id,
      id,
      label: displayName,
      provider: id,
      ariaLabel: displayName + " \u2014 " + statusText(t, status),
      content: (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsx)("span", { "aria-hidden": "true", style: { ...styles3.dot, background: dotColor(status) } }), displayName] })
    };
  }).concat(KEY_SUBSCRIPTION_PROVIDERS.map(({ id, name }) => ({
    key: id,
    id,
    label: name,
    provider: id,
    ariaLabel: name,
    content: name
  }))) });
  return (0, import_jsx_runtime10.jsxs)("div", { className: embedded ? "dsh-subscriptions-settings dsh-subscriptions-settings-embedded" : "dsh-subscriptions-settings", style: embedded ? { ...styles3.section, maxWidth: "none", width: "100%" } : styles3.section, children: [(0, import_jsx_runtime10.jsx)("style", { children: providerSettingsCss }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.intro, children: t("intro") }), !hideUsageHint && (0, import_jsx_runtime10.jsx)("p", { style: styles3.statusLine, children: t("usageSettingsHint") }), embedded ? (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsx)("div", { className: "dsh-subscription-provider-area", children: providerTabsNode }), (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscriptions-embedded-grid", children: [(0, import_jsx_runtime10.jsx)("div", { className: "dsh-subscriptions-embedded-main", children: providerPanels }), (0, import_jsx_runtime10.jsxs)("aside", { className: "dsh-subscriptions-embedded-aside", children: [(0, import_jsx_runtime10.jsx)(UsageBadgeDisplaySetting, { t, onOpenUsageDashboard: openDashboard }), proxyCardNode] })] })] }) : (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-provider-area", children: [providerTabsNode, providerPanels] }), (0, import_jsx_runtime10.jsx)("div", { style: styles3.separator }), (0, import_jsx_runtime10.jsx)(UsageBadgeDisplaySetting, { t, onOpenUsageDashboard: openDashboard }), proxyCardNode] }), managedProvider && (0, import_jsx_runtime10.jsx)(ProviderAccountManager, { provider: managedProvider.id, name: managedProvider.name, rpc, t, accountsVersion: JSON.stringify((statuses[managedProvider.id]?.accounts ?? []).map((account) => account.key).sort()), onClose: () => {
    setManagedProvider(void 0);
    void refresh();
  } }), (0, import_jsx_runtime10.jsx)("style", { children: ".subscriptions-reset-dialog::backdrop { background: var(--dsw-alias-bg-mask-1, #0006); backdrop-filter: var(--dsw-mask-blur, none); }" }), (0, import_jsx_runtime10.jsx)("dialog", { ref: resetDialogRef, className: "subscriptions-reset-dialog", "aria-labelledby": "subscriptions-reset-title", onCancel: () => setResetConfirmation(void 0), onClose: () => setResetConfirmation(void 0), style: { ...styles3.modal, display: resetConfirmation ? "flex" : "none", margin: "auto", color: "var(--dsw-alias-label-primary)" }, children: resetConfirmation && (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsx)("h3", { id: "subscriptions-reset-title", style: { ...styles3.modalTitle, margin: 0 }, children: t("resetUseConfirmTitle") }), (0, import_jsx_runtime10.jsx)("p", { style: { ...styles3.statusLine, overflowWrap: "anywhere" }, children: statuses.codex?.accounts.find((a) => a.key === resetConfirmation.account)?.account ?? resetConfirmation.account }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...styles3.usageMeta, gap: 12 }, children: [(0, import_jsx_runtime10.jsx)("span", { children: t("usageWeekly") }), (0, import_jsx_runtime10.jsxs)("strong", { children: [Math.round(resetConfirmation.weeklyUsedPercent), "%"] })] }), (0, import_jsx_runtime10.jsx)("div", { style: styles3.usageMeta, children: (0, import_jsx_runtime10.jsx)("span", { children: resetConfirmation.creditExpiresAt === void 0 ? t("resetCreditExpiryUnknown") : t("resetCreditExpires", { date: new Date(resetConfirmation.creditExpiresAt).toLocaleString() }) }) }), (0, import_jsx_runtime10.jsx)("p", { style: { ...styles3.statusLine, margin: "4px 0" }, children: t("resetUseWarning") }), (0, import_jsx_runtime10.jsxs)("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }, children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: resetAcknowledged, onChange: (e) => setResetAcknowledged(e.target.checked) }), t("resetUseAcknowledge")] }), (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: { ...styles3.actions, justifyContent: "flex-end", marginTop: 8 }, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", autoFocus: true, onClick: () => setResetConfirmation(void 0), children: t("cancel") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-subscription-primary", style: { opacity: resetAcknowledged ? 1 : 0.35, cursor: resetAcknowledged ? "pointer" : "not-allowed" }, disabled: !resetAcknowledged || resetBusy, onClick: () => {
    void consumeReset();
  }, children: t("resetUseConfirm") })] })] }) }), (0, import_jsx_runtime10.jsx)("dialog", { ref: antigravityDialogRef, className: "subscriptions-reset-dialog", "aria-labelledby": "subscriptions-antigravity-enable-title", onCancel: () => setAntigravityConfirmOpen(false), onClose: () => setAntigravityConfirmOpen(false), style: { ...styles3.modal, display: antigravityConfirmOpen ? "flex" : "none", margin: "auto", color: "var(--dsw-alias-label-primary)" }, children: antigravityConfirmOpen && (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [(0, import_jsx_runtime10.jsx)("h3", { id: "subscriptions-antigravity-enable-title", style: { ...styles3.modalTitle, margin: 0 }, children: t("antigravityEnableConfirmTitle") }), (0, import_jsx_runtime10.jsx)("p", { style: { ...styles3.statusLine, margin: "4px 0", color: "var(--dsw-alias-label-secondary)" }, children: t("antigravityEnableConfirmBody") }), (0, import_jsx_runtime10.jsxs)("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }, children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: antigravityAcknowledged, onChange: (e) => setAntigravityAcknowledged(e.target.checked) }), t("antigravityEnableAcknowledge")] }), (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: { ...styles3.actions, justifyContent: "flex-end", marginTop: 8 }, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", autoFocus: true, onClick: () => setAntigravityConfirmOpen(false), children: t("cancel") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-subscription-primary", style: { opacity: antigravityAcknowledged ? 1 : 0.35, cursor: antigravityAcknowledged ? "pointer" : "not-allowed" }, disabled: !antigravityAcknowledged || antigravityToggleBusy, onClick: () => {
    void toggleProviderEnabled("antigravity", true);
  }, children: t("antigravityEnableConfirm") })] })] }) }), proxyOpen && (0, import_jsx_runtime10.jsx)("div", { style: styles3.modalOverlay, onClick: () => setProxyOpen(false), children: (0, import_jsx_runtime10.jsxs)("div", { style: styles3.modal, onClick: (event) => event.stopPropagation(), children: [(0, import_jsx_runtime10.jsxs)("div", { style: styles3.modalHeader, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.modalTitle, children: t("proxyDialogTitle") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", style: { marginLeft: "auto" }, onClick: () => setProxyOpen(false), children: t("proxyDialogClose") })] }), (0, import_jsx_runtime10.jsxs)("label", { style: styles3.proxyCheck, children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: proxyEnabled, onChange: (event) => setProxyEnabled(event.target.checked) }), (0, import_jsx_runtime10.jsx)("span", { children: t("proxyEnabled") })] }), (0, import_jsx_runtime10.jsxs)("label", { style: styles3.proxyField, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.proxyLabel, children: t("proxyUrl") }), (0, import_jsx_runtime10.jsx)("input", { style: styles3.proxyInput, value: proxyUrl, placeholder: t("proxyUrlPlaceholder"), onChange: (event) => setProxyUrl(event.target.value) }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.proxyHint, children: t("proxyUrlHint") })] }), (0, import_jsx_runtime10.jsxs)("label", { style: styles3.proxyField, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.proxyLabel, children: t("proxyUsername") }), (0, import_jsx_runtime10.jsx)("input", { style: styles3.proxyInput, value: proxyUsername, placeholder: t("proxyUsernamePlaceholder"), onChange: (event) => setProxyUsername(event.target.value) })] }), (0, import_jsx_runtime10.jsxs)("div", { style: styles3.proxyField, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.proxyLabel, children: t("proxyPassword") }), (0, import_jsx_runtime10.jsx)("input", { type: "password", style: styles3.proxyInput, value: proxyPassword, placeholder: t("proxyPasswordPlaceholder"), onChange: (event) => setProxyPassword(event.target.value) }), (0, import_jsx_runtime10.jsxs)("label", { style: styles3.proxyCheck, children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: proxyClearPassword, onChange: (event) => setProxyClearPassword(event.target.checked) }), (0, import_jsx_runtime10.jsx)("span", { children: t("proxyClearPassword") })] })] }), (0, import_jsx_runtime10.jsxs)("label", { style: styles3.proxyField, children: [(0, import_jsx_runtime10.jsx)("span", { style: styles3.proxyLabel, children: t("proxyBypass") }), (0, import_jsx_runtime10.jsx)("input", { style: styles3.proxyInput, value: proxyBypass, placeholder: t("proxyBypassPlaceholder"), onChange: (event) => setProxyBypass(event.target.value) }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.proxyHint, children: t("proxyBypassHint") })] }), (0, import_jsx_runtime10.jsx)("p", { style: styles3.proxyHint, children: t("proxyNote") }), proxyMessage !== void 0 && (0, import_jsx_runtime10.jsx)("p", { style: { ...styles3.proxyMessage, color: messageColor(proxyMessage.tone) }, children: proxyMessage.text }), proxyTestResult !== void 0 && (0, import_jsx_runtime10.jsx)("p", { style: {
    ...styles3.proxyMessage,
    color: proxyTestResult.ok ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-state-error-primary)"
  }, children: proxyTestResult.ok ? proxyTestResult.viaProxy ? t("proxyTestOk", { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) }) : t("proxyTestOkDirect", { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) }) : t("proxyTestFail", { message: proxyTestResult.error ?? "" }) }), (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: styles3.proxyActions, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: proxyTesting, onClick: () => {
    void testProxy();
  }, children: proxyTesting ? t("proxyTesting") : t("proxyTest") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: proxySaving, onClick: () => {
    void saveProxy();
  }, children: proxySaving ? t("proxySaving") : t("proxySave") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => setProxyOpen(false), children: t("proxyCancel") })] })] }) })] });
}

// plugins/subscriptions-upstream/lib/client/ImageGenerateToolview.js
var import_jsx_runtime12 = require("react/jsx-runtime");
var primitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);

// plugins/subscriptions-upstream/lib/client/ImageGallery.js
var import_jsx_runtime11 = require("react/jsx-runtime");
var import_react9 = require("react");
function singleFit(attachment) {
  const natural = attachment.width / attachment.height;
  const ratio = Math.min(4, Math.max(0.25, natural));
  const box = ratio >= 1 ? { width: 240, height: 240 / ratio } : { width: 240 * ratio, height: 240 };
  const scale = Math.min(1, attachment.width / box.width, attachment.height / box.height);
  return {
    width: Math.max(1, Math.round(box.width * scale)),
    height: Math.max(1, Math.round(box.height * scale)),
    objectPosition: natural < 0.25 ? "center top" : natural > 4 ? "left center" : "center"
  };
}
var styles4 = {
  gallery: { display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-start" },
  frame: {
    display: "grid",
    placeItems: "center",
    overflow: "hidden",
    padding: 0,
    border: "1px solid var(--dsw-alias-border-l2-darkmode-thin)",
    borderRadius: 8,
    background: "var(--dsw-alias-interactive-bg-hover-solid)",
    cursor: "zoom-in"
  },
  tile: { width: 64, height: 64 },
  img: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  loading: { fontSize: 12, color: "var(--dsw-alias-label-tertiary)", padding: "0 8px" },
  error: {
    fontSize: 12,
    color: "var(--dsw-alias-state-error-primary)",
    cursor: "pointer",
    border: "1px solid var(--dsw-alias-border-l2-darkmode-thin)",
    borderRadius: 8,
    background: "transparent",
    padding: "6px 10px"
  },
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1e3,
    display: "grid",
    placeItems: "center",
    background: "rgba(0, 0, 0, 0.72)",
    padding: 24
  },
  overlayImg: { maxWidth: "92vw", maxHeight: "92vh", objectFit: "contain", borderRadius: 4 },
  close: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    display: "grid",
    placeItems: "center",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    background: "rgba(255, 255, 255, 0.16)",
    color: "#fff",
    fontSize: 16,
    lineHeight: 1
  }
};
function ImageLightbox({ src, alt, labels, onClose }) {
  (0, import_react9.useEffect)(() => {
    const onKey = (event) => {
      if (event.key === "Escape")
        onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (0, import_jsx_runtime11.jsxs)("div", { role: "dialog", "aria-label": labels.dialog, style: styles4.overlay, onClick: onClose, children: [(0, import_jsx_runtime11.jsx)("img", { src, alt, style: styles4.overlayImg, onClick: (event) => {
    event.stopPropagation();
  } }), (0, import_jsx_runtime11.jsx)("button", { type: "button", "aria-label": labels.close, style: styles4.close, onClick: onClose, children: "\xD7" })] });
}
function MessageImage({ attachment, load, variant, labels }) {
  const [src, setSrc] = (0, import_react9.useState)(null);
  const [error, setError] = (0, import_react9.useState)(false);
  const [open, setOpen] = (0, import_react9.useState)(false);
  const [attempt, setAttempt] = (0, import_react9.useState)(0);
  const retry = (0, import_react9.useCallback)(() => {
    setAttempt((a) => a + 1);
  }, []);
  const close = (0, import_react9.useCallback)(() => {
    setOpen(false);
  }, []);
  const fit = (0, import_react9.useMemo)(() => variant === "single" ? singleFit(attachment) : void 0, [attachment, variant]);
  (0, import_react9.useEffect)(() => {
    let live = true;
    setError(false);
    setSrc(null);
    void load(attachment).then((url) => {
      if (live)
        setSrc(url);
    }).catch(() => {
      if (live)
        setError(true);
    });
    return () => {
      live = false;
    };
  }, [attachment, load, attempt]);
  const label = attachment.name ?? labels.image;
  if (error) {
    return (0, import_jsx_runtime11.jsx)("button", { type: "button", style: styles4.error, onClick: retry, children: labels.loadFailed });
  }
  const box = fit === void 0 ? styles4.tile : { width: fit.width, height: fit.height };
  return (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [(0, import_jsx_runtime11.jsx)("button", { type: "button", style: { ...styles4.frame, ...box }, title: labels.open, "aria-label": labels.openNamed(label), onClick: () => {
    if (src !== null)
      setOpen(true);
  }, children: src === null ? (0, import_jsx_runtime11.jsx)("span", { style: styles4.loading, children: labels.loading }) : (0, import_jsx_runtime11.jsx)("img", { src, alt: label, style: { ...styles4.img, objectPosition: fit?.objectPosition } }) }), open && src !== null && (0, import_jsx_runtime11.jsx)(ImageLightbox, { src, alt: label, labels: labels.lightbox, onClose: close })] });
}
function ImageGallery({ images, load, labels }) {
  if (images.length === 0)
    return null;
  const variant = images.length === 1 ? "single" : "tile";
  return (0, import_jsx_runtime11.jsx)("div", { style: styles4.gallery, children: images.map((image, index) => (0, import_jsx_runtime11.jsx)(MessageImage, { attachment: image.attachment, load, variant, labels }, `${image.attachment.attachmentId}:${index}`)) });
}

// plugins/subscriptions-upstream/lib/client/host-icons.js
var NoIcon = () => null;
function hostIcon(icons, name) {
  const exports = icons;
  return exports[`Icon${name}Regular`] ?? exports[`Icon${name}16`] ?? NoIcon;
}

// plugins/subscriptions-upstream/lib/client/media-arguments.js
var PROMPT_MAX_LENGTH = 60;
function mediaArguments(block) {
  const args = block.args;
  const raw = "kind" in block ? block.call?.argsRaw : "argsRaw" in block ? block.argsRaw : void 0;
  let prompt;
  let references;
  if (args !== void 0) {
    prompt = args.textPrefix("prompt", PROMPT_MAX_LENGTH + 1);
    if (!prompt) {
      for (const key of args.keys()) {
        const candidate = args.textPrefix(key, PROMPT_MAX_LENGTH + 1);
        if (candidate) {
          prompt = candidate;
          break;
        }
      }
    }
    references = args.value("referenceImages");
  } else if (raw !== void 0) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        const fields = parsed;
        if (typeof fields.prompt === "string" && fields.prompt !== "")
          prompt = fields.prompt;
        else
          prompt = Object.values(fields).find((value) => typeof value === "string" && value !== "");
        references = fields.referenceImages;
      }
    } catch {
    }
  }
  const line = (prompt ?? raw ?? "").split("\n", 1)[0] ?? "";
  return {
    prompt: line.length > PROMPT_MAX_LENGTH ? line.slice(0, PROMPT_MAX_LENGTH) + "\u2026" : line,
    references: Array.isArray(references) ? references.length : 0
  };
}

// plugins/subscriptions-upstream/lib/client/ImageGenerateToolview.js
var SparkleIcon = hostIcon(primitives, "Sparkle");
function createImageLoader(rpc) {
  return (attachment) => callSubscriptionsAuth(rpc, "image", { ...attachment }).then((result) => `data:${result.mediaType};base64,${result.dataBase64}`);
}
function fallbackTranslate2(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function resultText(block) {
  if (!("kind" in block))
    return "";
  const parts = [];
  for (const part of block.content) {
    if (part.type === "text")
      parts.push(part.text);
  }
  if (parts.length === 0 && block.error !== void 0)
    parts.push(`${block.error.name}: ${block.error.code}`);
  return parts.join("\n");
}
function resultImages(block) {
  if (!("kind" in block))
    return [];
  const images = [];
  for (const part of block.content) {
    if (part.type === "image")
      images.push({ attachment: part.attachment });
  }
  return images;
}
var styles5 = {
  container: { display: "flex", flexDirection: "column", gap: 6, padding: "4px 0" },
  row: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 },
  icon: { display: "inline-flex", flexShrink: 0, color: "var(--dsw-alias-label-tertiary)" },
  title: {
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  subtle: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  output: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },
  error: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" }
};
function ImageGenerateToolview(props) {
  const { block, load } = props;
  const t = props.t ?? fallbackTranslate2;
  if (block === void 0)
    return null;
  const settled = "kind" in block;
  const { prompt, references } = mediaArguments(block);
  const title = `image_generate${references > 0 ? ` (${references} ref)` : ""}: ${prompt}`;
  const images = resultImages(block);
  const text = settled ? resultText(block) : "";
  const labels = {
    image: t("image"),
    open: t("viewImage"),
    openNamed: (name) => t("viewImageNamed", { name }),
    loading: t("imageLoading"),
    loadFailed: t("imageLoadFailed"),
    lightbox: { dialog: t("imagePreview"), close: t("imageClose") }
  };
  return (0, import_jsx_runtime12.jsxs)("div", { style: styles5.container, children: [(0, import_jsx_runtime12.jsxs)("div", { style: styles5.row, children: [(0, import_jsx_runtime12.jsx)("span", { style: styles5.icon, children: (0, import_jsx_runtime12.jsx)(SparkleIcon, { size: 14 }) }), (0, import_jsx_runtime12.jsx)("span", { style: styles5.title, children: title })] }), !settled && (0, import_jsx_runtime12.jsx)("p", { style: styles5.subtle, children: t("generating") }), settled && block.isError && text !== "" && (0, import_jsx_runtime12.jsx)("p", { style: styles5.error, children: text.split("\n", 1)[0] }), settled && !block.isError && images.length > 0 && load !== void 0 && (0, import_jsx_runtime12.jsx)(ImageGallery, { images, load, labels }), settled && !block.isError && images.length === 0 && text !== "" && (0, import_jsx_runtime12.jsx)("p", { style: styles5.output, children: text })] });
}

// plugins/subscriptions-upstream/lib/client/VideoGenerateToolview.js
var import_jsx_runtime13 = require("react/jsx-runtime");
var import_react10 = require("react");
var primitives2 = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var SparkleIcon2 = hostIcon(primitives2, "Sparkle");
function createVideoLoader(rpc) {
  return (name) => callSubscriptionsAuth(rpc, "video", { name });
}
function fallbackTranslate3(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function resultText2(block) {
  if (!("kind" in block))
    return "";
  const parts = [];
  for (const part of block.content) {
    if (part.type === "text")
      parts.push(part.text);
  }
  if (parts.length === 0 && block.error !== void 0)
    parts.push(`${block.error.name}: ${block.error.code}`);
  return parts.join("\n");
}
function resolveFileName(block) {
  if (!("kind" in block))
    return void 0;
  const meta = block.meta;
  if (typeof meta === "object" && meta !== null) {
    const fileName = meta.fileName;
    if (typeof fileName === "string" && fileName.length > 0)
      return fileName;
  }
  const match = /^Saved video to (.+\.mp4)/m.exec(resultText2(block));
  if (match === null)
    return void 0;
  const path = match[1];
  return path.slice(path.lastIndexOf("/") + 1);
}
function base64Bytes(dataBase64) {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++)
    bytes[index] = binary.charCodeAt(index);
  return bytes;
}
var styles6 = {
  container: { display: "flex", flexDirection: "column", gap: 6, padding: "4px 0" },
  row: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 },
  icon: { display: "inline-flex", flexShrink: 0, color: "var(--dsw-alias-label-tertiary)" },
  title: {
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  subtle: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  output: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },
  error: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" },
  video: {
    display: "block",
    maxWidth: 480,
    width: "100%",
    borderRadius: 8,
    backgroundColor: "var(--dsw-alias-fill-tertiary)"
  }
};
function VideoGenerateToolview(props) {
  const { block, loadVideo } = props;
  const t = props.t ?? fallbackTranslate3;
  const settled = block !== void 0 && "kind" in block;
  const isError = settled && block.isError;
  const fileName = block !== void 0 && settled && !isError ? resolveFileName(block) : void 0;
  const [load, setLoad] = (0, import_react10.useState)({ phase: "loading" });
  (0, import_react10.useEffect)(() => {
    if (fileName === void 0 || loadVideo === void 0)
      return;
    let cancelled = false;
    let objectUrl;
    setLoad({ phase: "loading" });
    loadVideo(fileName).then((video) => {
      if (cancelled)
        return;
      objectUrl = URL.createObjectURL(new Blob([base64Bytes(video.dataBase64).slice()], { type: video.mediaType }));
      setLoad({ phase: "ready", url: objectUrl });
    }, (error) => {
      if (cancelled)
        return;
      setLoad({ phase: "failed", message: error instanceof Error ? error.message : String(error) });
    });
    return () => {
      cancelled = true;
      if (objectUrl !== void 0)
        URL.revokeObjectURL(objectUrl);
    };
  }, [fileName, loadVideo]);
  if (block === void 0)
    return null;
  const { prompt } = mediaArguments(block);
  const title = `video_generate: ${prompt}`;
  const text = settled ? resultText2(block) : "";
  return (0, import_jsx_runtime13.jsxs)("div", { style: styles6.container, children: [(0, import_jsx_runtime13.jsxs)("div", { style: styles6.row, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.icon, children: (0, import_jsx_runtime13.jsx)(SparkleIcon2, { size: 14 }) }), (0, import_jsx_runtime13.jsx)("span", { style: styles6.title, children: title })] }), !settled && (0, import_jsx_runtime13.jsx)("p", { style: styles6.subtle, children: t("generatingVideo") }), settled && isError && text !== "" && (0, import_jsx_runtime13.jsx)("p", { style: styles6.error, children: text.split("\n", 1)[0] }), settled && !isError && fileName !== void 0 && load.phase === "loading" && (0, import_jsx_runtime13.jsx)("p", { style: styles6.subtle, children: t("videoLoading") }), settled && !isError && fileName !== void 0 && load.phase === "failed" && (0, import_jsx_runtime13.jsx)("p", { style: styles6.error, children: t("videoLoadFailed", { message: load.message }) }), settled && !isError && fileName !== void 0 && load.phase === "ready" && // eslint-disable-next-line jsx-a11y/media-has-caption -- generated clip; no caption track exists.
  (0, import_jsx_runtime13.jsx)("video", { style: styles6.video, src: load.url, controls: true, preload: "metadata" }), settled && !isError && fileName === void 0 && text !== "" && (0, import_jsx_runtime13.jsx)("p", { style: styles6.output, children: text })] });
}

// plugins/subscriptions-upstream/lib/client/SpeedSelect.js
var import_jsx_runtime14 = require("react/jsx-runtime");
var import_react11 = require("react");
function createSpeedLoader(connection, models, sessionId) {
  return async () => {
    const directories = models();
    const directory = directories?.directoryFor(sessionId);
    const current = (await directory?.load())?.current ?? null;
    const state = await callSubscriptionsAuth(connection.rpc, "speed", {
      sessionId,
      ...current?.provider === "codex" ? { model: current.model } : {}
    });
    const visible = current !== null && current.provider === "codex" && state.fastModels.includes(current.model);
    const latest = (await directory?.load())?.current ?? null;
    if (latest?.provider !== current?.provider || latest?.model !== current?.model) {
      throw new Error("Model changed while loading speed");
    }
    return { visible, tier: state.tier, ...visible && current ? { model: current.model } : {} };
  };
}
function createSpeedSetter(connection, sessionId, models) {
  return async (tier, displayedModel) => {
    try {
      const directories = models?.();
      const current = directories === void 0 ? null : (await directories.directoryFor(sessionId).load()).current;
      if (models !== void 0 && current?.provider !== "codex")
        return false;
      if (displayedModel !== void 0 && current?.model !== displayedModel)
        return false;
      await callSubscriptionsAuth(connection.rpc, "setSpeed", {
        sessionId,
        tier,
        ...current?.provider === "codex" ? { model: current.model } : {}
      });
      return true;
    } catch {
      return false;
    }
  };
}
function fallbackTranslate4(key) {
  return en[key];
}
var TIERS = ["standard", "fast"];
var POLL_INTERVAL_MS2 = 3e3;
function SpeedSelect({ loadSpeed, setSpeed, t }) {
  const translate = t ?? fallbackTranslate4;
  const [state, setState] = (0, import_react11.useState)(null);
  const [open, setOpen] = (0, import_react11.useState)(false);
  const [busy, setBusy] = (0, import_react11.useState)(false);
  const rootRef = (0, import_react11.useRef)(null);
  const loadRef = (0, import_react11.useRef)(loadSpeed);
  loadRef.current = loadSpeed;
  const generation = (0, import_react11.useRef)(0);
  const mounted = (0, import_react11.useRef)(false);
  const refresh = async () => {
    if (!mounted.current)
      return;
    const id = ++generation.current;
    try {
      const loaded = await loadRef.current?.();
      if (loaded && id === generation.current)
        setState(loaded);
    } catch {
    }
  };
  (0, import_react11.useEffect)(() => {
    if (loadRef.current === void 0)
      return;
    mounted.current = true;
    let cancelled = false;
    let inflight = false;
    const reload2 = () => {
      const load = loadRef.current;
      if (load === void 0 || inflight || cancelled)
        return;
      inflight = true;
      void refresh().finally(() => {
        inflight = false;
      });
    };
    reload2();
    const timer = setInterval(reload2, POLL_INTERVAL_MS2);
    return () => {
      mounted.current = false;
      ++generation.current;
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  (0, import_react11.useEffect)(() => {
    if (!open)
      return;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
    };
  }, [open]);
  if (loadSpeed === void 0 || setSpeed === void 0 || state === null || !state.visible) {
    return null;
  }
  const choose = (tier) => {
    if (busy)
      return;
    if (tier === state.tier) {
      setOpen(false);
      return;
    }
    setBusy(true);
    void setSpeed(tier, state.model).then((ok) => {
      if (!mounted.current)
        return;
      setBusy(false);
      if (ok)
        setOpen(false);
      void refresh();
    }, () => {
      if (mounted.current) {
        setBusy(false);
        void refresh();
      }
    });
  };
  const show = () => {
    setOpen(true);
    void refresh();
  };
  const tierName = (tier) => translate(tier === "fast" ? "speedFast" : "speedStandard");
  const tierDescription = (tier) => translate(tier === "fast" ? "speedFastDescription" : "speedStandardDescription");
  const triggerLabel = `${translate("speed")} \xB7 ${tierName(state.tier)}`;
  return (0, import_jsx_runtime14.jsxs)("div", { ref: rootRef, className: "dsh-subscription-speed", style: styles7.root, onKeyDown: (event) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }, children: [(0, import_jsx_runtime14.jsx)("style", { children: subscriptionChromeCss }), open && (0, import_jsx_runtime14.jsx)("div", { style: styles7.menu, role: "menu", "aria-label": translate("speed"), children: TIERS.map((tier) => (0, import_jsx_runtime14.jsxs)("button", { type: "button", role: "menuitemradio", "aria-checked": tier === state.tier, style: styles7.item, disabled: busy, onClick: () => {
    choose(tier);
  }, children: [(0, import_jsx_runtime14.jsx)("span", { style: styles7.itemCheck, children: tier === state.tier ? "\u2713" : "" }), (0, import_jsx_runtime14.jsxs)("span", { style: styles7.itemText, children: [(0, import_jsx_runtime14.jsx)("span", { style: styles7.itemName, children: tierName(tier) }), (0, import_jsx_runtime14.jsx)("span", { style: styles7.itemDescription, children: tierDescription(tier) })] })] }, tier)) }), (0, import_jsx_runtime14.jsx)("button", { type: "button", style: styles7.trigger, "aria-haspopup": "menu", "aria-expanded": open, title: triggerLabel, disabled: busy, onClick: () => {
    if (open)
      setOpen(false);
    else
      show();
  }, children: triggerLabel })] });
}
var styles7 = {
  root: { position: "relative", display: "inline-flex" },
  trigger: {
    border: "0.5px solid var(--dsw-alias-border-l3)",
    borderRadius: "var(--dsw-radius-sm, 8px)",
    background: "var(--dsh-subscription-speed-hover, transparent)",
    color: "var(--dsw-alias-label-secondary)",
    font: "inherit",
    fontSize: 12,
    lineHeight: "18px",
    padding: "2px 8px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },
  menu: {
    position: "absolute",
    bottom: "100%",
    right: 0,
    marginBottom: 4,
    minWidth: 180,
    padding: 4,
    zIndex: 20,
    background: "var(--dsw-specific-menu, var(--dsw-alias-bg-layer-2))",
    border: 0,
    boxShadow: "var(--dsw-elevation-prominent)",
    borderRadius: "var(--dsw-radius-lg, 16px)",
    display: "flex",
    flexDirection: "column",
    gap: 2
  },
  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: 6,
    width: "100%",
    border: "none",
    borderRadius: "var(--dsw-radius-sm, 8px)",
    background: "var(--dsh-subscription-speed-hover, transparent)",
    padding: "6px 8px",
    cursor: "pointer",
    font: "inherit",
    textAlign: "left"
  },
  itemCheck: {
    width: 14,
    flexShrink: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-primary)"
  },
  itemText: { display: "flex", flexDirection: "column" },
  itemName: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-primary)" },
  itemDescription: { fontSize: 11, lineHeight: "16px", color: "var(--dsw-alias-label-tertiary)" }
};

// plugins/subscriptions-upstream/lib/client/SubscriptionUsageBadge.js
var import_jsx_runtime15 = require("react/jsx-runtime");
var import_react13 = require("react");
var import_react_dom = require("react-dom");
var primitives3 = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// plugins/subscriptions-upstream/lib/client/use-badge-position.js
var import_react12 = require("react");
function badgePosition(anchor, panel, viewport, gap, margin) {
  const clamp = (value, max) => Math.max(margin, Math.min(value, Math.max(margin, max)));
  const above = anchor.top - gap - panel.height;
  const preferredTop = above >= margin ? above : anchor.bottom + gap;
  return {
    left: clamp(anchor.left, viewport.width - margin - panel.width),
    top: clamp(preferredTop, viewport.height - margin - panel.height)
  };
}
function useBadgePosition(open, anchorRef, panelRef, gap, margin) {
  const [position, setPosition] = (0, import_react12.useState)(null);
  (0, import_react12.useLayoutEffect)(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (anchor === null || panel === null)
      return;
    const place = () => {
      const next = badgePosition(anchor.getBoundingClientRect(), panel.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }, gap, margin);
      setPosition((previous) => previous?.left === next.left && previous.top === next.top ? previous : next);
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const observer = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(place);
    observer?.observe(anchor);
    observer?.observe(panel);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      observer?.disconnect();
    };
  }, [open, anchorRef, panelRef, gap, margin]);
  return position;
}

// plugins/subscriptions-upstream/lib/client/SubscriptionUsageBadge.js
function usageBadgeIcon(icons) {
  return hostIcon(icons, "DataOutline");
}
var UsageBadgeIcon = usageBadgeIcon(primitives3);
var USAGE_POLL_INTERVAL_MS = 15 * 6e4;
var MODEL_POLL_INTERVAL_MS = 3e3;
var PANEL_GAP = 8;
var PANEL_MARGIN = 12;
function accountWindowExhausted(account) {
  return account.windows.some((window2) => window2.scope === void 0 && Number.isFinite(window2.usedPercent) && window2.usedPercent >= 100);
}
function accountHasSpendableCredits(account) {
  const credits = account.usage?.credits;
  if (credits === void 0 || credits.overageLimitReached === true)
    return false;
  if (credits.unlimited)
    return true;
  if (credits.balance !== void 0) {
    const balance = Number(credits.balance);
    return Number.isFinite(balance) && balance > 0;
  }
  return credits.hasCredits;
}
function CodexExhaustionNotice({ display, translate }) {
  if (display.provider !== "codex" || display.accounts.length === 0 || !display.accounts.every(accountWindowExhausted))
    return null;
  const key = display.accounts.some(accountHasSpendableCredits) ? "usageBadgeCodexCreditsFallback" : "usageBadgeAllCodexExhausted";
  return (0, import_jsx_runtime15.jsx)("p", { role: "status", children: translate(key) });
}
function pillAccountOf(d) {
  return d.accounts.find((a) => a.isDefault) ?? d.accounts[0];
}
function enabledBadgeRoster(providers) {
  const roster = [];
  for (const provider of Object.keys(providers)) {
    const status = providers[provider];
    if (status?.enabled === false)
      continue;
    for (const account of accountsOf(status))
      roster.push({ provider, account });
  }
  return roster;
}
var PROVIDER_NAMES = {
  codex: "Codex",
  claude: "Claude",
  grok: "Grok",
  copilot: "Copilot",
  antigravity: "Antigravity"
};
function createCurrentModelReader(models, sessionId) {
  return async () => {
    const directories = models();
    if (directories === void 0)
      return void 0;
    const { current } = await directories.directoryFor(sessionId).load();
    return current ?? void 0;
  };
}
function windowLabel(w) {
  if (w.resetsAt === void 0) {
    if (w.scope !== void 0 && w.scope !== "")
      return w.scope;
    switch (w.kind) {
      case "session":
        return "5h";
      case "weekly":
        return "Wk";
      default:
        return "W";
    }
  }
  const ms = Math.max(0, w.resetsAt - Date.now());
  const minutes = Math.floor(ms / 6e4);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0)
    return `${days}d ${hours % 24}h`;
  if (hours > 0)
    return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}
function prioritizeWindows(windows, model, provider) {
  return model === void 0 ? [...windows] : [
    ...windows.filter((w) => provider === "antigravity" ? antigravityQuotaApplies(w.scope, model) : w.scope === model),
    ...windows.filter((w) => provider === "antigravity" ? !antigravityQuotaApplies(w.scope, model) : w.scope !== model)
  ];
}
var WINDOW_PREVIEW_LIMIT = 4;
function previewWindows(windows, model, provider) {
  const ordered = prioritizeWindows(windows, model, provider);
  const limit = provider === "antigravity" ? Math.min(2, model === void 0 ? 0 : windows.filter((w) => antigravityQuotaApplies(w.scope, model)).length) : WINDOW_PREVIEW_LIMIT;
  return { shown: ordered.slice(0, limit), hidden: ordered.slice(limit) };
}
function compactWindows(windows) {
  const rank = (w) => w.kind === "session" ? 0 : w.kind === "weekly" ? 1 : 2;
  return [...windows].sort((a, b) => rank(a) - rank(b));
}
function compactPercentages(windows, t, mode) {
  return compactWindows(windows).slice(0, 2).map((w) => quotaText(w.usedPercent, mode, t)).join(" / ");
}
function compactSegment(d, model, t = fallbackTranslate5, mode = "used") {
  if (d.accounts.length > 1)
    return `${d.name} \xB7 ${t("quotaSignedIn", { count: d.accounts.length })}`;
  const account = pillAccountOf(d);
  if (!account)
    return `${d.name} \xB7 ${t("quotaUnknown")}`;
  const windows = account.windows;
  if (windows.length === 0)
    return `${d.name} \xB7 ${quotaUnavailableText(account.usage, account.loadFailed === true, t) ?? t("usageNoVisibleModels")}`;
  if (d.provider === "antigravity") {
    const matching = model === void 0 ? [] : windows.filter((w) => antigravityQuotaApplies(w.scope, model));
    if (matching.length === 0) {
      return `${d.name} \xB7 ${t(model === void 0 ? "usageBadgeModelCount" : "usageBadgeModelUnavailable", {
        count: new Set(windows.map((w) => w.scope).filter(Boolean)).size
      })}`;
    }
    return `${d.name} \xB7 ${compactPercentages(matching, t, mode)}`;
  }
  return `${d.name} \xB7 ${compactPercentages(windows, t, mode)}`;
}
function retainSubscriptionSelection(previous, current) {
  if (current === void 0)
    return previous;
  return Object.hasOwn(PROVIDER_NAMES, current.provider) ? current : void 0;
}
function collapsedDisplays(displays, current) {
  const match = displays.find((d) => d.provider === current);
  return match === void 0 ? [] : [match];
}
function expandedDisplays(displays, current) {
  const match = displays.find((d) => d.provider === current);
  return match === void 0 ? displays : [match, ...displays.filter((d) => d !== match)];
}
function accountsOf(status) {
  if (status === void 0 || status.accounts.length === 0)
    return [];
  return [...status.accounts].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}
function fallbackTranslate5(key, params) {
  return en[key].replace(/\{(\w+)\}/g, (_, name) => String(params?.[name] ?? ""));
}
function usageWindowLabel2(t, window2) {
  const base = window2.kind === "session" ? t("usageSession") : window2.kind === "weekly" ? t("usageWeekly") : t("usageWindow");
  return window2.scope !== void 0 && window2.scope !== "" ? `${base} \xB7 ${window2.scope}` : base;
}
function SubscriptionUsageBadge({ rpc, currentModel, t }) {
  const translate = t ?? fallbackTranslate5;
  const [displays, setDisplays] = (0, import_react13.useState)([]);
  const [selection, setSelection] = (0, import_react13.useState)(void 0);
  const [lastSubscription, setLastSubscription] = (0, import_react13.useState)(void 0);
  const displayMode = useUsageBadgeMode();
  const quotaMode = useQuotaDisplayMode();
  useQuotaClock();
  const current = selection?.provider;
  const badgeSelection = retainSubscriptionSelection(lastSubscription, selection);
  const [open, setOpen] = (0, import_react13.useState)(false);
  const [hover, setHover] = (0, import_react13.useState)(false);
  const inflightRef = (0, import_react13.useRef)(false);
  const cacheSyncRequested = (0, import_react13.useRef)(false);
  const mountedRef = (0, import_react13.useRef)(true);
  const rootRef = (0, import_react13.useRef)(null);
  const panelRef = (0, import_react13.useRef)(null);
  const seatRef = (0, import_react13.useRef)(null);
  const currentRef = (0, import_react13.useRef)(currentModel);
  currentRef.current = currentModel;
  const lastKnownRef = (0, import_react13.useRef)(/* @__PURE__ */ new Map());
  const failedAccountsRef = (0, import_react13.useRef)(/* @__PURE__ */ new Set());
  const namesRevision = (0, import_react13.useRef)(0);
  const recentNames = (0, import_react13.useRef)(/* @__PURE__ */ new Map());
  const statusRef = (0, import_react13.useRef)();
  const refresh = (0, import_react13.useCallback)(async (cacheOnly = false) => {
    if (rpc === void 0)
      return;
    if (inflightRef.current) {
      if (cacheOnly)
        cacheSyncRequested.current = true;
      return;
    }
    inflightRef.current = true;
    const revision = namesRevision.current;
    try {
      const statusResp = cacheOnly ? statusRef.current : await callSubscriptionsAuth(rpc, "status", {});
      if (!statusResp)
        return;
      statusRef.current = statusResp;
      if (!mountedRef.current)
        return;
      const roster = enabledBadgeRoster(statusResp.providers);
      const keyOf = (provider, account) => `${provider}:${account.key}`;
      const lastKnown = lastKnownRef.current;
      const failedAccounts = failedAccountsRef.current;
      const live = new Set(roster.map(({ provider, account }) => keyOf(provider, account)));
      for (const key of failedAccounts)
        if (!live.has(key))
          failedAccounts.delete(key);
      for (const key of lastKnown.keys()) {
        if (!live.has(key))
          lastKnown.delete(key);
      }
      if (roster.length === 0) {
        setDisplays([]);
        return;
      }
      const results = await Promise.allSettled(roster.map(async ({ provider, account }) => {
        const usage = cacheOnly ? readUsageCache(rpc, keyOf(provider, account)) : await callSubscriptionsAuth(rpc, "usage", { provider, account: account.key });
        if (!usage)
          throw new Error("No cached quota");
        return { provider, account, usage };
      }));
      if (!mountedRef.current)
        return;
      for (const [index, result] of results.entries()) {
        const { provider, account } = roster[index];
        const key = keyOf(provider, account);
        if (result.status === "fulfilled") {
          lastKnown.set(key, result.value.usage);
          failedAccounts.delete(key);
        } else {
          if (!cacheOnly)
            failedAccounts.add(key);
          const previous = lastKnown.get(key);
          if (previous)
            lastKnown.set(key, { ...previous, stale: true, refreshFailed: true });
        }
      }
      const byProvider = /* @__PURE__ */ new Map();
      for (const { provider, account } of roster) {
        const key = keyOf(provider, account);
        const usage = lastKnown.get(key);
        const windows = usage?.windows ?? [];
        const plan = usage?.plan ?? account.plan;
        const row = {
          key: account.key,
          loadFailed: failedAccounts.has(key),
          ...usage === void 0 ? {} : { usage },
          isDefault: account.isDefault,
          ...account.account === void 0 ? {} : { account: account.account },
          ...plan === void 0 ? {} : { plan },
          // Filter only the display row, not lastKnown: restoring visibility
          // must also work when the next usage request fails and uses the cache.
          windows: visibleUsageWindows(provider, windows, statusResp.providers[provider]?.visibleModels)
        };
        const display = byProvider.get(provider);
        if (display === void 0)
          byProvider.set(provider, { provider, name: statusResp.providers[provider]?.displayName || PROVIDER_NAMES[provider], accounts: [row] });
        else
          display.accounts.push(row);
      }
      setDisplays([...byProvider.values()].map((row) => {
        const saved = recentNames.current.get(row.provider);
        return saved && saved.revision > revision ? { ...row, name: saved.name } : row;
      }));
    } catch {
      for (const key of lastKnownRef.current.keys())
        failUsage(rpc, key);
      if (mountedRef.current)
        setDisplays((previous) => previous.map((display) => ({
          ...display,
          accounts: display.accounts.map((account) => ({
            ...account,
            ...account.usage ? { usage: { ...account.usage, stale: true, refreshFailed: true } } : {}
          }))
        })));
    } finally {
      inflightRef.current = false;
      if (cacheSyncRequested.current && mountedRef.current) {
        cacheSyncRequested.current = false;
        queueMicrotask(() => {
          void refresh(true);
        });
      }
    }
  }, [rpc]);
  (0, import_react13.useEffect)(() => {
    if (!rpc || displayMode === "hidden")
      return;
    const sync = () => {
      void refresh(true);
    };
    const unsubscribe = subscribeUsage(rpc, sync);
    window.addEventListener("focus", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", sync);
    };
  }, [rpc, displayMode, refresh]);
  (0, import_react13.useEffect)(() => {
    const update = (event) => {
      const { provider, displayName } = event.detail;
      recentNames.current.set(provider, { revision: ++namesRevision.current, name: displayName || PROVIDER_NAMES[provider] });
      setDisplays((current2) => current2.map((row) => row.provider === provider ? { ...row, name: displayName || PROVIDER_NAMES[provider] } : row));
    };
    window.addEventListener(DISPLAY_NAME_CHANGED, update);
    return () => {
      window.removeEventListener(DISPLAY_NAME_CHANGED, update);
    };
  }, []);
  (0, import_react13.useEffect)(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  (0, import_react13.useEffect)(() => {
    if (displayMode === "hidden")
      return;
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, USAGE_POLL_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [refresh, displayMode]);
  (0, import_react13.useEffect)(() => {
    if (currentRef.current === void 0)
      return;
    let cancelled = false;
    let inflight = false;
    const reload2 = () => {
      const read = currentRef.current;
      if (read === void 0 || inflight)
        return;
      inflight = true;
      void read().then((model) => {
        if (cancelled)
          return;
        setLastSubscription((previous) => retainSubscriptionSelection(previous, model));
        setSelection(model);
      }, () => {
      }).finally(() => {
        inflight = false;
      });
    };
    reload2();
    const timer = setInterval(reload2, MODEL_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  const pos = useBadgePosition(open, rootRef, panelRef, PANEL_GAP, PANEL_MARGIN);
  (0, import_dsh_client_ui_primitives2.useDismissOnOutsidePointer)(rootRef, open, setOpen, panelRef);
  (0, import_react13.useEffect)(() => {
    if (!open)
      return;
    const onKeyDown = (event) => {
      if (event.key === "Escape")
        setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  const [statsRow, setStatsRow] = (0, import_react13.useState)(null);
  (0, import_react13.useEffect)(() => {
    const seat2 = seatRef.current;
    if (seat2 === null)
      return;
    const scope = statsScopeOf(seat2);
    if (scope === null)
      return;
    const find = () => scope.querySelector("[data-composer-stats]");
    setStatsRow(find());
    const observer = new MutationObserver(() => {
      setStatsRow(find());
    });
    observer.observe(scope, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  }, []);
  const seat = (0, import_jsx_runtime15.jsx)("span", { ref: seatRef, style: styles8.seat, "aria-hidden": true });
  const collapsed = collapsedDisplays(displays, badgeSelection?.provider);
  const visible = displayMode !== "hidden" && collapsed.length > 0;
  (0, import_react13.useEffect)(() => {
    if (!visible)
      setOpen(false);
  }, [visible]);
  if (!visible)
    return seat;
  const label = compactSegment(collapsed[0], badgeSelection?.model, translate, quotaMode);
  const expanded = expandedDisplays(displays, badgeSelection?.provider);
  const title = translate("usageBadgeTitle");
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next)
      void refresh();
  };
  const pill = (0, import_jsx_runtime15.jsxs)("span", { ref: rootRef, style: styles8.anchor, children: [(0, import_jsx_runtime15.jsx)("style", { children: subscriptionChromeCss }), (0, import_jsx_runtime15.jsxs)("button", { type: "button", className: "dsh-subscription-usage-pill", style: { ...styles8.pill, ...hover || open ? styles8.pillActive : {} }, "aria-haspopup": "dialog", "aria-expanded": open, "aria-label": `${title} \xB7 ${label}`, title, onMouseEnter: () => {
    setHover(true);
  }, onMouseLeave: () => {
    setHover(false);
  }, onClick: toggle, children: [(0, import_jsx_runtime15.jsx)(UsageBadgeIcon, {}), (0, import_jsx_runtime15.jsx)("span", { style: styles8.label, children: label })] }), open && (0, import_react_dom.createPortal)((0, import_jsx_runtime15.jsxs)("div", { ref: panelRef, role: "dialog", "aria-label": title, className: "dsh-subscription-usage-panel", style: { ...styles8.panel, ...pos ?? MEASURE_STYLE }, children: [(0, import_jsx_runtime15.jsx)("div", { style: styles8.title, children: (0, import_jsx_runtime15.jsxs)("span", { style: styles8.titleLabel, children: [(0, import_jsx_runtime15.jsx)(UsageBadgeIcon, {}), title] }) }), (0, import_jsx_runtime15.jsx)("div", { style: styles8.titleRule, "aria-hidden": true }), expanded.map((d, index) => (0, import_jsx_runtime15.jsxs)("section", { style: index === 0 ? void 0 : styles8.section, children: [(0, import_jsx_runtime15.jsxs)("div", { style: styles8.providerRow, children: [(0, import_jsx_runtime15.jsxs)("span", { style: styles8.providerName, children: [d.name, d.provider === current && (0, import_jsx_runtime15.jsx)("span", { style: styles8.currentTag, children: translate("usageBadgeCurrent") })] }), d.accounts.length === 1 && (0, import_jsx_runtime15.jsx)(AccountMeta, { account: d.accounts[0], translate })] }), (0, import_jsx_runtime15.jsx)("p", { style: { ...styles8.providerMeta, whiteSpace: "normal", overflow: "visible" }, children: translate("quotaAccountsHint") }), (0, import_jsx_runtime15.jsx)(CodexExhaustionNotice, { display: d, translate }), d.accounts.map((account, accountIndex) => (0, import_jsx_runtime15.jsxs)("div", { style: accountIndex === 0 ? void 0 : styles8.accountBlock, children: [d.accounts.length > 1 && (0, import_jsx_runtime15.jsx)("div", { style: styles8.accountRow, children: (0, import_jsx_runtime15.jsx)(AccountMeta, { account, translate }) }), (0, import_jsx_runtime15.jsx)(UsageFreshness, { usage: account.usage, failed: account.loadFailed === true, t: translate }), d.provider === "codex" && creditBalanceText(account.usage?.credits, translate) !== void 0 && (0, import_jsx_runtime15.jsx)("p", { style: styles8.providerMeta, children: creditBalanceText(account.usage?.credits, translate) }), !!account.usage?.windows?.length && (0, import_jsx_runtime15.jsx)(AccountWindows, { windows: account.windows, model: d.provider === badgeSelection?.provider ? badgeSelection.model : void 0, provider: d.provider, translate, mode: quotaMode }, `${d.provider}:${badgeSelection?.model ?? ""}`)] }, account.key))] }, d.provider))] }), document.body)] });
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [seat, statsRow !== null && statsRow.isConnected ? (0, import_react_dom.createPortal)(pill, statsRow) : pill] });
}
function statsScopeOf(seat) {
  let node = seat.parentElement;
  for (let depth = 0; node !== null && depth < 4; depth++) {
    if (node.querySelector("[data-composer-stats]") !== null)
      return node;
    node = node.parentElement;
  }
  return seat.parentElement;
}
function AccountMeta({ account, translate }) {
  const parts = [account.account ?? account.key, account.plan === void 0 ? void 0 : translate("usagePlan", { plan: account.plan })].filter((part) => part !== void 0 && part !== "");
  return (0, import_jsx_runtime15.jsxs)("span", { style: styles8.providerMeta, title: account.account, children: [account.isDefault && (0, import_jsx_runtime15.jsx)("span", { style: styles8.defaultStar, "aria-label": translate("quotaDefaultAccount"), title: translate("quotaDefaultAccount"), children: "\u2605 " }), parts.join(" \xB7 ")] });
}
function AccountWindows({ windows, model, provider, translate, mode }) {
  if (windows.length === 0)
    return (0, import_jsx_runtime15.jsx)("p", { style: styles8.providerMeta, children: translate("usageNoVisibleModels") });
  if (provider === "antigravity" && windows.some((window2) => antigravityQuotaScope(window2.scope))) {
    return (0, import_jsx_runtime15.jsx)(AntigravityQuotaSummary, { windows, t: translate, mode });
  }
  const { shown, hidden } = previewWindows(windows, model, provider);
  const rows = (items) => (0, import_jsx_runtime15.jsx)("dl", { style: styles8.details, children: items.map((w, i) => (0, import_jsx_runtime15.jsx)(WindowRow, { label: `${usageWindowLabel2(translate, w)}${model !== void 0 && (provider === "antigravity" ? antigravityQuotaApplies(w.scope, model) : w.scope === model) ? ` \xB7 ${translate("usageBadgeCurrent")}` : ""}`, window: w, translate, mode }, i)) });
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [rows(shown), hidden.length > 0 && (0, import_jsx_runtime15.jsxs)("details", { style: styles8.moreWindows, children: [(0, import_jsx_runtime15.jsx)("summary", { style: styles8.moreSummary, children: translate("usageBadgeMoreWindows", { count: hidden.length }) }), rows(hidden)] })] });
}
function WindowRow({ label, window: w, translate, mode }) {
  const selectedMode = useQuotaDisplayMode();
  const quotaMode = mode ?? selectedMode;
  const percent = quotaPercent(w.usedPercent, quotaMode);
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [(0, import_jsx_runtime15.jsx)("dt", { style: styles8.dt, children: label }), (0, import_jsx_runtime15.jsxs)("dd", { style: { ...styles8.dd, color: usageBarColor(w.usedPercent) }, children: [quotaText(w.usedPercent, quotaMode, translate), w.resetsAt !== void 0 && (0, import_jsx_runtime15.jsxs)("span", { style: styles8.reset, children: [" \xB7 ", w.resetsAt <= Date.now() ? translate("quotaExpiredWindow") : windowLabel(w)] })] }), (0, import_jsx_runtime15.jsx)("div", { style: styles8.bar, "aria-hidden": true, children: (0, import_jsx_runtime15.jsx)("div", { style: { ...styles8.barFill, width: `${percent ?? 0}%`, background: usageBarColor(w.usedPercent) } }) })] });
}
var MEASURE_STYLE = { visibility: "hidden", left: 0, top: 0 };
var styles8 = {
  seat: { display: "none" },
  anchor: { minWidth: 0, maxWidth: "100%", display: "inline-flex" },
  // Mirrors the host StatsPills pill so the badge reads as a sibling of the
  // shipped time/token pills.
  pill: {
    boxSizing: "border-box",
    maxWidth: "100%",
    color: "var(--dsw-alias-label-tertiary)",
    font: "inherit",
    fontSize: "calc(var(--dsh-content-font-size-secondary, 13px) - 1px)",
    fontVariantNumeric: "tabular-nums",
    lineHeight: "calc(20px + var(--dsh-content-font-delta-secondary, 0px))",
    whiteSpace: "nowrap",
    background: "transparent",
    border: "none",
    borderRadius: 999,
    alignItems: "center",
    gap: 6,
    padding: "1px 8px",
    display: "inline-flex",
    cursor: "pointer"
  },
  pillActive: {
    background: "var(--dsw-alias-interactive-bg-hover)",
    color: "var(--dsw-alias-label-secondary)"
  },
  label: { textOverflow: "ellipsis", minWidth: 0, overflow: "hidden" },
  // Mirrors the host stat-dialog panel.
  panel: {
    position: "fixed",
    zIndex: 1100,
    boxSizing: "border-box",
    background: "var(--dsw-specific-menu)",
    width: "max-content",
    minWidth: "min(300px, 100vw - 24px)",
    maxWidth: "min(440px, 100vw - 24px)",
    maxHeight: "min(560px, 100dvh - 24px)",
    overflowY: "auto",
    overscrollBehavior: "contain",
    boxShadow: "var(--dsw-elevation-prominent)",
    color: "var(--dsw-alias-label-secondary)",
    cursor: "default",
    border: 0,
    borderRadius: "var(--dsw-radius-lg, 16px)",
    padding: 16,
    fontSize: 12,
    lineHeight: "18px"
  },
  title: {
    color: "var(--dsw-alias-label-primary)",
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 8,
    fontWeight: 500
  },
  titleLabel: { alignItems: "center", gap: 6, minWidth: 0, display: "inline-flex" },
  titleRule: { borderTop: "0.5px solid var(--dsw-alias-border-l2)", marginBottom: 10 },
  section: { marginTop: 12, paddingTop: 10, borderTop: "0.5px solid var(--dsw-alias-border-l2)" },
  providerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 16,
    marginBottom: 6
  },
  providerName: { color: "var(--dsw-alias-label-primary)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 6 },
  currentTag: {
    fontSize: 10,
    lineHeight: "14px",
    fontWeight: 400,
    padding: "0 5px",
    borderRadius: 7,
    color: "var(--dsw-alias-label-secondary)",
    background: "var(--dsw-alias-interactive-bg-hover)"
  },
  providerMeta: {
    color: "var(--dsw-alias-label-tertiary)",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  // Same star and color as the default-account marker in Settings → 订阅.
  defaultStar: { color: "var(--dsw-alias-state-warn-label)" },
  accountBlock: { marginTop: 8 },
  accountRow: { display: "flex", marginBottom: 4 },
  details: {
    color: "var(--dsw-alias-label-tertiary)",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    gap: "4px 16px",
    margin: 0
  },
  moreWindows: { marginTop: 8 },
  moreSummary: { cursor: "pointer", color: "var(--dsw-alias-label-secondary)", marginBottom: 8 },
  dt: { minWidth: 0, margin: 0, overflowWrap: "anywhere" },
  dd: {
    minWidth: 0,
    margin: 0,
    color: "var(--dsw-alias-label-secondary)",
    fontVariantNumeric: "tabular-nums",
    textAlign: "right",
    overflowWrap: "anywhere"
  },
  reset: { color: "var(--dsw-alias-label-tertiary)" },
  bar: {
    gridColumn: "1 / -1",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    background: "var(--dsw-alias-border-l2)",
    marginBottom: 2
  },
  barFill: { height: "100%", borderRadius: 2 }
};

// plugins/subscriptions-upstream/lib/client/fast-command.js
function fastCommandDescription(t) {
  return () => t();
}

// plugins/subscriptions-upstream/lib/client/SubscriptionNavIcon.js
var import_jsx_runtime16 = require("react/jsx-runtime");
function SubscriptionNavIcon({ size }) {
  return (0, import_jsx_runtime16.jsxs)("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime16.jsx)("rect", { x: "3", y: "5", width: "18", height: "14", rx: "2.5" }), (0, import_jsx_runtime16.jsx)("path", { d: "M3 9h18M7 15h4" })] });
}

// plugins/subscriptions-upstream/lib/client/SubscriptionsPage.js
var import_jsx_runtime23 = require("react/jsx-runtime");
var import_react19 = require("react");

// plugins/subscriptions-upstream/lib/client/UsageDashboard.js
var import_jsx_runtime21 = require("react/jsx-runtime");
var import_react18 = require("react");

// plugins/subscriptions-upstream/lib/client/usage-dashboard-styles.js
var usageDashboardCss = `
.dsh-usage-dashboard {
  --dsh-heat-0: var(--dsw-alias-bg-layer-2, #eef1f5);
  --dsh-heat-1: #cde3ff;
  --dsh-heat-2: #8bc0ff;
  --dsh-heat-3: #4c8dff;
  --dsh-heat-4: #1f5eff;
  --dsh-tok-input: #3b82f6;
  --dsh-tok-output: #10b981;
  --dsh-tok-cache-read: #8b5cf6;
  --dsh-tok-cache-write: #f59e0b;
  --dsh-provider-codex: #10a37f;
  --dsh-provider-claude: #d97757;
  --dsh-provider-grok: #7c6cff;
  --dsh-provider-antigravity: #3b82f6;

  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) 28px 44px calc(28px + var(--dsh-frame-leading-clearance, 0px));
}
.dsh-usage-dashboard.dsh-usage-dashboard-embedded {
  height: auto;
  overflow: visible;
  background: transparent;
  padding: 0;
}
.dsh-subscriptions-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) 28px 44px calc(28px + var(--dsh-frame-leading-clearance, 0px));
}
body[data-ds-dark-theme] .dsh-subscriptions-page {
  color-scheme: dark;
}
.dsh-subscriptions-page *,
.dsh-subscriptions-page *::before,
.dsh-subscriptions-page *::after {
  box-sizing: border-box;
}
.dsh-subscriptions-page-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.dsh-subscriptions-page-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  padding-bottom: 0;
}
.dsh-subscriptions-page-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.dsh-subscriptions-page-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dsh-subscriptions-page-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px 11px;
  border: 0;
  border-bottom: 2px solid transparent;
  margin-bottom: -0.5px;
  border-radius: var(--dsw-radius-sm, 6px) var(--dsw-radius-sm, 6px) 0 0;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.dsh-subscriptions-page-tab:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.dsh-subscriptions-page-tab[aria-selected="true"] {
  color: var(--dsw-alias-label-primary);
  border-bottom-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
}
.dsh-subscriptions-page-tab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: -2px;
}
.dsh-subscriptions-page-panel {
  min-width: 0;
}
.dsh-subscriptions-page .dsh-subscription-tabs-shell {
  --tabs-surface: var(--dsw-alias-bg-base);
}
.dsh-subscriptions-settings-embedded {
  width: 100%;
  max-width: none;
}
.dsh-subscriptions-settings-embedded .dsh-subscription-tabs-shell {
  margin-bottom: 0;
}
.dsh-subscriptions-settings-embedded .dsh-subscription-tabs-track {
  padding: 2px 2px 4px;
}
.dsh-subscriptions-embedded-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;
  min-width: 0;
}
.dsh-subscriptions-embedded-main {
  min-width: 0;
}
.dsh-subscriptions-embedded-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.dsh-subscriptions-page .dsh-subscription-settings-card {
  border: 0.5px solid var(--dsw-alias-border-l2) !important;
  border-radius: var(--dsw-radius-xl, 16px) !important;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1)) !important;
  padding: 16px 18px !important;
}
body[data-ds-dark-theme] .dsh-usage-dashboard {
  --dsh-heat-0: rgba(255, 255, 255, 0.055);
  --dsh-heat-1: #16335b;
  --dsh-heat-2: #1f4f94;
  --dsh-heat-3: #3374d6;
  --dsh-heat-4: #60a5fa;
  --dsh-tok-input: #60a5fa;
  --dsh-tok-output: #34d399;
  --dsh-tok-cache-read: #a78bfa;
  --dsh-tok-cache-write: #fbbf24;
  color-scheme: dark;
}
.dsh-usage-dashboard *,
.dsh-usage-dashboard *::before,
.dsh-usage-dashboard *::after {
  box-sizing: border-box;
}
.dsh-usage-container {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.dsh-usage-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
}
.dsh-usage-title-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-usage-title {
  margin: 0;
  font-size: 22px;
  line-height: 30px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-subtitle {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.dsh-usage-updated {
  font-size: 12px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
  font-variant-numeric: tabular-nums;
  margin-right: 4px;
}
.dsh-usage-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, opacity 120ms ease;
}
.dsh-usage-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
}
.dsh-usage-btn:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
}
.dsh-usage-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.dsh-usage-btn:focus-visible,
.dsh-usage-select:focus-visible,
.dsh-usage-pill:focus-visible,
.dsh-usage-heat-cell:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-usage-btn-danger {
  color: var(--dsw-alias-state-error-primary, #d92d20);
}
.dsh-usage-btn-quiet {
  border-color: transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
}

/* Filter Bar */
.dsh-usage-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 12px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dsh-usage-filter-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 11px;
  border: 0.5px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
.dsh-usage-pill:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-pill[aria-pressed="true"] {
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.dsh-usage-pill-badge {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 400;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  align-self: center;
}
.dsh-usage-segmented {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  min-height: 36px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  gap: 2px;
}
.dsh-usage-segmented-compact {
  min-height: 30px;
  padding: 2px;
  border-radius: 8px;
}
.dsh-usage-segmented-compact .dsh-usage-pill {
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
}
.dsh-usage-select {
  min-width: 150px;
  max-width: 260px;
  height: 36px;
  padding: 0 28px 0 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
}
.dsh-usage-select option,
.dsh-usage-select optgroup {
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}

/* Banners */
.dsh-usage-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 10px 14px;
  border-radius: var(--dsw-radius-lg, 12px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
}
.dsh-usage-banner-error {
  background: rgba(217, 45, 32, 0.08);
  border-color: rgba(217, 45, 32, 0.3);
  color: var(--dsw-alias-state-error-primary, #d92d20);
}
.dsh-usage-banner-warn {
  background: var(--dsw-alias-state-warn-tertiary, rgba(245, 158, 11, 0.1));
  border-color: rgba(245, 158, 11, 0.3);
  color: var(--dsw-alias-label-primary);
}

/* Cards */
.dsh-usage-card {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.dsh-usage-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
}
.dsh-usage-card-title {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-card-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

/* KPI Grid */
.dsh-usage-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.dsh-usage-kpi-card {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.dsh-usage-kpi-label {
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-weight: 500;
}
.dsh-usage-kpi-value {
  font-size: 24px;
  line-height: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-usage-kpi-sub {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
}
.dsh-usage-split-bar {
  display: flex;
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
  gap: 1px;
  margin-top: 2px;
}

/* Heatmap */
.dsh-usage-heatmap-body {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(260px, 1fr);
  gap: 18px 24px;
  align-items: start;
}
.dsh-usage-heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
  max-width: 100%;
}
.dsh-usage-heatmap-inner {
  display: inline-flex;
  flex-direction: column;
  gap: 4px;
}
.dsh-usage-heatmap-months {
  display: grid;
  grid-auto-flow: column;
  gap: 3px;
  padding-left: 30px;
  height: 16px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-heatmap-month-label {
  white-space: nowrap;
  overflow: visible;
}
.dsh-usage-heatmap-matrix {
  display: flex;
  gap: 6px;
  align-items: flex-start;
}
.dsh-usage-heatmap-weekdays {
  display: grid;
  grid-template-rows: repeat(7, 14px);
  gap: 3px;
  width: 24px;
  font-size: 10px;
  line-height: 14px;
  color: var(--dsw-alias-label-tertiary);
  text-align: right;
  user-select: none;
}
.dsh-usage-heatmap-weeks {
  display: flex;
  gap: 3px;
}
.dsh-usage-heatmap-col {
  display: grid;
  grid-template-rows: repeat(7, 14px);
  gap: 3px;
}
.dsh-usage-heat-cell {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0.5px solid rgba(128, 128, 128, 0.14);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 90ms ease, outline-color 90ms ease;
}
.dsh-usage-heat-cell:hover {
  transform: scale(1.16);
}
.dsh-usage-heat-cell[data-empty="true"] {
  visibility: hidden;
  pointer-events: none;
}
.dsh-usage-heat-cell[data-level="0"] { background: var(--dsh-heat-0); }
.dsh-usage-heat-cell[data-level="1"] { background: var(--dsh-heat-1); }
.dsh-usage-heat-cell[data-level="2"] { background: var(--dsh-heat-2); }
.dsh-usage-heat-cell[data-level="3"] { background: var(--dsh-heat-3); }
.dsh-usage-heat-cell[data-level="4"] { background: var(--dsh-heat-4); }
.dsh-usage-heat-cell[aria-pressed="true"] {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.dsh-usage-heat-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-heat-swatch {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
  border: 0.5px solid rgba(128, 128, 128, 0.14);
}
.dsh-usage-day-inspector {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-usage-day-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dsh-usage-day-models {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dsh-usage-day-model-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  min-width: 0;
}
.dsh-usage-day-model-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-day-model-val {
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}

/* Charts Row */
.dsh-usage-charts-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 16px;
}
.dsh-usage-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dsh-usage-legend-swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}
.dsh-usage-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}
.dsh-usage-chart-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.dsh-usage-tooltip {
  position: absolute;
  top: 6px;
  z-index: 10;
  pointer-events: none;
  min-width: 175px;
  max-width: 240px;
  padding: 9px 11px;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary));
  border: 0.5px solid var(--dsw-alias-border-l2);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
.dsh-usage-tooltip-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

/* Distribution Bars */
.dsh-usage-dist-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}
.dsh-usage-dist-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-usage-dist-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-dist-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-dist-val {
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-dist-track {
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  overflow: hidden;
  display: flex;
}
.dsh-usage-dist-sub {
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

/* Quota Cycles Dual-Axis Combo Chart */
.dsh-usage-cycle-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.dsh-usage-cycles-legend-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.dsh-usage-legend-line {
  display: inline-block;
  width: 14px;
  height: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-label-primary);
  opacity: 0.85;
  flex-shrink: 0;
}
.dsh-usage-legend-hollow {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--dsw-alias-label-tertiary);
  background: transparent;
  flex-shrink: 0;
}
.dsh-usage-legend-active-bar {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 2px;
  border: 1.5px solid var(--dsw-alias-state-success-primary, #10b981);
  background: rgba(16, 185, 129, 0.25);
  flex-shrink: 0;
}
.dsh-usage-active-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-usage-active-strip-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
  margin-right: 2px;
  white-space: nowrap;
}
.dsh-usage-active-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  max-width: 100%;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11.5px;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
.dsh-usage-active-pill:hover {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
}
.dsh-usage-active-pill[aria-pressed="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
  box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary, transparent);
}
.dsh-usage-active-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-usage-active-pill-kind {
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
}
.dsh-usage-active-pill-tok {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.dsh-usage-active-pill-pct {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.dsh-usage-active-pill-pct[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, #10b981); }
.dsh-usage-active-pill-pct[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-usage-active-pill-pct[data-tone="danger"] { color: var(--dsw-alias-state-error-primary, #ef4444); }
.dsh-usage-active-pill-pct[data-tone="na"] { color: var(--dsw-alias-label-tertiary); font-weight: 400; }

.dsh-usage-combo-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}
.dsh-usage-combo-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

/* Inline Pinned Cycle Inspector */
.dsh-usage-cycle-inspector {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-usage-cycle-inspector-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 12px 20px;
  align-items: start;
}
.dsh-usage-cycle-inspector-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-window-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-usage-window-id {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 160px;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
}
.dsh-usage-window-provider {
  white-space: nowrap;
  flex-shrink: 0;
}
.dsh-usage-window-sep {
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
  flex-shrink: 0;
}
.dsh-usage-window-account {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-window-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.dsh-usage-cycle-metrics {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.dsh-usage-cycle-metric-label {
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-cycle-quota-col {
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
}
.dsh-usage-cycle-quota-val {
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.dsh-usage-cycle-quota-val[data-tone="ok"] {
  color: var(--dsw-alias-state-success-primary, #10b981);
}
.dsh-usage-cycle-quota-val[data-tone="warn"] {
  color: var(--dsw-alias-state-warn-primary, #d97706);
}
.dsh-usage-cycle-quota-val[data-tone="danger"] {
  color: var(--dsw-alias-state-error-primary, #ef4444);
}
.dsh-usage-cycle-quota-val[data-tone="na"] {
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-quota-track {
  position: relative;
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  overflow: hidden;
}
.dsh-usage-quota-track[data-na="true"] {
  background: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 5px,
    rgba(128, 128, 128, 0.1) 5px,
    rgba(128, 128, 128, 0.1) 10px
  );
}
.dsh-usage-quota-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 180ms ease;
}
.dsh-usage-quota-fill[data-tone="ok"] {
  background: var(--dsw-alias-state-success-primary, #10b981);
}
.dsh-usage-quota-fill[data-tone="warn"] {
  background: var(--dsw-alias-state-warn-primary, #f59e0b);
}
.dsh-usage-quota-fill[data-tone="danger"] {
  background: var(--dsw-alias-state-error-primary, #ef4444);
}
.dsh-usage-quota-peak-mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--dsw-alias-label-primary);
  opacity: 0.55;
}
.dsh-usage-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-badge-open {
  color: var(--dsw-alias-state-success-primary, #10b981);
  border-color: rgba(16, 185, 129, 0.35);
}
.dsh-usage-badge-warn {
  color: var(--dsw-alias-state-warn-primary, #d97706);
  border-color: rgba(245, 158, 11, 0.35);
}
.dsh-usage-window-total {
  font-size: 18px;
  line-height: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-window-models {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.dsh-usage-model-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.dsh-usage-markers {
  margin: 0;
  padding-left: 16px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

/* Empty State */
.dsh-usage-empty {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 36px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.dsh-usage-empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-empty-desc {
  margin: 0;
  max-width: 460px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

@media (max-width: 959px) {
  .dsh-usage-heatmap-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-usage-charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-usage-cycle-inspector-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-subscriptions-embedded-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 820px) {
  .dsh-usage-dashboard,
  .dsh-subscriptions-page {
    padding: calc(20px + var(--dsh-frame-top-clearance, 0px)) 16px 32px calc(16px + var(--dsh-frame-leading-clearance, 0px));
  }
  .dsh-usage-dashboard.dsh-usage-dashboard-embedded {
    padding: 0;
  }
  .dsh-usage-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 500px) {
  .dsh-usage-kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
`;

// plugins/subscriptions-upstream/lib/client/usage-dashboard-state.js
function initialUsageDashboardState() {
  return {
    phase: "loading",
    request: { provider: "all", account: "all", range: "30d" },
    distributionMode: "model",
    load: 0,
    clearErrors: []
  };
}
function reload(state, request) {
  const { error: _error, ...rest } = state;
  return { ...rest, phase: "loading", request, load: state.load + 1 };
}
function usageDashboardReducer(state, action) {
  switch (action.type) {
    case "loaded": {
      const { error: _error, selectedDate, ...rest } = state;
      const keepDate = selectedDate !== void 0 && action.response.heatmap.some((day) => day.date === selectedDate);
      return {
        ...rest,
        ...keepDate ? { selectedDate } : {},
        phase: "shown",
        response: action.response
      };
    }
    case "failed":
      return { ...state, phase: "error", error: action.message };
    case "provider": {
      if (state.request.provider === action.provider && state.request.account === "all")
        return state;
      const next = reload(state, { ...state.request, provider: action.provider, account: "all" });
      return action.provider !== "all" && state.distributionMode === "provider" ? { ...next, distributionMode: "model" } : next;
    }
    case "account": {
      if (state.request.account === action.account)
        return state;
      return reload(state, { ...state.request, account: action.account });
    }
    case "providerAccount": {
      if (state.request.provider === action.provider && state.request.account === action.account)
        return state;
      const next = reload(state, { ...state.request, provider: action.provider, account: action.account });
      return state.distributionMode === "provider" ? { ...next, distributionMode: "model" } : next;
    }
    case "range": {
      if (state.request.range === action.range)
        return state;
      return reload(state, { ...state.request, range: action.range });
    }
    case "resetFilters":
      return reload(state, { provider: "all", account: "all", range: "all" });
    case "distribution":
      return state.distributionMode === action.mode ? state : { ...state, distributionMode: action.mode };
    case "selectDate": {
      const { selectedDate: current, ...rest } = state;
      if (action.date === void 0 || action.date === current)
        return rest;
      return { ...rest, selectedDate: action.date };
    }
    case "refresh":
    case "retry":
      return reload(state, state.request);
    case "cleared": {
      const { selectedDate: _date, ...rest } = reload(state, state.request);
      return { ...rest, clearErrors: action.clearErrors };
    }
  }
}
var CLEAR_CONFIRM_OPEN = { phase: "open" };
function clearConfirmReducer(state, action) {
  switch (action.type) {
    case "confirm":
      return state.phase === "clearing" ? state : { phase: "clearing" };
    case "failed":
      return { phase: "failed", error: action.message };
  }
}

// plugins/subscriptions-upstream/lib/client/usage-format.js
var TRACKED_PROVIDERS = [
  { id: "codex", name: "Codex", colorVar: "var(--dsh-provider-codex, #10a37f)" },
  { id: "claude", name: "Claude", colorVar: "var(--dsh-provider-claude, #d97757)" },
  { id: "grok", name: "Grok", colorVar: "var(--dsh-provider-grok, #7c6cff)" },
  { id: "antigravity", name: "Antigravity", colorVar: "var(--dsh-provider-antigravity, #3b82f6)" }
];
function providerDisplayName(provider) {
  return TRACKED_PROVIDERS.find((entry) => entry.id === provider)?.name ?? provider;
}
function providerAccentColor(provider) {
  return TRACKED_PROVIDERS.find((entry) => entry.id === provider)?.colorVar ?? "var(--dsw-alias-state-business-primary, #3b82f6)";
}
var MARKER_KEYS = {
  "window0-tracking-start": "usageMarkerWindow0TrackingStart",
  "window0-cleared": "usageMarkerWindow0Cleared",
  "window0-pending": "usageMarkerWindow0Pending",
  "since-first-observed": "usageMarkerSinceFirstObserved",
  "since-tracking": "usageMarkerSinceTracking",
  "since-cleared": "usageMarkerSinceCleared",
  "ended-early": "usageMarkerEndedEarly",
  "ended-early-later-usage": "usageMarkerEndedEarlyLaterUsage",
  "reset-not-reported": "usageMarkerResetNotReported",
  "boundaries-unknown": "usageMarkerBoundariesUnknown"
};
var KIND_KEYS = {
  "5h": "usageSession",
  weekly: "usageWeekly",
  monthly: "usageMonthly",
  pending: "usageNotObservedYet"
};
function formatTokens(count) {
  return Math.round(count).toLocaleString();
}
function formatCompactTokens(count) {
  if (!Number.isFinite(count) || count <= 0)
    return "0";
  if (count < 1e3)
    return String(Math.round(count));
  if (count < 1e6) {
    const val2 = count / 1e3;
    return `${val2 >= 100 ? Math.round(val2) : Number(val2.toFixed(1))}K`;
  }
  if (count < 1e9) {
    const val2 = count / 1e6;
    return `${val2 >= 100 ? Math.round(val2) : Number(val2.toFixed(val2 >= 10 ? 1 : 2))}M`;
  }
  const val = count / 1e9;
  return `${val >= 100 ? Math.round(val) : Number(val.toFixed(2))}B`;
}
function formatPercent(share) {
  if (!Number.isFinite(share) || share <= 0)
    return "0%";
  const pct = share * 100;
  if (pct < 0.1)
    return "<0.1%";
  if (pct >= 99.95)
    return "100%";
  return `${pct >= 10 ? pct.toFixed(1) : pct.toFixed(1)}%`;
}
function formatInstant(at) {
  return new Date(at).toLocaleString();
}
var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatShortUtcDate(isoDate) {
  const parts = isoDate.split("-");
  if (parts.length !== 3)
    return isoDate;
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (month < 0 || month > 11 || !Number.isFinite(day))
    return isoDate;
  return `${SHORT_MONTHS[month]} ${day}`;
}
function kindLabel(t, option) {
  const base = t(KIND_KEYS[option.kind]);
  return option.scope === void 0 ? base : `${base} \xB7 ${option.scope}`;
}
function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}
function formatUtcMdHm(ts) {
  const d = new Date(ts);
  return {
    date: `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
    time: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`
  };
}
function formatCycleTimeRange(t, cycle) {
  const startTs = cycle.startsAt ?? cycle.countedFrom;
  const start = formatUtcMdHm(startTs);
  if (cycle.endsAt === void 0) {
    return t("usageRangeOpen", { start: `${start.date} ${start.time} UTC` });
  }
  const end = formatUtcMdHm(cycle.endsAt);
  if (start.date === end.date) {
    return `${start.date} ${start.time} \u2013 ${end.time} UTC`;
  }
  return `${start.date} ${start.time} \u2013 ${end.date} ${end.time} UTC`;
}
function formatRelativeDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0)
    return "<1m";
  const totalMinutes = Math.floor(ms / 6e4);
  if (totalMinutes < 1)
    return "<1m";
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor(totalMinutes % (60 * 24) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0)
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0)
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}
function quotaProgressTone(percent) {
  if (percent >= 90)
    return "danger";
  if (percent >= 70)
    return "warn";
  return "ok";
}
function formatCycleAxisLabel(cycle) {
  const ts = cycle.startsAt ?? cycle.countedFrom;
  const d = new Date(ts);
  const md = `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  if (cycle.kind === "5h") {
    return `${md} ${pad2(d.getUTCHours())}h`;
  }
  return md;
}
function computeNiceTicks(maxValue, segments = 4) {
  if (!Number.isFinite(maxValue) || maxValue <= 0)
    return [0, 1];
  const rawStep = maxValue / segments;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const niceFactor = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = niceFactor * magnitude;
  const top = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step * 1e-3; v += step) {
    ticks.push(Math.round(v));
  }
  return ticks;
}
function heatmapLevel(tokens, maxTokens) {
  if (!Number.isFinite(tokens) || tokens <= 0 || maxTokens <= 0)
    return 0;
  const ratio = Math.sqrt(tokens / maxTokens);
  if (ratio < 0.28)
    return 1;
  if (ratio < 0.54)
    return 2;
  if (ratio < 0.78)
    return 3;
  return 4;
}
function buildHeatmapWeeks(days) {
  if (days.length === 0)
    return { weeks: [], monthLabels: [], maxTokens: 0 };
  let maxTokens = 0;
  for (const day of days) {
    if (day.totalTokens > maxTokens)
      maxTokens = day.totalTokens;
  }
  const firstParts = days[0].date.split("-").map(Number);
  const firstDow = firstParts.length === 3 ? new Date(Date.UTC(firstParts[0], firstParts[1] - 1, firstParts[2])).getUTCDay() : 0;
  const weeks = [];
  let currentWeek = [];
  for (let pad = 0; pad < firstDow; pad++) {
    currentWeek.push({ level: 0 });
  }
  for (const bucket of days) {
    currentWeek.push({
      date: bucket.date,
      bucket,
      level: heatmapLevel(bucket.totalTokens, maxTokens)
    });
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7)
      currentWeek.push({ level: 0 });
    weeks.push(currentWeek);
  }
  const monthLabels = [];
  let lastMonth = -1;
  for (let col = 0; col < weeks.length; col++) {
    const firstDated = weeks[col].find((cell) => cell.date !== void 0);
    if (!firstDated?.date)
      continue;
    const month = Number(firstDated.date.split("-")[1]) - 1;
    if (month !== lastMonth && month >= 0 && month < 12) {
      const prev = monthLabels[monthLabels.length - 1];
      if (prev !== void 0 && col - prev.col < 3) {
        if (prev.col === 0) {
          monthLabels[monthLabels.length - 1] = { col, label: SHORT_MONTHS[month] };
        }
      } else {
        monthLabels.push({ col, label: SHORT_MONTHS[month] });
      }
      lastMonth = month;
    }
  }
  return { weeks, monthLabels, maxTokens };
}

// plugins/subscriptions-upstream/lib/client/UsageHeatmap.js
var import_jsx_runtime17 = require("react/jsx-runtime");
var import_react14 = require("react");
var WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
function UsageHeatmap({ days, selectedDate, onSelectDate, t }) {
  const [hoveredDate, setHoveredDate] = (0, import_react14.useState)(void 0);
  const grid = (0, import_react14.useMemo)(() => buildHeatmapWeeks(days), [days]);
  const byDate = (0, import_react14.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const day of days)
      map.set(day.date, day);
    return map;
  }, [days]);
  const stats = (0, import_react14.useMemo)(() => {
    let activeDays = 0;
    let sum = 0;
    let peak;
    for (const day of days) {
      if (day.totalTokens > 0) {
        activeDays += 1;
        sum += day.totalTokens;
        if (!peak || day.totalTokens > peak.totalTokens)
          peak = day;
      }
    }
    return { activeDays, avgPerActiveDay: activeDays > 0 ? Math.round(sum / activeDays) : 0, peak };
  }, [days]);
  const inspectedDate = selectedDate ?? hoveredDate;
  const inspected = inspectedDate !== void 0 ? byDate.get(inspectedDate) : void 0;
  const monthByCol = (0, import_react14.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const entry of grid.monthLabels)
      map.set(entry.col, entry.label);
    return map;
  }, [grid.monthLabels]);
  return (0, import_jsx_runtime17.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageHeatmapTitle"), children: [(0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageHeatmapTitle") }), (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageHeatmapSubtitle") })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heat-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime17.jsx)("span", { children: t("usageHeatmapLess") }), [0, 1, 2, 3, 4].map((level) => (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heat-swatch", style: { background: `var(--dsh-heat-${level})` } }, level)), (0, import_jsx_runtime17.jsx)("span", { children: t("usageHeatmapMore") })] })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-body", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-scroll", children: (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-inner", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-months", style: { gridTemplateColumns: `repeat(${grid.weeks.length}, 14px)` }, "aria-hidden": "true", children: grid.weeks.map((_, col) => (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heatmap-month-label", children: monthByCol.get(col) ?? "" }, col)) }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-matrix", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-weekdays", "aria-hidden": "true", children: WEEKDAY_LABELS.map((label, idx) => (0, import_jsx_runtime17.jsx)("span", { children: label }, idx)) }), (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-weeks", role: "grid", "aria-label": t("usageHeatmapTitle"), children: grid.weeks.map((week, col) => (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-col", role: "row", children: week.map((cell, row) => {
    if (cell.date === void 0 || cell.bucket === void 0) {
      return (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heat-cell", "data-empty": "true", "aria-hidden": "true" }, row);
    }
    const date = cell.date;
    const total = cell.bucket.totalTokens;
    const isSelected = selectedDate === date;
    const label = total > 0 ? `${date}: ${t("usageTokens", { count: formatTokens(total) })}` : `${date}: ${t("usageHeatmapEmptyDay")}`;
    return (0, import_jsx_runtime17.jsx)("button", { type: "button", className: "dsh-usage-heat-cell", "data-level": cell.level, "aria-label": label, "aria-pressed": isSelected, title: label, onMouseEnter: () => setHoveredDate(date), onMouseLeave: () => setHoveredDate((current) => current === date ? void 0 : current), onFocus: () => setHoveredDate(date), onBlur: () => setHoveredDate((current) => current === date ? void 0 : current), onClick: () => onSelectDate(isSelected ? void 0 : date) }, date);
  }) }, col)) })] })] }) }), (0, import_jsx_runtime17.jsx)("aside", { className: "dsh-usage-day-inspector", "aria-live": "polite", children: inspected !== void 0 ? (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-day-inspector-head", children: [(0, import_jsx_runtime17.jsx)("strong", { style: { fontSize: 13 }, children: (0, import_jsx_runtime17.jsx)("time", { dateTime: inspected.date, children: t("usageHeatmapSelectedDay", { date: inspected.date }) }) }), selectedDate !== void 0 && (0, import_jsx_runtime17.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { minHeight: 24, padding: "0 8px" }, onClick: () => onSelectDate(void 0), children: t("usageHeatmapClearDay") })] }), inspected.totalTokens === 0 ? (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageHeatmapEmptyDay") }) : (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { style: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }, children: [(0, import_jsx_runtime17.jsx)("span", { style: { fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(inspected.totalTokens) }), (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-card-subtitle", style: { margin: 0, fontVariantNumeric: "tabular-nums" }, children: t("usageTokens", { count: formatTokens(inspected.totalTokens) }) })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiInputShort"), " ", formatCompactTokens(inspected.inputTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiOutputShort"), " ", formatCompactTokens(inspected.outputTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiCacheReadShort"), " ", formatCompactTokens(inspected.cacheReadTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiCacheWriteShort"), " ", formatCompactTokens(inspected.cacheWriteTokens)] }), inspected.reasoningTokens > 0 && (0, import_jsx_runtime17.jsx)("span", { children: t("usageKpiReasoning", { count: formatCompactTokens(inspected.reasoningTokens) }) })] }), Object.keys(inspected.byProvider).length > 0 && (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-window-models", children: Object.entries(inspected.byProvider).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).map(([provider, value]) => (0, import_jsx_runtime17.jsxs)("span", { className: "dsh-usage-badge", children: [(0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(provider) } }), providerDisplayName(provider), " \xB7 ", formatCompactTokens(value)] }, provider)) }), inspected.byModel.length > 0 && (0, import_jsx_runtime17.jsx)("ul", { className: "dsh-usage-day-models", children: inspected.byModel.slice(0, 6).map((entry) => (0, import_jsx_runtime17.jsxs)("li", { className: "dsh-usage-day-model-row", children: [(0, import_jsx_runtime17.jsxs)("span", { className: "dsh-usage-day-model-name", children: [(0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime17.jsx)("span", { children: entry.model })] }), (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-day-model-val", title: formatTokens(entry.totalTokens), children: formatCompactTokens(entry.totalTokens) })] }, `${entry.provider}:${entry.model}`)) })] })] }) : (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }, children: [(0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapActiveDays") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: stats.activeDays })] }), (0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapAvgDay") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: formatCompactTokens(stats.avgPerActiveDay) })] }), (0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapPeakDay") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: stats.peak ? formatCompactTokens(stats.peak.totalTokens) : "\u2014" }), stats.peak && (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-dist-sub", children: stats.peak.date })] })] }), (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageHeatmapHint") })] }) })] })] });
}

// plugins/subscriptions-upstream/lib/client/UsageCharts.js
var import_jsx_runtime18 = require("react/jsx-runtime");
var import_react15 = require("react");
var CHART_W = 580;
var CHART_H = 224;
var PAD_LEFT = 48;
var PAD_RIGHT = 12;
var PAD_TOP = 12;
var PAD_BOTTOM = 28;
var PLOT_W = CHART_W - PAD_LEFT - PAD_RIGHT;
var PLOT_H = CHART_H - PAD_TOP - PAD_BOTTOM;
function DailyTrendChart({ daily, onSelectDate, t }) {
  const [hoveredIdx, setHoveredIdx] = (0, import_react15.useState)(void 0);
  const { maxVal, ticks, hasData, xTickIndices } = (0, import_react15.useMemo)(() => {
    let max = 0;
    for (const day of daily) {
      if (day.totalTokens > max)
        max = day.totalTokens;
    }
    const niceTicks = computeNiceTicks(max, 4);
    const top = niceTicks[niceTicks.length - 1] ?? 1;
    const indices = [];
    if (daily.length > 0) {
      const target = Math.min(6, daily.length);
      if (target === 1) {
        indices.push(0);
      } else {
        for (let i = 0; i < target; i++) {
          const idx = Math.round(i * (daily.length - 1) / (target - 1));
          if (indices[indices.length - 1] !== idx)
            indices.push(idx);
        }
      }
    }
    return { maxVal: top, ticks: niceTicks, hasData: max > 0, xTickIndices: indices };
  }, [daily]);
  const hovered = hoveredIdx !== void 0 ? daily[hoveredIdx] : void 0;
  const step = daily.length > 0 ? PLOT_W / daily.length : PLOT_W;
  const barWidth = Math.max(2, Math.min(24, step * 0.68));
  return (0, import_jsx_runtime18.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageTrendTitle"), children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime18.jsxs)("div", { children: [(0, import_jsx_runtime18.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageTrendTitle") }), (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageTrendSubtitle") })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-input)" } }), t("usageLegendInput")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-output)" } }), t("usageLegendOutput")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-cache-read)" } }), t("usageLegendCacheRead")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-cache-write)" } }), t("usageLegendCacheWrite")] })] })] }), !hasData ? (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "24px 0", textAlign: "center" }, children: t("usageTrendEmpty") }) : (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-chart-wrap", onMouseLeave: () => setHoveredIdx(void 0), children: [(0, import_jsx_runtime18.jsxs)("svg", { className: "dsh-usage-chart-svg", viewBox: `0 0 ${CHART_W} ${CHART_H}`, role: "img", "aria-label": t("usageTrendTitle"), children: [ticks.map((tick) => {
    const y = PAD_TOP + PLOT_H - tick / maxVal * PLOT_H;
    return (0, import_jsx_runtime18.jsxs)("g", { children: [(0, import_jsx_runtime18.jsx)("line", { x1: PAD_LEFT, x2: CHART_W - PAD_RIGHT, y1: y, y2: y, stroke: "var(--dsw-alias-border-l2)", strokeWidth: "0.75", strokeDasharray: tick === 0 ? void 0 : "3 3" }), (0, import_jsx_runtime18.jsx)("text", { x: PAD_LEFT - 8, y: y + 3.5, textAnchor: "end", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(tick) })] }, tick);
  }), daily.map((day, index) => {
    const slotX = PAD_LEFT + index * step;
    const barX = slotX + (step - barWidth) / 2;
    const segments = [
      { key: "input", value: day.inputTokens, color: "var(--dsh-tok-input)" },
      { key: "output", value: day.outputTokens, color: "var(--dsh-tok-output)" },
      { key: "cacheRead", value: day.cacheReadTokens, color: "var(--dsh-tok-cache-read)" },
      { key: "cacheWrite", value: day.cacheWriteTokens, color: "var(--dsh-tok-cache-write)" }
    ];
    let yCursor = PAD_TOP + PLOT_H;
    const isHovered = hoveredIdx === index;
    return (0, import_jsx_runtime18.jsxs)("g", { style: { cursor: onSelectDate ? "pointer" : "default" }, onMouseEnter: () => setHoveredIdx(index), onClick: () => onSelectDate?.(day.date), children: [isHovered && (0, import_jsx_runtime18.jsx)("rect", { x: slotX, y: PAD_TOP, width: step, height: PLOT_H, rx: 3, fill: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.08))" }), (0, import_jsx_runtime18.jsx)("rect", { x: slotX, y: PAD_TOP, width: step, height: PLOT_H, fill: "transparent" }), segments.map((seg) => {
      if (seg.value <= 0)
        return null;
      const h2 = Math.max(1, seg.value / maxVal * PLOT_H);
      yCursor -= h2;
      return (0, import_jsx_runtime18.jsx)("rect", { x: barX, y: yCursor, width: barWidth, height: h2, rx: 1.2, fill: seg.color, opacity: hoveredIdx === void 0 || isHovered ? 0.94 : 0.52 }, seg.key);
    })] }, day.date);
  }), xTickIndices.map((idx) => {
    const day = daily[idx];
    const x = PAD_LEFT + idx * step + step / 2;
    const anchor = idx === 0 ? "start" : idx === daily.length - 1 ? "end" : "middle";
    return (0, import_jsx_runtime18.jsx)("text", { x, y: CHART_H - 6, textAnchor: anchor, fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", children: formatShortUtcDate(day.date) }, day.date);
  })] }), hovered !== void 0 && hoveredIdx !== void 0 && (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip", style: hoveredIdx > daily.length * 0.58 ? { left: 12 } : { right: 12 }, children: [(0, import_jsx_runtime18.jsxs)("div", { style: { fontWeight: 600, marginBottom: 4 }, children: [hovered.date, " (UTC)"] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600, marginBottom: 4 }, children: [(0, import_jsx_runtime18.jsx)("span", { children: t("usageKpiTotal") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.totalTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-input)" }, children: t("usageLegendInput") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.inputTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-output)" }, children: t("usageLegendOutput") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.outputTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-cache-read)" }, children: t("usageLegendCacheRead") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.cacheReadTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-cache-write)" }, children: t("usageLegendCacheWrite") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.cacheWriteTokens) })] }), hovered.reasoningTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { marginTop: 4, opacity: 0.8 }, children: t("usageKpiReasoning", { count: formatTokens(hovered.reasoningTokens) }) })] })] })] });
}
function TokenProgressBar({ totals, maxTokens }) {
  if (maxTokens <= 0 || totals.totalTokens <= 0) {
    return (0, import_jsx_runtime18.jsx)("div", { className: "dsh-usage-dist-track", "aria-hidden": "true" });
  }
  const widthPct = (value) => `${value / maxTokens * 100}%`;
  return (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-track", "aria-hidden": "true", children: [totals.inputTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.inputTokens), background: "var(--dsh-tok-input)" } }), totals.outputTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.outputTokens), background: "var(--dsh-tok-output)" } }), totals.cacheReadTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.cacheReadTokens), background: "var(--dsh-tok-cache-read)" } }), totals.cacheWriteTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.cacheWriteTokens), background: "var(--dsh-tok-cache-write)" } })] });
}
function DistributionChart({ models, providerBreakdown, mode, onMode, t }) {
  const [expanded, setExpanded] = (0, import_react15.useState)(false);
  const MAX_VISIBLE = 7;
  const rows = mode === "model" ? models : providerBreakdown;
  const visibleRows = mode === "model" && !expanded ? models.slice(0, MAX_VISIBLE) : rows;
  const maxTokens = rows.length > 0 ? rows[0].totalTokens : 0;
  return (0, import_jsx_runtime18.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageDistributionTitle"), children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime18.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageDistributionTitle") }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-segmented dsh-usage-segmented-compact", role: "group", "aria-label": t("usageDistributionTitle"), children: [(0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": mode === "model", onClick: () => onMode("model"), children: t("usageByModel") }), (0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": mode === "provider", onClick: () => onMode("provider"), children: t("usageByProvider") })] })] }), rows.length === 0 ? (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "24px 0", textAlign: "center" }, children: t("usageDistributionEmpty") }) : (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-list", children: [mode === "model" ? visibleRows.map((entry) => (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-row", children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-head", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-label", title: `${providerDisplayName(entry.provider)} \xB7 ${entry.model}`, children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime18.jsx)("span", { children: entry.model })] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-val", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime18.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), " \xB7 ", formatPercent(entry.share)] })] }), (0, import_jsx_runtime18.jsx)(TokenProgressBar, { totals: entry, maxTokens }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-sub", children: [providerDisplayName(entry.provider), " \xB7 ", t("usageKpiInputShort"), " ", formatCompactTokens(entry.inputTokens), " \xB7 ", t("usageKpiOutputShort"), " ", formatCompactTokens(entry.outputTokens), " \xB7 ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(entry.cacheReadTokens), entry.cacheWriteTokens > 0 && ` \xB7 ${t("usageKpiCacheWriteShort")} ${formatCompactTokens(entry.cacheWriteTokens)}`, entry.reasoningTokens > 0 && ` \xB7 ${t("usageKpiReasoning", { count: formatCompactTokens(entry.reasoningTokens) })}`] })] }, `${entry.provider}:${entry.model}`)) : visibleRows.map((entry) => (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-row", children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-head", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-label", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime18.jsx)("span", { children: providerDisplayName(entry.provider) })] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-val", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime18.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), " \xB7 ", formatPercent(entry.share)] })] }), (0, import_jsx_runtime18.jsx)(TokenProgressBar, { totals: entry, maxTokens }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-sub", children: [t("usageKpiModelsCount", { count: entry.activeModels }), " \xB7 ", t("usageKpiAccountsCount", { accounts: entry.activeAccounts }), " \xB7 ", t("usageKpiInputShort"), " ", formatCompactTokens(entry.inputTokens), " \xB7 ", t("usageKpiOutputShort"), " ", formatCompactTokens(entry.outputTokens), " \xB7 ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(entry.cacheReadTokens)] })] }, entry.provider)), mode === "model" && models.length > MAX_VISIBLE && (0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { alignSelf: "flex-start", padding: "0 6px", minHeight: 26 }, onClick: () => setExpanded((prev) => !prev), children: expanded ? t("usageDistributionShowLess") : t("usageDistributionShowMore", { count: models.length - MAX_VISIBLE }) })] })] });
}
function UsageCharts({ daily, models, providerBreakdown, distributionMode, onDistributionMode, onSelectDate, t }) {
  return (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-charts-grid", children: [(0, import_jsx_runtime18.jsx)(DailyTrendChart, { daily, ...onSelectDate ? { onSelectDate } : {}, t }), (0, import_jsx_runtime18.jsx)(DistributionChart, { models, providerBreakdown, mode: distributionMode, onMode: onDistributionMode, t })] });
}

// plugins/subscriptions-upstream/lib/client/ActiveWindowsPanel.js
var import_jsx_runtime19 = require("react/jsx-runtime");
var import_react16 = require("react");
var MAX_CHART_CYCLES = 24;
var CHART_W2 = 980;
var CHART_H2 = 290;
var PAD_LEFT2 = 58;
var PAD_RIGHT2 = 48;
var PAD_TOP2 = 26;
var PAD_BOTTOM2 = 44;
var PLOT_W2 = CHART_W2 - PAD_LEFT2 - PAD_RIGHT2;
var PLOT_H2 = CHART_H2 - PAD_TOP2 - PAD_BOTTOM2;
var QUOTA_TICKS = [0, 25, 50, 75, 100];
function clampPercent(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
function toneStrokeColor(tone) {
  switch (tone) {
    case "ok":
      return "var(--dsw-alias-state-success-primary, #10b981)";
    case "warn":
      return "var(--dsw-alias-state-warn-primary, #f59e0b)";
    case "danger":
      return "var(--dsw-alias-state-error-primary, #ef4444)";
  }
}
function statusBadge(win, now, t) {
  switch (win.status) {
    case "open": {
      const countdown = win.resetAt !== void 0 && win.resetAt > now ? ` \xB7 ${t("usageCycleResetsIn", { time: formatRelativeDuration(win.resetAt - now) })}` : "";
      return {
        text: `${t("usageWindowStatusOpen")}${countdown}`,
        className: "dsh-usage-badge dsh-usage-badge-open"
      };
    }
    case "ended-early":
      return { text: t("usageWindowStatusEndedEarly"), className: "dsh-usage-badge dsh-usage-badge-warn" };
    case "closed":
      return { text: t("usageWindowStatusClosed"), className: "dsh-usage-badge" };
  }
}
function cycleKey(win, fallbackIndex) {
  return win.id || `${win.provider}:${win.account}:${win.kind}:${win.scope ?? ""}:${fallbackIndex}`;
}
function shortKindTag(win, t) {
  if (win.kind === "5h")
    return win.scope ? `5h \xB7 ${win.scope}` : "5h";
  if (win.kind === "weekly")
    return win.scope ? `${t("usageWeekly")} \xB7 ${win.scope}` : t("usageWeekly");
  return kindLabel(t, win.scope === void 0 ? { kind: win.kind } : { kind: win.kind, scope: win.scope });
}
function ActiveWindowsPanel({ windows, now = Date.now(), initialKind = "all", initialSelectedId, t }) {
  const [kindFilter, setKindFilter] = (0, import_react16.useState)(initialKind);
  const [hoveredIdx, setHoveredIdx] = (0, import_react16.useState)(void 0);
  const [selectedId, setSelectedId] = (0, import_react16.useState)(initialSelectedId);
  const kindCounts = (0, import_react16.useMemo)(() => {
    let count5h = 0;
    let countWeekly = 0;
    for (const win of windows) {
      if (win.kind === "5h")
        count5h += 1;
      else if (win.kind === "weekly")
        countWeekly += 1;
    }
    return { all: windows.length, "5h": count5h, weekly: countWeekly };
  }, [windows]);
  const chartCycles = (0, import_react16.useMemo)(() => {
    const matching = windows.filter((win) => {
      if (kindFilter === "5h")
        return win.kind === "5h";
      if (kindFilter === "weekly")
        return win.kind === "weekly";
      return true;
    });
    const recent = matching.slice(0, MAX_CHART_CYCLES);
    return [...recent].sort((a, b) => {
      const ta = a.startsAt ?? a.countedFrom;
      const tb = b.startsAt ?? b.countedFrom;
      if (ta !== tb)
        return ta - tb;
      if (a.isCurrent !== b.isCurrent)
        return Number(a.isCurrent) - Number(b.isCurrent);
      return a.id.localeCompare(b.id);
    });
  }, [windows, kindFilter]);
  const activePills = (0, import_react16.useMemo)(() => {
    return chartCycles.filter((win) => win.isCurrent).sort((a, b) => (b.quotaUsedPercent ?? -1) - (a.quotaUsedPercent ?? -1) || b.totalTokens - a.totalTokens);
  }, [chartCycles]);
  const { tokenTicks, maxTokens, xTickIndices, lineSegments } = (0, import_react16.useMemo)(() => {
    let peakTok = 0;
    for (const win of chartCycles) {
      if (win.totalTokens > peakTok)
        peakTok = win.totalTokens;
    }
    const ticks = computeNiceTicks(peakTok, 4);
    const topTok = ticks[ticks.length - 1] ?? 1;
    const n = chartCycles.length;
    const xIndices = [];
    if (n > 0) {
      const maxLabels = Math.min(n, 8);
      if (maxLabels === n) {
        for (let i = 0; i < n; i++)
          xIndices.push(i);
      } else {
        for (let i = 0; i < maxLabels; i++) {
          const idx = Math.round(i * (n - 1) / (maxLabels - 1));
          if (xIndices[xIndices.length - 1] !== idx)
            xIndices.push(idx);
        }
      }
    }
    const stepVal = n > 0 ? PLOT_W2 / n : PLOT_W2;
    const segments = [];
    let currentPts = [];
    for (let i = 0; i < n; i++) {
      const pct = chartCycles[i].quotaUsedPercent;
      if (pct !== void 0 && Number.isFinite(pct)) {
        const cx = PAD_LEFT2 + i * stepVal + stepVal / 2;
        const cy = PAD_TOP2 + PLOT_H2 - clampPercent(pct) / 100 * PLOT_H2;
        currentPts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
      } else {
        if (currentPts.length >= 2)
          segments.push({ points: currentPts.join(" ") });
        currentPts = [];
      }
    }
    if (currentPts.length >= 2)
      segments.push({ points: currentPts.join(" ") });
    return { tokenTicks: ticks, maxTokens: topTok, xTickIndices: xIndices, lineSegments: segments };
  }, [chartCycles]);
  const selectedCycle = (0, import_react16.useMemo)(() => {
    if (selectedId === void 0)
      return void 0;
    return chartCycles.find((win, idx) => cycleKey(win, idx) === selectedId);
  }, [chartCycles, selectedId]);
  const hoveredCycle = hoveredIdx !== void 0 ? chartCycles[hoveredIdx] : void 0;
  const step = chartCycles.length > 0 ? PLOT_W2 / chartCycles.length : PLOT_W2;
  const barWidth = Math.max(10, Math.min(34, step * 0.56));
  const toggleSelect = (id) => {
    setSelectedId((current) => current === id ? void 0 : id);
  };
  return (0, import_jsx_runtime19.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageActiveWindowsTitle"), children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime19.jsxs)("div", { children: [(0, import_jsx_runtime19.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageActiveWindowsTitle") }), (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageActiveWindowsNote") })] }), windows.length > 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-controls", children: (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-segmented", role: "group", "aria-label": t("usageKind"), children: [(0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "all", onClick: () => setKindFilter("all"), children: t("usageCyclesKindAll", { count: kindCounts.all }) }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "5h", disabled: kindCounts["5h"] === 0, onClick: () => setKindFilter("5h"), children: t("usageCyclesKind5h", { count: kindCounts["5h"] }) }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "weekly", disabled: kindCounts.weekly === 0, onClick: () => setKindFilter("weekly"), children: t("usageCyclesKindWeekly", { count: kindCounts.weekly }) })] }) })] }), chartCycles.length === 0 ? (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "12px 0", textAlign: "center" }, children: t("usageActiveWindowsEmpty") }) : (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycles-legend-row", children: [activePills.length > 0 ? (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-active-strip", role: "group", "aria-label": t("usageCyclesActiveStripLabel"), children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-strip-label", children: t("usageCyclesActiveStripLabel") }), activePills.map((win, idx) => {
    const id = cycleKey(win, idx);
    const hasQuota = win.quotaUsedPercent !== void 0 && Number.isFinite(win.quotaUsedPercent);
    const pct = hasQuota ? clampPercent(win.quotaUsedPercent) : void 0;
    const tone = pct !== void 0 ? quotaProgressTone(pct) : "na";
    const accountText = win.accountLabel ?? win.account;
    const isSelected = selectedId === id;
    return (0, import_jsx_runtime19.jsxs)("button", { type: "button", className: "dsh-usage-active-pill", "aria-pressed": isSelected, title: `${providerDisplayName(win.provider)} \xB7 ${accountText} \xB7 ${shortKindTag(win, t)}`, onClick: () => toggleSelect(id), children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(win.provider) } }), (0, import_jsx_runtime19.jsx)("span", { children: providerDisplayName(win.provider) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-kind", children: shortKindTag(win, t) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-tok", children: formatCompactTokens(win.totalTokens) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-pct", "data-tone": tone, children: pct !== void 0 ? `${pct}%` : "n/a" })] }, id);
  })] }) : (0, import_jsx_runtime19.jsx)("span", {}), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-input)" } }), t("usageCyclesLegendTokens")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-active-bar" }), t("usageCyclesLegendActive")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-line" }), t("usageCyclesLegendQuota")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-hollow" }), t("usageCyclesLegendNa")] })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-combo-wrap", onMouseLeave: () => setHoveredIdx(void 0), children: [(0, import_jsx_runtime19.jsxs)("svg", { className: "dsh-usage-combo-svg", viewBox: `0 0 ${CHART_W2} ${CHART_H2}`, role: "img", "aria-label": t("usageActiveWindowsTitle"), children: [(0, import_jsx_runtime19.jsx)("text", { x: PAD_LEFT2 - 10, y: 13, textAnchor: "end", fontSize: "10", fontWeight: "500", fill: "var(--dsw-alias-label-tertiary)", children: t("usageCyclesAxisTokens") }), (0, import_jsx_runtime19.jsx)("text", { x: CHART_W2 - PAD_RIGHT2 + 8, y: 13, textAnchor: "start", fontSize: "10", fontWeight: "500", fill: "var(--dsw-alias-label-tertiary)", children: t("usageCyclesAxisQuota") }), QUOTA_TICKS.map((pct) => {
    const y = PAD_TOP2 + PLOT_H2 - pct / 100 * PLOT_H2;
    return (0, import_jsx_runtime19.jsxs)("g", { children: [(0, import_jsx_runtime19.jsx)("line", { x1: PAD_LEFT2, x2: CHART_W2 - PAD_RIGHT2, y1: y, y2: y, stroke: "var(--dsw-alias-border-l2)", strokeWidth: "0.75", strokeDasharray: pct === 0 ? void 0 : "3 3" }), (0, import_jsx_runtime19.jsxs)("text", { x: CHART_W2 - PAD_RIGHT2 + 8, y: y + 3.5, textAnchor: "start", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: [pct, "%"] })] }, `q-${pct}`);
  }), (0, import_jsx_runtime19.jsx)("line", { x1: PAD_LEFT2, x2: CHART_W2 - PAD_RIGHT2, y1: PAD_TOP2 + PLOT_H2 - 0.8 * PLOT_H2, y2: PAD_TOP2 + PLOT_H2 - 0.8 * PLOT_H2, stroke: "var(--dsw-alias-state-warn-primary, #f59e0b)", strokeOpacity: "0.28", strokeWidth: "1", strokeDasharray: "4 4" }), tokenTicks.map((tick) => {
    const ratio = maxTokens > 0 ? tick / maxTokens : 0;
    const y = PAD_TOP2 + PLOT_H2 - ratio * PLOT_H2;
    return (0, import_jsx_runtime19.jsx)("text", { x: PAD_LEFT2 - 10, y: y + 3.5, textAnchor: "end", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(tick) }, `t-${tick}`);
  }), chartCycles.map((win, index) => {
    const id = cycleKey(win, index);
    const slotX = PAD_LEFT2 + index * step;
    const cx = slotX + step / 2;
    const barX = slotX + (step - barWidth) / 2;
    const barH = win.totalTokens > 0 && maxTokens > 0 ? Math.max(3, win.totalTokens / maxTokens * PLOT_H2) : 0;
    const barY = PAD_TOP2 + PLOT_H2 - barH;
    const isHovered = hoveredIdx === index;
    const isSelected = selectedId === id;
    const emphasized = isHovered || isSelected;
    const dimmed = hoveredIdx !== void 0 && !isHovered || hoveredIdx === void 0 && selectedId !== void 0 && !isSelected;
    const providerColor = providerAccentColor(win.provider);
    return (0, import_jsx_runtime19.jsxs)("g", { style: { cursor: "pointer" }, onMouseEnter: () => setHoveredIdx(index), onClick: () => toggleSelect(id), children: [(isHovered || isSelected) && (0, import_jsx_runtime19.jsx)("rect", { x: slotX + 1, y: PAD_TOP2, width: Math.max(2, step - 2), height: PLOT_H2, rx: 4, fill: isSelected ? "var(--dsw-alias-interactive-bg-active, rgba(128,128,128,0.14))" : "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.08))" }), (0, import_jsx_runtime19.jsx)("rect", { x: slotX, y: PAD_TOP2, width: step, height: PLOT_H2 + 22, fill: "transparent" }), barH > 0 && (0, import_jsx_runtime19.jsx)("rect", { x: barX, y: barY, width: barWidth, height: barH, rx: 3.5, fill: providerColor, fillOpacity: emphasized ? 0.96 : dimmed ? 0.36 : win.isCurrent ? 0.88 : 0.68, stroke: win.isCurrent ? "var(--dsw-alias-label-primary)" : isSelected ? "var(--dsw-alias-label-primary)" : "none", strokeOpacity: win.isCurrent ? 0.6 : 0.85, strokeWidth: win.isCurrent || isSelected ? 1.25 : 0 }), win.isCurrent && (0, import_jsx_runtime19.jsx)("circle", { cx, cy: Math.max(PAD_TOP2 + 4, barY - 7), r: 3, fill: "var(--dsw-alias-state-success-primary, #10b981)" }), (0, import_jsx_runtime19.jsx)("circle", { cx, cy: PAD_TOP2 + PLOT_H2 + 10, r: 2.8, fill: providerColor, opacity: dimmed ? 0.4 : 0.95 })] }, id);
  }), lineSegments.map((seg, i) => (0, import_jsx_runtime19.jsxs)("g", { style: { pointerEvents: "none" }, children: [(0, import_jsx_runtime19.jsx)("polyline", { points: seg.points, fill: "none", stroke: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))", strokeWidth: "4.5", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.85" }), (0, import_jsx_runtime19.jsx)("polyline", { points: seg.points, fill: "none", stroke: "var(--dsw-alias-label-primary)", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.82" })] }, `seg-${i}`)), chartCycles.map((win, index) => {
    const id = cycleKey(win, index);
    const cx = PAD_LEFT2 + index * step + step / 2;
    const isHovered = hoveredIdx === index;
    const isSelected = selectedId === id;
    const emphasized = isHovered || isSelected;
    const pct = win.quotaUsedPercent !== void 0 && Number.isFinite(win.quotaUsedPercent) ? clampPercent(win.quotaUsedPercent) : void 0;
    if (pct === void 0) {
      return (0, import_jsx_runtime19.jsx)("circle", { "data-quota-na": "true", cx, cy: PAD_TOP2 + PLOT_H2 - 4, r: emphasized ? 4.2 : 3.2, fill: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))", stroke: "var(--dsw-alias-label-tertiary)", strokeWidth: "1.5", style: { pointerEvents: "none" } }, `dot-${id}`);
    }
    const cy = PAD_TOP2 + PLOT_H2 - pct / 100 * PLOT_H2;
    const tone = quotaProgressTone(pct);
    const dotColor2 = toneStrokeColor(tone);
    const peakPct = win.quotaPeakPercent !== void 0 && Number.isFinite(win.quotaPeakPercent) ? clampPercent(win.quotaPeakPercent) : void 0;
    const showPeak = peakPct !== void 0 && peakPct > pct;
    const peakY = showPeak ? PAD_TOP2 + PLOT_H2 - peakPct / 100 * PLOT_H2 : void 0;
    return (0, import_jsx_runtime19.jsxs)("g", { style: { pointerEvents: "none" }, children: [showPeak && peakY !== void 0 && (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [(0, import_jsx_runtime19.jsx)("line", { x1: cx, x2: cx, y1: cy - 4, y2: peakY, stroke: dotColor2, strokeWidth: "1.25", strokeDasharray: "2 1.5", opacity: "0.8" }), (0, import_jsx_runtime19.jsx)("line", { x1: cx - 3.5, x2: cx + 3.5, y1: peakY, y2: peakY, stroke: dotColor2, strokeWidth: "1.5", strokeLinecap: "round" })] }), (0, import_jsx_runtime19.jsx)("circle", { cx, cy, r: emphasized ? 6.5 : 5.2, fill: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))" }), (0, import_jsx_runtime19.jsx)("circle", { "data-quota-point": "true", "data-tone": tone, cx, cy, r: emphasized ? 4.8 : 3.6, fill: dotColor2 })] }, `dot-${id}`);
  }), xTickIndices.map((idx) => {
    const win = chartCycles[idx];
    const x = PAD_LEFT2 + idx * step + step / 2;
    const anchor = idx === 0 && chartCycles.length > 4 ? "start" : idx === chartCycles.length - 1 && chartCycles.length > 4 ? "end" : "middle";
    return (0, import_jsx_runtime19.jsx)("text", { x, y: CHART_H2 - 10, textAnchor: anchor, fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCycleAxisLabel(win) }, `x-${idx}`);
  })] }), hoveredCycle !== void 0 && hoveredIdx !== void 0 && (() => {
    const badge = statusBadge(hoveredCycle, now, t);
    const hasQuota = hoveredCycle.quotaUsedPercent !== void 0 && Number.isFinite(hoveredCycle.quotaUsedPercent);
    const pct = hasQuota ? clampPercent(hoveredCycle.quotaUsedPercent) : void 0;
    const peakPct = hoveredCycle.quotaPeakPercent !== void 0 && Number.isFinite(hoveredCycle.quotaPeakPercent) ? clampPercent(hoveredCycle.quotaPeakPercent) : void 0;
    const range = formatCycleTimeRange(t, {
      ...hoveredCycle.startsAt === void 0 ? {} : { startsAt: hoveredCycle.startsAt },
      countedFrom: hoveredCycle.countedFrom,
      ...hoveredCycle.endsAt === void 0 ? {} : { endsAt: hoveredCycle.endsAt }
    });
    const accountText = hoveredCycle.loggedIn ? hoveredCycle.accountLabel ?? hoveredCycle.account : t("usageAccountLoggedOut", { account: hoveredCycle.accountLabel ?? hoveredCycle.account });
    const label = kindLabel(t, hoveredCycle.scope === void 0 ? { kind: hoveredCycle.kind } : { kind: hoveredCycle.kind, scope: hoveredCycle.scope });
    return (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip", style: hoveredIdx > chartCycles.length * 0.54 ? { left: 66, maxWidth: 270 } : { right: 56, maxWidth: 270 }, children: [(0, import_jsx_runtime19.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, fontWeight: 600, marginBottom: 2 }, children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(hoveredCycle.provider) } }), (0, import_jsx_runtime19.jsx)("span", { children: providerDisplayName(hoveredCycle.provider) }), (0, import_jsx_runtime19.jsx)("span", { style: { opacity: 0.6, fontWeight: 400 }, children: "\xB7" }), (0, import_jsx_runtime19.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }, children: accountText })] }), (0, import_jsx_runtime19.jsxs)("div", { style: { opacity: 0.8, marginBottom: 4 }, children: [label, " \xB7 ", badge.text] }), (0, import_jsx_runtime19.jsx)("div", { style: { opacity: 0.72, marginBottom: 6 }, children: range }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600 }, children: [(0, import_jsx_runtime19.jsx)("span", { children: t("usageCycleTokensLabel") }), (0, import_jsx_runtime19.jsx)("span", { children: formatCompactTokens(hoveredCycle.totalTokens) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600, marginBottom: 4 }, children: [(0, import_jsx_runtime19.jsx)("span", { children: t("usageCycleQuotaLabel") }), (0, import_jsx_runtime19.jsx)("span", { style: { color: pct !== void 0 ? toneStrokeColor(quotaProgressTone(pct)) : void 0 }, children: pct !== void 0 ? `${t("usageCycleQuotaUsed", { percent: pct })}${peakPct !== void 0 && peakPct > pct ? ` (${t("usageCycleQuotaPeak", { percent: peakPct })})` : ""}` : t("usageCycleQuotaNa") })] }), (0, import_jsx_runtime19.jsxs)("div", { style: { opacity: 0.78, marginBottom: hoveredCycle.models.length > 0 ? 4 : 0 }, children: [t("usageKpiInputShort"), " ", formatCompactTokens(hoveredCycle.inputTokens), " \xB7 ", t("usageKpiOutputShort"), " ", formatCompactTokens(hoveredCycle.outputTokens), " \xB7 ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(hoveredCycle.cacheReadTokens)] }), hoveredCycle.models.slice(0, 2).map((m) => (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { opacity: 0.85 }, children: [(0, import_jsx_runtime19.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: m.model }), (0, import_jsx_runtime19.jsxs)("span", { children: [formatCompactTokens(m.totalTokens), " (", formatPercent(m.share), ")"] })] }, m.model))] });
  })()] }), selectedCycle !== void 0 ? (() => {
    const label = kindLabel(t, selectedCycle.scope === void 0 ? { kind: selectedCycle.kind } : { kind: selectedCycle.kind, scope: selectedCycle.scope });
    const accountText = selectedCycle.loggedIn ? selectedCycle.accountLabel ?? selectedCycle.account : t("usageAccountLoggedOut", { account: selectedCycle.accountLabel ?? selectedCycle.account });
    const badge = statusBadge(selectedCycle, now, t);
    const cycleRange = formatCycleTimeRange(t, {
      ...selectedCycle.startsAt === void 0 ? {} : { startsAt: selectedCycle.startsAt },
      countedFrom: selectedCycle.countedFrom,
      ...selectedCycle.endsAt === void 0 ? {} : { endsAt: selectedCycle.endsAt }
    });
    const hasQuota = selectedCycle.quotaUsedPercent !== void 0 && Number.isFinite(selectedCycle.quotaUsedPercent);
    const usedPct = hasQuota ? clampPercent(selectedCycle.quotaUsedPercent) : void 0;
    const peakPct = selectedCycle.quotaPeakPercent !== void 0 && Number.isFinite(selectedCycle.quotaPeakPercent) ? clampPercent(selectedCycle.quotaPeakPercent) : void 0;
    const showPeak = usedPct !== void 0 && peakPct !== void 0 && peakPct > usedPct;
    const tone = usedPct !== void 0 ? quotaProgressTone(usedPct) : "na";
    return (0, import_jsx_runtime19.jsxs)("aside", { className: "dsh-usage-cycle-inspector", "aria-live": "polite", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-top", children: [(0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-window-id", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(selectedCycle.provider) } }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-provider", children: providerDisplayName(selectedCycle.provider) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-sep", "aria-hidden": "true", children: "\xB7" }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-account", title: accountText, children: accountText })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-meta", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-badge", title: label, children: label }), (0, import_jsx_runtime19.jsx)("span", { className: badge.className, children: badge.text }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dist-sub", children: cycleRange }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { minHeight: 24, padding: "0 8px" }, onClick: () => setSelectedId(void 0), children: t("usageCyclesClearSelection") })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-grid", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-col", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-metrics", children: [(0, import_jsx_runtime19.jsxs)("div", { children: [(0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-metric-label", children: t("usageCycleTokensLabel") }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-total", title: t("usageTokens", { count: formatTokens(selectedCycle.totalTokens) }), children: formatCompactTokens(selectedCycle.totalTokens) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-quota-col", children: [(0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-metric-label", children: t("usageCycleQuotaLabel") }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-cycle-quota-val", "data-tone": tone, children: usedPct !== void 0 ? t("usageCycleQuotaUsed", { percent: usedPct }) : t("usageCycleQuotaNa") }), showPeak && (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dist-sub", children: t("usageCycleQuotaPeak", { percent: peakPct }) })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-quota-track", "data-na": usedPct === void 0 ? "true" : "false", role: usedPct !== void 0 ? "progressbar" : void 0, "aria-valuenow": usedPct, "aria-valuemin": usedPct !== void 0 ? 0 : void 0, "aria-valuemax": usedPct !== void 0 ? 100 : void 0, "aria-label": usedPct !== void 0 ? t("usageCycleQuotaUsed", { percent: usedPct }) : t("usageCycleQuotaNa"), children: [usedPct !== void 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-quota-fill", "data-tone": tone, style: { width: `${usedPct}%` } }), showPeak && peakPct !== void 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-quota-peak-mark", style: { left: `calc(${peakPct}% - 1px)` }, title: t("usageCycleQuotaPeak", { percent: peakPct }) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-dist-sub", children: [t("usageKpiInputShort"), " ", formatCompactTokens(selectedCycle.inputTokens), " \xB7 ", t("usageKpiOutputShort"), " ", formatCompactTokens(selectedCycle.outputTokens), " \xB7 ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(selectedCycle.cacheReadTokens), selectedCycle.cacheWriteTokens > 0 && ` \xB7 ${t("usageKpiCacheWriteShort")} ${formatCompactTokens(selectedCycle.cacheWriteTokens)}`, selectedCycle.reasoningTokens > 0 && ` \xB7 ${t("usageKpiReasoning", { count: formatCompactTokens(selectedCycle.reasoningTokens) })}`] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-col", children: [selectedCycle.models.length > 0 && (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-models", children: [selectedCycle.models.slice(0, 5).map((entry) => (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-model-chip", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime19.jsx)("span", { children: entry.model }), (0, import_jsx_runtime19.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), entry.share > 0 && (0, import_jsx_runtime19.jsxs)("span", { children: ["(", formatPercent(entry.share), ")"] })] }, entry.model)), selectedCycle.models.length > 5 && (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-model-chip", children: ["+", selectedCycle.models.length - 5] })] }), selectedCycle.markers.length > 0 && (0, import_jsx_runtime19.jsx)("ul", { className: "dsh-usage-markers", children: selectedCycle.markers.map((marker) => (0, import_jsx_runtime19.jsx)("li", { children: t(MARKER_KEYS[marker]) }, marker)) })] })] })] });
  })() : (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageCyclesInspectorHint") })] })] });
}

// plugins/subscriptions-upstream/lib/client/ClearUsageHistoryDialog.js
var import_jsx_runtime20 = require("react/jsx-runtime");
var import_react17 = require("react");
var { border: border3, stack: stack2, actions: actions3 } = dialogLayout;
function summarizeTarget(target, clearInfo) {
  const list = target === "all" ? TRACKED_PROVIDERS.map((p) => clearInfo[p.id]).filter((info) => info !== void 0) : clearInfo[target] ? [clearInfo[target]] : [];
  let accounts = 0;
  let from;
  let to;
  let earlierHistory = false;
  for (const info of list) {
    accounts += info.accounts;
    if (info.from !== void 0 && (from === void 0 || info.from < from))
      from = info.from;
    if (info.to !== void 0 && (to === void 0 || info.to > to))
      to = info.to;
    if (info.earlierHistory)
      earlierHistory = true;
  }
  return {
    accounts,
    ...from === void 0 ? {} : { from },
    ...to === void 0 ? {} : { to },
    earlierHistory
  };
}
function ClearUsageHistoryDialog({ target, clearInfo, state, t, onTargetChange, onCancel, onConfirm }) {
  const dialog = (0, import_react17.useRef)(null);
  const cancelButton = (0, import_react17.useRef)(null);
  const title = (0, import_react17.useId)();
  const description = (0, import_react17.useId)();
  const clearing = state.phase === "clearing";
  (0, import_react17.useEffect)(() => {
    const element = dialog.current;
    if (!element)
      return;
    const previous = document.activeElement;
    element.showModal();
    cancelButton.current?.focus();
    return () => {
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  const targetName = target === "all" ? t("usageClearAllProviders") : providerDisplayName(target);
  const stored = summarizeTarget(target, clearInfo);
  const nothing = stored.accounts === 0 && !stored.earlierHistory;
  return (0, import_jsx_runtime20.jsxs)("dialog", { className: "dsh-subscription-manager", ref: dialog, "aria-labelledby": title, "aria-describedby": description, onCancel: (event) => {
    event.preventDefault();
    if (!clearing)
      onCancel();
  }, style: { width: 480, maxWidth: "calc(100vw - 32px)" }, children: [(0, import_jsx_runtime20.jsx)("style", { children: providerSettingsCss }), (0, import_jsx_runtime20.jsxs)("div", { style: { ...stack2, padding: 20 }, children: [(0, import_jsx_runtime20.jsx)("h2", { id: title, style: { margin: 0 }, children: t("usageClearTitle", { provider: targetName }) }), (0, import_jsx_runtime20.jsxs)("label", { style: { ...stack2, gap: 4 }, children: [(0, import_jsx_runtime20.jsx)("span", { className: "dsh-subscription-label", children: t("usageClearScopeLabel") }), (0, import_jsx_runtime20.jsxs)("select", { value: target, disabled: clearing, onChange: (event) => onTargetChange(event.target.value), children: [(0, import_jsx_runtime20.jsx)("option", { value: "all", children: t("usageClearAllProviders") }), TRACKED_PROVIDERS.map((entry) => (0, import_jsx_runtime20.jsx)("option", { value: entry.id, children: entry.name }, entry.id))] })] }), (0, import_jsx_runtime20.jsxs)("section", { id: description, style: { ...stack2, gap: 6 }, children: [(0, import_jsx_runtime20.jsx)("strong", { children: t("usageClearRemoved") }), (0, import_jsx_runtime20.jsxs)("ul", { style: { margin: 0, paddingLeft: 20 }, children: [nothing && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearNothingStored") }), stored.accounts > 0 && stored.from !== void 0 && stored.to !== void 0 && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearRemovedWindows", {
    count: stored.accounts,
    from: formatInstant(stored.from),
    to: formatInstant(stored.to)
  }) }), stored.earlierHistory && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearRemovedEarlier") })] }), (0, import_jsx_runtime20.jsx)("strong", { children: t("usageClearKept") }), (0, import_jsx_runtime20.jsx)("p", { className: "dsh-subscription-hint", style: { margin: 0 }, children: t("usageClearKeptList") }), (0, import_jsx_runtime20.jsx)("p", { style: { margin: 0 }, children: t("usageClearIrreversible") })] }), state.phase === "failed" && (0, import_jsx_runtime20.jsx)("p", { role: "alert", children: t("usageClearFailed", { message: state.error ?? "" }) }), (0, import_jsx_runtime20.jsxs)("footer", { style: { ...actions3, justifyContent: "flex-end", borderTop: border3, paddingTop: 12 }, children: [(0, import_jsx_runtime20.jsx)("button", { ref: cancelButton, type: "button", autoFocus: true, disabled: clearing, onClick: onCancel, children: t("cancel") }), (0, import_jsx_runtime20.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: clearing, onClick: onConfirm, children: clearing ? t("usageClearing") : t("usageClearConfirm") })] })] })] });
}

// plugins/subscriptions-upstream/lib/client/UsageDashboard.js
var RANGES = [
  { id: "7d", key: "usageRange7d" },
  { id: "30d", key: "usageRange30d" },
  { id: "90d", key: "usageRange90d" },
  { id: "all", key: "usageRangeAll" }
];
function fallbackTranslate6(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function messageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
function formatClockTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function UsageDashboardView({ state, t, onAction, onOpenClear, embedded = false }) {
  const { response, request, phase } = state;
  const busy = phase === "loading";
  const providerTotals = /* @__PURE__ */ new Map();
  for (const entry of response?.providers ?? []) {
    providerTotals.set(entry.provider, entry.totalTokens);
  }
  const allProviderTotal = (response?.providers ?? []).reduce((sum, p) => sum + p.totalTokens, 0);
  const selectedProviderInfo = request.provider === "all" ? void 0 : response?.providers.find((p) => p.provider === request.provider);
  const accountSelectValue = request.account === "all" ? "all" : request.provider === "all" ? request.account : `${request.provider}\0${request.account}`;
  const handleAccountSelect = (raw) => {
    if (raw === "all") {
      onAction({ type: "account", account: "all" });
      return;
    }
    const sep = raw.indexOf("\0");
    if (sep > 0) {
      const provider = raw.slice(0, sep);
      const account = raw.slice(sep + 1);
      if (request.provider === "all") {
        onAction({ type: "providerAccount", provider, account });
      } else {
        onAction({ type: "account", account });
      }
      return;
    }
    onAction({ type: "account", account: raw });
  };
  const summary = response?.summary;
  const hasVisibleUsage = response !== void 0 && (response.summary.totalTokens > 0 || response.heatmap.some((d) => d.totalTokens > 0) || response.quotaCycles.length > 0 || response.activeWindows.length > 0);
  const hasAnyGlobalUsage = allProviderTotal > 0;
  const isFiltered = request.provider !== "all" || request.account !== "all" || request.range !== "all";
  const ioTotal = (summary?.inputTokens ?? 0) + (summary?.outputTokens ?? 0);
  const inputPct = ioTotal > 0 ? (summary?.inputTokens ?? 0) / ioTotal * 100 : 50;
  const cacheBase = (summary?.inputTokens ?? 0) + (summary?.cacheReadTokens ?? 0) + (summary?.cacheWriteTokens ?? 0);
  const cacheHitPct = cacheBase > 0 ? Math.round((summary?.cacheReadTokens ?? 0) / cacheBase * 100) : 0;
  return (0, import_jsx_runtime21.jsxs)("div", { className: embedded ? "dsh-usage-dashboard dsh-usage-dashboard-embedded" : "dsh-usage-dashboard", children: [!embedded && (0, import_jsx_runtime21.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-container", children: [(0, import_jsx_runtime21.jsxs)("header", { className: "dsh-usage-header", children: [(0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-title-group", children: [(0, import_jsx_runtime21.jsx)("h1", { className: "dsh-usage-title", children: t("usageDashboardTitle") }), (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-subtitle", children: t("usageDashboardSubtitle") })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-header-actions", children: [response !== void 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-updated", children: t("usageLastUpdated", { time: formatClockTime(response.generatedAt) }) }), (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-btn", disabled: busy, onClick: () => onAction({ type: "refresh" }), children: [(0, import_jsx_runtime21.jsxs)("svg", { "aria-hidden": "true", width: "13", height: "13", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime21.jsx)("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }), (0, import_jsx_runtime21.jsx)("polyline", { points: "21 3 21 9 15 9" })] }), busy ? t("usageViewLoading") : t("usageRefresh")] }), (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-danger", "aria-haspopup": "dialog", disabled: busy || response === void 0, onClick: onOpenClear, children: t("usageClearOpen") })] })] }), (0, import_jsx_runtime21.jsxs)("nav", { className: "dsh-usage-filters", "aria-label": t("providerTabs"), children: [(0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-segmented dsh-usage-provider-pills", role: "group", "aria-label": t("providerTabs"), children: [(0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.provider === "all", disabled: busy, onClick: () => onAction({ type: "provider", provider: "all" }), children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageProviderAll") }), allProviderTotal > 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-pill-badge", children: formatCompactTokens(allProviderTotal) })] }), TRACKED_PROVIDERS.map((entry) => {
    const total = providerTotals.get(entry.id) ?? 0;
    return (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.provider === entry.id, disabled: busy, onClick: () => onAction({ type: "provider", provider: entry.id }), children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-dot", style: { background: entry.colorVar } }), (0, import_jsx_runtime21.jsx)("span", { children: entry.name }), total > 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-pill-badge", children: formatCompactTokens(total) })] }, entry.id);
  })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-filter-right", children: [(0, import_jsx_runtime21.jsxs)("select", { className: "dsh-usage-select", "aria-label": t("usageAccount"), value: accountSelectValue, disabled: busy || response === void 0, onChange: (event) => handleAccountSelect(event.target.value), children: [(0, import_jsx_runtime21.jsx)("option", { value: "all", children: t("usageAccountAll") }), selectedProviderInfo !== void 0 ? selectedProviderInfo.accounts.map((acct) => (0, import_jsx_runtime21.jsx)("option", { value: `${selectedProviderInfo.provider}\0${acct.key}`, children: acct.loggedIn ? acct.label ?? acct.key : t("usageAccountLoggedOut", { account: acct.label ?? acct.key }) }, acct.key)) : (response?.providers ?? []).filter((p) => p.accounts.length > 0).map((p) => (0, import_jsx_runtime21.jsx)("optgroup", { label: providerDisplayName(p.provider), children: p.accounts.map((acct) => (0, import_jsx_runtime21.jsx)("option", { value: `${p.provider}\0${acct.key}`, children: acct.loggedIn ? acct.label ?? acct.key : t("usageAccountLoggedOut", { account: acct.label ?? acct.key }) }, `${p.provider}:${acct.key}`)) }, p.provider))] }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-segmented", role: "group", "aria-label": t("usageKind"), children: RANGES.map((item) => (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.range === item.id, disabled: busy, onClick: () => onAction({ type: "range", range: item.id }), children: t(item.key) }, item.id)) })] })] }), phase === "error" && (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-banner dsh-usage-banner-error", role: "alert", children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageViewFailed", { message: state.error ?? "" }) }), (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn", onClick: () => onAction({ type: "retry" }), children: t("usageRetry") })] }), response !== void 0 && response.errors.length > 0 && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-banner dsh-usage-banner-warn", role: "status", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageDataErrors", { list: response.errors.join("; ") }) }) }), state.clearErrors.length > 0 && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-banner dsh-usage-banner-warn", role: "alert", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageClearPartial", { list: state.clearErrors.join("; ") }) }) }), response === void 0 && phase === "loading" && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-empty", role: "status", children: (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: t("usageViewLoading") }) }), response !== void 0 && !hasVisibleUsage && (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-empty", children: [(0, import_jsx_runtime21.jsx)("h2", { className: "dsh-usage-empty-title", children: hasAnyGlobalUsage && isFiltered ? t("usageEmptyFilter") : t("usageEmptyDashboard") }), (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: hasAnyGlobalUsage && isFiltered ? t("usageDashboardSubtitle") : response.cleared ? t("usageEmptyDashboardCleared") : t("usageEmptyDashboardHint") }), hasAnyGlobalUsage && isFiltered && (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn", style: { marginTop: 6 }, onClick: () => onAction({ type: "resetFilters" }), children: t("usageEmptyResetFilter") })] }), response !== void 0 && summary !== void 0 && hasVisibleUsage && (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [(0, import_jsx_runtime21.jsxs)("section", { className: "dsh-usage-kpi-grid", "aria-label": t("usageDashboardTitle"), children: [(0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiTotal") }), (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-value", title: formatTokens(summary.totalTokens), children: formatCompactTokens(summary.totalTokens) }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-kpi-sub", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiExact", { count: formatTokens(summary.totalTokens) }) }) })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiInputOutput") }), (0, import_jsx_runtime21.jsxs)("span", { className: "dsh-usage-kpi-value", style: { fontSize: 19 }, children: [formatCompactTokens(summary.inputTokens), " / ", formatCompactTokens(summary.outputTokens)] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-split-bar", "aria-hidden": "true", children: [(0, import_jsx_runtime21.jsx)("div", { style: { width: `${inputPct}%`, background: "var(--dsh-tok-input)" } }), (0, import_jsx_runtime21.jsx)("div", { style: { width: `${100 - inputPct}%`, background: "var(--dsh-tok-output)" } })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiInputShort"), " ", formatCompactTokens(summary.inputTokens)] }), (0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiOutputShort"), " ", formatCompactTokens(summary.outputTokens)] }), summary.reasoningTokens > 0 && (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiReasoning", { count: formatCompactTokens(summary.reasoningTokens) }) })] })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiCache") }), (0, import_jsx_runtime21.jsxs)("span", { className: "dsh-usage-kpi-value", style: { fontSize: 19 }, children: [formatCompactTokens(summary.cacheReadTokens), " / ", formatCompactTokens(summary.cacheWriteTokens)] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-split-bar", "aria-hidden": "true", children: [(0, import_jsx_runtime21.jsx)("div", { style: {
    width: `${cacheHitPct}%`,
    background: "var(--dsh-tok-cache-read)"
  } }), (0, import_jsx_runtime21.jsx)("div", { style: {
    width: `${Math.max(0, 100 - cacheHitPct)}%`,
    background: "var(--dsh-tok-cache-write)",
    opacity: summary.cacheWriteTokens > 0 ? 0.85 : 0.15
  } })] }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-kpi-sub", children: cacheBase > 0 ? (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiCacheHit", { percent: cacheHitPct }) }) : (0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiCacheReadShort"), " 0 \xB7 ", t("usageKpiCacheWriteShort"), " 0"] }) })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiActivity") }), (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-value", children: t("usageKpiModelsCount", { count: summary.activeModels }) }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiDaysCount", { days: summary.activeDays }) }), (0, import_jsx_runtime21.jsx)("span", { children: "\xB7" }), (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiAccountsCount", { accounts: summary.activeAccounts }) })] })] })] }), (0, import_jsx_runtime21.jsx)(UsageHeatmap, { days: response.heatmap, ...state.selectedDate === void 0 ? {} : { selectedDate: state.selectedDate }, onSelectDate: (date) => onAction(date === void 0 ? { type: "selectDate" } : { type: "selectDate", date }), t }), (0, import_jsx_runtime21.jsx)(UsageCharts, { daily: response.daily, models: response.models, providerBreakdown: response.providerBreakdown, distributionMode: state.distributionMode, onDistributionMode: (mode) => onAction({ type: "distribution", mode }), onSelectDate: (date) => onAction({ type: "selectDate", date }), t }), (0, import_jsx_runtime21.jsx)(ActiveWindowsPanel, { windows: response.quotaCycles.length > 0 ? response.quotaCycles : response.activeWindows, now: response.generatedAt, t })] })] })] });
}
function UsageDashboard(props) {
  const { rpc, embedded = false, refreshKey = 0 } = props;
  const t = props.t ?? fallbackTranslate6;
  const [state, dispatch] = (0, import_react18.useReducer)(usageDashboardReducer, void 0, initialUsageDashboardState);
  const [clearTarget, setClearTarget] = (0, import_react18.useState)(void 0);
  const [clearConfirm, setClearConfirm] = (0, import_react18.useState)(void 0);
  const aliveRef = (0, import_react18.useRef)(true);
  const lastRefreshKey = (0, import_react18.useRef)(refreshKey);
  (0, import_react18.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  (0, import_react18.useEffect)(() => {
    if (refreshKey !== lastRefreshKey.current) {
      lastRefreshKey.current = refreshKey;
      dispatch({ type: "refresh" });
    }
  }, [refreshKey]);
  (0, import_react18.useEffect)(() => {
    if (rpc === void 0)
      return;
    let active = true;
    void callSubscriptionsAuth(rpc, "usageDashboard", {
      provider: state.request.provider,
      account: state.request.account,
      range: state.request.range
    }).then((response) => {
      if (active)
        dispatch({ type: "loaded", response });
    }).catch((error) => {
      if (active)
        dispatch({ type: "failed", message: messageOf2(error) });
    });
    return () => {
      active = false;
    };
  }, [rpc, state.load, state.request.provider, state.request.account, state.request.range]);
  async function runClear() {
    if (rpc === void 0 || clearTarget === void 0 || clearConfirm?.phase === "clearing")
      return;
    setClearConfirm(clearConfirmReducer(clearConfirm ?? CLEAR_CONFIRM_OPEN, { type: "confirm" }));
    try {
      const result = await callSubscriptionsAuth(rpc, "clearUsageHistory", {
        provider: clearTarget,
        confirm: true
      });
      if (!aliveRef.current)
        return;
      setClearConfirm(void 0);
      setClearTarget(void 0);
      dispatch({ type: "cleared", clearErrors: result.errors });
    } catch (error) {
      if (!aliveRef.current)
        return;
      setClearConfirm((current) => clearConfirmReducer(current ?? CLEAR_CONFIRM_OPEN, { type: "failed", message: messageOf2(error) }));
      dispatch({ type: "refresh" });
    }
  }
  if (rpc === void 0) {
    return (0, import_jsx_runtime21.jsxs)("div", { className: embedded ? "dsh-usage-dashboard dsh-usage-dashboard-embedded" : "dsh-usage-dashboard", children: [!embedded && (0, import_jsx_runtime21.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-container", children: (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-empty", children: (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: t("usageDashboardUnavailable") }) }) })] });
  }
  return (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [(0, import_jsx_runtime21.jsx)(UsageDashboardView, { state, t, embedded, onAction: dispatch, onOpenClear: () => {
    setClearTarget(state.request.provider);
    setClearConfirm(CLEAR_CONFIRM_OPEN);
  } }), clearConfirm !== void 0 && clearTarget !== void 0 && state.response !== void 0 && (0, import_jsx_runtime21.jsx)(ClearUsageHistoryDialog, { target: clearTarget, clearInfo: state.response.clearInfo, state: clearConfirm, t, onTargetChange: setClearTarget, onCancel: () => {
    setClearConfirm(void 0);
    setClearTarget(void 0);
  }, onConfirm: () => {
    void runClear();
  } })] });
}

// plugins/subscriptions-upstream/lib/client/UsageNavIcon.js
var import_jsx_runtime22 = require("react/jsx-runtime");
function UsageNavIcon({ size }) {
  return (0, import_jsx_runtime22.jsxs)("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime22.jsx)("rect", { x: "3", y: "13", width: "4", height: "7", rx: "1.2" }), (0, import_jsx_runtime22.jsx)("rect", { x: "10", y: "9", width: "4", height: "11", rx: "1.2" }), (0, import_jsx_runtime22.jsx)("rect", { x: "17", y: "4", width: "4", height: "16", rx: "1.2" })] });
}

// plugins/subscriptions-upstream/lib/client/SubscriptionsPage.js
var TABS = ["usage", "settings"];
function fallbackTranslate7(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function SettingsTabIcon({ size }) {
  return (0, import_jsx_runtime23.jsxs)("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime23.jsx)("line", { x1: "4", y1: "7", x2: "20", y2: "7" }), (0, import_jsx_runtime23.jsx)("circle", { cx: "9", cy: "7", r: "2.2", fill: "var(--dsw-alias-bg-base, currentColor)" }), (0, import_jsx_runtime23.jsx)("line", { x1: "4", y1: "17", x2: "20", y2: "17" }), (0, import_jsx_runtime23.jsx)("circle", { cx: "15", cy: "17", r: "2.2", fill: "var(--dsw-alias-bg-base, currentColor)" })] });
}
function SubscriptionsPage(props) {
  const { rpc, initialTab = "usage" } = props;
  const t = props.t ?? fallbackTranslate7;
  const [activeTab, setActiveTab] = (0, import_react19.useState)(initialTab);
  const [visitedSettings, setVisitedSettings] = (0, import_react19.useState)(initialTab === "settings");
  const [usageRefreshKey, setUsageRefreshKey] = (0, import_react19.useState)(0);
  const tabIdPrefix = (0, import_react19.useId)();
  const tabRefs = (0, import_react19.useRef)({});
  const selectTab = (next) => {
    if (next === activeTab)
      return;
    if (next === "settings") {
      setVisitedSettings(true);
    } else if (activeTab === "settings") {
      setUsageRefreshKey((k) => k + 1);
    }
    setActiveTab(next);
  };
  const handleTabKeyDown = (event, current) => {
    const idx = TABS.indexOf(current);
    let nextIdx;
    if (event.key === "ArrowRight")
      nextIdx = (idx + 1) % TABS.length;
    else if (event.key === "ArrowLeft")
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home")
      nextIdx = 0;
    else if (event.key === "End")
      nextIdx = TABS.length - 1;
    if (nextIdx === void 0)
      return;
    event.preventDefault();
    const nextTab = TABS[nextIdx];
    selectTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };
  return (0, import_jsx_runtime23.jsxs)("div", { className: "dsh-subscriptions-page", children: [(0, import_jsx_runtime23.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime23.jsxs)("div", { className: "dsh-subscriptions-page-inner", children: [(0, import_jsx_runtime23.jsxs)("header", { className: "dsh-subscriptions-page-topbar", children: [(0, import_jsx_runtime23.jsxs)("div", { className: "dsh-subscriptions-page-brand", children: [(0, import_jsx_runtime23.jsx)(SubscriptionNavIcon, { size: 18, active: true }), (0, import_jsx_runtime23.jsx)("span", { children: t("nav") })] }), (0, import_jsx_runtime23.jsxs)("div", { className: "dsh-subscriptions-page-tabs", role: "tablist", "aria-label": t("nav"), children: [(0, import_jsx_runtime23.jsxs)("button", { ref: (el) => {
    tabRefs.current.usage = el;
  }, type: "button", role: "tab", id: `${tabIdPrefix}-tab-usage`, "aria-selected": activeTab === "usage", "aria-controls": `${tabIdPrefix}-panel-usage`, tabIndex: activeTab === "usage" ? 0 : -1, className: "dsh-subscriptions-page-tab", onClick: () => selectTab("usage"), onKeyDown: (event) => handleTabKeyDown(event, "usage"), children: [(0, import_jsx_runtime23.jsx)(UsageNavIcon, { size: 15, active: activeTab === "usage" }), (0, import_jsx_runtime23.jsx)("span", { children: t("usageNav") })] }), (0, import_jsx_runtime23.jsxs)("button", { ref: (el) => {
    tabRefs.current.settings = el;
  }, type: "button", role: "tab", id: `${tabIdPrefix}-tab-settings`, "aria-selected": activeTab === "settings", "aria-controls": `${tabIdPrefix}-panel-settings`, tabIndex: activeTab === "settings" ? 0 : -1, className: "dsh-subscriptions-page-tab", onClick: () => selectTab("settings"), onKeyDown: (event) => handleTabKeyDown(event, "settings"), children: [(0, import_jsx_runtime23.jsx)(SettingsTabIcon, { size: 15 }), (0, import_jsx_runtime23.jsx)("span", { children: t("usageTabSettings") })] })] })] }), (0, import_jsx_runtime23.jsx)("div", { role: "tabpanel", id: `${tabIdPrefix}-panel-usage`, "aria-labelledby": `${tabIdPrefix}-tab-usage`, hidden: activeTab !== "usage", className: "dsh-subscriptions-page-panel", children: (0, import_jsx_runtime23.jsx)(UsageDashboard, { ...rpc === void 0 ? {} : { rpc }, t, embedded: true, refreshKey: usageRefreshKey }) }), visitedSettings && (0, import_jsx_runtime23.jsx)("div", { role: "tabpanel", id: `${tabIdPrefix}-panel-settings`, "aria-labelledby": `${tabIdPrefix}-tab-settings`, hidden: activeTab !== "settings", className: "dsh-subscriptions-page-panel", children: (0, import_jsx_runtime23.jsx)(SubscriptionsSection, { ...rpc === void 0 ? {} : { rpc }, t, hideUsageHint: true, embedded: true }) })] })] });
}

// plugins/subscriptions-upstream/lib/client/index.js
var NS = "settings.subscriptions";
var SUBSCRIPTIONS_PANEL_ID = "subscriptions";
function panelNavigation(ctx) {
  return ctx.get("layout");
}
var inject = ["slots", "connection", "locale"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-plugin-subscriptions: copy dictionaries");
  ctx.effect(() => {
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "dsh-plugin-subscriptions");
    style.textContent = 'div[role="dialog"][aria-modal="true"]:has(> nav) { padding-top: 14px; }';
    document.head.appendChild(style);
    return () => style.remove();
  }, "dsh-plugin-subscriptions: settings panel breathing room");
  const connection = ctx.get("connection");
  const t = ctx.locale.bind(NS);
  const injected = () => ({
    rpc: connection.rpc,
    t,
    openUsageDashboard: panelNavigation(ctx) === void 0 ? void 0 : () => {
      panelNavigation(ctx)?.selectPanel(SUBSCRIPTIONS_PANEL_ID);
    }
  });
  ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: "subscriptions",
    order: 90,
    // A thunk re-evaluated per read, so the nav label follows the active locale.
    label: () => t("nav"),
    inject: injected
  }, SubscriptionsSection));
  ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
    name: "settings.section.icon",
    id: "subscriptions"
  }, SubscriptionNavIcon));
  const pageInjected = () => ({ rpc: connection.rpc, t });
  ctx.slots.inject("main", () => ctx.slots.register({
    name: "main",
    key: SUBSCRIPTIONS_PANEL_ID,
    inject: pageInjected
  }, SubscriptionsPage));
  ctx.effect(() => {
    let disposeLauncher;
    const sync = () => {
      const shown = readSidebarEntry() === "shown";
      if (shown === (disposeLauncher !== void 0))
        return;
      if (shown) {
        disposeLauncher = ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
          name: "sidebar.panellist",
          id: SUBSCRIPTIONS_PANEL_ID,
          order: 20,
          label: () => t("nav")
        }, SubscriptionNavIcon));
        return;
      }
      disposeLauncher?.();
      disposeLauncher = void 0;
      const navigation = panelNavigation(ctx);
      if (navigation?.panelInfo.getSnapshot().activePanelId === SUBSCRIPTIONS_PANEL_ID) {
        navigation.selectPanel(null);
      }
    };
    const unsubscribe = subscribeSidebarEntry(sync);
    sync();
    return () => {
      unsubscribe();
      disposeLauncher?.();
    };
  }, "dsh-plugin-subscriptions: sidebar launcher preference");
  const toolviewInjected = () => ({ load: createImageLoader(connection.rpc) });
  ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
    name: "tool.call.toolview",
    key: "image_generate",
    locale: NS,
    inject: toolviewInjected
  }, ImageGenerateToolview));
  const videoToolviewInjected = () => ({ loadVideo: createVideoLoader(connection.rpc) });
  ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
    name: "tool.call.toolview",
    key: "video_generate",
    locale: NS,
    inject: videoToolviewInjected
  }, VideoGenerateToolview));
  const models = () => ctx.get("modelDirectories");
  ctx.slots.inject("conversation.input.right", () => ctx.slots.register({
    name: "conversation.input.right",
    id: "codex-speed",
    order: 0,
    locale: NS,
    inject: (sessionId) => ({
      loadSpeed: createSpeedLoader(connection, models, sessionId),
      setSpeed: createSpeedSetter(connection, sessionId, models)
    })
  }, SpeedSelect));
  ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
    name: "conversation.composer.dock",
    id: "subscription-usage",
    order: 10,
    locale: NS,
    inject: (sessionId) => ({
      rpc: connection.rpc,
      currentModel: createCurrentModelReader(models, sessionId)
    })
  }, SubscriptionUsageBadge));
  ctx.inject(["commandUi"], (scope) => {
    const command = scope.get("commandUi");
    scope.effect(() => command.register({
      name: "fast",
      // dsh 0.1.5-alpha made `description` a locale resolver evaluated per
      // candidate pass (commit 5d9603b76, "feat(web): localize slash command
      // descriptions"); earlier lines read the value as a plain string. The
      // bare string threw `contribution.description is not a function` inside
      // the registry's candidate pass on 0.1.5, aborting the whole `/` source
      // and hiding every host command — /plan, /model, /goal, ... — not just
      // /fast. Older lines render a function child as empty copy, no crash.
      description: fastCommandDescription(() => t("commandFast")),
      available: () => true,
      ui: {
        kind: "popupSelect",
        options: async (session) => {
          const state = await createSpeedLoader(connection, models, session.sessionId)();
          if (!state.visible)
            throw new Error(t("commandFastUnavailable"));
          return [
            { id: "standard", label: t("speedStandard"), detail: t("speedStandardDescription") },
            { id: "fast", label: t("speedFast"), detail: t("speedFastDescription") }
          ].map((option) => ({ ...option, active: option.id === state.tier }));
        },
        onSelect: async (option, session) => {
          await createSpeedSetter(connection, session.sessionId, models)(option.id);
        }
      }
    }), "dsh-plugin-subscriptions: /fast contribution");
  });
}
return module.exports; } });
