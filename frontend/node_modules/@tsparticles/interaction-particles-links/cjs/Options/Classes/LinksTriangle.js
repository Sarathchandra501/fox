"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinksTriangle = void 0;
const engine_1 = require("@tsparticles/engine");
class LinksTriangle {
    color;
    enable = false;
    frequency = 1;
    opacity;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        if (data.color !== undefined) {
            this.color = engine_1.OptionsColor.create(this.color, data.color);
        }
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        (0, engine_1.loadProperty)(this, "frequency", data.frequency);
        (0, engine_1.loadProperty)(this, "opacity", data.opacity);
    }
}
exports.LinksTriangle = LinksTriangle;
