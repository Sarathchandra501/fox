"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Destroy = void 0;
const engine_1 = require("@tsparticles/engine");
class Destroy {
    distance = 200;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "distance", data.distance);
    }
}
exports.Destroy = Destroy;
