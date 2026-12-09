import * as crypto from "crypto";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { DeviceStatus, MDMDevice } from "../../types";
import { logger } from "../logger";

dayjs.extend(utc);

const BASE_URL = "https://apigw.yun.hihonor.com/api/devicelock/v1";
const APP_ID = process.env.HONOR_APP_ID;
const APP_KEY = process.env.HONOR_APP_KEY;

function getSign(date: string, urlStr: string, method: string): string {
  const url = new URL(urlStr);
  const pathname = url.pathname.slice(4);
  const params = url.searchParams.toString().replaceAll("&", "|");
  const dataToSign = `${pathname}|${method}|${params ? params + "|" : ""}${date}|${APP_ID}|${APP_KEY}`;
  return crypto.createHash("sha256").update(dataToSign).digest("hex");
}

async function sendCommand(
  path: string,
  body: Record<string, unknown> | null,
  method: string = "POST"
) {
  const url = `${BASE_URL}${path}`;
  const date = dayjs.utc().format("YYYYMMDD[T]HHmmss[Z]");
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

function formatThaiPhoneToE164(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return trimmed;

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

async function uploadDevice(imei: string): Promise<number> {
  let data = await sendCommand("/devices/import", { deviceInfos: [[imei]] });
  logger.log(`🚀 ~ ${imei} ~ uploadDevice ~ data:`, data);
  return data.message.toLowerCase() === "success" ? 200 : data.code;
}

async function getDevice(imei: string): Promise<MDMDevice | undefined> {
  const params = new URLSearchParams({
    pageNum: "1",
    pageSize: "10",
    registeredId: imei,
  });
  const data = await sendCommand(`/devices?${params.toString()}`, null, "GET");
  logger.log(`🚀 ~ ${imei} ~ getDevice ~ data:`, data);
  if (data.message.toLowerCase() !== "success" || data.data.length === 0)
    return;

  const device: {
    createTime: string;
    registeredId: string;
    registeredId2: string;
    modelName: string;
    modifyAccount: string;
    modifyTime: string;
    status: number;
    adbStatus: number;
  } = data.data[0];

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
    createTime: dayjs(device.createTime).format("YYYYMMDDHHmmss"),
    lastOnlineTime: dayjs(device.modifyTime).format("YYYYMMDDHHmmss"),
  };
}

function getDeviceStatus(status: number): DeviceStatus {
  switch (status) {
    case 0:
      return DeviceStatus.activating;
    case 1:
      return DeviceStatus.active;
    case 2:
      return DeviceStatus.locked;
    case 3:
      return DeviceStatus.completed;
    case 11:
      return DeviceStatus.lock;
    case 12:
      return DeviceStatus.unlocking;
    case 13:
      return DeviceStatus.completed;
    default:
      return DeviceStatus.unknown;
  }
}

async function lockDevice(imei: string, phone: string, message: string) {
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
  logger.log(`🚀 ~ ${imei} ~ lockDevice ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function unlockDevice(imei: string) {
  const data = await sendCommand("/unlock/deliver", {
    registeredIds: [imei],
    unlockPolicy: {},
  });
  logger.log(`🚀 ~ ${imei} ~ unlockDevice ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function sendMessage(imei: string, phone: string, message: string) {
  const data = await sendCommand("/remind/deliver", {
    registeredIds: [imei],
    remindPolicy: {
      title: "Remind",
      content: message,
      contactNumber: formatThaiPhoneToE164(phone),
      showType: 1,
    },
  });
  logger.log(`🚀 ~ ${imei} ~ sendMessage ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function completeDevice(imei: string) {
  const data = await sendCommand("/unbind/reserve", {
    registeredIds: [imei],
  });
  logger.log(`🚀 ~ ${imei} ~ completeDevice ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

export default {
  uploadDevice,
  getDevice,
  lockDevice,
  unlockDevice,
  sendMessage,
  completeDevice,
};
