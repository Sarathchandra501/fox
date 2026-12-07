"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MoveAngle = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class MoveAngle extends OptionLoader_js_1.OptionLoader {
    offset = 0;
    value = 90;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "offset", data.offset);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "value", data.value);
    }
}
exports.MoveAngle = MoveAngle;
