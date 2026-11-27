import { useCallback, useEffect, useState } from 'react';
import type { NavigatorWithUSB, USBConnectionEvent } from '../types/webusb';
import {
  classifyUsbDevice,
  type DetectedVivoDevice,
  VIVO_USB_REQUEST_FILTERS,
  VivoConnectionMode,
} from '../utils/usbDetection';

export interface UsbSessionEvent {
  id: string;
  timestamp: string;
  eventType: 'Connected' | 'Disconnected' | 'Authorized';
  modeLabel: string;
  deviceSummary: string;
  vidPid: string;
}

export interface VivoUsbMonitorState {
  isSupported: boolean;
  isScanning: boolean;
  devices: DetectedVivoDevice[];
  activeDevice: DetectedVivoDevice | null;
  selectedDeviceId: string | null;
  setSelectedDeviceId: (id: string) => void;
  overallMode: VivoConnectionMode;
  lastCheckedAt: string | null;
  errorMessage: string | null;
  sessionEvents: UsbSessionEvent[];
  requestDeviceAccess: () => Promise<void>;
  refreshDevices: () => Promise<void>;
  clearSessionEvents: () => void;
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function pickPriorityDevice(devices: DetectedVivoDevice[]): DetectedVivoDevice | null {
  if (devices.length === 0) return null;

  const edl = devices.find((d) => d.mode === VivoConnectionMode.Edl);
  if (edl) return edl;

  const fastboot = devices.find((d) => d.mode === VivoConnectionMode.Fastboot);
  if (fastboot) return fastboot;

  const adb = devices.find((d) => d.mode === VivoConnectionMode.AdbOrOs);
  if (adb) return adb;

  return devices[0];
}

export function useVivoUsbMonitor(): VivoUsbMonitorState {
  const usb =
    typeof navigator !== 'undefined'
      ? (navigator as NavigatorWithUSB).usb
      : undefined;
  const isSupported = Boolean(usb);

  const [devices, setDevices] = useState<DetectedVivoDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(isSupported);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionEvents, setSessionEvents] = useState<UsbSessionEvent[]>([]);

  const recordEvent = useCallback(
    (eventType: UsbSessionEvent['eventType'], classified: DetectedVivoDevice) => {
      const entry: UsbSessionEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatCurrentTime(),
        eventType,
        modeLabel: classified.modeLabel,
        deviceSummary: classified.productName,
        vidPid: `${classified.vendorIdHex}:${classified.productIdHex}`,
      };
      setSessionEvents((prev) => [entry, ...prev].slice(0, 25));
    },
    []
  );

  const refreshDevices = useCallback(async () => {
    if (!usb) {
      setIsScanning(false);
      return;
    }

    setIsScanning(true);
    setErrorMessage(null);

    try {
      const rawDevices = await usb.getDevices();
      const classified = rawDevices.map(classifyUsbDevice);
      setDevices(classified);
      setLastCheckedAt(formatCurrentTime());

      setSelectedDeviceId((currentId) => {
        if (currentId && classified.some((d) => d.id === currentId)) {
          return currentId;
        }
        return pickPriorityDevice(classified)?.id ?? null;
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to enumerate authorized USB devices.';
      setErrorMessage(message);
    } finally {
      setIsScanning(false);
    }
  }, [usb]);

  const requestDeviceAccess = useCallback(async () => {
    if (!usb) {
      setErrorMessage(
        'WebUSB API is unavailable in this browser. Open in a Chromium-based desktop or Android browser over HTTPS.'
      );
      return;
    }

    setErrorMessage(null);

    try {
      const selected = await usb.requestDevice({
        filters: VIVO_USB_REQUEST_FILTERS,
      });
      const classified = classifyUsbDevice(selected);
      recordEvent('Authorized', classified);
      await refreshDevices();
      setSelectedDeviceId(classified.id);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotFoundError') {
        // User dismissed the browser USB device picker without selecting a port
        return;
      }
      if (err instanceof DOMException && err.name === 'SecurityError') {
        setErrorMessage(
          'USB access is blocked by the current browser security or iframe permissions policy. Open the app in its own top-level tab over HTTPS.'
        );
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Failed to request USB device access.';
      setErrorMessage(message);
    }
  }, [usb, recordEvent, refreshDevices]);

  const clearSessionEvents = useCallback(() => {
    setSessionEvents([]);
  }, []);

  useEffect(() => {
    if (!usb) {
      setIsScanning(false);
      return;
    }

    void refreshDevices();

    const handleConnect = (event: USBConnectionEvent) => {
      const classified = classifyUsbDevice(event.device);
      recordEvent('Connected', classified);
      void refreshDevices();
    };

    const handleDisconnect = (event: USBConnectionEvent) => {
      const classified = classifyUsbDevice(event.device);
      recordEvent('Disconnected', classified);
      void refreshDevices();
    };

    usb.addEventListener('connect', handleConnect);
    usb.addEventListener('disconnect', handleDisconnect);

    return () => {
      usb.removeEventListener('connect', handleConnect);
      usb.removeEventListener('disconnect', handleDisconnect);
    };
  }, [usb, refreshDevices, recordEvent]);

  const activeDevice =
    devices.find((d) => d.id === selectedDeviceId) ?? pickPriorityDevice(devices);

  const overallMode = activeDevice
    ? activeDevice.mode
    : VivoConnectionMode.Disconnected;

  return {
    isSupported,
    isScanning,
    devices,
    activeDevice,
    selectedDeviceId,
    setSelectedDeviceId,
    overallMode,
    lastCheckedAt,
    errorMessage,
    sessionEvents,
    requestDeviceAccess,
    refreshDevices,
    clearSessionEvents,
  };
}
