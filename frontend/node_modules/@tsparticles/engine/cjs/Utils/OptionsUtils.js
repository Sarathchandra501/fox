"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadProperty = loadProperty;
exports.loadRangeProperty = loadRangeProperty;
exports.loadNestedProperty = loadNestedProperty;
exports.loadLazyProperty = loadLazyProperty;
exports.loadExtendProperty = loadExtendProperty;
exports.loadOptionProperty = loadOptionProperty;
const Utils_js_1 = require("./Utils.js");
const MathUtils_js_1 = require("./MathUtils.js");
function loadProperty(obj, key, value) {
    if (value !== undefined) {
        obj[key] = value;
    }
}
function loadRangeProperty(obj, key, value) {
    if (value !== undefined) {
        obj[key] = (0, MathUtils_js_1.setRangeValue)(value);
    }
}
function loadNestedProperty(obj, key, value) {
    if (value !== undefined) {
        obj[key].load(value);
    }
}
function loadLazyProperty(obj, key, value, factory) {
    if (value !== undefined) {
        const objRecord = obj;
        objRecord[key] ??= factory();
        objRecord[key].load(value);
    }
}
function loadExtendProperty(obj, key, value) {
    if (value !== undefined) {
        const keyStr = key;
        if (keyStr === "__proto__" || keyStr === "constructor" || keyStr === "prototype") {
            return;
        }
        const objRecord = obj, currentValue = Object.hasOwn(objRecord, keyStr) ? objRecord[keyStr] : {};
        objRecord[keyStr] = (0, Utils_js_1.deepExtend)(currentValue, value);
    }
}
function loadOptionProperty(obj, key, optionClass, ...sources) {
    const objRecord = obj;
    objRecord[key] ??= new optionClass();
    const target = objRecord[key];
    for (const source of sources) {
        target.load(source?.[key]);
    }
}
