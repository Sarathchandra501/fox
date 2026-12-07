"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MovePath = void 0;
const OptionLoader_js_1 = require("../../../../../Utils/OptionLoader.js");
const ValueWithRandom_js_1 = require("../../../ValueWithRandom.js");
const Utils_js_1 = require("../../../../../Utils/Utils.js");
const OptionsUtils_js_1 = require("../../../../../Utils/OptionsUtils.js");
class MovePath extends OptionLoader_js_1.OptionLoader {
    clamp = true;
    delay = new ValueWithRandom_js_1.ValueWithRandom();
    enable = false;
    generator;
    options = {};
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "clamp", data.clamp);
        this.delay.load(data.delay);
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        this.generator = data.generator;
        if (data.options) {
            this.options = (0, Utils_js_1.deepExtend)(this.options, data.options);
        }
    }
}
exports.MovePath = MovePath;
