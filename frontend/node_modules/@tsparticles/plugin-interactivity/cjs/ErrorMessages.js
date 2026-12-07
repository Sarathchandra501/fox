"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorMessages = void 0;
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages = {
    [ErrorCodes_js_1.ErrorCodes.interactivityPluginNotLoaded]: "tsParticles Interactivity Plugin is not loaded",
    [ErrorCodes_js_1.ErrorCodes.interactivityClickHandlerNotSet]: "Click handlers can only be set after calling tsParticles.load()",
};
exports.ErrorMessages = ErrorMessages;
