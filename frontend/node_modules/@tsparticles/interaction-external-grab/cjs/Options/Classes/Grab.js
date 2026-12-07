"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Grab = void 0;
const engine_1 = require("@tsparticles/engine");
const GrabLinks_js_1 = require("./GrabLinks.js");
class Grab {
    distance = 100;
    links = new GrabLinks_js_1.GrabLinks();
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "distance", data.distance);
        this.links.load(data.links);
    }
}
exports.Grab = Grab;
