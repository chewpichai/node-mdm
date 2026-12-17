"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppleMDM = void 0;
exports.sleep = sleep;
const _1 = require(".");
const errors_1 = require("./errors");
const cache_1 = require("./lib/cache");
const logger_1 = require("./lib/logger");
const types_1 = require("./types");
const MDM_URL = process.env.MDM_ISHALOU_URL;
const MDM_USERNAME = process.env.MDM_ISHALOU_USERNAME;
const MDM_PASSWORD = process.env.MDM_ISHALOU_PASSWORD;
const ERRORS = {
    "已存在未执行的相关指令,请勿重复操作": "existing_command_error",
    设备状态错误: "device_status_error",
};
async function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
class AppleMDM {
    static async getInstance(query) {
        const instance = new AppleMDM(query);
        await instance.init();
        return instance;
    }
    constructor(query) {
        this.tokenKey = "appleMDMToken";
        this.token = null;
        this.query = query;
    }
    async sendCommand(url, body) {
        if (!this.token)
            throw new Error("token_not_found");
        const response = await fetch(`${MDM_URL}${url}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                authorization: this.token,
            },
            body: JSON.stringify(body),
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
        const identifier = this.query.serialNumber || this.query.applicationId;
        const prefix = identifier
            ? `🚀 ~ AppleMDM ~ sendCommand ~ ${identifier} ~ ${url}:`
            : `🚀 ~ AppleMDM ~ sendCommand ~ ${url}:`;
        const logFn = !response.ok || parseError !== undefined ? logger_1.logger.warn : logger_1.logger.log;
        logFn(prefix, {
            ...(response.ok ? {} : { status: response.status }),
            requestBody: body,
            responseBody,
        });
        if (!response.ok) {
            throw new Error("network_error");
        }
        if (parseError !== undefined) {
            throw parseError;
        }
        return responseBody;
    }
    async init() {
        if (this.token)
            return;
        const cache = (0, cache_1.getCache)();
        this.token = cache.get(this.tokenKey);
        if (!this.token) {
            try {
                const response = await fetch(`${MDM_URL}/auth/jwt/user/pwd/token`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        mobile: MDM_USERNAME,
                        password: MDM_PASSWORD,
                    }),
                });
                const { data } = await response.json();
                this.token = data;
                cache.set(this.tokenKey, data, 60 * 60);
            }
            catch {
                this.token = "error";
            }
        }
    }
    async _getDevice() {
        if (this.query.brand !== "apple")
            throw new Error("invalid_brand");
        try {
            const { data: { rows: devices }, } = await this.sendCommand("/mdm/saas/device/queryPage", {
                possessor: this.query.applicationId ?? "",
                useStatusList: [],
                assignStatusList: [],
                deviceStatusList: [0, 1, 3, 4],
                lastOnlineValueList: [],
                searchContent: this.query.serialNumber ?? "",
                limit: 10,
                page: 1,
                startDateValue: "",
                endDateValue: "",
            });
            if (devices.length > 1)
                throw new errors_1.MultipleDevicesFoundError(devices.length, this.query);
            const device = devices.at(0);
            if (!device ||
                (this.query.serialNumber &&
                    this.query.serialNumber !== device?.serialNumber) ||
                (this.query.applicationId &&
                    this.query.applicationId !== device.possessor)) {
                throw new errors_1.DeviceNotFoundError(this.query);
            }
            device.deviceStatus = this.getDeviceStatus(device.deviceStatus);
            return device;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            if (error instanceof errors_1.DeviceNotFoundError ||
                error instanceof errors_1.MultipleDevicesFoundError) {
                throw error;
            }
        }
    }
    getDeviceStatus(status) {
        switch (status) {
            case 0:
                return _1.DeviceStatus.activating;
            case 1:
                return _1.DeviceStatus.active;
            case 2:
                return _1.DeviceStatus.completed;
            case 3:
                return _1.DeviceStatus.locked;
            case 4:
                return _1.DeviceStatus.rent;
            default:
                return _1.DeviceStatus.unknown;
        }
    }
    async getDevice() {
        if (this.query.brand !== "apple")
            throw new Error("invalid_brand");
        try {
            const device = await this._getDevice();
            if (!device)
                return undefined;
            this.query.mdmId = device.id;
            if (device.deviceStatus === _1.DeviceStatus.activating) {
                await this.enableSupervision();
                const _device = await this._getDevice();
                if (!_device)
                    return undefined;
                device.deviceStatus = _device.deviceStatus;
            }
            if (device.httpProxyStatus === 1) {
                await this.disableProxy();
                device.httpProxyStatus = 0;
            }
            if (device.functionRestrictData)
                device.functionRestrictData = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(device.functionRestrictData)).map(([key, value]) => [key, value === "true"])));
            return device;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
        }
    }
    async getDeviceDetail(deviceId) {
        if (!deviceId && !this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const { data } = await this.sendCommand("/mdm/saas/deviceInfo/getByDeviceId", { deviceId: deviceId || this.query.mdmId });
            return data;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
        }
    }
    async getEscrowKey() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const { data: { escrowKey }, } = await this.sendCommand("/mdm/saas/device/getEscrowKey", {
                id: this.query.mdmId,
            });
            return escrowKey;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
        }
    }
    async enableLostMode(phoneNumber, content) {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/setLose", {
                losePhone: phoneNumber,
                loseContent: content,
                id: this.query.mdmId,
            });
            return [data.status === 200, data.data?.commandId];
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [false, undefined];
        }
    }
    async disableLostMode() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/renewRegulation", {
                id: this.query.mdmId,
            });
            if (data.status !== 200)
                throw new Error(ERRORS[data.message] || data.message);
            return [true, data.data.commandId];
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [false, error.message];
        }
    }
    async refreshLocation() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/deviceLocationNewest/deviceLocationSync", { deviceId: this.query.mdmId });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async getLocations() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        const { data: { rows }, } = await this.sendCommand("/mdm/saas/deviceLocationRecord/queryPage", {
            limit: 10,
            page: 1,
            deviceId: this.query.mdmId,
        });
        return rows.map((r) => ({
            lng: r.lng,
            lat: r.lat,
        }));
    }
    async enableSupervision() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            await this.sendCommand("/check/saas/mdm/order/verifyConfirm", {
                deviceList: [this.query.mdmId],
            });
            await sleep(1000);
            await this.sendCommand("/check/saas/mdm/order/payBalance", {
                deviceList: [this.query.mdmId],
            });
            await sleep(3000);
            await this.setPermissions({
                forceAutomaticDateAndTime: true,
                allowFindMyDevice: false,
                allowAccountModification: true,
                allowUIConfigurationProfileInstallation: false,
                allowEnterpriseAppTrust: false,
                allowVPNCreation: false,
                forceWiFiPowerOn: false,
            });
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
        }
    }
    async removeMDM(password) {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/deviceUnLock", {
                id: this.query.mdmId,
            });
            return [11001009, 200].includes(data.status);
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async removePassword() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/setClearPasscode", {
                id: this.query.mdmId,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async hideApp() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/setRent", {
                id: this.query.mdmId,
                rentIdentifierId: 81,
            });
            return [data.status === 200, data.data?.commandId];
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return [false, undefined];
        }
    }
    async disableHideApp() {
        return this.disableLostMode();
    }
    async setPermissions(permissions) {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const formattedPermissions = Object.fromEntries(Object.entries(permissions).map(([key, value]) => {
                if (["forceAutomaticDateAndTime", "forceWiFiPowerOn"].includes(key))
                    return [key, value ? "true" : "false"];
                return [key, value ? "false" : "true"];
            }));
            const data = await this.sendCommand("/mdm/saas/device/setFunctionRestrict", {
                id: this.query.mdmId,
                functionRestrictData: JSON.stringify(formattedPermissions),
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async disableProxy() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/deleteHttpProxy", {
                id: this.query.mdmId,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async enableProxy() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/enableHttpProxy", {
                id: this.query.mdmId,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async uploadWallpaper(wallpaper) {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/wallpager/save", {
                deviceId: this.query.mdmId,
                wallpager: wallpaper,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async setWallpaper(changeable) {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/wallpager/change", {
                deviceId: this.query.mdmId,
                wallgerStatus: changeable,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async getCredit() {
        let { data: price } = await this.sendCommand("/merchant/saas/merchant/getMerchantMdmPrice", {});
        const { data: { rechargeBalance }, } = await this.sendCommand("/merchant/saas/mdmBalance/getByMerchantId", {});
        return { credit: rechargeBalance / price };
    }
    async getOperationHistory() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        const { data: { rows }, } = await this.sendCommand("/mdm/saas/deviceOperationLog/getDeviceOperationLogList", { limit: 10, page: 1, deviceId: this.query.mdmId });
        const tasks = rows.filter((row) => row.commandId !== null);
        const commands = await Promise.all(tasks.map((task) => this.getCommand(task.commandId)));
        return commands;
    }
    async getCommand(commandId) {
        const { status, data } = await this.sendCommand("/mdm/saas/command/getCommand", { id: commandId });
        if (status !== 200)
            return { id: commandId, doIt: types_1.DoIt.abandoned };
        return data;
    }
    async disableUSB() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/setUsbItunesStatus", {
                id: this.query.mdmId,
                usbItunesStatus: 1,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async enableUSB() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/setUsbItunesStatus", {
                id: this.query.mdmId,
                usbItunesStatus: 0,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async updateOS() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const data = await this.sendCommand("/mdm/saas/device/scheduleOSUpdate", {
                id: this.query.mdmId,
            });
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
    async clearCommand() {
        if (!this.query.mdmId)
            throw new Error("mdm_id_not_found");
        try {
            const device = await this.getDevice();
            if (!device)
                return false;
            const data = await fetch(`https://mrsh.ishalou.net/api/mdm/admin/device/deleteCmd?serialNumber=${device.serialNumber}`);
            return data.status === 200;
        }
        catch (error) {
            logger_1.logger.warn(`serialNumber: ${this.query.serialNumber}, error: ${error}`);
            return false;
        }
    }
}
exports.AppleMDM = AppleMDM;
