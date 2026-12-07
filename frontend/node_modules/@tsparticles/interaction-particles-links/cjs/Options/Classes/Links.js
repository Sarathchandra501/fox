"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Links = void 0;
const engine_1 = require("@tsparticles/engine");
const LinksShadow_js_1 = require("./LinksShadow.js");
const LinksTriangle_js_1 = require("./LinksTriangle.js");
class Links {
    blink = false;
    color = new engine_1.OptionsColor();
    consent = false;
    distance = 100;
    enable = false;
    frequency = 1;
    id;
    opacity = 1;
    shadow = new LinksShadow_js_1.LinksShadow();
    triangles = new LinksTriangle_js_1.LinksTriangle();
    warp = false;
    width = 1;
    constructor() {
        this.color.value = "#fff";
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "id", data.id);
        (0, engine_1.loadProperty)(this, "blink", data.blink);
        this.color = engine_1.OptionsColor.create(this.color, data.color);
        (0, engine_1.loadProperty)(this, "consent", data.consent);
        (0, engine_1.loadProperty)(this, "distance", data.distance);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
        (0, engine_1.loadProperty)(this, "frequency", data.frequency);
        (0, engine_1.loadProperty)(this, "opacity", data.opacity);
        this.shadow.load(data.shadow);
        this.triangles.load(data.triangles);
        (0, engine_1.loadProperty)(this, "width", data.width);
        (0, engine_1.loadProperty)(this, "warp", data.warp);
    }
}
exports.Links = Links;
