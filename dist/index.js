"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OEM_BRANDS = exports.AppleSeekDreamMDM = exports.AppleMDMLockPhoneMDM = exports.AppleMDM = exports.AppleChewLabxMDM = exports.AndroidSeekDreamMDM = exports.AndroidOEMMDM = exports.AndroidMDM = exports.DeviceStatus = exports.logger = exports.MultipleDevicesFoundError = exports.MDMError = exports.DeviceNotFoundError = void 0;
exports.getMDM = getMDM;
const types_1 = require("./types");
Object.defineProperty(exports, "OEM_BRANDS", { enumerable: true, get: function () { return types_1.OEM_BRANDS; } });
const android_1 = require("./android");
Object.defineProperty(exports, "AndroidMDM", { enumerable: true, get: function () { return android_1.AndroidMDM; } });
const android_oem_1 = require("./android-oem");
Object.defineProperty(exports, "AndroidOEMMDM", { enumerable: true, get: function () { return android_oem_1.AndroidOEMMDM; } });
const android_seekdream_1 = require("./android-seekdream");
Object.defineProperty(exports, "AndroidSeekDreamMDM", { enumerable: true, get: function () { return android_seekdream_1.AndroidSeekDreamMDM; } });
const apple_1 = require("./apple");
Object.defineProperty(exports, "AppleMDM", { enumerable: true, get: function () { return apple_1.AppleMDM; } });
const apple_chewlabx_1 = require("./apple-chewlabx");
Object.defineProperty(exports, "AppleChewLabxMDM", { enumerable: true, get: function () { return apple_chewlabx_1.AppleChewLabxMDM; } });
const apple_mdmlockphone_1 = require("./apple-mdmlockphone");
Object.defineProperty(exports, "AppleMDMLockPhoneMDM", { enumerable: true, get: function () { return apple_mdmlockphone_1.AppleMDMLockPhoneMDM; } });
const apple_seekdream_1 = require("./apple-seekdream");
Object.defineProperty(exports, "AppleSeekDreamMDM", { enumerable: true, get: function () { return apple_seekdream_1.AppleSeekDreamMDM; } });
async function getMDM(query) {
    switch (query.brand) {
        case "apple-chewlabx":
            return await apple_chewlabx_1.AppleChewLabxMDM.getInstance(query);
        case "android":
            return await android_1.AndroidMDM.getInstance(query);
        case "android-seekdream":
            return await android_seekdream_1.AndroidSeekDreamMDM.getInstance(query);
        case "android-oem":
            return await android_oem_1.AndroidOEMMDM.getInstance(query);
        case "apple":
            return await apple_1.AppleMDM.getInstance(query);
        case "apple-mdmlockphone":
            return await apple_mdmlockphone_1.AppleMDMLockPhoneMDM.getInstance(query);
        case "apple-seekdream":
            return await apple_seekdream_1.AppleSeekDreamMDM.getInstance(query);
        default:
            throw new Error("Invalid brand");
    }
}
var errors_1 = require("./errors");
Object.defineProperty(exports, "DeviceNotFoundError", { enumerable: true, get: function () { return errors_1.DeviceNotFoundError; } });
Object.defineProperty(exports, "MDMError", { enumerable: true, get: function () { return errors_1.MDMError; } });
Object.defineProperty(exports, "MultipleDevicesFoundError", { enumerable: true, get: function () { return errors_1.MultipleDevicesFoundError; } });
var logger_1 = require("./lib/logger");
Object.defineProperty(exports, "logger", { enumerable: true, get: function () { return logger_1.logger; } });
var types_2 = require("./types");
Object.defineProperty(exports, "DeviceStatus", { enumerable: true, get: function () { return types_2.DeviceStatus; } });
