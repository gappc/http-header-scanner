/**
 * Represents an unusual header finding
 */
export interface HeaderFinding {
    /** The header name */
    name: string;
    /** The header value */
    value: string;
    /** Why this header was flagged */
    reason: FindingReason;
    /** The URL where this header was found */
    url: string;
    /** Timestamp when found */
    timestamp: number;
}

/**
 * Reasons why a header was flagged as interesting
 */
export type FindingReason =
    | 'non-standard'
    | 'hiring-keyword'
    | 'easter-egg'
    | 'ascii-art'
    | 'unusual-length';

/**
 * Storage structure for tab findings
 */
export interface TabFindings {
    [tabId: number]: HeaderFinding[];
}

/**
 * Message types for communication between popup and background
 */
export interface GetFindingsMessage {
    type: 'GET_FINDINGS';
    tabId: number;
}

export interface ClearFindingsMessage {
    type: 'CLEAR_FINDINGS';
    tabId: number;
}

export interface AddToIgnoreListMessage {
    type: 'ADD_TO_IGNORE_LIST';
    headerName: string;
}

export interface RemoveFromIgnoreListMessage {
    type: 'REMOVE_FROM_IGNORE_LIST';
    headerName: string;
}

export interface GetIgnoreListMessage {
    type: 'GET_IGNORE_LIST';
}

export type ExtensionMessage =
    | GetFindingsMessage
    | ClearFindingsMessage
    | AddToIgnoreListMessage
    | RemoveFromIgnoreListMessage
    | GetIgnoreListMessage;

export interface GetFindingsResponse {
    findings: HeaderFinding[];
}

export interface IgnoreListResponse {
    ignoredHeaders: string[];
}
