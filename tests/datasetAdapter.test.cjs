const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "..", "sklkwdesktopappcharts", "datasetAdapter.ts"), "utf8");
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const exportsObject = {};
vm.runInNewContext(output, { exports: exportsObject });
const { readDatasetRecords, buildCardsFromRecords } = exportsObject;

function datasetFor(groups) {
    const records = {};
    for (const [source, status, count] of groups) {
        for (let i = 0; i < count; i++) {
            const id = String(Object.keys(records).length);
            const values = { Source: source, StatusValue: status };
            records[id] = {
                getFormattedValue: (column) => values[column] || "",
                getValue: (column) => values[column],
            };
        }
    }
    return {
        loading: false,
        columns: [{ name: "Source" }, { name: "StatusValue" }],
        sortedRecordIds: Object.keys(records),
        records,
    };
}

test("maps German collection sources and includes all 70 records in the cards", () => {
    const dataset = datasetFor([
        ["Dispo", "In Progress", 4], ["Dispo", "Closed", 2], ["Dispo", "New", 25],
        ["Dispo", "Wait for response", 1], ["Unfallmeldung", "New", 8],
        ["Unfallmeldung", "Closed", 11], ["Unfallmeldung", "Wait for response", 1],
        ["Unfallmeldung", "In Progress", 1], ["Verladung", "New", 9],
        ["Verladung", "Closed", 1], ["Verladung", "Wait for response", 1],
        ["Verladung", "In Progress", 1], ["Werkstatt", "New", 5],
    ]);
    const records = readDatasetRecords(dataset);
    const cards = buildCardsFromRecords(records);
    assert.equal(records.length, 70);
    for (const [key, count] of [["dispo", 32], ["shipment", 12], ["garage", 5], ["damageReport", 21]]) {
        const card = cards.find((item) => item.key === key);
        assert.equal(Object.values(card.counts).reduce((sum, value) => sum + value, 0), count);
    }
});

test("preserves existing English and German source aliases", () => {
    const records = readDatasetRecords(datasetFor([
        ["Shipment", "New", 1], ["Versand", "New", 1],
        ["Damage Report", "Closed", 1], ["Schadensbericht", "Closed", 1],
    ]));
    assert.equal(records.filter((item) => item.sourceKey === "shipment").length, 2);
    assert.equal(records.filter((item) => item.sourceKey === "damageReport").length, 2);
});

test("keeps the original source and SharePoint ID separate from CustomID", () => {
    const values = { CustomID: "GCI-2026-00063", ID: 63, Source: "Werkstatt", StatusValue: "New" };
    const row = {
        getFormattedValue: (column) => column === "ID" ? "63" : String(values[column] ?? ""),
        getValue: (column) => values[column],
    };
    const records = readDatasetRecords({
        loading: false,
        columns: Object.keys(values).map((name) => ({ name })),
        sortedRecordIds: ["dataset-key"],
        records: { "dataset-key": row },
    });
    assert.equal(records[0].id, "GCI-2026-00063");
    assert.equal(records[0].originalSource, "Werkstatt");
    assert.equal(records[0].sourceRecordId, "63");
});

test("does not substitute CustomID when the source ID is missing", () => {
    const records = readDatasetRecords(datasetFor([["Dispo", "New", 1]]));
    assert.equal(records[0].sourceRecordId, "");
    assert.equal(records[0].originalSource, "Dispo");
});

test("notifies each row click without treating other actions as record selections", () => {
    const indexSource = fs.readFileSync(path.join(__dirname, "..", "sklkwdesktopappcharts", "index.ts"), "utf8");
    const indexOutput = ts.transpileModule(indexSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    const controlExports = {};
    const dependencies = {
        "./DashboardApp": { DashboardApp: () => null },
        "./datasetAdapter": { readDatasetRecords: () => [] },
        "./i18n": { parseLanguage: () => "en" },
        "./mockData": { DEFAULT_RANGE_KEY: "last30" },
        react: { createElement: (_component, props) => props },
    };
    vm.runInNewContext(indexOutput, {
        exports: controlExports,
        require: (name) => {
            if (!dependencies[name]) throw new Error(`Unexpected dependency: ${name}`);
            return dependencies[name];
        },
    });
    const control = new controlExports.sklkwdesktopappcharts();
    let notifications = 0;
    const context = {
        mode: { trackContainerResize: () => {} },
        parameters: {
            records: { loading: false, paging: { hasNextPage: false, setPageSize: () => {} } },
            userName: { raw: "User" },
            language: { raw: "en" },
        },
    };
    control.init(context, () => notifications++, {});
    const props = control.updateView(context);
    const record = { id: "GCI-63", originalSource: "Werkstatt", sourceRecordId: "63" };
    props.onRecordSelect(record);
    props.onRecordSelect(record);
    props.onRefresh();
    const outputs = control.getOutputs();
    assert.equal(outputs.selectedRecordId, "GCI-63");
    assert.equal(outputs.selectedRecordSource, "Werkstatt");
    assert.equal(outputs.selectedSourceRecordId, "63");
    assert.equal(outputs.recordSelectionCount, 2);
    assert.equal(notifications, 3);
});
