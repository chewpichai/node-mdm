import * as crypto from "crypto";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { DeviceStatus, MDMDevice } from "../../types";
import { logger } from "../logger";

dayjs.extend(utc);

const BASE_URL = "https://vdmsvn.ztems.com/vdms20/api/north";
const KEY_ID = process.env.NUBIA_KEY_ID;
const KEY_SECRET = process.env.NUBIA_KEY_SECRET;

function getSign(body: string, timestamp: number): string {
  const raw = `accessKeyId=${KEY_ID}&timestamp=${timestamp}&body=${body}&${KEY_SECRET}`;
  return crypto.createHash("md5").update(raw, "utf8").digest("hex");
}

async function sendCommand(
  path: string,
  body: Record<string, unknown> | Array<any>
) {
  const url = `${BASE_URL}${path}`;
  const timestamp = Date.now();
  const response = await fetch(url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "Content-Type": "application/json",
      "x-access-key-id": KEY_ID,
      "x-api-timestamp": timestamp.toString(),
      "x-api-signature": getSign(JSON.stringify(body), timestamp),
    },
  });
  const data = await response.json();
  return data;
}

async function uploadDevice(imei: string): Promise<number> {
  let data = await sendCommand("/enroll", [{ imei }]);
  logger.log(`🚀 ~ ${imei} ~ uploadDevice ~ data:`, data);
  return data.message.toLowerCase() === "success" ? 200 : data.code;
}

async function getDevice(imei: string): Promise<MDMDevice | undefined> {
  const data = await sendCommand("/get-model", { imei });
  logger.log(`🚀 ~ ${imei} ~ getDevice ~ data:`, data);
  if (
    data.message.toLowerCase() !== "success" ||
    !data.messageBody ||
    Object.keys(data.messageBody).length === 0
  )
    return;

  return {
    id: 0,
    deviceStatus: await getDeviceStatus(imei),
    phoneModel: data.messageBody.model,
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
    createTime: dayjs().format("YYYYMMDDHHmmss"),
  };
}

async function getDeviceStatus(imei: string): Promise<DeviceStatus> {
  const data = await sendCommand("/get-status", { imei });
  logger.log(`🚀 ~ ${imei} ~ getDeviceStatus ~ data:`, data);
  if (
    data.message.toLowerCase() !== "success" ||
    !data.messageBody ||
    Object.keys(data.messageBody).length === 0
  )
    return DeviceStatus.unknown;

  const { activeStatus, lockPhoneStatus } = data.messageBody;
  if (activeStatus === "InControlling") return DeviceStatus.activating;

  if (activeStatus === "InControll" && lockPhoneStatus === "Unlocked")
    return DeviceStatus.active;

  if (activeStatus === "InControll" && lockPhoneStatus === "Locked")
    return DeviceStatus.locked;

  if (activeStatus === "DeControll") return DeviceStatus.completed;

  return DeviceStatus.unknown;
}

async function lockDevice(imei: string, phone: string, message: string) {
  const data = await sendCommand("/lock", {
    imei,
    lockInfoList: [{ type: "LOCK_PHONE" }],
  });
  logger.log(`🚀 ~ ${imei} ~ lockDevice ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function unlockDevice(imei: string) {
  const data = await sendCommand("/unlock", {
    imei,
    lockInfoList: [{ type: "LOCK_PHONE" }],
  });
  logger.log(`🚀 ~ ${imei} ~ unlockDevice ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function sendMessage(imei: string, phone: string, message: string) {
  const data = await sendCommand("/alert", {
    imei,
    alertMessage: message,
  });
  logger.log(`🚀 ~ ${imei} ~ sendMessage ~ data:`, data);
  return data.message.toLowerCase() === "success";
}

async function completeDevice(imei: string) {
  const data = await sendCommand("/deregister", [{ imei }]);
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
