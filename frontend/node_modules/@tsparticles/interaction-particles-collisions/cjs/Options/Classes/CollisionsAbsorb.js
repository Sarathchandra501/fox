"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollisionsAbsorb = void 0;
const engine_1 = require("@tsparticles/engine");
class CollisionsAbsorb {
    speed = 2;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "speed", data.speed);
    }
}
exports.CollisionsAbsorb = CollisionsAbsorb;
