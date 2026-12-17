import {
  DeviceLocation,
  DevicePermissions,
  MDMDevice,
  MDMDeviceDetail,
  MDMQuery,
  OEM_BRANDS,
} from "./types";

export interface IMDM {
  tokenKey: string;
  token: string | null | undefined;
  query: MDMQuery;

  init: () => Promise<void>;

  getDevice: () => Promise<MDMDevice | undefined>;

  enableLostMode: (
    phoneNumber: string,
    content: string
  ) => Promise<[boolean, number | undefined]>;

  disableLostMode: () => Promise<
    [true, number | undefined] | [false, string | undefined]
  >;

  getLocations: () => Promise<DeviceLocation[]>;

  removeMDM: (password: string) => Promise<boolean>;

  removePassword: () => Promise<boolean>;

  hideApp: () => Promise<[boolean, number | undefined]>;

  disableHideApp: () => Promise<[boolean, number | string | undefined]>;

  uploadWallpaper: (wallpaper: string) => Promise<boolean>;

  setWallpaper: (changeable: boolean, wallpaperId?: number) => Promise<boolean>;

  getCredit: () => Promise<{ credit: number }>;
}

import { AndroidMDM } from "./android";
import { AndroidOEMMDM } from "./android-oem";
import { AndroidSeekDreamMDM } from "./android-seekdream";
import { AppleMDM } from "./apple";
import { AppleChewLabxMDM } from "./apple-chewlabx";
import { AppleMDMLockPhoneMDM } from "./apple-mdmlockphone";
import { AppleSeekDreamMDM } from "./apple-seekdream";

export async function getMDM(query: MDMQuery) {
  switch (query.brand) {
    case "apple-chewlabx":
      return await AppleChewLabxMDM.getInstance(query);
    case "android":
      return await AndroidMDM.getInstance(query);
    case "android-seekdream":
      return await AndroidSeekDreamMDM.getInstance(query);
    case "android-oem":
      return await AndroidOEMMDM.getInstance(query);
    case "apple":
      return await AppleMDM.getInstance(query);
    case "apple-mdmlockphone":
      return await AppleMDMLockPhoneMDM.getInstance(query);
    case "apple-seekdream":
      return await AppleSeekDreamMDM.getInstance(query);
    default:
      throw new Error("Invalid brand");
  }
}

export {
  DeviceNotFoundError,
  MDMError,
  MultipleDevicesFoundError,
} from "./errors";
export { logger } from "./lib/logger";
export { DeviceStatus, Wallpaper } from "./types";
export {
  AndroidMDM,
  AndroidOEMMDM,
  AndroidSeekDreamMDM,
  AppleChewLabxMDM,
  AppleMDM,
  AppleMDMLockPhoneMDM,
  AppleSeekDreamMDM,
  DeviceLocation,
  DevicePermissions,
  MDMDevice,
  MDMDeviceDetail,
  MDMQuery,
  OEM_BRANDS,
};
