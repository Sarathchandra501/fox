"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZIndex = void 0;
const ValueWithRandom_js_1 = require("../../ValueWithRandom.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class ZIndex extends ValueWithRandom_js_1.ValueWithRandom {
    opacityRate = 1;
    sizeRate = 1;
    velocityRate = 1;
    doLoad(data) {
        super.doLoad(data);
        (0, OptionsUtils_js_1.loadProperty)(this, "opacityRate", data.opacityRate);
        (0, OptionsUtils_js_1.loadProperty)(this, "sizeRate", data.sizeRate);
        (0, OptionsUtils_js_1.loadProperty)(this, "velocityRate", data.velocityRate);
    }
}
exports.ZIndex = ZIndex;
