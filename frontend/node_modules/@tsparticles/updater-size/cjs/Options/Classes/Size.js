"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Size = void 0;
const engine_1 = require("@tsparticles/engine");
const SizeAnimation_js_1 = require("./SizeAnimation.js");
class Size extends engine_1.RangedAnimationValueWithRandom {
    animation = new SizeAnimation_js_1.SizeAnimation();
    value = 3;
    load(data) {
        super.load(data);
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        const animation = data.animation;
        if (animation !== undefined) {
            this.animation.load(animation);
        }
    }
}
exports.Size = Size;
