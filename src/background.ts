import type { HeaderFinding, FindingReason, ExtensionMessage, GetFindingsResponse, IgnoreListResponse } from './types';

/**
 * Standard HTTP response headers that should be filtered out
 * These are common headers that aren't interesting for our easter egg detection
 */
const STANDARD_HEADERS = new Set([
    // General
    'cache-control', 'connection', 'date', 'keep-alive', 'pragma', 'trailer',
    'transfer-encoding', 'upgrade', 'via', 'warning',

    // Response
    'accept-ranges', 'age', 'etag', 'location', 'proxy-authenticate',
    'retry-after', 'server', 'vary', 'www-authenticate',

    // Entity
    'allow', 'content-disposition', 'content-encoding', 'content-language',
    'content-length', 'content-location', 'content-md5', 'content-range',
    'content-type', 'expires', 'last-modified',

    // Security
    'strict-transport-security', 'content-security-policy',
    'content-security-policy-report-only', 'x-content-type-options',
    'x-frame-options', 'x-xss-protection', 'referrer-policy',
    'permissions-policy', 'cross-origin-embedder-policy',
    'cross-origin-opener-policy', 'cross-origin-resource-policy',

    // CORS
    'access-control-allow-credentials', 'access-control-allow-headers',
    'access-control-allow-methods', 'access-control-allow-origin',
    'access-control-expose-headers', 'access-control-max-age',

    // Caching
    'x-cache', 'x-cache-hits', 'x-served-by', 'x-timer', 'cf-cache-status',
    'cf-ray', 'x-amz-cf-id', 'x-amz-cf-pop', 'x-amz-request-id',

    // Common CDN/Server headers
    'x-powered-by', 'x-aspnet-version', 'x-aspnetmvc-version',
    'x-request-id', 'x-correlation-id', 'x-trace-id',
    'x-runtime', 'x-response-time', 'x-dns-prefetch-control',
    'x-download-options', 'x-permitted-cross-domain-policies',
    'x-ua-compatible', 'x-robots-tag',

    // Rate limiting
    'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset',
    'ratelimit-limit', 'ratelimit-remaining', 'ratelimit-reset',

    // Other common
    'alt-svc', 'nel', 'report-to', 'expect-ct', 'timing-allow-origin',
    'set-cookie', 'link', 'x-content-digest', 'x-github-request-id',
    'x-azure-ref', 'x-ms-request-id'
]);

/**
 * Keywords that suggest hiring/recruiting content
 */
const HIRING_KEYWORDS = [
    'hire', 'hiring', 'job', 'jobs', 'career', 'careers',
    'engineer', 'developer', 'work', 'team', 'join',
    'recruiting', 'talent', 'apply', 'position', 'opportunity',
    'we\'re hiring', 'come work', 'join us', 'looking for'
];

/**
 * Store findings per tab
 */
const tabFindings = new Map<number, HeaderFinding[]>();

/**
 * User's custom ignore list (loaded from storage)
 */
let userIgnoreList: Set<string> = new Set();

/**
 * Load ignore list from storage on startup
 */
async function loadIgnoreList(): Promise<void> {
    const result = await chrome.storage.sync.get('ignoredHeaders');
    const headers = result.ignoredHeaders as string[] | undefined;
    userIgnoreList = new Set(headers?.map(h => h.toLowerCase()) || []);
}

/**
 * Save ignore list to storage
 */
async function saveIgnoreList(): Promise<void> {
    await chrome.storage.sync.set({ ignoredHeaders: Array.from(userIgnoreList) });
}

// Load ignore list on startup
loadIgnoreList();

/**
 * Check if a header name is non-standard
 */
function isNonStandardHeader(name: string): boolean {
    return !STANDARD_HEADERS.has(name.toLowerCase());
}

/**
 * Check if a value contains hiring-related keywords
 */
function containsHiringKeyword(value: string): boolean {
    const lowerValue = value.toLowerCase();
    return HIRING_KEYWORDS.some(keyword => lowerValue.includes(keyword));
}

/**
 * Check if a value looks like ASCII art or easter egg
 */
function looksLikeAsciiArt(value: string): boolean {
    // Check for unusual characters that might indicate ASCII art
    const asciiArtChars = /[╔╗╚╝║═│┌┐└┘├┤┬┴┼▀▄█▌▐░▒▓]/;
    if (asciiArtChars.test(value)) return true;

    // Check for patterns of repeated characters (art-like)
    const repeatedPattern = /(.)\1{4,}/;
    if (repeatedPattern.test(value)) return true;

    // Check for common ASCII art characters in combination
    const artPatterns = /[_\\\/|<>^*#@]{3,}/;
    if (artPatterns.test(value)) return true;

    return false;
}

/**
 * Check if a header value is unusually long
 */
function isUnusuallyLong(value: string): boolean {
    // Most header values are short; a very long one might contain a message
    return value.length > 200;
}

/**
 * Check if header is in user's ignore list
 */
function isIgnored(name: string): boolean {
    return userIgnoreList.has(name.toLowerCase());
}

/**
 * Analyze a header and determine if it's interesting
 */
function analyzeHeader(name: string, value: string): FindingReason | null {
    // Check user ignore list first
    if (isIgnored(name)) {
        return null;
    }

    // Check for hiring keywords first (highest priority)
    if (containsHiringKeyword(value) || containsHiringKeyword(name)) {
        return 'hiring-keyword';
    }

    // Check for ASCII art
    if (looksLikeAsciiArt(value)) {
        return 'ascii-art';
    }

    // Check for unusually long values
    if (isUnusuallyLong(value)) {
        return 'unusual-length';
    }

    // Check for non-standard headers (custom X- headers etc.)
    if (isNonStandardHeader(name)) {
        // Filter out some common but uninteresting custom headers
        const boringPrefixes = ['x-envoy-', 'x-b3-', 'x-datadog-', 'x-newrelic-'];
        const lowerName = name.toLowerCase();
        if (!boringPrefixes.some(prefix => lowerName.startsWith(prefix))) {
            return 'non-standard';
        }
    }

    return null;
}

/**
 * Update the extension badge with finding count
 */
function updateBadge(tabId: number): void {
    const findings = tabFindings.get(tabId) || [];
    const filteredCount = findings.filter(f => !isIgnored(f.name)).length;

    if (filteredCount > 0) {
        chrome.action.setBadgeText({ text: filteredCount.toString(), tabId });
        chrome.action.setBadgeBackgroundColor({ color: '#4CAF50', tabId });
    } else {
        chrome.action.setBadgeText({ text: '', tabId });
    }
}

/**
 * Update badges for all recorded tabs
 */
function updateAllBadges(): void {
    for (const tabId of tabFindings.keys()) {
        updateBadge(tabId);
    }
}

/**
 * Handle incoming HTTP response headers
 */
chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
        if (!details.responseHeaders || details.tabId < 0) return;

        const newFindings: HeaderFinding[] = [];

        for (const header of details.responseHeaders) {
            if (!header.name || !header.value) continue;

            const reason = analyzeHeader(header.name, header.value);
            if (reason) {
                newFindings.push({
                    name: header.name,
                    value: header.value,
                    reason,
                    url: details.url,
                    timestamp: Date.now()
                });
            }
        }

        if (newFindings.length > 0) {
            const existing = tabFindings.get(details.tabId) || [];
            // Avoid duplicates by checking header name + url
            const uniqueFindings = newFindings.filter(
                nf => !existing.some(ef => ef.name === nf.name && ef.url === nf.url)
            );
            tabFindings.set(details.tabId, [...existing, ...uniqueFindings]);
            updateBadge(details.tabId);
        }
    },
    { urls: ['<all_urls>'] },
    ['responseHeaders']
);

/**
 * Clean up when a tab is closed
 */
chrome.tabs.onRemoved.addListener((tabId) => {
    tabFindings.delete(tabId);
});

/**
 * Reset findings when navigating to a new page
 */
chrome.webNavigation?.onBeforeNavigate?.addListener((details) => {
    if (details.frameId === 0) {
        tabFindings.delete(details.tabId);
        updateBadge(details.tabId);
    }
});

/**
 * Handle messages from popup
 */
chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse: (response: GetFindingsResponse | IgnoreListResponse) => void) => {
        if (message.type === 'GET_FINDINGS') {
            const findings = tabFindings.get(message.tabId) || [];
            const filteredFindings = findings.filter(f => !isIgnored(f.name));
            sendResponse({ findings: filteredFindings });
        } else if (message.type === 'CLEAR_FINDINGS') {
            tabFindings.delete(message.tabId);
            updateBadge(message.tabId);
            sendResponse({ findings: [] });
        } else if (message.type === 'ADD_TO_IGNORE_LIST') {
            userIgnoreList.add(message.headerName.toLowerCase());
            saveIgnoreList();
            updateAllBadges();
            sendResponse({ ignoredHeaders: Array.from(userIgnoreList) });
        } else if (message.type === 'REMOVE_FROM_IGNORE_LIST') {
            userIgnoreList.delete(message.headerName.toLowerCase());
            saveIgnoreList();
            updateAllBadges();
            sendResponse({ ignoredHeaders: Array.from(userIgnoreList) });
        } else if (message.type === 'GET_IGNORE_LIST') {
            sendResponse({ ignoredHeaders: Array.from(userIgnoreList) });
        }
        return true; // Keep the message channel open for async response
    }
);
