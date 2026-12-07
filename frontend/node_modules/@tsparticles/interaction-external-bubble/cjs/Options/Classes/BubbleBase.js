"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BubbleBase = void 0;
const engine_1 = require("@tsparticles/engine");
class BubbleBase {
    color;
    distance = 200;
    duration = 0.4;
    mix = false;
    opacity;
    size;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "distance", data.distance);
        (0, engine_1.loadProperty)(this, "duration", data.duration);
        (0, engine_1.loadProperty)(this, "mix", data.mix);
        (0, engine_1.loadRangeProperty)(this, "opacity", data.opacity);
        if (data.color !== undefined) {
            const sourceColor = (0, engine_1.isArray)(this.color) ? undefined : this.color;
            this.color = (0, engine_1.executeOnSingleOrMultiple)(data.color, color => {
                return engine_1.OptionsColor.create(sourceColor, color);
            });
        }
        (0, engine_1.loadProperty)(this, "size", data.size);
    }
}
exports.BubbleBase = BubbleBase;
