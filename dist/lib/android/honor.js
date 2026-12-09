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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto = __importStar(require("crypto"));
const dayjs_1 = __importDefault(require("dayjs"));
const utc_1 = __importDefault(require("dayjs/plugin/utc"));
const types_1 = require("../../types");
const logger_1 = require("../logger");
dayjs_1.default.extend(utc_1.default);
const BASE_URL = "https://apigw.yun.hihonor.com/api/devicelock/v1";
const APP_ID = process.env.HONOR_APP_ID;
const APP_KEY = process.env.HONOR_APP_KEY;
function getSign(date, urlStr, method) {
    const url = new URL(urlStr);
    const pathname = url.pathname.slice(4);
    const params = url.searchParams.toString().replaceAll("&", "|");
    const dataToSign = `${pathname}|${method}|${params ? params + "|" : ""}${date}|${APP_ID}|${APP_KEY}`;
    return crypto.createHash("sha256").update(dataToSign).digest("hex");
}
async function sendCommand(path, body, method = "POST") {
    const url = `${BASE_URL}${path}`;
    const date = dayjs_1.default.utc().format("YYYYMMDD[T]HHmmss[Z]");
    const response = await fetch(url, {
        method,
        body: body ? JSON.stringify(body) : undefined,
        headers: {
            "Content-Type": "application/json",
            "X-RY-ID": APP_ID,
            "X-RY-DATE": date,
            "X-RY-SIGN": getSign(date, url, method),
        },
    });
    const data = await response.json();
    return data;
}
function formatThaiPhoneToE164(phone) {
    const trimmed = phone.trim();
    if (!trimmed)
        return "";
    const hasPlus = trimmed.startsWith("+");
    const digits = trimmed.replace(/\D/g, "");
    if (!digits)
        return trimmed;
    if (hasPlus) {
        if (digits.startsWith("660")) {
            return `+66${digits.slice(3)}`;
        }
        return `+${digits}`;
    }
    if (digits.startsWith("0066")) {
        return `+66${digits.slice(4).replace(/^0/, "")}`;
    }
    if (digits.startsWith("66") && digits.length >= 10) {
        return `+66${digits.slice(2).replace(/^0/, "")}`;
    }
    if (digits.startsWith("0")) {
        return `+66${digits.slice(1)}`;
    }
    return `+66${digits}`;
}
async function uploadDevice(imei) {
    let data = await sendCommand("/devices/import", { deviceInfos: [[imei]] });
    logger_1.logger.log(`🚀 ~ ${imei} ~ uploadDevice ~ data:`, data);
    return data.message.toLowerCase() === "success" ? 200 : data.code;
}
async function getDevice(imei) {
    const params = new URLSearchParams({
        pageNum: "1",
        pageSize: "10",
        registeredId: imei,
    });
    const data = await sendCommand(`/devices?${params.toString()}`, null, "GET");
    logger_1.logger.log(`🚀 ~ ${imei} ~ getDevice ~ data:`, data);
    if (data.message.toLowerCase() !== "success" || data.data.length === 0)
        return;
    const device = data.data[0];
    return {
        id: 0,
        deviceStatus: getDeviceStatus(device.status),
        phoneModel: device.modelName,
        description: "",
        serialNumber: imei,
        imei,
        activationLockStatus: 0,
        functionRestrictData: null,
        httpProxyStatus: 0,
        commandContentList: [],
        deviceAssignedBy: "",
        color: "",
        usbItunesStatus: 0,
        deviceCapacity: "",
        osVersion: "",
        createTime: (0, dayjs_1.default)(device.createTime).format("YYYYMMDDHHmmss"),
        lastOnlineTime: (0, dayjs_1.default)(device.modifyTime).format("YYYYMMDDHHmmss"),
    };
}
function getDeviceStatus(status) {
    switch (status) {
        case 0:
            return types_1.DeviceStatus.activating;
        case 1:
            return types_1.DeviceStatus.active;
        case 2:
            return types_1.DeviceStatus.locked;
        case 3:
            return types_1.DeviceStatus.completed;
        case 11:
            return types_1.DeviceStatus.lock;
        case 12:
            return types_1.DeviceStatus.unlocking;
        case 13:
            return types_1.DeviceStatus.completed;
        default:
            return types_1.DeviceStatus.unknown;
    }
}
async function lockDevice(imei, phone, message) {
    const data = await sendCommand("/lock/deliver", {
        registeredIds: [imei],
        lockPolicy: {
            content: message,
            contactNumber: formatThaiPhoneToE164(phone),
            allowApp: false,
            supportUserRefresh: true,
            forbidIncomingCall: false,
        },
    });
    logger_1.logger.log(`🚀 ~ ${imei} ~ lockDevice ~ data:`, data);
    return data.message.toLowerCase() === "success";
}
async function unlockDevice(imei) {
    const data = await sendCommand("/unlock/deliver", {
        registeredIds: [imei],
        unlockPolicy: {},
    });
    logger_1.logger.log(`🚀 ~ ${imei} ~ unlockDevice ~ data:`, data);
    return data.message.toLowerCase() === "success";
}
async function sendMessage(imei, phone, message) {
    const data = await sendCommand("/remind/deliver", {
        registeredIds: [imei],
        remindPolicy: {
            title: "Remind",
            content: message,
            contactNumber: formatThaiPhoneToE164(phone),
            showType: 1,
        },
    });
    logger_1.logger.log(`🚀 ~ ${imei} ~ sendMessage ~ data:`, data);
    return data.message.toLowerCase() === "success";
}
async function completeDevice(imei) {
    const data = await sendCommand("/unbind/reserve", {
        registeredIds: [imei],
    });
    logger_1.logger.log(`🚀 ~ ${imei} ~ completeDevice ~ data:`, data);
    return data.message.toLowerCase() === "success";
}
exports.default = {
    uploadDevice,
    getDevice,
    lockDevice,
    unlockDevice,
    sendMessage,
    completeDevice,
};
