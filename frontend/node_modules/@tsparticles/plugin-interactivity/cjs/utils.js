"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDivModeEnabled = isDivModeEnabled;
exports.divModeExecute = divModeExecute;
exports.singleDivModeExecute = singleDivModeExecute;
exports.divMode = divMode;
const engine_1 = require("@tsparticles/engine");
function findItemFromSingleOrMultiple(obj, callback) {
    if ((0, engine_1.isArray)(obj)) {
        return obj.find((t, index) => callback(t, index));
    }
    const defaultIndex = 0;
    return callback(obj, defaultIndex) ? obj : undefined;
}
function checkSelector(element, selectors) {
    const res = (0, engine_1.executeOnSingleOrMultiple)(selectors, selector => {
        return element.matches(selector);
    });
    return (0, engine_1.isArray)(res) ? res.some(t => t) : res;
}
function isDivModeEnabled(mode, divs) {
    return !!findItemFromSingleOrMultiple(divs, t => t.enable && (0, engine_1.isInArray)(mode, t.mode));
}
function divModeExecute(mode, divs, callback) {
    (0, engine_1.executeOnSingleOrMultiple)(divs, div => {
        const divMode = div.mode, divEnabled = div.enable;
        if (divEnabled && (0, engine_1.isInArray)(mode, divMode)) {
            singleDivModeExecute(div, callback);
        }
    });
}
function singleDivModeExecute(div, callback) {
    const selectors = div.selectors;
    (0, engine_1.executeOnSingleOrMultiple)(selectors, selector => {
        callback(selector, div);
    });
}
function divMode(divs, element) {
    if (!element || !divs) {
        return;
    }
    return findItemFromSingleOrMultiple(divs, div => {
        return checkSelector(element, div.selectors);
    });
}
