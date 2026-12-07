"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GrabLinks = void 0;
const engine_1 = require("@tsparticles/engine");
class GrabLinks {
    blink = false;
    color;
    consent = false;
    opacity = 1;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "blink", data.blink);
        if (data.color !== undefined) {
            this.color = engine_1.OptionsColor.create(this.color, data.color);
        }
        (0, engine_1.loadProperty)(this, "consent", data.consent);
        (0, engine_1.loadRangeProperty)(this, "opacity", data.opacity);
    }
}
exports.GrabLinks = GrabLinks;
