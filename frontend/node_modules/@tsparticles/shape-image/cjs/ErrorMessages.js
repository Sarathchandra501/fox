"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorMessages = void 0;
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages = {
    [ErrorCodes_js_1.ErrorCodes.imageCollectionNotFound]: "No images collection found",
    [ErrorCodes_js_1.ErrorCodes.imageSourceNotFound]: "No image source provided",
    [ErrorCodes_js_1.ErrorCodes.imageNotFound]: "{0} not found",
    [ErrorCodes_js_1.ErrorCodes.imageShapeNotInitialized]: "Image shape not initialized",
};
exports.ErrorMessages = ErrorMessages;
