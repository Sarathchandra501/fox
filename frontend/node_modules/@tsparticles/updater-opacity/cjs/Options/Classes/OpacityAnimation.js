"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpacityAnimation = void 0;
const engine_1 = require("@tsparticles/engine");
class OpacityAnimation extends engine_1.RangedAnimationOptions {
    destroy = engine_1.DestroyType.none;
    load(data) {
        super.load(data);
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "destroy", data.destroy);
    }
}
exports.OpacityAnimation = OpacityAnimation;
