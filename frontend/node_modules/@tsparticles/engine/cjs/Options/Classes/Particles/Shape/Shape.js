"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Shape = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const Utils_js_1 = require("../../../../Utils/Utils.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class Shape extends OptionLoader_js_1.OptionLoader {
    close = true;
    options = {};
    type = "circle";
    doLoad(data) {
        const options = data.options;
        if (options !== undefined) {
            for (const shape in options) {
                const item = options[shape];
                if (item) {
                    this.options[shape] = (0, Utils_js_1.deepExtend)(this.options[shape] ?? {}, item);
                }
            }
        }
        (0, OptionsUtils_js_1.loadProperty)(this, "close", data.close);
        (0, OptionsUtils_js_1.loadProperty)(this, "type", data.type);
    }
}
exports.Shape = Shape;
