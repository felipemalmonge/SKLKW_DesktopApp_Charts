import { StatusKey } from "./mockData";

export type Language = "en" | "de";

export interface LocaleStrings {
    greeting: (name: string) => string;
    welcome: (total: number, open: number) => string;
    /** Labels for the date-range dropdown, keyed by range key. */
    dateRanges: Record<string, string>;
    /** Display names of the record sources, keyed by card key. */
    sources: Record<string, string>;
    statusLabels: Record<StatusKey, string>;
    viewAll: string;
    /** Word under the number in the donut center. */
    records: string;
    latestRecords: string;
    all: string;
    searchPlaceholder: string;
    statusChipPrefix: string;
    colId: string;
    colSource: string;
    colStatus: string;
    colCreatedBy: string;
    colCreated: string;
    noRecords: string;
    showing: (shown: number, total: number) => string;
    showMore: string;
    refresh: string;
    filterByStatus: (statusLabel: string) => string;
    clearStatusFilter: string;
    formatDate: (d: Date) => string;
}

const pad = (n: number) => String(n).padStart(2, "0");

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_DE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

const EN: LocaleStrings = {
    greeting: (name) => `Hello, ${name}`,
    welcome: (total, open) => `Welcome to SK-LKW Dashboard · ${total} records, ${open} open`,
    dateRanges: {
        last7: "Last 7 days",
        last30: "Last 30 days",
        last90: "Last 90 days",
        thisYear: "This year",
        allTime: "All time",
    },
    sources: {
        dispo: "Dispo",
        shipment: "Shipment",
        garage: "Garage",
        damageReport: "Damage Report",
    },
    statusLabels: {
        newCount: "New",
        inProgress: "In Progress",
        waitForResponse: "Wait for response",
        closed: "Closed",
    },
    viewAll: "View all",
    records: "records",
    latestRecords: "Latest records",
    all: "All",
    searchPlaceholder: "Search ID, user or status...",
    statusChipPrefix: "Status",
    colId: "ID",
    colSource: "Source",
    colStatus: "Status",
    colCreatedBy: "Created by",
    colCreated: "Created",
    noRecords: "No records found for the current filters.",
    showing: (shown, total) => `Showing ${shown} of ${total} records`,
    showMore: "Show more",
    refresh: "Refresh",
    filterByStatus: (label) => `Filter list by ${label}`,
    clearStatusFilter: "Clear status filter",
    formatDate: (d) =>
        `${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`,
};

const DE: LocaleStrings = {
    greeting: (name) => `Hallo, ${name}`,
    welcome: (total, open) => `Willkommen im SK-LKW Dashboard · ${total} Einträge, ${open} offen`,
    dateRanges: {
        last7: "Letzte 7 Tage",
        last30: "Letzte 30 Tage",
        last90: "Letzte 90 Tage",
        thisYear: "Dieses Jahr",
        allTime: "Gesamter Zeitraum",
    },
    sources: {
        dispo: "Dispo",
        shipment: "Versand",
        garage: "Werkstatt",
        damageReport: "Schadensbericht",
    },
    statusLabels: {
        newCount: "Neu",
        inProgress: "In Bearbeitung",
        waitForResponse: "Warten auf Antwort",
        closed: "Geschlossen",
    },
    viewAll: "Alle anzeigen",
    records: "Einträge",
    latestRecords: "Neueste Einträge",
    all: "Alle",
    searchPlaceholder: "Suche nach ID, Benutzer oder Status...",
    statusChipPrefix: "Status",
    colId: "ID",
    colSource: "Quelle",
    colStatus: "Status",
    colCreatedBy: "Erstellt von",
    colCreated: "Erstellt",
    noRecords: "Keine Einträge für die aktuellen Filter gefunden.",
    showing: (shown, total) => `${shown} von ${total} Einträgen angezeigt`,
    showMore: "Mehr anzeigen",
    refresh: "Aktualisieren",
    filterByStatus: (label) => `Liste nach ${label} filtern`,
    clearStatusFilter: "Statusfilter entfernen",
    formatDate: (d) =>
        `${d.getDate()}. ${MONTHS_DE[d.getMonth()]} ${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`,
};

/** Normalizes the raw manifest input ("EN", "de", "de-DE", ...) to a supported language. */
export function parseLanguage(raw: string | null | undefined): Language {
    return raw?.trim().toLowerCase().startsWith("de") ? "de" : "en";
}

export function getStrings(language: Language): LocaleStrings {
    return language === "de" ? DE : EN;
}
