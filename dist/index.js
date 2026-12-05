"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runGitHubAction = exports.runCli = exports.computeExitCode = void 0;
__exportStar(require("./types"), exports);
__exportStar(require("./parsers"), exports);
__exportStar(require("./rules"), exports);
__exportStar(require("./catalog"), exports);
__exportStar(require("./fixer"), exports);
__exportStar(require("./scanner"), exports);
__exportStar(require("./formatters"), exports);
__exportStar(require("./init"), exports);
var cli_1 = require("./cli");
Object.defineProperty(exports, "computeExitCode", { enumerable: true, get: function () { return cli_1.computeExitCode; } });
Object.defineProperty(exports, "runCli", { enumerable: true, get: function () { return cli_1.runCli; } });
var action_1 = require("./action");
Object.defineProperty(exports, "runGitHubAction", { enumerable: true, get: function () { return action_1.runGitHubAction; } });
