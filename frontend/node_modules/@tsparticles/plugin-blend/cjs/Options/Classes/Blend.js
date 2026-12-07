"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Blend = void 0;
const engine_1 = require("@tsparticles/engine");
class Blend {
    enable = false;
    mode = "destination-out";
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "mode", data.mode);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
    }
}
exports.Blend = Blend;
