# NODE-MDM

A lightweight Node.js SDK for unified Apple, Android, and Android OEM Mobile Device Management (MDM) services, featuring in-memory caching for authentication tokens and standardized device lifecycle management.

---

## Features

- **Multi-Brand Unified Client**: Connect to multiple Apple and Android MDM platforms via a single entry point (`getMDM`).
- **Apple MDM Support**:
  - `apple` (Ishalou)
  - `apple-chewlabx` (ChewLabX)
  - `apple-mdmlockphone` (MDMLockPhone)
  - `apple-seekdream` (SeekDream)
- **Android MDM Support**:
  - `android` (Default Android MDM)
  - `android-seekdream` (SeekDream Android MDM)
- **Android OEM Direct MDM (`android-oem`)**:
  - Direct manufacturer cloud API integration for Honor (`honor`), Infinix (`infinix`), iQOO (`iqoo`), Nubia (`nubia`), Oppo (`oppo`), Realme (`realme`), Tecno (`tecno`), Vivo (`vivo`), Xiaomi Trustonic (`xiaomi`), and Xiaomi MiGuard (`xiaomii`).
- **Standardized Device Models**: Consistent `MDMDevice` structure and `DeviceStatus` enum across all providers.
- **Typed Error Classes**: Structured `MDMError`, `DeviceNotFoundError`, and `MultipleDevicesFoundError` error types with stable error codes.
- **Structured Logging**: Timestamped single-line `logger` utility (`log`, `warn`, `error`, `formatLine`) for consistent observability.
- **In-Memory Caching**: Automated session and token caching using `node-cache` to reduce latency and redundant authentication calls.
- **Fully Typed**: Written in TypeScript with type definitions bundled.

---

## Requirements

- Node.js >= 18.0.0

---

## Installation

```bash
# Yarn
yarn add chewpichai/node-mdm

# NPM
npm install chewpichai/node-mdm

# PNPM
pnpm add chewpichai/node-mdm
```

---

## Environment Variables

Configure the relevant environment variables according to the providers you intend to use.

### Apple MDM

| Variable | Description | Provider |
| :--- | :--- | :--- |
| `MDM_ISHALOU_URL` | Base API URL | Apple (Ishalou) |
| `MDM_ISHALOU_USERNAME` | Username / Account | Apple (Ishalou) |
| `MDM_ISHALOU_PASSWORD` | Account Password | Apple (Ishalou) |
| `MDM_CHEWLABX_URL` | Base API URL | Apple (ChewLabX) |
| `MDM_CHEWLABX_USERNAME` | Username / Account | Apple (ChewLabX) |
| `MDM_CHEWLABX_PASSWORD` | Account Password | Apple (ChewLabX) |
| `MDM_MDMLOCKPHONE_URL` | Base API URL | Apple (MDMLockPhone) |
| `MDM_MDMLOCKPHONE_APPID` | Client App ID | Apple (MDMLockPhone) |
| `MDM_MDMLOCKPHONE_APPSECRET` | Client App Secret | Apple (MDMLockPhone) |
| `MDM_SEEKDREAM_URL` | Base API URL | Apple (SeekDream) |

> **Note:** SeekDream providers (`apple-seekdream` and `android-seekdream`) only read `MDM_SEEKDREAM_URL` from environment variables; `username`, `password`, and `apiKey` are passed per call via `MDMQuery`.

### Android MDM

| Variable | Description | Provider |
| :--- | :--- | :--- |
| `MDM_ANDROID_URL` | Base API URL | Android (Standard) |
| `MDM_ANDROID_USERNAME` | Username | Android (Standard) |
| `MDM_ANDROID_PASSWORD` | Password | Android (Standard) |
| `MDM_SEEKDREAM_URL` | Base API URL | Android (SeekDream) |

### Android OEM Providers

| Variable | Description | OEM Brand |
| :--- | :--- | :--- |
| `HONOR_APP_ID` | Honor Device Lock App ID | Honor (`honor`) |
| `HONOR_APP_KEY` | Honor Device Lock App Key | Honor (`honor`) |
| `INFINIX_API_KEY` | API authorization key | Infinix / Tecno (`infinix`, `tecno`) |
| `NUBIA_KEY_ID` | Nubia / ZTE VDMS Access Key ID | Nubia (`nubia`) |
| `NUBIA_KEY_SECRET` | Nubia / ZTE VDMS Key Secret | Nubia (`nubia`) |
| `OPPO_CARRIER_CODE` | Carrier code identifier | Oppo (`oppo`) |
| `OPPO_CLIENT_SECRET` | Client secret for signature generation | Oppo (`oppo`) |
| `OPPO_TOKEN` | Access token | Oppo (`oppo`) |
| `REALME_CARRIER_CODE` | Carrier code identifier | Realme (`realme`) |
| `REALME_TOKEN` | Access token | Realme (`realme`) |
| `VIVO_CLIENT_ID` | VTrust Client ID | Vivo / iQOO (`vivo`, `iqoo`) |
| `VIVO_CLIENT_SECRET` | VTrust Client Secret | Vivo / iQOO (`vivo`, `iqoo`) |
| `VIVO_MANUFACTURER` | Manufacturer code | Vivo / iQOO (`vivo`, `iqoo`) |
| `VIVO_AES_KEY` | AES encryption key | Vivo / iQOO (`vivo`, `iqoo`) |
| `VIVO_AES_IV` | AES encryption IV | Vivo / iQOO (`vivo`, `iqoo`) |
| `XIAOMI_API_KEY` | Trustonic Cloud API key | Xiaomi Trustonic (`xiaomi`) |
| `XIAOMI_TENANT_ID` | Trustonic Tenant ID | Xiaomi Trustonic (`xiaomi`) |
| `MI_APP_ID` | Xiaomi IMEI validation App ID | Xiaomi (`xiaomi`, `xiaomii`) |
| `MI_APP_KEY` | Xiaomi IMEI validation App Key | Xiaomi (`xiaomi`, `xiaomii`) |
| `MI_GUARD_APP_ID` | MiGuard App ID | Xiaomi MiGuard (`xiaomii`) |
| `MI_GUARD_ORG_NO` | MiGuard Organization Number | Xiaomi MiGuard (`xiaomii`) |
| `MI_GUARD_PUBLIC_KEY` | MiGuard Public Key | Xiaomi MiGuard (`xiaomii`) |
| `MI_GUARD_PRIVATE_KEY` | MiGuard Private Key (RSA) | Xiaomi MiGuard (`xiaomii`) |
| `MI_GUARD_MI_PUBLIC_KEY` | MiGuard Partner Public Key | Xiaomi MiGuard (`xiaomii`) |

### Example `.env`

```env
# Apple (Ishalou)
MDM_ISHALOU_URL=https://mrsh.ishalou.com/api
MDM_ISHALOU_USERNAME=your_ishalou_username
MDM_ISHALOU_PASSWORD=secret

# Apple (ChewLabX)
MDM_CHEWLABX_URL=https://mdm.chewlabx.com/api
MDM_CHEWLABX_USERNAME=admin
MDM_CHEWLABX_PASSWORD=secret

# Apple (MDMLockPhone)
MDM_MDMLOCKPHONE_URL=https://open.mdmlockphone.com
MDM_MDMLOCKPHONE_APPID=app_id
MDM_MDMLOCKPHONE_APPSECRET=app_secret

# SeekDream (Apple & Android)
MDM_SEEKDREAM_URL=https://openapi.mdm.plus

# Android (Standard)
MDM_ANDROID_URL=https://your-android-mdm.example.com
MDM_ANDROID_USERNAME=admin
MDM_ANDROID_PASSWORD=secret

# Android OEM
HONOR_APP_ID=your_honor_app_id
HONOR_APP_KEY=your_honor_app_key

INFINIX_API_KEY=your_infinix_api_key

NUBIA_KEY_ID=your_nubia_key_id
NUBIA_KEY_SECRET=your_nubia_key_secret

OPPO_CARRIER_CODE=your_oppo_carrier_code
OPPO_CLIENT_SECRET=your_oppo_client_secret
OPPO_TOKEN=your_oppo_token

REALME_CARRIER_CODE=your_realme_carrier_code
REALME_TOKEN=your_realme_token

VIVO_CLIENT_ID=your_vivo_client_id
VIVO_CLIENT_SECRET=your_vivo_client_secret
VIVO_MANUFACTURER=your_vivo_manufacturer
VIVO_AES_KEY=your_vivo_aes_key
VIVO_AES_IV=your_vivo_aes_iv

XIAOMI_API_KEY=your_xiaomi_api_key
XIAOMI_TENANT_ID=your_xiaomi_tenant_id

MI_APP_ID=your_mi_app_id
MI_APP_KEY=your_mi_app_key

MI_GUARD_APP_ID=your_miguard_app_id
MI_GUARD_ORG_NO=your_miguard_org_no
MI_GUARD_PUBLIC_KEY=your_miguard_public_key
MI_GUARD_PRIVATE_KEY=your_miguard_private_key
MI_GUARD_MI_PUBLIC_KEY=your_miguard_mi_public_key
```

---

## Quick Usage

### 1. Apple MDM (Ishalou / MDMLockPhone / ChewLabX / SeekDream)

```ts
import { getMDM } from "node-mdm";

async function main() {
  const mdm = await getMDM({
    brand: "apple", // "apple" | "apple-chewlabx" | "apple-mdmlockphone" | "apple-seekdream"
    applicationId: "APP_12345",
    serialNumber: "DMPTD15QGXQ7",
    // For "apple-seekdream", also pass: username, password, apiKey
  });

  // Fetch device details
  const device = await mdm.getDevice();
  console.log("Device status:", device?.deviceStatus);

  // Enable lost mode
  const [success, commandId] = await mdm.enableLostMode(
    "0812345678",
    "Please return this device to the owner."
  );
  console.log("Lost mode enabled:", success, commandId);

  // Disable lost mode
  await mdm.disableLostMode();
}

main();
```

### 2. Android OEM Direct Integration

```ts
import { getMDM } from "node-mdm";

async function main() {
  const mdm = await getMDM({
    brand: "android-oem",
    subBrand: "vivo", // "honor" | "infinix" | "iqoo" | "nubia" | "oppo" | "realme" | "tecno" | "vivo" | "xiaomi" | "xiaomii"
    imei: "868831089938715",
    serialNumber: "",
    applicationId: "",
  });

  // Query device state
  const device = await mdm.getDevice();
  console.log("OEM Device:", device);

  // Lock device remotely
  await mdm.enableLostMode("0812345678", "Payment overdue. Contact support.");

  // Unlock device
  await mdm.disableLostMode();
}

main();
```

### 3. SeekDream Android MDM

```ts
import { getMDM } from "node-mdm";

async function main() {
  const mdm = await getMDM({
    brand: "android-seekdream",
    serialNumber: "RFGL1139R4Y",
    applicationId: "",
    merchantId: "merchant_01",
    username: "your_seekdream_username",
    password: "your_seekdream_password",
    apiKey: "your_seekdream_api_key",
  });

  const device = await mdm.getDevice();
  console.log("SeekDream Device:", device);
}

main();
```

---

## API Overview

### Factory Function

```ts
getMDM(query: MDMQuery): Promise<IMDM>
```

Resolves and initializes an MDM instance based on `query.brand`.

### `MDMQuery` Parameters

```ts
type MDMQuery = {
  brand:
    | "apple"
    | "android"
    | "android-oem"
    | "android-seekdream"
    | "apple-chewlabx"
    | "apple-mdmlockphone"
    | "apple-seekdream";
  mdmId?: number;
  serialNumber: string;
  applicationId: string;
  merchantId?: string;       // Used by SeekDream
  imei?: string;             // Required for android-oem
  subBrand?: (typeof OEM_BRANDS)[number]; // "honor" | "infinix" | "iqoo" | "nubia" | "oppo" | "realme" | "tecno" | "vivo" | "xiaomi" | "xiaomii"
  productCode?: string;      // Optional for OEM device enrollment (e.g. Realme)
  username?: string;         // Required for apple-seekdream and android-seekdream
  password?: string;         // Required for apple-seekdream and android-seekdream
  apiKey?: string;           // Required for apple-seekdream and android-seekdream
};
```

---

### Unified `IMDM` Interface

All MDM client classes implement the common `IMDM` interface:

| Method | Return Type | Description |
| :--- | :--- | :--- |
| `init()` | `Promise<void>` | Initializes credentials and caches session token. |
| `getDevice()` | `Promise<MDMDevice \| undefined>` | Retrieves standardized device information and status. |
| `enableLostMode(phone, content)` | `Promise<[boolean, number \| undefined]>` | Puts the device in locked/lost mode. |
| `disableLostMode()` | `Promise<[true, number \| undefined] \| [false, string \| undefined]>` | Releases lost/lock mode. |
| `getLocations()` | `Promise<DeviceLocation[]>` | Retrieves GPS location history for the device. |
| `removeMDM(password)` | `Promise<boolean>` | Unenrolls / releases the device from MDM. |
| `removePassword()` | `Promise<boolean>` | Clears device passcode. |
| `hideApp()` | `Promise<[boolean, number \| undefined]>` | Hides client applications on the device. |
| `disableHideApp()` | `Promise<[boolean, number \| string \| undefined]>` | Restores visibility of client applications. |
| `uploadWallpaper(wallpaper)` | `Promise<boolean>` | Uploads wallpaper asset. |
| `setWallpaper(changeable, wallpaperId?)` | `Promise<boolean>` | Applies wallpaper configuration to the device. |
| `getCredit()` | `Promise<{ credit: number }>` | Retrieves account balance / credit quota. |

---

### Provider-Specific Methods

#### `AppleMDM` (Ishalou)
- `getDeviceDetail(deviceId?: number): Promise<MDMDeviceDetail | undefined>`
- `getEscrowKey(): Promise<string | undefined>`
- `refreshLocation(): Promise<boolean>`
- `enableSupervision(): Promise<void>`
- `setPermissions(permissions: DevicePermissions): Promise<boolean>`
- `enableProxy(): Promise<boolean>` / `disableProxy(): Promise<boolean>`
- `enableUSB(): Promise<boolean>` / `disableUSB(): Promise<boolean>`
- `updateOS(): Promise<boolean>`
- `getOperationHistory(): Promise<OperationHistory[]>`
- `getCommand(commandId: number): Promise<Command>`
- `clearCommand(): Promise<boolean>`

#### `AppleChewLabxMDM`
- `getEscrowKey(): Promise<string | undefined>`
- `refreshLocation(): Promise<boolean>`
- `setPermissions(permissions: DevicePermissions): Promise<boolean>`
- `setWallpaper(changeable: boolean, wallpaper?: number | File): Promise<boolean>`
- `enableUSB(): Promise<boolean>` / `disableUSB(): Promise<boolean>`
- `updateOS(): Promise<boolean>`

#### `AppleMDMLockPhoneMDM`
- `getDeviceStatus(): Promise<DeviceStatus>`
- `getEscrowKey(): Promise<string | undefined>`
- `getUSBItunesStatus(): Promise<any>`
- `getHttpProxyStatus(): Promise<any>`
- `getFunctionRestrictions(deviceId: number): Promise<DevicePermissions | undefined>`
- `refreshLocation(): Promise<boolean>`
- `setPermissions(permissions: DevicePermissions): Promise<boolean>`
- `setWallpaper(changeable: boolean, wallpaper?: number | string): Promise<boolean>`
- `enableProxy(): Promise<boolean>` / `disableProxy(): Promise<boolean>`
- `enableUSB(): Promise<boolean>` / `disableUSB(): Promise<boolean>`
- `updateOS(): Promise<boolean>`
- `lockMac(phoneNumber: string, content: string, pin: string): Promise<boolean>`
- `restartDevice(): Promise<boolean>`

#### `AppleSeekDreamMDM`
- `getEscrowKey(): Promise<string | undefined>`
- `refreshLocation(): Promise<boolean>`

> **Note:** `removeMDM`, `hideApp`, `setPermissions`, `enableProxy`, `disableProxy`, `enableUSB`, `disableUSB`, and `updateOS` currently throw `"not_implemented"` on `AppleSeekDreamMDM`.

#### `AndroidMDM`
- `setADB(enabled: boolean): Promise<boolean>`
- `setFactoryReset(enabled: boolean): Promise<boolean>`

#### `AndroidSeekDreamMDM`
- `getWallpapers(): Promise<Wallpaper[]>`
- `reboot(): Promise<boolean>`
- `playSound(): Promise<boolean>`

#### `AndroidOEMMDM`
- `enroll(): Promise<number>` — Registers / uploads device inventory to OEM server.
- `sendMessage(phoneNumber: string, content: string): Promise<boolean>` — Sends notification message to OEM device.

---

## Error Handling

The SDK exports typed error classes for device lookup failures:

| Class | `code` | Extra Properties | Description |
| :--- | :--- | :--- | :--- |
| `MDMError` | `string` | — | Base error class extending `Error`. |
| `DeviceNotFoundError` | `"device_not_found"` | `query?: MDMQuery` | Thrown when no matching device is found. |
| `MultipleDevicesFoundError` | `"multiple_devices_found"` | `count: number`, `query?: MDMQuery` | Thrown when a device lookup matches multiple records. |

> **Note:** Provider `getDevice()` methods catch and log lookup errors and return `undefined`, whereas lower-level methods such as `AppleMDM._getDevice()` rethrow `DeviceNotFoundError` and `MultipleDevicesFoundError`.

---

## Data Models

### `DeviceStatus` Enum

```ts
export enum DeviceStatus {
  unknown = "unknown",
  activating = "activating",
  active = "active",
  completing = "completing",
  completed = "completed",
  lock = "lock",
  locked = "locked",
  unlocking = "unlocking",
  unauthorized = "unauthorized",
  rent = "rent",
}
```

### `MDMDevice`

```ts
export type MDMDevice = {
  id: number;
  deviceStatus: DeviceStatus;
  description: string;
  serialNumber: string;
  activationLockStatus: 0 | 1;
  functionRestrictData: string | null;
  httpProxyStatus: 0 | 1;
  phoneModel: string;
  commandContentList: string[] | null;
  deviceAssignedBy: string;
  color: string | null;
  createTime: string;
  merchantId?: string;
  imei?: string;
  usbItunesStatus: 0 | 1;
  deviceCapacity: string | null;
  osVersion: string | null;
  lastOnlineTime?: string;
};
```

### `DevicePermissions`

```ts
export type DevicePermissions = {
  forceAutomaticDateAndTime: boolean;
  allowFindMyDevice: boolean;
  allowAccountModification: boolean;
  allowUIConfigurationProfileInstallation: boolean;
  allowEnterpriseAppTrust: boolean;
  allowVPNCreation: boolean;
  forceWiFiPowerOn: boolean;
};
```

### Supported OEM Brands

```ts
export const OEM_BRANDS = [
  "honor",
  "infinix",
  "iqoo",
  "nubia",
  "oppo",
  "realme",
  "tecno",
  "vivo",
  "xiaomi",
  "xiaomii",
] as const;
```

| `subBrand` | Underlying OEM API |
| :--- | :--- |
| `honor` | Honor Device Lock |
| `infinix` / `tecno` | Transsion |
| `iqoo` / `vivo` | Vivo VTrust |
| `nubia` | Nubia / ZTE VDMS |
| `oppo` | Oppo |
| `realme` | Realme |
| `xiaomi` | Xiaomi Trustonic |
| `xiaomii` | Xiaomi MiGuard |

---

## TypeScript Usage

All types and classes can be imported directly:

```ts
import {
  getMDM,
  IMDM,
  MDMQuery,
  MDMDevice,
  MDMDeviceDetail,
  DeviceLocation,
  DevicePermissions,
  DeviceStatus,
  Wallpaper,
  MDMError,
  DeviceNotFoundError,
  MultipleDevicesFoundError,
  AppleMDM,
  AppleChewLabxMDM,
  AppleMDMLockPhoneMDM,
  AppleSeekDreamMDM,
  AndroidMDM,
  AndroidSeekDreamMDM,
  AndroidOEMMDM,
  OEM_BRANDS,
  logger,
} from "node-mdm";
```

Type casting when accessing provider-specific methods:

```ts
const mdm = (await getMDM({
  brand: "apple-mdmlockphone",
  applicationId: "APP_123",
  serialNumber: "G2QX5YK677",
})) as AppleMDMLockPhoneMDM;

const escrowKey = await mdm.getEscrowKey();
console.log("Escrow key:", escrowKey);
```

---

## Development

```bash
# Build TypeScript
yarn build

# Watch mode
yarn watch

# Run tests
yarn test
```

---

## License

[MIT](LICENSE)
