"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Spin = void 0;
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const Utils_js_1 = require("../../../../Utils/Utils.js");
class Spin extends OptionLoader_js_1.OptionLoader {
    acceleration = 0;
    enable = false;
    position;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "acceleration", data.acceleration);
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        if (data.position) {
            this.position = (0, Utils_js_1.deepExtend)({}, data.position);
        }
    }
}
exports.Spin = Spin;
