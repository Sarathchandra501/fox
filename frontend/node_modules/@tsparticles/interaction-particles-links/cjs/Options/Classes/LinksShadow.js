"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinksShadow = void 0;
const engine_1 = require("@tsparticles/engine");
class LinksShadow {
    blur = 5;
    color = new engine_1.OptionsColor();
    enable = false;
    constructor() {
        this.color.value = "#000";
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "blur", data.blur);
        this.color = engine_1.OptionsColor.create(this.color, data.color);
        (0, engine_1.loadProperty)(this, "enable", data.enable);
    }
}
exports.LinksShadow = LinksShadow;
