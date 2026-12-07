"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isBoolean = isBoolean;
exports.isString = isString;
exports.isNumber = isNumber;
exports.isFunction = isFunction;
exports.isEnumValue = isEnumValue;
exports.toEnumValue = toEnumValue;
exports.isObject = isObject;
exports.isArray = isArray;
exports.isNull = isNull;
function isBoolean(arg) {
    return typeof arg === "boolean";
}
function isString(arg) {
    return typeof arg === "string";
}
function isNumber(arg) {
    return typeof arg === "number";
}
function isFunction(arg) {
    return typeof arg === "function";
}
function isEnumValue(enumObject, arg) {
    return Object.values(enumObject).some(enumValue => enumValue === arg);
}
function toEnumValue(enumObject, arg, defaultValue) {
    return isEnumValue(enumObject, arg) ? arg : defaultValue;
}
function isObject(arg) {
    return typeof arg === "object" && arg !== null;
}
function isArray(arg) {
    return Array.isArray(arg);
}
function isNull(arg) {
    return arg === null || arg === undefined;
}
