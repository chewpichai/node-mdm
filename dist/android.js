"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AndroidMDM = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const _1 = require(".");
const errors_1 = require("./errors");
const cache_1 = require("./lib/cache");
const logger_1 = require("./lib/logger");
const MDM_URL = process.env.MDM_ANDROID_URL;
const MDM_USERNAME = process.env.MDM_ANDROID_USERNAME;
const MDM_PASSWORD = process.env.MDM_ANDROID_PASSWORD;
class AndroidMDM {
    static async getInstance(query) {
        const instance = new AndroidMDM(query);
        await instance.init();
        return instance;
    }
    constructor(query) {
        this.tokenKey = "androidMDMToken";
        this.token = null;
        this.query = query;
    }
    async sendCommand(url, data) {
        if (!this.token)
            throw new Error("token_not_found");
        return await fetch(`${MDM_URL}${url}`, {
            method: data ? "POST" : "GET",
            headers: {
                "Content-Type": "application/json",
                authorization: `Bearer ${this.token}`,
            },
            body: data ? JSON.stringify(data) : undefined,
        });
    }
    async init() {
        if (this.token)
            return;
        const cache = (0, cache_1.getCache)();
        this.token = cache.get(this.tokenKey);
        if (!this.token) {
            try {
                const response = await fetch(`${MDM_URL}/rest/public/jwt/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ login: MDM_USERNAME, password: MDM_PASSWORD }),
                });
                const { id_token: data } = await response.json();
                this.token = data;
                cache.set(this.tokenKey, data, 60 * 60);
            }
            catch {
                this.token = "error";
            }
        }
    }
    async getDevice() {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/private/devices/search", {
                groupId: -1,
                configurationId: -1,
                pageNum: 1,
                pageSize: 50,
                sortBy: null,
                sortDir: "ASC",
                value: this.query.applicationId,
            });
            const data = await response.json();
            const devices = data.data.devices.items;
            if (devices.length > 1)
                throw new errors_1.MultipleDevicesFoundError(devices.length, this.query);
            const device = devices[0];
            if (!device ||
                (this.query.serialNumber && device.serial !== this.query.serialNumber)) {
                throw new errors_1.DeviceNotFoundError(this.query);
            }
            return {
                id: device.id,
                deviceStatus: _1.DeviceStatus.active,
                description: "",
                serialNumber: device.serial,
                activationLockStatus: 1,
                functionRestrictData: null,
                httpProxyStatus: 0,
                phoneModel: "",
                commandContentList: null,
                deviceAssignedBy: "",
                color: null,
                createTime: (0, dayjs_1.default)(device.enrollTime).format("YYYYMMDDHHmmss"),
                usbItunesStatus: 0,
                deviceCapacity: null,
                osVersion: null,
            };
        }
        catch (error) { }
    }
    async enableLostMode(phoneNumber, content) {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/plugins/messaging/private/send", {
                scope: "device",
                deviceNumber: this.query.applicationId,
                groupId: "",
                configurationId: "",
                message: JSON.stringify({
                    deviceId: 1,
                    lock: true,
                    type: "lock",
                    message: "-",
                }),
                messageType: "1",
            });
            const { status } = await response.json();
            return [status === "OK", undefined];
        }
        catch (error) {
            logger_1.logger.warn(error);
            return [false, undefined];
        }
    }
    async disableLostMode() {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/plugins/messaging/private/send", {
                scope: "device",
                deviceNumber: this.query.applicationId,
                groupId: "",
                configurationId: "",
                message: JSON.stringify({
                    deviceId: 1,
                    lock: false,
                    type: "lock",
                    message: "-",
                }),
                messageType: "1",
            });
            const { status } = await response.json();
            return [status === "OK", undefined];
        }
        catch (error) {
            logger_1.logger.warn(error);
            return [false, undefined];
        }
    }
    async getLocations() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        const response = await this.sendCommand(`/location/${this.query.mdmId}`);
        const { data } = await response.json();
        return [{ lat: data.lat, lng: data.lon }];
    }
    async removeMDM(password) {
        return this.setFactoryReset(false);
    }
    async removePassword() {
        return false;
    }
    async hideApp() {
        return [false, undefined];
    }
    async disableHideApp() {
        return this.disableLostMode();
    }
    async uploadWallpaper(wallpaper) {
        return true;
    }
    async setWallpaper() {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/plugins/messaging/private/send", {
                scope: "device",
                deviceNumber: this.query.applicationId,
                groupId: "",
                configurationId: "",
                message: JSON.stringify({
                    deviceId: 1,
                    lock: false,
                    type: "wallpaper",
                    message: "-",
                }),
                messageType: "1",
            });
            logger_1.logger.log("🚀 ~ AndroidMDM ~ setWallpaper ~ response:", await response.json());
            return response.ok;
        }
        catch (error) {
            logger_1.logger.warn(error);
            return false;
        }
    }
    async setADB(enabled) {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/plugins/messaging/private/send", {
                scope: "device",
                deviceNumber: this.query.applicationId,
                groupId: "",
                configurationId: "",
                message: JSON.stringify({
                    deviceId: 1,
                    lock: enabled,
                    type: "adb",
                    message: "-",
                }),
                messageType: "1",
            });
            return response.ok;
        }
        catch (error) {
            logger_1.logger.warn(error);
            return false;
        }
    }
    async setFactoryReset(enabled) {
        if (this.query.brand !== "android")
            throw new Error("invalid_brand");
        try {
            const response = await this.sendCommand("/rest/plugins/messaging/private/send", {
                scope: "device",
                deviceNumber: this.query.applicationId,
                groupId: "",
                configurationId: "",
                message: JSON.stringify({
                    deviceId: 1,
                    lock: enabled,
                    type: "factory",
                    message: "-",
                }),
                messageType: "1",
            });
            return response.ok;
        }
        catch (error) {
            logger_1.logger.warn(error);
            return false;
        }
    }
    async getCredit() {
        return { credit: 0 };
    }
}
exports.AndroidMDM = AndroidMDM;
