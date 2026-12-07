"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Move = void 0;
const MoveDirection_js_1 = require("../../../../Enums/Directions/MoveDirection.js");
const TypeUtils_js_1 = require("../../../../Utils/TypeUtils.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
const MoveAngle_js_1 = require("./MoveAngle.js");
const MoveCenter_js_1 = require("./MoveCenter.js");
const MoveGravity_js_1 = require("./MoveGravity.js");
const MovePath_js_1 = require("./Path/MovePath.js");
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const OutModes_js_1 = require("./OutModes.js");
const Spin_js_1 = require("./Spin.js");
class Move extends OptionLoader_js_1.OptionLoader {
    angle = new MoveAngle_js_1.MoveAngle();
    center = new MoveCenter_js_1.MoveCenter();
    decay = 0;
    direction = MoveDirection_js_1.MoveDirection.none;
    distance = {};
    drift = 0;
    enable = false;
    gravity = new MoveGravity_js_1.MoveGravity();
    outModes = new OutModes_js_1.OutModes();
    path = new MovePath_js_1.MovePath();
    random = false;
    size = false;
    speed = 2;
    spin = new Spin_js_1.Spin();
    straight = false;
    vibrate = false;
    warp = false;
    doLoad(data) {
        this.angle.load((0, TypeUtils_js_1.isNumber)(data.angle) ? { value: data.angle } : data.angle);
        this.center.load(data.center);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "decay", data.decay);
        (0, OptionsUtils_js_1.loadProperty)(this, "direction", data.direction);
        if (data.distance !== undefined) {
            this.distance = (0, TypeUtils_js_1.isNumber)(data.distance)
                ? {
                    horizontal: data.distance,
                    vertical: data.distance,
                }
                : { ...data.distance };
        }
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "drift", data.drift);
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        this.gravity.load(data.gravity);
        const outModes = data.outModes;
        if (outModes !== undefined) {
            if ((0, TypeUtils_js_1.isObject)(outModes)) {
                this.outModes.load(outModes);
            }
            else {
                this.outModes.load({
                    default: outModes,
                });
            }
        }
        this.path.load(data.path);
        (0, OptionsUtils_js_1.loadProperty)(this, "random", data.random);
        (0, OptionsUtils_js_1.loadProperty)(this, "size", data.size);
        (0, OptionsUtils_js_1.loadRangeProperty)(this, "speed", data.speed);
        this.spin.load(data.spin);
        (0, OptionsUtils_js_1.loadProperty)(this, "straight", data.straight);
        (0, OptionsUtils_js_1.loadProperty)(this, "vibrate", data.vibrate);
        (0, OptionsUtils_js_1.loadProperty)(this, "warp", data.warp);
    }
}
exports.Move = Move;
