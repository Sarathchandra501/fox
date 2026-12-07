"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClickEvent = void 0;
const engine_1 = require("@tsparticles/engine");
class ClickEvent {
    enable = false;
    mode = [];
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        (0, engine_1.loadProperty)(this, "mode", data.mode);
    }
}
exports.ClickEvent = ClickEvent;
