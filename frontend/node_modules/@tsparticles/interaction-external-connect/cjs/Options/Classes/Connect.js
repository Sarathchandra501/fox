"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Connect = void 0;
const engine_1 = require("@tsparticles/engine");
const ConnectLinks_js_1 = require("./ConnectLinks.js");
class Connect {
    distance = 80;
    links = new ConnectLinks_js_1.ConnectLinks();
    radius = 60;
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "distance", data.distance);
        this.links.load(data.links);
        (0, engine_1.loadProperty)(this, "radius", data.radius);
    }
}
exports.Connect = Connect;
