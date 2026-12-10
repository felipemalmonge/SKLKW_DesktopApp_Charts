import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { DashboardApp, DashboardAppProps } from "./DashboardApp";
import { readDatasetRecords } from "./datasetAdapter";
import { parseLanguage } from "./i18n";
import { DATE_RANGES, DEFAULT_RANGE_KEY, STATUS_KEYS, StatusKey } from "./mockData";
import * as React from "react";

export class sklkwdesktopappcharts implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;

    private selectedDateRange: string = DEFAULT_RANGE_KEY;
    private refreshCount = 0;
    private viewAllClicked = "";
    private selectedRecordId = "";
    private selectedRecordSource = "";
    private selectedSourceRecordId = "";
    private recordSelectionCount = 0;
    private pageSizeSet = false;
    private selectedSource: string | null = null;
    private statusFilter: StatusKey | null = null;
    private search = "";

    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary
    ): void {
        this.notifyOutputChanged = notifyOutputChanged;
        if (typeof state?.rangeKey === "string" && DATE_RANGES.some((range) => range.key === state.rangeKey)) {
            this.selectedDateRange = state.rangeKey;
        }
        if (typeof state?.selectedSource === "string" &&
            ["dispo", "shipment", "garage", "damageReport"].includes(state.selectedSource)) {
            this.selectedSource = state.selectedSource;
        }
        const status = STATUS_KEYS.find((key) => key === state?.statusFilter);
        if (status) this.statusFilter = status;
        if (typeof state?.search === "string") this.search = state.search;
        context.mode.trackContainerResize(true);
    }

    private saveState(context: ComponentFramework.Context<IInputs>): void {
        const saved = context.mode.setControlState({
            rangeKey: this.selectedDateRange,
            selectedSource: this.selectedSource,
            statusFilter: this.statusFilter,
            search: this.search,
        });
        if (!saved) console.warn("Dashboard filters could not be saved for this session.");
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const dataset = context.parameters.records;
        if (dataset && !this.pageSizeSet) {
            dataset.paging.setPageSize(500);
            this.pageSizeSet = true;
        }
        if (dataset && !dataset.loading && dataset.paging.hasNextPage) {
            dataset.paging.loadNextPage(); // updateView fires again when the next page arrives
        }

        const rawName = context.parameters.userName.raw;
        const props: DashboardAppProps = {
            userName: rawName?.trim() ? rawName : "User",
            language: parseLanguage(context.parameters.language.raw),
            liveRecords: readDatasetRecords(dataset),
            defaultRangeKey: this.selectedDateRange,
            defaultSource: this.selectedSource,
            defaultStatusFilter: this.statusFilter,
            defaultSearch: this.search,
            isOpeningRecord: context.parameters.isOpeningRecord?.raw === true,
            onRangeChange: (rangeKey: string) => {
                this.selectedDateRange = rangeKey;
                this.saveState(context);
                this.notifyOutputChanged();
            },
            onFilterChange: (source: string | null, status: StatusKey | null) => {
                this.selectedSource = source;
                this.statusFilter = status;
                this.saveState(context);
            },
            onSearchChange: (search: string) => {
                this.search = search;
                this.saveState(context);
            },
            onRefresh: () => {
                this.refreshCount += 1;
                this.notifyOutputChanged();
            },
            onViewAll: (cardKey: string) => {
                this.viewAllClicked = cardKey;
                this.notifyOutputChanged();
            },
            onRecordSelect: (record) => {
                this.selectedRecordId = record.id;
                this.selectedRecordSource = record.originalSource;
                this.selectedSourceRecordId = record.sourceRecordId;
                this.recordSelectionCount += 1;
                this.notifyOutputChanged();
            },
        };
        return React.createElement(DashboardApp, props);
    }

    public getOutputs(): IOutputs {
        return {
            selectedDateRange: this.selectedDateRange,
            refreshCount: this.refreshCount,
            viewAllClicked: this.viewAllClicked,
            selectedRecordId: this.selectedRecordId,
            selectedRecordSource: this.selectedRecordSource,
            selectedSourceRecordId: this.selectedSourceRecordId,
            recordSelectionCount: this.recordSelectionCount,
        };
    }

    public destroy(): void {
        // Nothing to clean up
    }
}
