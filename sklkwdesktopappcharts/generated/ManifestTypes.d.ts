/*
*This is auto generated from the ControlManifest.Input.xml file
*/

// Define IInputs and IOutputs Type. They should match with ControlManifest.
export interface IInputs {
    userName: ComponentFramework.PropertyTypes.StringProperty;
    language: ComponentFramework.PropertyTypes.StringProperty;
    isOpeningRecord: ComponentFramework.PropertyTypes.TwoOptionsProperty;
    records: ComponentFramework.PropertyTypes.DataSet;
}
export interface IOutputs {
    selectedDateRange?: string;
    refreshCount?: number;
    viewAllClicked?: string;
    selectedRecordId?: string;
    selectedRecordSource?: string;
    selectedSourceRecordId?: string;
    recordSelectionCount?: number;
}
