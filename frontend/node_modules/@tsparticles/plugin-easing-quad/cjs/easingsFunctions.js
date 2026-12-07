"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.easingsFunctions = void 0;
const easingsFunctions = new Map();
exports.easingsFunctions = easingsFunctions;
easingsFunctions.set("ease-in-quad", value => value ** 2);
easingsFunctions.set("ease-out-quad", value => 1 - (1 - value) ** 2);
easingsFunctions.set("ease-in-out-quad", value => (value < 0.5 ? 2 * value ** 2 : 1 - (-2 * value + 2) ** 2 / 2));
