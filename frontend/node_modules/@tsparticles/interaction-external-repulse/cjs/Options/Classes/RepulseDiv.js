"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RepulseDiv = void 0;
const engine_1 = require("@tsparticles/engine");
const RepulseBase_js_1 = require("./RepulseBase.js");
class RepulseDiv extends RepulseBase_js_1.RepulseBase {
    selectors = [];
    load(data) {
        super.load(data);
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "selectors", data.selectors);
    }
}
exports.RepulseDiv = RepulseDiv;
