import type { USBDevice, USBDeviceFilter } from '../types/webusb';

export enum VivoConnectionMode {
  Disconnected = 'disconnected',
  Fastboot = 'fastboot',
  Edl = 'edl',
  AdbOrOs = 'adb_or_os',
  UnknownUsb = 'unknown_usb',
}

export interface DetectedInterfaceSummary {
  interfaceNumber: number;
  classCode: string;
  subclassCode: string;
  protocolCode: string;
  name: string;
}

export interface DetectedVivoDevice {
  id: string;
  mode: VivoConnectionMode;
  modeLabel: string;
  matchReason: string;
  vendorIdHex: string;
  productIdHex: string;
  vendorName: string;
  productName: string;
  manufacturerName: string;
  serialNumber: string;
  usbSpecVersion: string;
  deviceReleaseVersion: string;
  interfaces: DetectedInterfaceSummary[];
  rawDevice: USBDevice;
}

export interface UsbSignatureRule {
  mode: string;
  vendorId: string;
  productId: string;
  interfaceTriplet: string;
  description: string;
}

export const VIVO_VENDOR_ID = 0x2d95;
export const GOOGLE_VENDOR_ID = 0x18d1;
export const QUALCOMM_VENDOR_ID = 0x05c6;
export const MEDIATEK_VENDOR_ID = 0x0e8d;

export const FASTBOOT_INTERFACE_CLASS = 0xff;
export const FASTBOOT_INTERFACE_SUBCLASS = 0x42;
export const FASTBOOT_INTERFACE_PROTOCOL = 0x03;

export const ADB_INTERFACE_PROTOCOL = 0x01;

export const VIVO_USB_REQUEST_FILTERS: USBDeviceFilter[] = [
  // Vivo Vendor ID (Fastboot, ADB, MTP/Diagnostic)
  { vendorId: VIVO_VENDOR_ID },
  // Qualcomm HS-USB QDLoader 9008 (EDL Mode)
  { vendorId: QUALCOMM_VENDOR_ID, productId: 0x9008 },
  // Qualcomm Download / Diagnostic modes
  { vendorId: QUALCOMM_VENDOR_ID, productId: 0x900e },
  { vendorId: QUALCOMM_VENDOR_ID, productId: 0x9006 },
  { vendorId: QUALCOMM_VENDOR_ID, productId: 0x900d },
  // Google / Standard Android Fastboot Bootloader
  { vendorId: GOOGLE_VENDOR_ID, productId: 0xd00d },
  { vendorId: GOOGLE_VENDOR_ID, productId: 0x4ee0 },
  // Generic Android Fastboot USB Interface Descriptor
  {
    classCode: FASTBOOT_INTERFACE_CLASS,
    subclassCode: FASTBOOT_INTERFACE_SUBCLASS,
    protocolCode: FASTBOOT_INTERFACE_PROTOCOL,
  },
  // MediaTek Preloader / BROM (for MediaTek-based Vivo handsets)
  { vendorId: MEDIATEK_VENDOR_ID, productId: 0x0003 },
  { vendorId: MEDIATEK_VENDOR_ID, productId: 0x2000 },
];

export const USB_SIGNATURE_RULES: UsbSignatureRule[] = [
  {
    mode: 'Fastboot Mode',
    vendorId: '0x2D95',
    productId: 'Any / 0xD00D',
    interfaceTriplet: 'FF / 42 / 03',
    description: 'Vivo mobile device exposing standard Android Fastboot bootloader interface.',
  },
  {
    mode: 'Fastboot Mode (Generic)',
    vendorId: '0x18D1',
    productId: '0xD00D / 0x4EE0',
    interfaceTriplet: 'FF / 42 / 03',
    description: 'Standard Google Android Bootloader Fastboot interface descriptor.',
  },
  {
    mode: 'EDL 9008 Mode',
    vendorId: '0x05C6',
    productId: '0x9008',
    interfaceTriplet: 'FF / FF / FF',
    description: 'Qualcomm HS-USB QDLoader 9008 Emergency Download interface.',
  },
  {
    mode: 'EDL Diagnostic / BROM',
    vendorId: '0x05C6 / 0x0E8D',
    productId: '0x9006 / 0x0003',
    interfaceTriplet: 'FF / FF / FF',
    description: 'Qualcomm secondary download port or MediaTek BROM emergency download mode.',
  },
  {
    mode: 'ADB / Normal OS',
    vendorId: '0x2D95',
    productId: 'Device Specific',
    interfaceTriplet: 'FF / 42 / 01',
    description: 'Vivo handset booted into Android OS with USB Debugging (ADB) active.',
  },
];

export function formatHexId(value: number, pad = 4): string {
  return `0x${value.toString(16).toUpperCase().padStart(pad, '0')}`;
}

export function formatByteHex(value: number): string {
  return value.toString(16).toUpperCase().padStart(2, '0');
}

function resolveVendorLabel(vendorId: number): string {
  switch (vendorId) {
    case VIVO_VENDOR_ID:
      return 'vivo Mobile Communication Co., Ltd.';
    case QUALCOMM_VENDOR_ID:
      return 'Qualcomm Incorporated';
    case GOOGLE_VENDOR_ID:
      return 'Google Inc. (Android Bootloader)';
    case MEDIATEK_VENDOR_ID:
      return 'MediaTek Inc.';
    default:
      return `Vendor ${formatHexId(vendorId)}`;
  }
}

function collectInterfaces(device: USBDevice): DetectedInterfaceSummary[] {
  const summaries: DetectedInterfaceSummary[] = [];
  const configs = device.configuration
    ? [device.configuration]
    : device.configurations;

  for (const config of configs) {
    for (const iface of config.interfaces) {
      const alternates = iface.alternates.length > 0 ? iface.alternates : [iface.alternate];
      for (const alt of alternates) {
        summaries.push({
          interfaceNumber: iface.interfaceNumber,
          classCode: formatByteHex(alt.interfaceClass),
          subclassCode: formatByteHex(alt.interfaceSubclass),
          protocolCode: formatByteHex(alt.interfaceProtocol),
          name: alt.interfaceName || 'Standard USB Interface',
        });
      }
    }
  }

  return summaries;
}

export function classifyUsbDevice(device: USBDevice): DetectedVivoDevice {
  const interfaces = collectInterfaces(device);
  const vendorIdHex = formatHexId(device.vendorId);
  const productIdHex = formatHexId(device.productId);

  const hasFastbootInterface = interfaces.some(
    (iface) =>
      iface.classCode === 'FF' &&
      iface.subclassCode === '42' &&
      iface.protocolCode === '03'
  );

  const hasAdbInterface = interfaces.some(
    (iface) =>
      iface.classCode === 'FF' &&
      iface.subclassCode === '42' &&
      iface.protocolCode === '01'
  );

  const productLower = (device.productName || '').toLowerCase();
  const isQualcommEdl =
    device.vendorId === QUALCOMM_VENDOR_ID &&
    (device.productId === 0x9008 ||
      device.productId === 0x900e ||
      device.productId === 0x9006 ||
      productLower.includes('9008') ||
      productLower.includes('qdloader'));

  const isMediatekBrom =
    device.vendorId === MEDIATEK_VENDOR_ID &&
    (device.productId === 0x0003 || device.productId === 0x2000);

  const isFastbootByPidOrName =
    (device.vendorId === VIVO_VENDOR_ID ||
      device.vendorId === GOOGLE_VENDOR_ID ||
      device.vendorId === QUALCOMM_VENDOR_ID) &&
    (device.productId === 0xd00d ||
      device.productId === 0x4ee0 ||
      device.productId === 0x900d ||
      productLower.includes('fastboot') ||
      productLower.includes('bootloader'));

  let mode = VivoConnectionMode.UnknownUsb;
  let modeLabel = 'USB Device Connected';
  let matchReason = 'Connected USB device does not match Fastboot or EDL descriptors.';

  if (isQualcommEdl) {
    mode = VivoConnectionMode.Edl;
    modeLabel = 'EDL 9008 Mode';
    matchReason = `Matched Qualcomm EDL signature (${vendorIdHex}:${productIdHex})`;
  } else if (isMediatekBrom) {
    mode = VivoConnectionMode.Edl;
    modeLabel = 'EDL / BROM Mode';
    matchReason = `Matched MediaTek Preloader / BROM signature (${vendorIdHex}:${productIdHex})`;
  } else if (hasFastbootInterface || isFastbootByPidOrName) {
    mode = VivoConnectionMode.Fastboot;
    modeLabel = 'Fastboot Mode';
    matchReason = hasFastbootInterface
      ? `Matched Fastboot USB interface descriptor (FF/42/03) on ${vendorIdHex}`
      : `Matched Fastboot product descriptor (${vendorIdHex}:${productIdHex})`;
  } else if (hasAdbInterface || device.vendorId === VIVO_VENDOR_ID) {
    mode = VivoConnectionMode.AdbOrOs;
    modeLabel = hasAdbInterface ? 'ADB Mode (Android OS)' : 'Vivo OS / MTP Mode';
    matchReason = hasAdbInterface
      ? `Matched Vivo ADB interface (FF/42/01) on ${vendorIdHex}`
      : `Matched Vivo Vendor ID (${vendorIdHex}) in standard OS mode`;
  }

  const serial = device.serialNumber?.trim() || 'Unavailable';

  return {
    id: `${vendorIdHex}:${productIdHex}:${serial}`,
    mode,
    modeLabel,
    matchReason,
    vendorIdHex,
    productIdHex,
    vendorName: resolveVendorLabel(device.vendorId),
    productName: device.productName?.trim() || 'USB Composite Device',
    manufacturerName: device.manufacturerName?.trim() || resolveVendorLabel(device.vendorId),
    serialNumber: serial,
    usbSpecVersion: `${device.usbVersionMajor}.${device.usbVersionMinor}${
      device.usbVersionSubminor ? `.${device.usbVersionSubminor}` : ''
    }`,
    deviceReleaseVersion: `${device.deviceVersionMajor}.${device.deviceVersionMinor}`,
    interfaces,
    rawDevice: device,
  };
}
