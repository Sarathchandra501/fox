"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveCollision = resolveCollision;
const CollisionMode_js_1 = require("./CollisionMode.js");
const Absorb_js_1 = require("./Absorb.js");
const Bounce_js_1 = require("./Bounce.js");
const Destroy_js_1 = require("./Destroy.js");
function resolveCollision(p1, p2, delta, pixelRatio) {
    if (!p1.options.collisions || !p2.options.collisions) {
        return;
    }
    switch (p1.options.collisions.mode) {
        case CollisionMode_js_1.CollisionMode.absorb: {
            (0, Absorb_js_1.absorb)(p1, p2, delta, pixelRatio);
            break;
        }
        case CollisionMode_js_1.CollisionMode.bounce: {
            (0, Bounce_js_1.bounce)(p1, p2);
            break;
        }
        case CollisionMode_js_1.CollisionMode.destroy: {
            (0, Destroy_js_1.destroy)(p1, p2);
            break;
        }
        case CollisionMode_js_1.CollisionMode.fluid: {
            break;
        }
        default:
            break;
    }
}
