"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollisionsFluid = void 0;
const engine_1 = require("@tsparticles/engine");
class CollisionsFluid {
    maxForce = 2.5;
    maxNeighbors = 64;
    nearStiffness = 0.5;
    radius = 30;
    restDensity = 3;
    stiffness = 0.5;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadRangeProperty)(this, "maxForce", data.maxForce);
        (0, engine_1.loadProperty)(this, "maxNeighbors", data.maxNeighbors);
        (0, engine_1.loadRangeProperty)(this, "nearStiffness", data.nearStiffness);
        (0, engine_1.loadRangeProperty)(this, "radius", data.radius);
        (0, engine_1.loadRangeProperty)(this, "restDensity", data.restDensity);
        (0, engine_1.loadRangeProperty)(this, "stiffness", data.stiffness);
    }
}
exports.CollisionsFluid = CollisionsFluid;
