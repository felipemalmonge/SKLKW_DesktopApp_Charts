import * as React from "react";
import {
    FluentProvider,
    webLightTheme,
    makeStyles,
    mergeClasses,
    Button,
    Menu,
    MenuTrigger,
    MenuPopover,
    MenuList,
    MenuItemRadio,
    MenuProps,
    Spinner,
} from "@fluentui/react-components";
import { DonutChart, DonutSegment } from "./DonutChart";
import { RecordsTable } from "./RecordsTable";
import { buildCardsFromRecords } from "./datasetAdapter";
import { getStrings, Language, LocaleStrings } from "./i18n";
import {
    CardData,
    DATE_RANGES,
    getMockData,
    getMockRecords,
    openOf,
    totalOf,
    RecordItem,
    RANGE_DAYS,
    StatusCounts,
    StatusKey,
} from "./mockData";

export interface DashboardAppProps {
    userName: string;
    language: Language;
    /** Records coming from the canvas collection; null = not bound, use mock data. */
    liveRecords: RecordItem[] | null;
    defaultRangeKey: string;
    defaultSource: string | null;
    defaultStatusFilter: StatusKey | null;
    defaultSearch: string;
    isOpeningRecord: boolean;
    onRangeChange: (rangeKey: string) => void;
    onFilterChange: (source: string | null, status: StatusKey | null) => void;
    onSearchChange: (search: string) => void;
    onRefresh: () => void;
    onViewAll: (cardKey: string) => void;
    onRecordSelect: (record: RecordItem) => void;
    width?: number;
}

// Official canvas app palette (ItemColorSet of the native pie charts)
const COLORS = {
    new: "#134611", //            RGBA(19, 70, 17, 1)
    inProgress: "#89B4E0", //     RGBA(137, 180, 224, 1)
    waitForResponse: "#F0AD66", // RGBA(240, 173, 102, 1)
    closed: "#800000", //         RGBA(128, 0, 0, 1)
    accentRed: "#C8102E",
    text: "#1a1a1a",
    textSubtle: "#767676",
};

const STATUS_META: { key: keyof StatusCounts; color: string }[] = [
    { key: "newCount", color: COLORS.new },
    { key: "inProgress", color: COLORS.inProgress },
    { key: "waitForResponse", color: COLORS.waitForResponse },
    { key: "closed", color: COLORS.closed },
];

const useStyles = makeStyles({
    root: {
        position: "relative",
        fontFamily: "'Open Sans', 'Segoe UI', sans-serif",
        backgroundColor: "#F5F4F2",
        padding: "20px 24px",
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        overflow: "auto",
    },
    loadingOverlay: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255, 255, 255, 0.75)",
        zIndex: 1,
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        flexWrap: "wrap",
        rowGap: "12px",
        marginBottom: "20px",
    },
    greeting: {
        fontSize: "24px",
        fontWeight: 700,
        color: COLORS.text,
        margin: 0,
        lineHeight: 1.2,
    },
    subtitle: {
        fontSize: "13px",
        color: COLORS.textSubtle,
        marginTop: "4px",
    },
    headerActions: {
        display: "flex",
        alignItems: "center",
        columnGap: "8px",
    },
    pillButton: {
        backgroundColor: "#FFFFFF",
        borderRadius: "10px",
        border: "1px solid #E3E1DE",
        fontWeight: 400,
    },
    cardsGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "16px",
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        border: "1px solid #ECEAE7",
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        padding: "15px",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        cursor: "pointer",
        transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        ":hover": { border: "1px solid #D6D4D1" },
    },
    cardSelected: {
        border: `2px solid ${COLORS.accentRed}`,
        padding: "14px",
        boxShadow: "0 2px 6px rgba(200,16,46,0.12)",
    },
    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "8px",
    },
    cardTitle: {
        fontSize: "14px",
        fontWeight: 600,
        color: COLORS.text,
    },
    viewAll: {
        fontSize: "12px",
        fontWeight: 600,
        color: COLORS.accentRed,
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 0,
        ":hover": { textDecoration: "underline" },
    },
    donutWrap: {
        display: "flex",
        justifyContent: "center",
        padding: "8px 0 12px 0",
    },
    legend: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        rowGap: "8px",
        columnGap: "12px",
    },
    legendItem: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: "6px",
        fontSize: "11.5px",
        color: COLORS.textSubtle,
        border: "none",
        background: "transparent",
        fontFamily: "inherit",
        padding: "2px 4px",
        margin: "-2px -4px",
        borderRadius: "4px",
        cursor: "pointer",
        textAlign: "left",
        width: "100%",
        boxSizing: "content-box",
        ":hover": { backgroundColor: "#F3F2F0" },
    },
    legendItemActive: {
        backgroundColor: "#FBEBEE",
        color: COLORS.accentRed,
        fontWeight: 600,
    },
    legendLabel: {
        display: "flex",
        alignItems: "center",
        columnGap: "6px",
        minWidth: 0,
    },
    legendDot: {
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        flexShrink: 0,
    },
    legendValue: {
        fontWeight: 600,
        color: COLORS.text,
    },
});

const CalendarIcon: React.FC = () => (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="3" y="4.5" width="14" height="12" rx="2" stroke="#424242" strokeWidth="1.4" />
        <path d="M3 8h14" stroke="#424242" strokeWidth="1.4" />
        <path d="M7 2.5v3M13 2.5v3" stroke="#424242" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
);

const ChevronDownIcon: React.FC = () => (
    <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M5 8l5 5 5-5" stroke="#424242" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const RefreshIcon: React.FC<{ spinning: boolean }> = ({ spinning }) => (
    <svg
        width="16"
        height="16"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        style={spinning ? { animation: "sklkw-spin 0.8s linear infinite" } : undefined}
    >
        <path
            d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6M16.5 2.5v3.5H13"
            stroke="#424242"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const StatCard: React.FC<{
    data: CardData;
    strings: LocaleStrings;
    selected: boolean;
    statusFilter: StatusKey | null;
    onSelect: (key: string) => void;
    onStatusClick: (cardKey: string, status: StatusKey) => void;
    onViewAll: (key: string) => void;
}> = ({ data, strings, selected, statusFilter, onSelect, onStatusClick, onViewAll }) => {
    const styles = useStyles();
    const total = totalOf(data.counts);
    const segments: DonutSegment[] = STATUS_META.map((s) => ({
        value: data.counts[s.key],
        color: s.color,
    }));

    return (
        <div
            className={mergeClasses(styles.card, selected && styles.cardSelected)}
            onClick={() => onSelect(data.key)}
            role="button"
            aria-pressed={selected}
        >
            <div className={styles.cardHeader}>
                <span className={styles.cardTitle}>{strings.sources[data.key] ?? data.title}</span>
                <button
                    className={styles.viewAll}
                    onClick={(e) => {
                        e.stopPropagation();
                        onViewAll(data.key);
                    }}
                >
                    {strings.viewAll}
                </button>
            </div>
            <div className={styles.donutWrap}>
                <DonutChart segments={segments} total={total} centerLabel={strings.records} />
            </div>
            <div className={styles.legend}>
                {STATUS_META.map((s) => {
                    const isActive = selected && statusFilter === s.key;
                    const label = strings.statusLabels[s.key];
                    return (
                        <button
                            key={s.key}
                            className={mergeClasses(styles.legendItem, isActive && styles.legendItemActive)}
                            onClick={(e) => {
                                e.stopPropagation();
                                onStatusClick(data.key, s.key);
                            }}
                            title={strings.filterByStatus(label)}
                        >
                            <span className={styles.legendLabel}>
                                <span className={styles.legendDot} style={{ backgroundColor: s.color }} />
                                {label}
                            </span>
                            <span className={styles.legendValue}>{data.counts[s.key]}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

/** Applies the date-range dropdown to real records ("allTime" = no filter). */
function filterByRange(records: RecordItem[], rangeKey: string): RecordItem[] {
    if (rangeKey === "allTime") return records;
    const days = RANGE_DAYS[rangeKey];
    if (!days) return records;
    const cutoff = Date.now() - days * 86400000;
    return records.filter((r) => r.createdOn.getTime() >= cutoff);
}

export const DashboardApp: React.FC<DashboardAppProps> = ({
    userName,
    language,
    liveRecords,
    defaultRangeKey,
    defaultSource,
    defaultStatusFilter,
    defaultSearch,
    isOpeningRecord,
    onRangeChange,
    onFilterChange,
    onSearchChange,
    onRefresh,
    onViewAll,
    onRecordSelect,
}) => {
    const styles = useStyles();
    const strings = getStrings(language);
    const [rangeKey, setRangeKey] = React.useState(defaultRangeKey);
    const [spinning, setSpinning] = React.useState(false);

    // Shared chart <-> list state
    const [selectedSource, setSelectedSource] = React.useState<string | null>(defaultSource);
    const [statusFilter, setStatusFilter] = React.useState<StatusKey | null>(defaultStatusFilter);

    const updateFilter = (source: string | null, status: StatusKey | null) => {
        setSelectedSource(source);
        setStatusFilter(status);
        onFilterChange(source, status);
    };

    const records = React.useMemo(
        () => (liveRecords ? filterByRange(liveRecords, rangeKey) : getMockRecords(rangeKey)),
        [liveRecords, rangeKey]
    );
    const data = React.useMemo(
        () => (liveRecords ? buildCardsFromRecords(records) : getMockData(rangeKey)),
        [liveRecords, records, rangeKey]
    );
    const totalRecords = data.reduce((sum, c) => sum + totalOf(c.counts), 0);
    const openRecords = data.reduce((sum, c) => sum + openOf(c.counts), 0);

    const rangeLabel = strings.dateRanges[rangeKey] ?? rangeKey;

    const handleRangeSelect: MenuProps["onCheckedValueChange"] = (_e, { checkedItems }) => {
        const key = checkedItems[0];
        if (key) {
            setRangeKey(key);
            onRangeChange(key);
        }
    };

    const handleRefresh = () => {
        setSpinning(true);
        window.setTimeout(() => setSpinning(false), 800);
        onRefresh();
    };

    /** Card click: toggle source filter (clicking the selected card again shows All). */
    const handleCardSelect = (cardKey: string) => {
        updateFilter(selectedSource === cardKey ? null : cardKey, null);
    };

    /** Legend click: filter by that card's source AND status (toggle). */
    const handleStatusClick = (cardKey: string, status: StatusKey) => {
        if (selectedSource === cardKey && statusFilter === status) {
            updateFilter(cardKey, null);
        } else {
            updateFilter(cardKey, status);
        }
    };

    /** Tab click in the table: sync back to the cards. */
    const handleSourceChange = (sourceKey: string | null) => {
        updateFilter(sourceKey, null);
    };

    /** "View all": select that source and clear status, plus notify the host app. */
    const handleViewAll = (cardKey: string) => {
        updateFilter(cardKey, null);
        onViewAll(cardKey);
    };

    return (
        <FluentProvider theme={webLightTheme} style={{ width: "100%", height: "100%", background: "transparent" }}>
            <style>{"@keyframes sklkw-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }"}</style>
            <div className={styles.root} aria-busy={isOpeningRecord}>
                {isOpeningRecord && (
                    <div className={styles.loadingOverlay} role="status" aria-live="polite">
                        <Spinner label={strings.openingRecord} />
                    </div>
                )}
                <div className={styles.header}>
                    <div>
                        <h1 className={styles.greeting}>{strings.greeting(userName)}</h1>
                        <div className={styles.subtitle}>{strings.welcome(totalRecords, openRecords)}</div>
                    </div>
                    <div className={styles.headerActions}>
                        <Menu
                            checkedValues={{ range: [rangeKey] }}
                            onCheckedValueChange={handleRangeSelect}
                        >
                            <MenuTrigger disableButtonEnhancement>
                                <Button
                                    className={styles.pillButton}
                                    icon={<CalendarIcon />}
                                    iconPosition="before"
                                >
                                    {rangeLabel}
                                    <span style={{ marginLeft: 8, display: "inline-flex" }}>
                                        <ChevronDownIcon />
                                    </span>
                                </Button>
                            </MenuTrigger>
                            <MenuPopover>
                                <MenuList>
                                    {DATE_RANGES.map((r) => (
                                        <MenuItemRadio key={r.key} name="range" value={r.key}>
                                            {strings.dateRanges[r.key] ?? r.label}
                                        </MenuItemRadio>
                                    ))}
                                </MenuList>
                            </MenuPopover>
                        </Menu>
                        <Button
                            className={styles.pillButton}
                            icon={<RefreshIcon spinning={spinning} />}
                            onClick={handleRefresh}
                            aria-label={strings.refresh}
                        />
                    </div>
                </div>
                <div className={styles.cardsGrid}>
                    {data.map((card) => (
                        <StatCard
                            key={card.key}
                            data={card}
                            strings={strings}
                            selected={selectedSource === card.key}
                            statusFilter={statusFilter}
                            onSelect={handleCardSelect}
                            onStatusClick={handleStatusClick}
                            onViewAll={handleViewAll}
                        />
                    ))}
                </div>
                <RecordsTable
                    records={records}
                    cards={data}
                    strings={strings}
                    activeSource={selectedSource}
                    onSourceChange={handleSourceChange}
                    statusFilter={statusFilter}
                    onClearStatusFilter={() => updateFilter(selectedSource, null)}
                    defaultSearch={defaultSearch}
                    onSearchChange={onSearchChange}
                    onRecordClick={onRecordSelect}
                />
            </div>
        </FluentProvider>
    );
};
