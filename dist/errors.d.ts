import type { MDMQuery } from "./types";
export declare class MDMError extends Error {
    readonly code: string;
    constructor(message: string, code: string);
}
export declare class DeviceNotFoundError extends MDMError {
    readonly query?: MDMQuery;
    constructor(query?: MDMQuery, message?: string);
}
export declare class MultipleDevicesFoundError extends MDMError {
    readonly count: number;
    readonly query?: MDMQuery;
    constructor(count: number, query?: MDMQuery, message?: string);
}
