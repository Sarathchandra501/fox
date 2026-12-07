"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Effect = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const Utils_js_1 = require("../../../../Utils/Utils.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class Effect extends OptionLoader_js_1.OptionLoader {
    close = true;
    options = {};
    type = [];
    doLoad(data) {
        const options = data.options;
        if (options !== undefined) {
            for (const effect in options) {
                const item = options[effect];
                if (item) {
                    this.options[effect] = (0, Utils_js_1.deepExtend)(this.options[effect] ?? {}, item);
                }
            }
        }
        (0, OptionsUtils_js_1.loadProperty)(this, "close", data.close);
        (0, OptionsUtils_js_1.loadProperty)(this, "type", data.type);
    }
}
exports.Effect = Effect;
