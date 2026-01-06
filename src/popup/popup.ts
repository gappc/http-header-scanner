import type { HeaderFinding, FindingReason, GetFindingsResponse, IgnoreListResponse } from '../types';

/**
 * DOM element references - Main View
 */
const mainViewEl = document.getElementById('main-view');
const loadingEl = document.getElementById('loading');
const emptyStateEl = document.getElementById('empty-state');
const findingsContainerEl = document.getElementById('findings-container');
const findingsListEl = document.getElementById('findings-list');
const findingsCountEl = document.getElementById('findings-count');
const clearBtnEl = document.getElementById('clear-btn');
const settingsBtnEl = document.getElementById('settings-btn');

/**
 * DOM element references - Settings View
 */
const settingsViewEl = document.getElementById('settings-view');
const backBtnEl = document.getElementById('back-btn');
const ignoreListEl = document.getElementById('ignore-list');
const ignoreEmptyEl = document.getElementById('ignore-empty');

/**
 * Current tab ID
 */
let currentTabId: number | undefined;

/**
 * Get a human-readable label for a finding reason
 */
function getReasonLabel(reason: FindingReason): string {
    const labels: Record<FindingReason, string> = {
        'hiring-keyword': '🎯 Hiring',
        'ascii-art': '🎨 ASCII Art',
        'easter-egg': '🥚 Easter Egg',
        'unusual-length': '📏 Long Value',
        'non-standard': 'Custom'
    };
    return labels[reason];
}

/**
 * Get badge CSS class for a finding reason
 */
function getBadgeClass(reason: FindingReason): string {
    const classes: Record<FindingReason, string> = {
        'hiring-keyword': 'badge-hiring',
        'ascii-art': 'badge-ascii-art',
        'easter-egg': 'badge-easter-egg',
        'unusual-length': 'badge-unusual-length',
        'non-standard': 'badge-non-standard'
    };
    return classes[reason];
}

/**
 * Truncate a URL for display
 */
function truncateUrl(url: string, maxLength = 50): string {
    if (url.length <= maxLength) return url;
    return url.substring(0, maxLength) + '...';
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Copy text to clipboard
 */
async function copyToClipboard(text: string, button: HTMLButtonElement): Promise<void> {
    try {
        await navigator.clipboard.writeText(text);
        const originalText = button.textContent;
        button.textContent = '✅';
        button.classList.add('copy-success');
        setTimeout(() => {
            button.textContent = originalText;
            button.classList.remove('copy-success');
        }, 2000);
    } catch (err) {
        console.error('Failed to copy: ', err);
        button.textContent = '❌';
        setTimeout(() => {
            button.textContent = '📋';
        }, 2000);
    }
}

/**
 * Add header to ignore list
 */
async function addToIgnoreList(headerName: string): Promise<void> {
    await chrome.runtime.sendMessage({
        type: 'ADD_TO_IGNORE_LIST',
        headerName
    });
    // Reload findings to reflect the change
    await loadFindings();
}

/**
 * Remove header from ignore list
 */
async function removeFromIgnoreList(headerName: string): Promise<void> {
    await chrome.runtime.sendMessage({
        type: 'REMOVE_FROM_IGNORE_LIST',
        headerName
    });
    // Reload ignore list
    await loadIgnoreList();
}

/**
 * Create a finding list item element
 */
function createFindingElement(finding: HeaderFinding): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'finding-item';

    const badgeClass = getBadgeClass(finding.reason);
    const reasonLabel = getReasonLabel(finding.reason);

    li.innerHTML = `
    <div class="finding-header">
      <span class="finding-name">${escapeHtml(finding.name)}</span>
      <span class="finding-badge ${badgeClass}">${reasonLabel}</span>
      <div class="finding-actions">
        <button class="copy-btn" title="Copy to clipboard">📋</button>
        <button class="ignore-btn" title="Ignore this header">✕</button>
      </div>
    </div>
    <div class="finding-value">${escapeHtml(finding.value)}</div>
    <div class="finding-url" title="${escapeHtml(finding.url)}">${truncateUrl(finding.url)}</div>
  `;

    // Add click handler for copy button
    const copyBtn = li.querySelector('.copy-btn') as HTMLButtonElement;
    copyBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        copyToClipboard(`${finding.name}: ${finding.value}`, copyBtn);
    });

    // Add click handler for ignore button
    const ignoreBtn = li.querySelector('.ignore-btn');
    ignoreBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        addToIgnoreList(finding.name);
    });

    return li;
}

/**
 * Create an ignore list item element
 */
function createIgnoreItemElement(headerName: string): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'ignore-item';

    li.innerHTML = `
    <span class="ignore-item-name">${escapeHtml(headerName)}</span>
    <button class="remove-btn" title="Remove from ignore list">✕</button>
  `;

    // Add click handler for remove button
    const removeBtn = li.querySelector('.remove-btn');
    removeBtn?.addEventListener('click', () => {
        removeFromIgnoreList(headerName);
    });

    return li;
}

/**
 * Show the appropriate state based on findings
 */
function showState(state: 'loading' | 'empty' | 'findings'): void {
    loadingEl?.classList.toggle('hidden', state !== 'loading');
    emptyStateEl?.classList.toggle('hidden', state !== 'empty');
    findingsContainerEl?.classList.toggle('hidden', state !== 'findings');
}

/**
 * Show main view or settings view
 */
function showView(view: 'main' | 'settings'): void {
    mainViewEl?.classList.toggle('hidden', view !== 'main');
    settingsViewEl?.classList.toggle('hidden', view !== 'settings');

    if (view === 'settings') {
        loadIgnoreList();
    }
}

/**
 * Render findings to the popup
 */
function renderFindings(findings: HeaderFinding[]): void {
    if (!findingsListEl || !findingsCountEl) return;

    // Sort by reason priority (hiring first, then ascii-art, etc.)
    const priorityOrder: FindingReason[] = [
        'hiring-keyword',
        'ascii-art',
        'easter-egg',
        'unusual-length',
        'non-standard'
    ];

    const sorted = [...findings].sort((a, b) => {
        return priorityOrder.indexOf(a.reason) - priorityOrder.indexOf(b.reason);
    });

    // Clear existing
    findingsListEl.innerHTML = '';

    // Add findings
    for (const finding of sorted) {
        findingsListEl.appendChild(createFindingElement(finding));
    }

    // Update count
    const count = findings.length;
    findingsCountEl.textContent = `${count} finding${count !== 1 ? 's' : ''}`;
}

/**
 * Render ignore list
 */
function renderIgnoreList(headers: string[]): void {
    if (!ignoreListEl || !ignoreEmptyEl) return;

    if (headers.length === 0) {
        ignoreListEl.classList.add('hidden');
        ignoreEmptyEl.classList.remove('hidden');
    } else {
        ignoreListEl.classList.remove('hidden');
        ignoreEmptyEl.classList.add('hidden');

        ignoreListEl.innerHTML = '';
        for (const header of headers.sort()) {
            ignoreListEl.appendChild(createIgnoreItemElement(header));
        }
    }
}

/**
 * Load findings for the current tab
 */
async function loadFindings(): Promise<void> {
    showState('loading');

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) {
            showState('empty');
            return;
        }

        currentTabId = tab.id;

        const response = await chrome.runtime.sendMessage({
            type: 'GET_FINDINGS',
            tabId: tab.id
        }) as GetFindingsResponse;

        if (response.findings.length === 0) {
            showState('empty');
        } else {
            renderFindings(response.findings);
            showState('findings');
        }
    } catch (error) {
        console.error('Failed to load findings:', error);
        showState('empty');
    }
}

/**
 * Load ignore list
 */
async function loadIgnoreList(): Promise<void> {
    try {
        const response = await chrome.runtime.sendMessage({
            type: 'GET_IGNORE_LIST'
        }) as IgnoreListResponse;

        renderIgnoreList(response.ignoredHeaders);
    } catch (error) {
        console.error('Failed to load ignore list:', error);
        renderIgnoreList([]);
    }
}

/**
 * Clear findings for the current tab
 */
async function clearFindings(): Promise<void> {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) return;

        await chrome.runtime.sendMessage({
            type: 'CLEAR_FINDINGS',
            tabId: tab.id
        });

        showState('empty');
    } catch (error) {
        console.error('Failed to clear findings:', error);
    }
}

// Initialize event listeners
clearBtnEl?.addEventListener('click', clearFindings);
settingsBtnEl?.addEventListener('click', () => showView('settings'));
backBtnEl?.addEventListener('click', () => showView('main'));

// Load initial data
loadFindings();
