"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Collisions = void 0;
const engine_1 = require("@tsparticles/engine");
const CollisionMode_js_1 = require("../../CollisionMode.js");
const CollisionsAbsorb_js_1 = require("./CollisionsAbsorb.js");
const CollisionsFluid_js_1 = require("./CollisionsFluid.js");
const CollisionsOverlap_js_1 = require("./CollisionsOverlap.js");
class Collisions {
    absorb = new CollisionsAbsorb_js_1.CollisionsAbsorb();
    bounce = new engine_1.ParticlesBounce();
    enable = false;
    fluid = new CollisionsFluid_js_1.CollisionsFluid();
    maxSpeed = 50;
    mode = CollisionMode_js_1.CollisionMode.bounce;
    overlap = new CollisionsOverlap_js_1.CollisionsOverlap();
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        this.absorb.load(data.absorb);
        this.bounce.load(data.bounce);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        this.fluid.load(data.fluid);
        (0, engine_1.loadRangeProperty)(this, "maxSpeed", data.maxSpeed);
        (0, engine_1.loadProperty)(this, "mode", data.mode);
        this.overlap.load(data.overlap);
    }
}
exports.Collisions = Collisions;
