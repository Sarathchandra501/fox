"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.messages = void 0;
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const messages = {
    [ErrorCodes_js_1.ErrorCodes.engineVersionMismatch]: "The tsParticles version is different from the loaded plugins version. Engine version: {0}. Plugin version: {1}",
    [ErrorCodes_js_1.ErrorCodes.particlePositionNotFound]: "a valid position cannot be found for particle",
    [ErrorCodes_js_1.ErrorCodes.pluginRegisterAfterLoad]: "Registration APIs must be called before engine initialization; plugins must be added from a registered loader",
    [ErrorCodes_js_1.ErrorCodes.offscreenCanvasUnsupported]: "OffscreenCanvas is required but not supported by this browser",
    [ErrorCodes_js_1.ErrorCodes.offscreenCanvasTransferFailed]: "OffscreenCanvas transfer failed",
    [ErrorCodes_js_1.ErrorCodes.hdrEnableInvalid]: 'Invalid HDR "enable" value: expected a boolean, got "{0}"',
    [ErrorCodes_js_1.ErrorCodes.hdrModeInvalid]: 'Invalid HDR "mode" value: expected one of {0}, got "{1}"',
    [ErrorCodes_js_1.ErrorCodes.hdrPeakNitsInvalid]: 'Invalid HDR "peakNits" value: expected a positive number, got "{0}"',
};
exports.messages = messages;
