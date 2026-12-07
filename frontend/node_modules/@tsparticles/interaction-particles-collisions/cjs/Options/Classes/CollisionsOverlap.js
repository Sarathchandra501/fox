"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollisionsOverlap = void 0;
const engine_1 = require("@tsparticles/engine");
class CollisionsOverlap {
    enable = true;
    retries = 0;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        (0, engine_1.loadProperty)(this, "retries", data.retries);
    }
}
exports.CollisionsOverlap = CollisionsOverlap;
