"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HslAnimation = void 0;
const Constants_js_1 = require("../../Core/Utils/Constants.js");
const ColorAnimation_js_1 = require("./ColorAnimation.js");
const OptionLoader_js_1 = require("../../Utils/OptionLoader.js");
class HslAnimation extends OptionLoader_js_1.OptionLoader {
    h = new ColorAnimation_js_1.ColorAnimation(Constants_js_1.hMin, Constants_js_1.hMax);
    l = new ColorAnimation_js_1.ColorAnimation(Constants_js_1.lMin, Constants_js_1.lMax);
    s = new ColorAnimation_js_1.ColorAnimation(Constants_js_1.sMin, Constants_js_1.sMax);
    doLoad(data) {
        this.h.load(data.h);
        this.s.load(data.s);
        this.l.load(data.l);
    }
}
exports.HslAnimation = HslAnimation;
