"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Parallax = void 0;
const engine_1 = require("@tsparticles/engine");
class Parallax {
    force = 2;
    smooth = 10;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "force", data.force);
        (0, engine_1.loadProperty)(this, "smooth", data.smooth);
    }
}
exports.Parallax = Parallax;
