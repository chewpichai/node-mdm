import crypto from "crypto";
import dayjs from "dayjs";
import {
  DeviceLocation,
  DevicePermissions,
  DeviceStatus,
  IMDM,
  MDMDevice,
  MDMQuery,
} from ".";
import { DeviceNotFoundError } from "./errors";
import { getCache } from "./lib/cache";
import { logger } from "./lib/logger";

const MDM_URL = process.env.MDM_SEEKDREAM_URL;

export async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AppleSeekDreamMDM implements IMDM {
  tokenKey: string;
  token: string | null | undefined;
  query: MDMQuery;

  static async getInstance(query: MDMQuery) {
    const instance = new AppleSeekDreamMDM(query);
    await instance.init();
    return instance;
  }

  constructor(query: MDMQuery) {
    this.tokenKey = "appleSeekDreamMDMToken";
    this.token = null;
    this.query = query;
  }

  async sendCommand(url: string, body?: Record<string, unknown>): Promise<any> {
    if (!this.token) throw new Error("token_not_found");

    if (!this.query.apiKey) throw new Error("api_key_required");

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

    let responseBody: unknown = text;
    let parseError: unknown;
    try {
      responseBody = JSON.parse(text);
    } catch (error) {
      parseError = error;
    }

    const loggedUrl = url.replace(/([?&]secondPassword=)[^&]*/i, "$1***");
    const identifier = this.query.serialNumber || this.query.applicationId;
    const prefix = identifier
      ? `🚀 ~ AppleSeekDreamMDM ~ sendCommand ~ ${identifier} ~ ${loggedUrl}:`
      : `🚀 ~ AppleSeekDreamMDM ~ sendCommand ~ ${loggedUrl}:`;
    const logFn =
      !response.ok || parseError !== undefined ? logger.warn : logger.log;

    logFn(prefix, {
      ...(response.ok ? {} : { status: response.status }),
      requestBody: body,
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

  getHashedPassword() {
    if (!this.query.password) throw new Error("password_required");

    const hash = crypto
      .createHash("md5")
      .update(this.query.password)
      .digest("hex");
    return crypto.createHash("md5").update(hash.slice(7, -7)).digest("hex");
  }

  async init() {
    if (this.token) return;

    if (!this.query.username) throw new Error("username_required");
    if (!this.query.password) throw new Error("password_required");
    if (!this.query.apiKey) throw new Error("api_key_required");

    const cache = getCache();
    this.token = cache.get(this.tokenKey);

    if (!this.token) {
      try {
        const response = await fetch(`${MDM_URL}/user/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": this.query.apiKey,
          },
          body: JSON.stringify({
            role: "mch",
            username: this.query.username,
            password: this.getHashedPassword(),
          }),
        });
        const { token } = await response.json();
        this.token = token;
        cache.set(this.tokenKey, token, 60 * 60);
      } catch {
        this.token = "error";
      }
    }
  }

  async getDevice(): Promise<MDMDevice | undefined> {
    if (this.query.brand !== "apple-seekdream")
      throw new Error("invalid_brand");

    try {
      const {
        data: { detail: device },
      } = await this.sendCommand(
        `/device/info?serial=${this.query.serialNumber}`
      );

      if (
        !device ||
        (this.query.serialNumber && device.serial !== this.query.serialNumber)
      ) {
        throw new DeviceNotFoundError(this.query);
      }

      const [imei] = device.IMEI.split(",");

      return {
        id: device.id,
        deviceStatus: DeviceStatus.active,
        description: device.device_description,
        serialNumber: device.serial,
        activationLockStatus: 0,
        functionRestrictData: null,
        httpProxyStatus: 0,
        phoneModel: "",
        commandContentList: [],
        deviceAssignedBy: device.dcInfo.detail.assign_by,
        color: device.dcInfo.detail.color,
        createTime: dayjs(device.add_time).format("YYYYMMDDHHmmss"),
        imei,
        usbItunesStatus: 0,
        deviceCapacity: "",
        osVersion: device.OSVersion,
        lastOnlineTime: dayjs(device.last_time).format("YYYYMMDDHHmmss"),
        merchantId: device.merchant_id,
      };
    } catch (error) {
      logger.warn(
        `getDevice ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
    }
  }

  async getEscrowKey(): Promise<string | undefined> {
    if (this.query.brand !== "apple-seekdream")
      throw new Error("invalid_brand");

    try {
      const params = new URLSearchParams({
        serial: this.query.serialNumber,
        secondPassword: this.getHashedPassword(),
      });
      await this.sendCommand(`/device/activateLock?${params.toString()}`);
      return "";
    } catch (error) {
      logger.warn(
        `getEscrowKey ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
    }
  }

  async enableLostMode(
    phoneNumber: string,
    content: string
  ): Promise<[boolean, number | undefined]> {
    try {
      const data = await this.sendCommand(
        `/device/lock?serial=${this.query.serialNumber}`,
        {
          phone: phoneNumber,
          content: content,
          footer: "",
          location: true,
        }
      );
      return [data.code === 200, undefined];
    } catch (error) {
      logger.warn(
        `enableLostMode ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
      return [false, undefined];
    }
  }

  async disableLostMode(): Promise<
    [true, number | undefined] | [false, string | undefined]
  > {
    try {
      const data = await this.sendCommand(
        `/device/unlock?serial=${this.query.serialNumber}`,
        {}
      );
      return [data.code === 200, undefined];
    } catch (error) {
      logger.warn(
        `disableLostMode ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
      return [false, undefined];
    }
  }

  async refreshLocation() {
    const data = await this.sendCommand(
      `/device/location?serial=${this.query.serialNumber}`,
      {}
    );
    return data.code === 200;
  }

  async getLocations(): Promise<DeviceLocation[]> {
    const {
      data: { locationList },
    } = await this.sendCommand(
      `/device/location?serial=${this.query.serialNumber}`
    );
    return locationList.map((location: any) => ({
      serialNumber: this.query.serialNumber,
      latitude: Number(location.location_gg.split(",")[0]),
      longitude: Number(location.location_gg.split(",")[1]),
    }));
  }

  async removeMDM(password: string): Promise<boolean> {
    throw new Error("not_implemented");
  }

  async removePassword() {
    try {
      const data = await this.sendCommand(
        `/device/clearPasscode?serial=${this.query.serialNumber}`,
        {}
      );
      return data.code === 200;
    } catch (error) {
      logger.warn(
        `removePassword ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
      return false;
    }
  }

  async hideApp(): Promise<[boolean, number | undefined]> {
    throw new Error("not_implemented");
  }

  async disableHideApp(): Promise<[boolean, number | string | undefined]> {
    return this.disableLostMode();
  }

  async setPermissions(permissions: DevicePermissions) {
    throw new Error("not_implemented");
  }

  async disableProxy() {
    throw new Error("not_implemented");
  }

  async enableProxy() {
    throw new Error("not_implemented");
  }

  async uploadWallpaper(wallpaper: string) {
    return true;
  }

  async setWallpaper(changeable: boolean, wallpaper?: number) {
    try {
      const data = await this.sendCommand("/device/wallpaper", {
        wp_id: wallpaper,
        wp_type: 2,
        allowed: changeable ? 0 : 1,
      });
      return data.code === 200;
    } catch (error) {
      logger.warn(
        `setWallpaper ~ serialNumber: ${this.query.serialNumber}, error: ${error}`
      );
      return false;
    }
  }

  async disableUSB() {
    throw new Error("not_implemented");
  }

  async enableUSB() {
    throw new Error("not_implemented");
  }

  async updateOS() {
    throw new Error("not_implemented");
  }

  async getCredit() {
    const params = new URLSearchParams({
      current: "1",
      pageSize: "1",
      mch_name: this.query.username || "",
    });
    const {
      data: { list },
    } = await this.sendCommand(`/user/merchant?${params.toString()}`);
    return { credit: Number(list[0].merchant_balance) };
  }
}
