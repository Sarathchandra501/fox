"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stroke = void 0;
const AnimatableColor_js_1 = require("../AnimatableColor.js");
const OptionLoader_js_1 = require("../../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../../Utils/OptionsUtils.js");
class Stroke extends OptionLoader_js_1.OptionLoader {
    color;
    opacity;
    width = 0;
    doLoad(data) {
        if (data.color !== undefined) {
            this.color = AnimatableColor_js_1.AnimatableColor.create(this.color, data.color);
        }
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "width", data.width);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "opacity", data.opacity);
    }
}
exports.Stroke = Stroke;
