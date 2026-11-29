import * as React from "react";
import { makeStyles, mergeClasses } from "@fluentui/react-components";
import { LocaleStrings } from "./i18n";
import { CardData, RecordItem, StatusKey } from "./mockData";

export interface RecordsTableProps {
    records: RecordItem[];
    cards: CardData[];
    strings: LocaleStrings;
    /** null = "All" */
    activeSource: string | null;
    onSourceChange: (sourceKey: string | null) => void;
    /** null = no status filter */
    statusFilter: StatusKey | null;
    onClearStatusFilter: () => void;
    onRecordClick: (recordId: string) => void;
}

const PAGE_SIZE = 10;

// Derived from the official canvas palette: #134611 / #89B4E0 / #F0AD66 / #800000
const STATUS_PILL: Record<StatusKey, { bg: string; fg: string; dot: string }> = {
    newCount: { bg: "#E7F0E6", fg: "#134611", dot: "#134611" },
    inProgress: { bg: "#EAF2FA", fg: "#3A6EA8", dot: "#89B4E0" },
    waitForResponse: { bg: "#FDF1E3", fg: "#A2651C", dot: "#F0AD66" },
    closed: { bg: "#F7E6E6", fg: "#800000", dot: "#800000" },
};

const useStyles = makeStyles({
    section: {
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        border: "1px solid #ECEAE7",
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        padding: "16px",
        marginTop: "16px",
    },
    toolbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        rowGap: "10px",
        columnGap: "12px",
        marginBottom: "12px",
    },
    title: {
        fontSize: "15px",
        fontWeight: 700,
        color: "#1a1a1a",
        marginRight: "8px",
    },
    tabs: {
        display: "inline-flex",
        backgroundColor: "#F3F2F0",
        borderRadius: "8px",
        padding: "3px",
        columnGap: "2px",
    },
    tab: {
        border: "none",
        background: "transparent",
        borderRadius: "6px",
        padding: "5px 12px",
        fontSize: "12.5px",
        fontFamily: "inherit",
        color: "#5F5E5C",
        cursor: "pointer",
        whiteSpace: "nowrap",
        ":hover": { color: "#1a1a1a" },
    },
    tabActive: {
        backgroundColor: "#FFFFFF",
        color: "#1a1a1a",
        fontWeight: 600,
        boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
    },
    searchBox: {
        display: "flex",
        alignItems: "center",
        columnGap: "6px",
        backgroundColor: "#F7F6F4",
        border: "1px solid #E3E1DE",
        borderRadius: "8px",
        padding: "6px 10px",
        minWidth: "220px",
    },
    searchInput: {
        border: "none",
        outline: "none",
        background: "transparent",
        fontSize: "12.5px",
        fontFamily: "inherit",
        width: "100%",
        color: "#1a1a1a",
    },
    filterChip: {
        display: "inline-flex",
        alignItems: "center",
        columnGap: "6px",
        backgroundColor: "#FBEBEE",
        color: "#C8102E",
        border: "1px solid #F2C6CE",
        borderRadius: "999px",
        padding: "3px 10px",
        fontSize: "12px",
        fontWeight: 600,
    },
    chipClear: {
        border: "none",
        background: "transparent",
        color: "#C8102E",
        cursor: "pointer",
        fontSize: "13px",
        lineHeight: 1,
        padding: "0 0 0 2px",
        fontWeight: 700,
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
    },
    th: {
        textAlign: "left",
        fontSize: "11.5px",
        fontWeight: 600,
        color: "#767676",
        backgroundColor: "#FAF9F8",
        padding: "8px 12px",
        borderBottom: "1px solid #ECEAE7",
    },
    row: {
        cursor: "pointer",
        ":hover": { backgroundColor: "#FAF9F8" },
    },
    td: {
        fontSize: "12.5px",
        color: "#424242",
        padding: "10px 12px",
        borderBottom: "1px solid #F3F2F0",
        whiteSpace: "nowrap",
    },
    tdId: {
        fontWeight: 700,
        color: "#1a1a1a",
        fontFamily: "'Consolas', 'Segoe UI', monospace",
    },
    statusPill: {
        display: "inline-flex",
        alignItems: "center",
        columnGap: "6px",
        borderRadius: "999px",
        padding: "3px 10px",
        fontSize: "11.5px",
        fontWeight: 600,
    },
    statusDot: {
        width: "6px",
        height: "6px",
        borderRadius: "50%",
    },
    footer: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: "10px",
        fontSize: "12px",
        color: "#767676",
    },
    showMore: {
        border: "1px solid #E3E1DE",
        backgroundColor: "#FFFFFF",
        borderRadius: "8px",
        padding: "5px 12px",
        fontSize: "12px",
        fontFamily: "inherit",
        cursor: "pointer",
        ":hover": { backgroundColor: "#F7F6F4" },
    },
    empty: {
        textAlign: "center",
        padding: "24px",
        fontSize: "13px",
        color: "#767676",
    },
});

const SearchIcon: React.FC = () => (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="5.5" stroke="#767676" strokeWidth="1.5" />
        <path d="M13.5 13.5L17 17" stroke="#767676" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);

export const RecordsTable: React.FC<RecordsTableProps> = ({
    records,
    cards,
    strings,
    activeSource,
    onSourceChange,
    statusFilter,
    onClearStatusFilter,
    onRecordClick,
}) => {
    const styles = useStyles();
    const [search, setSearch] = React.useState("");
    const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);

    // Reset paging whenever a filter changes.
    React.useEffect(() => {
        setVisibleCount(PAGE_SIZE);
    }, [activeSource, statusFilter, search, records]);

    const filtered = React.useMemo(() => {
        const term = search.trim().toLowerCase();
        return records.filter((r) => {
            if (activeSource && r.sourceKey !== activeSource) return false;
            if (statusFilter && r.status !== statusFilter) return false;
            if (term) {
                const sourceLabel = strings.sources[r.sourceKey] ?? r.sourceLabel;
                const haystack = `${r.id} ${r.createdBy} ${strings.statusLabels[r.status]} ${sourceLabel}`.toLowerCase();
                if (!haystack.includes(term)) return false;
            }
            return true;
        });
    }, [records, activeSource, statusFilter, search, strings]);

    const visible = filtered.slice(0, visibleCount);

    return (
        <div className={styles.section}>
            <div className={styles.toolbar}>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <span className={styles.title}>{strings.latestRecords}</span>
                    <div className={styles.tabs}>
                        <button
                            className={mergeClasses(styles.tab, activeSource === null && styles.tabActive)}
                            onClick={() => onSourceChange(null)}
                        >
                            {strings.all}
                        </button>
                        {cards.map((c) => (
                            <button
                                key={c.key}
                                className={mergeClasses(styles.tab, activeSource === c.key && styles.tabActive)}
                                onClick={() => onSourceChange(c.key)}
                            >
                                {strings.sources[c.key] ?? c.title}
                            </button>
                        ))}
                    </div>
                    {statusFilter && (
                        <span className={styles.filterChip}>
                            {strings.statusChipPrefix}: {strings.statusLabels[statusFilter]}
                            <button
                                className={styles.chipClear}
                                onClick={onClearStatusFilter}
                                aria-label={strings.clearStatusFilter}
                            >
                                ×
                            </button>
                        </span>
                    )}
                </div>
                <div className={styles.searchBox}>
                    <SearchIcon />
                    <input
                        className={styles.searchInput}
                        placeholder={strings.searchPlaceholder}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <table className={styles.table}>
                <thead>
                    <tr>
                        <th className={styles.th}>{strings.colId}</th>
                        <th className={styles.th}>{strings.colSource}</th>
                        <th className={styles.th}>{strings.colStatus}</th>
                        <th className={styles.th}>{strings.colCreatedBy}</th>
                        <th className={styles.th}>{strings.colCreated}</th>
                    </tr>
                </thead>
                <tbody>
                    {visible.length === 0 ? (
                        <tr>
                            <td className={styles.empty} colSpan={5}>
                                {strings.noRecords}
                            </td>
                        </tr>
                    ) : (
                        visible.map((r) => {
                            const pill = STATUS_PILL[r.status];
                            return (
                                <tr key={r.id} className={styles.row} onClick={() => onRecordClick(r.id)}>
                                    <td className={mergeClasses(styles.td, styles.tdId)}>{r.id}</td>
                                    <td className={styles.td}>{strings.sources[r.sourceKey] ?? r.sourceLabel}</td>
                                    <td className={styles.td}>
                                        <span
                                            className={styles.statusPill}
                                            style={{ backgroundColor: pill.bg, color: pill.fg }}
                                        >
                                            <span className={styles.statusDot} style={{ backgroundColor: pill.dot }} />
                                            {strings.statusLabels[r.status]}
                                        </span>
                                    </td>
                                    <td className={styles.td}>{r.createdBy}</td>
                                    <td className={styles.td}>{strings.formatDate(r.createdOn)}</td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>

            <div className={styles.footer}>
                <span>{strings.showing(visible.length, filtered.length)}</span>
                {filtered.length > visibleCount && (
                    <button className={styles.showMore} onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}>
                        {strings.showMore}
                    </button>
                )}
            </div>
        </div>
    );
};
