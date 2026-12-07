"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParticlesNumberLimit = void 0;
const LimitMode_js_1 = require("../../../../Enums/Modes/LimitMode.js");
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class ParticlesNumberLimit extends OptionLoader_js_1.OptionLoader {
    mode = LimitMode_js_1.LimitMode.delete;
    value = 0;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "mode", data.mode);
        (0, OptionsUtils_js_1.loadProperty)(this, "value", data.value);
    }
}
exports.ParticlesNumberLimit = ParticlesNumberLimit;
