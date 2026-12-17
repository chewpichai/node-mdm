"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AndroidSeekDreamMDM = void 0;
const crypto_1 = __importDefault(require("crypto"));
const dayjs_1 = __importDefault(require("dayjs"));
const errors_1 = require("./errors");
const cache_1 = require("./lib/cache");
const logger_1 = require("./lib/logger");
const types_1 = require("./types");
const MDM_URL = process.env.MDM_SEEKDREAM_URL;
class AndroidSeekDreamMDM {
    static async getInstance(query) {
        const instance = new AndroidSeekDreamMDM(query);
        await instance.init();
        return instance;
    }
    constructor(query) {
        this.tokenKey = "androidSeekDreamMDMToken";
        this.token = null;
        this.query = query;
    }
    async sendCommand(url, body) {
        if (!this.token)
            throw new Error("token_not_found");
        if (!this.query.apiKey)
            throw new Error("api_key_required");
        const response = await fetch(`${MDM_URL}${url}`, {
            method: body ? "POST" : "GET",
            headers: {
                "Content-Type": "application/json",
                "X-API-Key": this.query.apiKey,
                token: this.token,
            },
            body: body ? JSON.stringify(body) : undefined,
        });
        const text = await response.text();
        let responseBody = text;
        let parseError;
        try {
            responseBody = JSON.parse(text);
        }
        catch (error) {
            parseError = error;
        }
        const loggedUrl = url.replace(/([?&]secondPassword=)[^&]*/i, "$1***");
        const loggedRequestBody = body && "secondPassword" in body
            ? { ...body, secondPassword: "***" }
            : body;
        const identifier = this.query.serialNumber || this.query.applicationId;
        const prefix = identifier
            ? `🚀 ~ AndroidSeekDreamMDM ~ sendCommand ~ ${identifier} ~ ${loggedUrl}:`
            : `🚀 ~ AndroidSeekDreamMDM ~ sendCommand ~ ${loggedUrl}:`;
        const logFn = !response.ok || parseError !== undefined ? logger_1.logger.warn : logger_1.logger.log;
        logFn(prefix, {
            ...(response.ok ? {} : { status: response.status }),
            requestBody: loggedRequestBody,
            responseBody,
        });
        if (!response.ok) {
            throw new Error(`network_error_${response.status}`);
        }
        if (parseError !== undefined) {
            throw parseError;
        }
        return responseBody;
    }
    async init() {
        if (this.token)
            return;
        if (!this.query.username)
            throw new Error("username_required");
        if (!this.query.password)
            throw new Error("password_required");
        if (!this.query.apiKey)
            throw new Error("api_key_required");
        const cache = (0, cache_1.getCache)();
        this.token = cache.get(this.tokenKey);
        if (!this.token) {
            try {
                const hash = crypto_1.default
                    .createHash("md5")
                    .update(this.query.password)
                    .digest("hex");
                const response = await fetch(`${MDM_URL}/user/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-API-Key": this.query.apiKey,
                    },
                    body: JSON.stringify({
                        role: "mch",
                        username: this.query.username,
                        password: crypto_1.default
                            .createHash("md5")
                            .update(hash.slice(7, -7))
                            .digest("hex"),
                    }),
                });
                const { token } = await response.json();
                this.token = token;
                cache.set(this.tokenKey, token, 60 * 60);
            }
            catch {
                this.token = "error";
            }
        }
    }
    async getDevice() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            const params = new URLSearchParams();
            params.append("serial", this.query.serialNumber);
            params.append("current", "1");
            params.append("pageSize", "20");
            const { data: { lists: devices }, } = await this.sendCommand(`/google/getDeviceList?${params}`);
            if (devices.length > 1)
                throw new errors_1.MultipleDevicesFoundError(devices.length, this.query);
            const device = devices[0];
            if (!device ||
                (this.query.serialNumber &&
                    device.dc_info.hardwareInfo.serialNumber !== this.query.serialNumber)) {
                throw new errors_1.DeviceNotFoundError(this.query);
            }
            return {
                id: device.device_id,
                deviceStatus: this.getDeviceStatus(device.status_flag),
                description: "",
                serialNumber: device.dc_info.hardwareInfo.serialNumber,
                activationLockStatus: 1,
                functionRestrictData: null,
                httpProxyStatus: 0,
                phoneModel: device.dc_info.hardwareInfo.model,
                commandContentList: null,
                deviceAssignedBy: "",
                color: null,
                createTime: (0, dayjs_1.default)(device.add_time).format("YYYYMMDDHHmmss"),
                merchantId: device.merchant_id,
                imei: device.imei,
                usbItunesStatus: 0,
                deviceCapacity: null,
                osVersion: null,
            };
        }
        catch (error) {
            logger_1.logger.warn(`getDevice ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
        }
    }
    getDeviceStatus(flag) {
        const LOST_MODE = 8;
        const RENT_MODE = 1024;
        if (flag & LOST_MODE)
            return types_1.DeviceStatus.locked;
        if (flag & RENT_MODE)
            return types_1.DeviceStatus.rent;
        return types_1.DeviceStatus.active;
    }
    async enableLostMode(phoneNumber, content) {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            const data = await this.sendCommand("/google/lock", {
                serial: this.query.serialNumber,
                merchant_id: this.query.merchantId,
                phone: phoneNumber,
                content,
            });
            return [data.code === 200, undefined];
        }
        catch (error) {
            logger_1.logger.warn(`enableLostMode ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [false, undefined];
        }
    }
    async disableLostMode() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            const data = await this.sendCommand("/google/unlock", {
                serial: this.query.serialNumber,
                merchant_id: this.query.merchantId,
            });
            return [data.code === 200, undefined];
        }
        catch (error) {
            logger_1.logger.warn(`disableLostMode ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [false, undefined];
        }
    }
    async getLocations() {
        if (!this.query.merchantId)
            throw new Error("merchant_id_required");
        const params = new URLSearchParams();
        params.append("serial", this.query.serialNumber);
        params.append("current", "1");
        params.append("pageSize", "20");
        params.append("merchant_id", this.query.merchantId);
        const { data } = await this.sendCommand(`/google/getLocations?${params}`);
        return data.list.map(({ location: { lat, lng }, }) => ({ lat, lng }));
    }
    async removeMDM(password) {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            const hash = crypto_1.default.createHash("md5").update(password).digest("hex");
            await this.sendCommand("/google/disown", {
                serial: this.query.serialNumber,
                secondPassword: hash,
                merchant_id: this.query.merchantId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.warn(`removeMDM ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async removePassword() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            await this.sendCommand("/google/clearPassword", {
                serial: this.query.serialNumber,
                merchant_id: this.query.merchantId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.warn(`removePassword ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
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
    async getWallpapers() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        if (!this.query.merchantId)
            throw new Error("merchant_id_required");
        try {
            const params = new URLSearchParams();
            params.append("current", "1");
            params.append("pageSize", "8");
            params.append("merchant_id", this.query.merchantId);
            const { data } = await this.sendCommand(`/user/wallpaper?${params}`);
            return data.list.map(({ wp_id, wp_url }) => ({
                id: wp_id,
                url: wp_url,
            }));
        }
        catch (error) {
            logger_1.logger.warn(`getWallpapers ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [];
        }
    }
    async setWallpaper(changeable, wallpaperId) {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            await this.sendCommand("/google/pushWallpaper", {
                serial: this.query.serialNumber,
                wp_type: "3",
                wp_id: wallpaperId,
                allowed: changeable ? "1" : "0",
                merchant_id: this.query.merchantId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.warn(`setWallpaper ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async getCredit() {
        return { credit: 0 };
    }
    async reboot() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            await this.sendCommand("/google/reboot", {
                serial: this.query.serialNumber,
                merchant_id: this.query.merchantId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.warn(`reboot ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async playSound() {
        if (this.query.brand !== "android-seekdream")
            throw new Error("invalid_brand");
        try {
            await this.sendCommand("/google/playSound", {
                serial: this.query.serialNumber,
                merchant_id: this.query.merchantId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.warn(`playSound ~ serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
}
exports.AndroidSeekDreamMDM = AndroidSeekDreamMDM;
