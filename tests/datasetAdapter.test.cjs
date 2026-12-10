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
