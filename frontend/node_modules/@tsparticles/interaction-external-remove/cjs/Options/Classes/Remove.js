"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Remove = void 0;
const engine_1 = require("@tsparticles/engine");
class Remove {
    quantity = 2;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadRangeProperty)(this, "quantity", data.quantity);
    }
}
exports.Remove = Remove;
