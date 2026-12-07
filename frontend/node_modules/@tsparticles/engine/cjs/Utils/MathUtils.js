"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setRandom = setRandom;
exports.getRandomFn = getRandomFn;
exports.getRandom = getRandom;
exports.getRandomInRange = getRandomInRange;
exports.setAnimationFunctions = setAnimationFunctions;
exports.animate = animate;
exports.cancelAnimation = cancelAnimation;
exports.clamp = clamp;
exports.mix = mix;
exports.randomInRangeValue = randomInRangeValue;
exports.getRangeValue = getRangeValue;
exports.getRangeMin = getRangeMin;
exports.getRangeMax = getRangeMax;
exports.setRangeValue = setRangeValue;
exports.hypot = hypot;
exports.getDistances = getDistances;
exports.getDistanceSq = getDistanceSq;
exports.getDistance = getDistance;
exports.checkDistance = checkDistance;
exports.degToRad = degToRad;
exports.getParticleDirectionAngle = getParticleDirectionAngle;
exports.getParticleBaseVelocity = getParticleBaseVelocity;
exports.collisionVelocity = collisionVelocity;
exports.calcPositionFromSize = calcPositionFromSize;
exports.calcPositionOrRandomFromSize = calcPositionOrRandomFromSize;
exports.calcPositionOrRandomFromSizeRanged = calcPositionOrRandomFromSizeRanged;
exports.calcExactPositionOrRandomFromSize = calcExactPositionOrRandomFromSize;
exports.parseAlpha = parseAlpha;
const MoveDirection_js_1 = require("../Enums/Directions/MoveDirection.js");
const Constants_js_1 = require("../Core/Utils/Constants.js");
const Vectors_js_1 = require("../Core/Utils/Vectors.js");
const TypeUtils_js_1 = require("./TypeUtils.js");
const piDeg = 180, degToRadFactor = Math.PI / piDeg;
let _random = Math.random;
const _animationLoop = {
    nextFrame: (cb) => requestAnimationFrame(cb),
    cancel: (idx) => {
        cancelAnimationFrame(idx);
    },
};
function setRandom(rnd = Math.random) {
    _random = rnd;
}
function getRandomFn() {
    return _random;
}
function getRandom() {
    const min = 0, max = 1;
    return clamp(_random(), min, max - Number.EPSILON);
}
function getRandomInRange(min, max) {
    return getRandom() * (max - min) + min;
}
function setAnimationFunctions(nextFrame, cancel) {
    _animationLoop.nextFrame = nextFrame;
    _animationLoop.cancel = cancel;
}
function animate(fn) {
    return _animationLoop.nextFrame(fn);
}
function cancelAnimation(handle) {
    _animationLoop.cancel(handle);
}
function clamp(num, min, max) {
    return Math.min(Math.max(num, min), max);
}
function mix(comp1, comp2, weight1, weight2) {
    return Math.floor((comp1 * weight1 + comp2 * weight2) / (weight1 + weight2));
}
function randomInRangeValue(r) {
    const max = getRangeMax(r), minOffset = 0;
    let min = getRangeMin(r);
    if (max === min) {
        min = minOffset;
    }
    return getRandomInRange(min, max);
}
function getRangeValue(value) {
    return (0, TypeUtils_js_1.isNumber)(value) ? value : randomInRangeValue(value);
}
function getRangeMin(value) {
    return (0, TypeUtils_js_1.isNumber)(value) ? value : value.min;
}
function getRangeMax(value) {
    return (0, TypeUtils_js_1.isNumber)(value) ? value : value.max;
}
function setRangeValue(source, value) {
    if (source === value || (value === undefined && (0, TypeUtils_js_1.isNumber)(source))) {
        return source;
    }
    const min = getRangeMin(source), max = getRangeMax(source);
    return value !== undefined
        ? {
            min: Math.min(min, value),
            max: Math.max(max, value),
        }
        : setRangeValue(min, max);
}
function hypot(x, y) {
    return Math.sqrt(x * x + y * y);
}
function getDistances(pointA, pointB) {
    const dx = pointA.x - pointB.x, dy = pointA.y - pointB.y;
    return { dx, dy, distance: Math.hypot(dx, dy) };
}
function getDistanceSq(pointA, pointB) {
    const dx = pointA.x - pointB.x, dy = pointA.y - pointB.y;
    return dx * dx + dy * dy;
}
function getDistance(pointA, pointB) {
    return Math.sqrt(getDistanceSq(pointA, pointB));
}
function checkDistance(pointA, pointB, distance) {
    return getDistanceSq(pointA, pointB) <= distance * distance;
}
function degToRad(degrees) {
    return degrees * degToRadFactor;
}
function getParticleDirectionAngle(direction, position, center) {
    if ((0, TypeUtils_js_1.isNumber)(direction)) {
        return degToRad(direction);
    }
    switch (direction) {
        case MoveDirection_js_1.MoveDirection.top:
            return -Math.PI * Constants_js_1.half;
        case MoveDirection_js_1.MoveDirection.topRight:
            return -Math.PI * Constants_js_1.quarter;
        case MoveDirection_js_1.MoveDirection.right:
            return Constants_js_1.empty;
        case MoveDirection_js_1.MoveDirection.bottomRight:
            return Math.PI * Constants_js_1.quarter;
        case MoveDirection_js_1.MoveDirection.bottom:
            return Math.PI * Constants_js_1.half;
        case MoveDirection_js_1.MoveDirection.bottomLeft:
            return Math.PI * Constants_js_1.threeQuarter;
        case MoveDirection_js_1.MoveDirection.left:
            return Math.PI;
        case MoveDirection_js_1.MoveDirection.topLeft:
            return -Math.PI * Constants_js_1.threeQuarter;
        case MoveDirection_js_1.MoveDirection.inside:
            return Math.atan2(center.y - position.y, center.x - position.x);
        case MoveDirection_js_1.MoveDirection.outside:
            return Math.atan2(position.y - center.y, position.x - center.x);
        default:
            return getRandom() * Constants_js_1.doublePI;
    }
}
function getParticleBaseVelocity(direction) {
    const baseVelocity = Vectors_js_1.Vector.origin;
    baseVelocity.length = 1;
    baseVelocity.angle = direction;
    return baseVelocity;
}
function collisionVelocity(v1, v2, m1, m2) {
    return Vectors_js_1.Vector.create((v1.x * (m1 - m2)) / (m1 + m2) + (v2.x * Constants_js_1.double * m2) / (m1 + m2), v1.y);
}
function calcPositionFromSize(data) {
    return data.position?.x !== undefined && data.position.y !== undefined
        ? {
            x: (data.position.x * data.size.width) / Constants_js_1.percentDenominator,
            y: (data.position.y * data.size.height) / Constants_js_1.percentDenominator,
        }
        : undefined;
}
function calcPositionOrRandomFromSize(data) {
    return {
        x: ((data.position?.x ?? getRandom() * Constants_js_1.percentDenominator) * data.size.width) / Constants_js_1.percentDenominator,
        y: ((data.position?.y ?? getRandom() * Constants_js_1.percentDenominator) * data.size.height) / Constants_js_1.percentDenominator,
    };
}
function calcPositionOrRandomFromSizeRanged(data) {
    const position = {
        x: data.position?.x !== undefined ? getRangeValue(data.position.x) : undefined,
        y: data.position?.y !== undefined ? getRangeValue(data.position.y) : undefined,
    };
    return calcPositionOrRandomFromSize({ size: data.size, position });
}
function calcExactPositionOrRandomFromSize(data) {
    const { position, size } = data;
    return {
        x: position?.x ?? getRandom() * size.width,
        y: position?.y ?? getRandom() * size.height,
    };
}
function parseAlpha(input) {
    if (!input) {
        return Constants_js_1.defaultAlpha;
    }
    return input.endsWith("%") ? Number.parseFloat(input) / Constants_js_1.percentDenominator : Number.parseFloat(input);
}
