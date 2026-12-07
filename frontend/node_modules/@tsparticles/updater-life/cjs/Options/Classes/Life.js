"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Life = void 0;
const engine_1 = require("@tsparticles/engine");
const LifeDelay_js_1 = require("./LifeDelay.js");
const LifeDuration_js_1 = require("./LifeDuration.js");
class Life {
    count = 0;
    delay = new LifeDelay_js_1.LifeDelay();
    duration = new LifeDuration_js_1.LifeDuration();
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "count", data.count);
        this.delay.load(data.delay);
        this.duration.load(data.duration);
    }
}
exports.Life = Life;
