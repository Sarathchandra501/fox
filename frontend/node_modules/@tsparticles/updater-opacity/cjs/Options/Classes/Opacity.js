"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Opacity = void 0;
const engine_1 = require("@tsparticles/engine");
const OpacityAnimation_js_1 = require("./OpacityAnimation.js");
class Opacity extends engine_1.RangedAnimationValueWithRandom {
    animation = new OpacityAnimation_js_1.OpacityAnimation();
    value = 1;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        super.load(data);
        const animation = data.animation;
        if (animation !== undefined) {
            this.animation.load(animation);
        }
    }
}
exports.Opacity = Opacity;
