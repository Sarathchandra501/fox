"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Fill = void 0;
const OptionsUtils_js_1 = require("../../../Utils/OptionsUtils.js");
const AnimatableColor_js_1 = require("../AnimatableColor.js");
const OptionLoader_js_1 = require("../../../Utils/OptionLoader.js");
class Fill extends OptionLoader_js_1.OptionLoader {
    color;
    enable = true;
    opacity = 1;
    doLoad(data) {
        if (data.color !== undefined) {
            this.color = AnimatableColor_js_1.AnimatableColor.create(this.color, data.color);
        }
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "opacity", data.opacity);
    }
}
exports.Fill = Fill;
