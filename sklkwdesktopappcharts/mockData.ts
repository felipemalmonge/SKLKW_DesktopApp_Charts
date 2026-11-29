export interface StatusCounts {
    newCount: number;
    inProgress: number;
    waitForResponse: number;
    closed: number;
}

export interface CardData {
    key: string;
    title: string;
    counts: StatusCounts;
}

export interface DateRangeOption {
    key: string;
    label: string;
}

export const DATE_RANGES: DateRangeOption[] = [
    { key: "last7", label: "Last 7 days" },
    { key: "last30", label: "Last 30 days" },
    { key: "last90", label: "Last 90 days" },
    { key: "thisYear", label: "This year" },
    { key: "allTime", label: "All time" },
];

export const DEFAULT_RANGE_KEY = "last30";

/** Base numbers (match the current native-chart dashboard). */
const BASE_DATA: CardData[] = [
    {
        key: "dispo",
        title: "Dispo",
        counts: { newCount: 0, inProgress: 0, waitForResponse: 0, closed: 74 },
    },
    {
        key: "shipment",
        title: "Shipment",
        counts: { newCount: 0, inProgress: 2, waitForResponse: 0, closed: 145 },
    },
    {
        key: "garage",
        title: "Garage",
        counts: { newCount: 2, inProgress: 0, waitForResponse: 0, closed: 49 },
    },
    {
        key: "damageReport",
        title: "Damage Report",
        counts: { newCount: 0, inProgress: 20, waitForResponse: 0, closed: 6 },
    },
];

/** Scale factor per range so the dropdown visibly changes the mock data. */
const RANGE_FACTOR: Record<string, number> = {
    last7: 0.25,
    last30: 1,
    last90: 2.1,
    thisYear: 3.4,
    allTime: 4.8,
};

export function getMockData(rangeKey: string): CardData[] {
    const factor = RANGE_FACTOR[rangeKey] ?? 1;
    return BASE_DATA.map((card) => ({
        ...card,
        counts: {
            newCount: Math.round(card.counts.newCount * factor),
            inProgress: Math.round(card.counts.inProgress * factor),
            waitForResponse: Math.round(card.counts.waitForResponse * factor),
            closed: Math.round(card.counts.closed * factor),
        },
    }));
}

export function totalOf(counts: StatusCounts): number {
    return counts.newCount + counts.inProgress + counts.waitForResponse + counts.closed;
}

export function openOf(counts: StatusCounts): number {
    return counts.newCount + counts.inProgress + counts.waitForResponse;
}

// ---------------------------------------------------------------------------
// Mock records for the "Latest records" table
// ---------------------------------------------------------------------------

export type StatusKey = keyof StatusCounts;

export const STATUS_KEYS: StatusKey[] = ["newCount", "inProgress", "waitForResponse", "closed"];

export interface RecordItem {
    id: string;
    sourceKey: string;
    sourceLabel: string;
    status: StatusKey;
    createdBy: string;
    createdOn: Date;
}

const ID_PREFIX: Record<string, string> = {
    dispo: "DCI",
    shipment: "SCI",
    garage: "GCI",
    damageReport: "DRI",
};

const MOCK_USERS = [
    "USER_Wagen-85",
    "USER_wagen-41",
    "USER_wagen-65",
    "USER_wagen-105",
    "USER_Wagen-12",
    "USER_wagen-33",
];

export const RANGE_DAYS: Record<string, number> = {
    last7: 7,
    last30: 30,
    last90: 90,
    thisYear: 365,
    allTime: 1500,
};

/** Deterministic PRNG so the mock records are stable for a given range. */
function mulberry32(seed: number): () => number {
    let a = seed;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function hashString(value: string): number {
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) {
        h ^= value.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

/**
 * Generates mock records whose per-source/per-status totals match
 * exactly what the donut charts show for the same range.
 */
export function getMockRecords(rangeKey: string): RecordItem[] {
    const rand = mulberry32(hashString(rangeKey));
    const days = RANGE_DAYS[rangeKey] ?? 30;
    const now = Date.now();
    const records: RecordItem[] = [];

    for (const card of getMockData(rangeKey)) {
        let seq = totalOf(card.counts);
        for (const status of STATUS_KEYS) {
            const count = card.counts[status];
            for (let i = 0; i < count; i++) {
                const createdOn = new Date(now - rand() * days * 86400000);
                records.push({
                    id: `${ID_PREFIX[card.key]}-${createdOn.getFullYear()}-${String(seq--).padStart(5, "0")}`,
                    sourceKey: card.key,
                    sourceLabel: card.title,
                    status,
                    createdBy: MOCK_USERS[Math.floor(rand() * MOCK_USERS.length)],
                    createdOn,
                });
            }
        }
    }

    return records.sort((a, b) => b.createdOn.getTime() - a.createdOn.getTime());
}
