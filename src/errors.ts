import type { MDMQuery } from "./types";

export class MDMError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class DeviceNotFoundError extends MDMError {
  readonly query?: MDMQuery;

  constructor(query?: MDMQuery, message?: string) {
    const identifier = query?.serialNumber || query?.applicationId;
    const defaultMessage = identifier
      ? `device_not_found_${identifier}`
      : "device_not_found";
    super(message ?? defaultMessage, "device_not_found");
    this.query = query;
  }
}

export class MultipleDevicesFoundError extends MDMError {
  readonly count: number;
  readonly query?: MDMQuery;

  constructor(count: number, query?: MDMQuery, message?: string) {
    super(message ?? `found_${count}_devices`, "multiple_devices_found");
    this.count = count;
    this.query = query;
  }
}
