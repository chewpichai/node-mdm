import * as crypto from "crypto";
import dayjs from "dayjs";
import { DeviceStatus, MDMDevice } from "../../types";
import { logger } from "../logger";

const BASE_URL = "https://paytrigger.transsion-os.com/PayTrigger";
const API_KEY = process.env.INFINIX_API_KEY;

function getSign(body: Record<string, unknown>): string {
  const keys = Object.keys(body).sort();
  const signContent = keys.map((key) => `${key}=${body[key]}`).join("&");
  const hexHmac = crypto
    .createHmac("sha256", API_KEY)
    .update(signContent)
    .digest("hex")
    .toUpperCase();
  return Buffer.from(hexHmac, "utf-8").toString("base64");
}

async function sendCommand(url: string, body: Record<string, unknown>) {
  const response = await fetch(`${BASE_URL}${url}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "Content-Type": "application/json",
      sign: getSign(body),
    },
  });
  const data = await response.json();
  return data;
}

async function queryDevice(imei: string): Promise<
  | {
      imei: string;
      brandName: string;
      modelLabelName: string;
      modelMarketName: string;
      rom: number;
      ram: number;
      imei1: string;
      imei2: string;
      color: string;
      dpmActDate: string;
      senderCountryCode: string;
      senderCountryName: string;
    }
  | undefined
> {
  const data = await sendCommand("/api/partner/model/v1/get", {
    imei,
    apiKey: API_KEY,
  });
  logger.log(`🚀 ~ ${imei} ~ queryDevice ~ data:`, data);
  if (data.message.toLowerCase() !== "success") return;
  return data.data;
}

async function uploadDevice(imei: string): Promise<number> {
  const device = await queryDevice(imei);
  if (!device || device.imei1 !== imei) return 461;

  const expiration = dayjs().add(2, "year").unix();
  let data = await sendCommand("/api/partner/lock/v1/imei/input", {
    imeiInfo: JSON.stringify([{ imei, expiration }]),
    apiKey: API_KEY,
    preLockFlag: false,
  });
  logger.log(`🚀 ~ ${imei} ~ uploadDevice ~ data:`, data);
  const isSuccess = data.code === 200;
  if (isSuccess) return 200;

  if ([50021, 50052, 50053].includes(data.code)) return 461;

  return data.code;
}

async function getDevice(imei: string): Promise<MDMDevice | undefined> {
  const device = await queryDevice(imei);
  if (!device || device.imei1 !== imei) return;

  const status = await getDeviceStatus(imei);
  return {
    id: 0,
    deviceStatus: status,
    phoneModel: `${device.modelMarketName} (${device.ram}+${device.rom}GB)`,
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
    createTime: "",
    lastOnlineTime: "",
  };
}

async function getDeviceStatus(imei: string): Promise<DeviceStatus> {
  const data = await sendCommand("/api/partner/lock/v1/findLockState", {
    imei,
    apiKey: API_KEY,
  });
  logger.log(`🚀 ~ ${imei} ~ getDeviceStatus ~ data:`, data);

  if (data.data?.serverLockStatus === 1000) return DeviceStatus.locked;

  switch (data.data?.serverState) {
    case 500:
      return DeviceStatus.activating;
    case 1000:
      return DeviceStatus.activating;
    case 2000:
      return DeviceStatus.activating;
    case 3000:
      return DeviceStatus.active;
    default:
      return DeviceStatus.unknown;
  }
}

async function lockDevice(imei: string, phone: string, message: string) {
  const data = await sendCommand("/api/partner/lock/v1/lock-or-unlock", {
    imei,
    apiKey: API_KEY,
    flag: "LOCK",
  });
  logger.log(`🚀 ~ ${imei} ~ lockDevice ~ data:`, data);
  return data.code === 200;
}

async function unlockDevice(imei: string) {
  const data = await sendCommand("/api/partner/lock/v1/lock-or-unlock", {
    imei,
    apiKey: API_KEY,
    flag: "UNLOCK",
  });
  logger.log(`🚀 ~ ${imei} ~ unlockDevice ~ data:`, data);
  return data.code === 200;
}

async function sendMessage(imei: string, phone: string, message: string) {
  const data = await sendCommand("/api/partner/push/v1/sendPushInfo", {
    imei,
    apiKey: API_KEY,
    content: message,
    title: phone,
    pushType: 1,
  });
  logger.log(`🚀 ~ ${imei} ~ sendMessage ~ data:`, data);
  return data.code === 200;
}

async function deleteDevice(imei: string) {
  const data = await sendCommand("/api/partner/lock/v1/imei/cancel", {
    imeiInfo: imei,
    apiKey: API_KEY,
  });
  logger.log(`🚀 ~ ${imei} ~ deleteDevice ~ data:`, data);
  return data.code === 200;
}

async function completeDevice(imei: string) {
  const device = await getDevice(imei);
  if (device?.deviceStatus === DeviceStatus.activating)
    return deleteDevice(imei);

  const data = await sendCommand("/api/partner/lock/v1/removeLock", {
    imei,
    apiKey: API_KEY,
  });
  logger.log(`🚀 ~ ${imei} ~ completeDevice ~ data:`, data);
  return data.code === 200;
}

export default {
  uploadDevice,
  getDevice,
  lockDevice,
  unlockDevice,
  sendMessage,
  completeDevice,
};
