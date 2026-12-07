"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HDROptions = void 0;
const ErrorUtils_js_1 = require("../../Utils/ErrorUtils.js");
const TypeUtils_js_1 = require("../../Utils/TypeUtils.js");
const HdrMode_js_1 = require("../../Enums/Modes/HdrMode.js");
const OptionLoader_js_1 = require("../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../Utils/OptionsUtils.js");
const defaultPeakNits = 400, minPeakNits = 0, toStringValue = (value) => String(value);
class HDROptions extends OptionLoader_js_1.OptionLoader {
    enable = true;
    mode = HdrMode_js_1.HdrMode.standard;
    peakNits = defaultPeakNits;
    doLoad(data) {
        if (data.enable !== undefined && !(0, TypeUtils_js_1.isBoolean)(data.enable)) {
            throw new Error((0, ErrorUtils_js_1.getErrorMessage)(ErrorUtils_js_1.ErrorCodes.hdrEnableInvalid, String(data.enable)));
        }
        if (data.mode !== undefined && !(0, TypeUtils_js_1.isEnumValue)(HdrMode_js_1.HdrMode, data.mode)) {
            throw new Error((0, ErrorUtils_js_1.getErrorMessage)(ErrorUtils_js_1.ErrorCodes.hdrModeInvalid, Object.values(HdrMode_js_1.HdrMode).join(", "), toStringValue(data.mode)));
        }
        if (data.peakNits !== undefined &&
            (!(0, TypeUtils_js_1.isNumber)(data.peakNits) || !Number.isFinite(data.peakNits) || data.peakNits <= minPeakNits)) {
            throw new Error((0, ErrorUtils_js_1.getErrorMessage)(ErrorUtils_js_1.ErrorCodes.hdrPeakNitsInvalid, String(data.peakNits)));
        }
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        (0, OptionsUtils_js_1.loadProperty)(this, "mode", data.mode);
        (0, OptionsUtils_js_1.loadProperty)(this, "peakNits", data.peakNits);
    }
}
exports.HDROptions = HDROptions;
