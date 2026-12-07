"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DivEvent = void 0;
const engine_1 = require("@tsparticles/engine");
const DivType_js_1 = require("../../../Enums/DivType.js");
class DivEvent {
    enable = false;
    mode = [];
    selectors = [];
    type = DivType_js_1.DivType.circle;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "selectors", data.selectors);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        (0, engine_1.loadProperty)(this, "mode", data.mode);
        (0, engine_1.loadProperty)(this, "type", data.type);
    }
}
exports.DivEvent = DivEvent;
