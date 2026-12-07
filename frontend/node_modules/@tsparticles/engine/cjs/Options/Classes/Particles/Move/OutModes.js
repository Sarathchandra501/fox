"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutModes = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const OutMode_js_1 = require("../../../../Enums/Modes/OutMode.js");
class OutModes extends OptionLoader_js_1.OptionLoader {
    bottom;
    default = OutMode_js_1.OutMode.out;
    left;
    right;
    top;
    doLoad(data) {
        if (data.default !== undefined) {
            this.default = data.default;
        }
        this.bottom = data.bottom ?? data.default;
        this.left = data.left ?? data.default;
        this.right = data.right ?? data.default;
        this.top = data.top ?? data.default;
    }
}
exports.OutModes = OutModes;
