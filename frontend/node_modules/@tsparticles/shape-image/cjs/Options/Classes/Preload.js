"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Preload = void 0;
const engine_1 = require("@tsparticles/engine");
class Preload {
    height;
    name;
    replaceColor;
    src = "";
    width;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "height", data.height);
        (0, engine_1.loadProperty)(this, "name", data.name);
        (0, engine_1.loadProperty)(this, "replaceColor", data.replaceColor);
        (0, engine_1.loadProperty)(this, "src", data.src);
        (0, engine_1.loadProperty)(this, "width", data.width);
    }
}
exports.Preload = Preload;
