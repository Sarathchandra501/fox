"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rotate = void 0;
const engine_1 = require("@tsparticles/engine");
const RotateAnimation_js_1 = require("./RotateAnimation.js");
class Rotate extends engine_1.ValueWithRandom {
    animation = new RotateAnimation_js_1.RotateAnimation();
    direction = engine_1.RotateDirection.clockwise;
    path = false;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        super.load(data);
        (0, engine_1.loadProperty)(this, "direction", data.direction);
        this.animation.load(data.animation);
        (0, engine_1.loadProperty)(this, "path", data.path);
    }
}
exports.Rotate = Rotate;
