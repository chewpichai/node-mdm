"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MultipleDevicesFoundError = exports.DeviceNotFoundError = exports.MDMError = void 0;
class MDMError extends Error {
    constructor(message, code) {
        super(message);
        this.name = new.target.name;
        this.code = code;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.MDMError = MDMError;
class DeviceNotFoundError extends MDMError {
    constructor(query, message) {
        const identifier = query?.serialNumber || query?.applicationId;
        const defaultMessage = identifier
            ? `device_not_found_${identifier}`
            : "device_not_found";
        super(message ?? defaultMessage, "device_not_found");
        this.query = query;
    }
}
exports.DeviceNotFoundError = DeviceNotFoundError;
class MultipleDevicesFoundError extends MDMError {
    constructor(count, query, message) {
        super(message ?? `found_${count}_devices`, "multiple_devices_found");
        this.count = count;
        this.query = query;
    }
}
exports.MultipleDevicesFoundError = MultipleDevicesFoundError;
