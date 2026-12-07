"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Slow = void 0;
const engine_1 = require("@tsparticles/engine");
class Slow {
    factor = 3;
    radius = 200;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "factor", data.factor);
        (0, engine_1.loadProperty)(this, "radius", data.radius);
    }
}
exports.Slow = Slow;
