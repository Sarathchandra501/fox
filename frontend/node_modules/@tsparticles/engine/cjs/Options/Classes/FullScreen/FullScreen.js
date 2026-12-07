"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FullScreen = void 0;
const OptionLoader_js_1 = require("../../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../../Utils/OptionsUtils.js");
class FullScreen extends OptionLoader_js_1.OptionLoader {
    enable = true;
    zIndex = 0;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        (0, OptionsUtils_js_1.loadProperty)(this, "zIndex", data.zIndex);
    }
}
exports.FullScreen = FullScreen;
