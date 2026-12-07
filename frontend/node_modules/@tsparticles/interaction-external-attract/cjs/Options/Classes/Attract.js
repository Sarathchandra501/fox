"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Attract = void 0;
const engine_1 = require("@tsparticles/engine");
class Attract {
    distance = 200;
    duration = 0.4;
    easing = "ease-out-quad";
    factor = 1;
    maxSpeed = 50;
    restore;
    speed = 1;
    constructor() {
        this.restore = {
            enable: false,
            delay: 0,
            speed: 0.08,
            follow: true,
        };
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        (0, engine_1.loadProperty)(this, "distance", data.distance);
        (0, engine_1.loadProperty)(this, "duration", data.duration);
        if (data.easing !== undefined) {
            this.easing = data.easing;
        }
        (0, engine_1.loadProperty)(this, "factor", data.factor);
        if (data.maxSpeed !== undefined) {
            this.maxSpeed = data.maxSpeed;
        }
        (0, engine_1.loadProperty)(this, "speed", data.speed);
        if (data.restore !== undefined) {
            this.restore.enable = data.restore.enable ?? this.restore.enable;
            this.restore.delay = data.restore.delay ?? this.restore.delay;
            this.restore.speed = data.restore.speed ?? this.restore.speed;
            this.restore.follow = data.restore.follow ?? this.restore.follow;
        }
    }
}
exports.Attract = Attract;
