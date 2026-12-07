"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Push = void 0;
const engine_1 = require("@tsparticles/engine");
class Push {
    default = true;
    groups = [];
    particles;
    quantity = 4;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "default", data.default);
        if (data.groups !== undefined) {
            this.groups = data.groups.map(t => t);
        }
        if (!this.groups.length) {
            this.default = true;
        }
        (0, engine_1.loadRangeProperty)(this, "quantity", data.quantity);
        this.particles = (0, engine_1.executeOnSingleOrMultiple)(data.particles, particles => {
            return (0, engine_1.deepExtend)({}, particles);
        });
    }
}
exports.Push = Push;
