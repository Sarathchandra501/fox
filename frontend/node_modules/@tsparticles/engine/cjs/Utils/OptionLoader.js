"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OptionLoader = void 0;
exports.loadOptions = loadOptions;
const TypeUtils_js_1 = require("./TypeUtils.js");
class OptionLoader {
    load(data) {
        if ((0, TypeUtils_js_1.isNull)(data)) {
            return;
        }
        this.doLoad(data);
    }
}
exports.OptionLoader = OptionLoader;
function loadOptions(options, ...sourceOptionsArr) {
    for (const sourceOptions of sourceOptionsArr) {
        options.load(sourceOptions);
    }
}
