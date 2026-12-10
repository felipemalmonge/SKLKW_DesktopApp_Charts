import { CardData, RecordItem, StatusCounts, StatusKey } from "./mockData";

type DataSet = ComponentFramework.PropertyTypes.DataSet;

/** Lowercases and strips everything that is not a letter or digit ("In Progress" -> "inprogress"). */
const normalize = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Accepted column names (normalized) for each logical field, in priority order.
 * Matches the real Coll_AllDataCollection structure (SharePoint):
 * CustomID, Source, StatusValue (plain text), AuthorValue, Created.
 */
const COLUMN_ALIASES = {
    id: ["customid", "recordid", "ticketid", "id", "nummer"],
    source: ["source", "quelle"],
    // Plain-text columns first; the raw choice column "Status" only as last resort.
    status: ["statusvalue", "statustext", "statusen", "statusge", "status"],
    createdBy: ["authorvalue", "createdby", "erstelltvon", "creator", "author", "owner"],
    createdOn: ["created", "createdon", "erstellt", "createddate", "createdat"],
} as const;

/** Status values accepted in English and German, mapped to the canonical key. */
const STATUS_MAP: Record<string, StatusKey> = {
    new: "newCount",
    neu: "newCount",
    inprogress: "inProgress",
    inbearbeitung: "inProgress",
    waitforresponse: "waitForResponse",
    wartenaufantwort: "waitForResponse",
    closed: "closed",
    geschlossen: "closed",
};

/** Source values accepted in English and German, mapped to card key + canonical label. */
const SOURCE_MAP: Record<string, { key: string; label: string }> = {
    dispo: { key: "dispo", label: "Dispo" },
    shipment: { key: "shipment", label: "Shipment" },
    versand: { key: "shipment", label: "Shipment" },
    verladung: { key: "shipment", label: "Shipment" },
    garage: { key: "garage", label: "Garage" },
    werkstatt: { key: "garage", label: "Garage" },
    damagereport: { key: "damageReport", label: "Damage Report" },
    schadensbericht: { key: "damageReport", label: "Damage Report" },
    unfallmeldung: { key: "damageReport", label: "Damage Report" },
};

function resolveColumn(dataset: DataSet, aliases: readonly string[]): string | null {
    for (const alias of aliases) {
        const col = dataset.columns.find(
            (c) => normalize(c.name) === alias || normalize(c.displayName ?? "") === alias
        );
        if (col) return col.name;
    }
    return null;
}

/**
 * Reads a string cell value. Canvas apps sometimes return an empty
 * formatted value for plain text columns of collections, so fall back
 * to the raw value when needed.
 */
function readString(row: ComponentFramework.PropertyHelper.DataSetApi.EntityRecord, col: string): string {
    const formatted = row.getFormattedValue(col);
    if (formatted) return formatted;
    const raw = row.getValue(col);
    if (typeof raw === "string") return raw;
    if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
    return "";
}

/**
 * Reads the bound canvas collection into RecordItem[].
 * Returns null when the dataset is not usable yet (not bound, loading,
 * or missing the Source/Status columns) so the caller can fall back to mock data.
 */
export function readDatasetRecords(dataset: DataSet | undefined): RecordItem[] | null {
    if (!dataset || dataset.loading) return null;
    if (!dataset.columns || dataset.columns.length === 0) return null;

    const sourceCol = resolveColumn(dataset, COLUMN_ALIASES.source);
    const statusCol = resolveColumn(dataset, COLUMN_ALIASES.status);
    if (!sourceCol || !statusCol) return null;

    const idCol = resolveColumn(dataset, COLUMN_ALIASES.id);
    const sourceRecordIdCol = resolveColumn(dataset, ["id"]);
    const createdByCol = resolveColumn(dataset, COLUMN_ALIASES.createdBy);
    const createdOnCol = resolveColumn(dataset, COLUMN_ALIASES.createdOn);

    const items: RecordItem[] = [];
    for (const recordId of dataset.sortedRecordIds) {
        const row = dataset.records[recordId];
        const originalSource = readString(row, sourceCol);
        const source = SOURCE_MAP[normalize(originalSource)];
        const status = STATUS_MAP[normalize(readString(row, statusCol))];
        if (!source || !status) continue; // unknown source/status: skip the row

        let createdOn = new Date(0);
        if (createdOnCol) {
            const raw = row.getValue(createdOnCol);
            if (raw != null) {
                const parsed = new Date(raw as string | number | Date);
                if (!isNaN(parsed.getTime())) createdOn = parsed;
            }
        }

        const rawSourceRecordId = sourceRecordIdCol ? row.getValue(sourceRecordIdCol) : null;
        const sourceRecordId = typeof rawSourceRecordId === "number" && Number.isSafeInteger(rawSourceRecordId)
            ? String(rawSourceRecordId)
            : typeof rawSourceRecordId === "string" && /^\d+$/.test(rawSourceRecordId.trim())
                ? rawSourceRecordId.trim()
                : "";
        items.push({
            id: (idCol ? readString(row, idCol) : "") || recordId,
            sourceKey: source.key,
            sourceLabel: source.label,
            originalSource,
            sourceRecordId,
            status,
            createdBy: createdByCol ? readString(row, createdByCol) : "",
            createdOn,
        });
    }

    return items.sort((a, b) => b.createdOn.getTime() - a.createdOn.getTime());
}

const CARD_DEFS = [
    { key: "dispo", title: "Dispo" },
    { key: "shipment", title: "Shipment" },
    { key: "garage", title: "Garage" },
    { key: "damageReport", title: "Damage Report" },
];

/** Aggregates records into the four cards (the PCF equivalent of the old CountRows/Filter formulas). */
export function buildCardsFromRecords(records: RecordItem[]): CardData[] {
    return CARD_DEFS.map((def) => {
        const counts: StatusCounts = { newCount: 0, inProgress: 0, waitForResponse: 0, closed: 0 };
        for (const r of records) {
            if (r.sourceKey === def.key) counts[r.status]++;
        }
        return { key: def.key, title: def.title, counts };
    });
}
