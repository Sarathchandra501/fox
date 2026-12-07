"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Attract = void 0;
const engine_1 = require("@tsparticles/engine");
class Attract {
    distance = 200;
    enable = false;
    rotate;
    constructor() {
        this.rotate = {
            x: 3000,
            y: 3000,
        };
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadRangeProperty)(this, "distance", data.distance);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        if (data.rotate) {
            const rotateX = data.rotate.x;
            if (rotateX !== undefined) {
                this.rotate.x = rotateX;
            }
            const rotateY = data.rotate.y;
            if (rotateY !== undefined) {
                this.rotate.y = rotateY;
            }
        }
    }
}
exports.Attract = Attract;
