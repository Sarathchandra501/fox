"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnimatableColor = void 0;
const TypeUtils_js_1 = require("../../Utils/TypeUtils.js");
const HslAnimation_js_1 = require("./HslAnimation.js");
const OptionsColor_js_1 = require("./OptionsColor.js");
class AnimatableColor extends OptionsColor_js_1.OptionsColor {
    animation = new HslAnimation_js_1.HslAnimation();
    static create(source, data) {
        const color = new AnimatableColor();
        color.load(source);
        if (data !== undefined) {
            if ((0, TypeUtils_js_1.isString)(data) || (0, TypeUtils_js_1.isArray)(data)) {
                color.load({ value: data });
            }
            else {
                color.load(data);
            }
        }
        return color;
    }
    doLoad(data) {
        super.doLoad(data);
        const colorAnimation = data.animation;
        if (colorAnimation !== undefined) {
            if (colorAnimation.enable === undefined) {
                this.animation.load(data.animation);
            }
            else {
                this.animation.h.load(colorAnimation);
            }
        }
    }
}
exports.AnimatableColor = AnimatableColor;
