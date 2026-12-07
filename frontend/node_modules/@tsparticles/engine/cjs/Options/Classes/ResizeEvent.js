"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResizeEvent = void 0;
const OptionLoader_js_1 = require("../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../Utils/OptionsUtils.js");
class ResizeEvent extends OptionLoader_js_1.OptionLoader {
    delay = 0.5;
    enable = true;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "delay", data.delay);
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
    }
}
exports.ResizeEvent = ResizeEvent;
