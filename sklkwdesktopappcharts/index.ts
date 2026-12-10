import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { DashboardApp, DashboardAppProps } from "./DashboardApp";
import { readDatasetRecords } from "./datasetAdapter";
import { parseLanguage } from "./i18n";
import { DEFAULT_RANGE_KEY } from "./mockData";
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

    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary
    ): void {
        this.notifyOutputChanged = notifyOutputChanged;
        context.mode.trackContainerResize(true);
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
            onRangeChange: (rangeKey: string) => {
                this.selectedDateRange = rangeKey;
                this.notifyOutputChanged();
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
