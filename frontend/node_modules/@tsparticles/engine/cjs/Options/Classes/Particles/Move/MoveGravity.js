"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MoveGravity = void 0;
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
class MoveGravity extends OptionLoader_js_1.OptionLoader {
    acceleration = 9.81;
    enable = false;
    inverse = false;
    maxSpeed = 50;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "acceleration", data.acceleration);
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        (0, OptionsUtils_js_1.loadProperty)(this, "inverse", data.inverse);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "maxSpeed", data.maxSpeed);
    }
}
exports.MoveGravity = MoveGravity;
