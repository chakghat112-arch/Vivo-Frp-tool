import {
  AlertTriangle,
  Cpu,
  RefreshCw,
  Smartphone,
  Terminal,
  Usb,
  WifiOff,
} from 'lucide-react';
import type { VivoUsbMonitorState } from '../hooks/useVivoUsbMonitor';
import { VivoConnectionMode } from '../utils/usbDetection';

interface VivoUsbStatusIndicatorProps {
  monitor: VivoUsbMonitorState;
}

interface ModePresentation {
  label: string;
  headline: string;
  subline: string;
  dotColorClass: string;
  accentTextClass: string;
  iconBgClass: string;
}

function getModePresentation(mode: VivoConnectionMode): ModePresentation {
  switch (mode) {
    case VivoConnectionMode.Fastboot:
      return {
        label: 'Fastboot Mode',
        headline: 'Vivo Fastboot Bootloader Connected',
        subline:
          'Active USB Fastboot interface detected. Ready for standard bootloader queries and device verification.',
        dotColorClass: 'bg-emerald-600',
        accentTextClass: 'text-emerald-700',
        iconBgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case VivoConnectionMode.Edl:
      return {
        label: 'EDL 9008 Mode',
        headline: 'Emergency Download Port Connected',
        subline:
          'Low-level hardware download port (QDLoader 9008 / BROM) detected over USB.',
        dotColorClass: 'bg-amber-600',
        accentTextClass: 'text-amber-700',
        iconBgClass: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case VivoConnectionMode.AdbOrOs:
      return {
        label: 'ADB / Android OS Mode',
        headline: 'Vivo Device in Standard OS Mode',
        subline:
          'Handset is currently booted into Android OS rather than Fastboot or EDL mode.',
        dotColorClass: 'bg-blue-600',
        accentTextClass: 'text-blue-700',
        iconBgClass: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case VivoConnectionMode.UnknownUsb:
      return {
        label: 'Unrecognized USB Mode',
        headline: 'USB Device Connected',
        subline:
          'Paired USB device does not advertise a Vivo Fastboot or Qualcomm EDL 9008 interface.',
        dotColorClass: 'bg-slate-500',
        accentTextClass: 'text-slate-700',
        iconBgClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case VivoConnectionMode.Disconnected:
    default:
      return {
        label: 'Disconnected',
        headline: 'Waiting for Vivo USB Connection',
        subline:
          'Connect a Vivo handset in Fastboot or EDL 9008 mode via USB and authorize browser access.',
        dotColorClass: 'bg-slate-300',
        accentTextClass: 'text-slate-600',
        iconBgClass: 'bg-slate-100 text-slate-500 border-slate-200',
      };
  }
}

function ModeIcon({ mode }: { mode: VivoConnectionMode }) {
  switch (mode) {
    case VivoConnectionMode.Fastboot:
      return <Terminal className="h-5 w-5" aria-hidden="true" />;
    case VivoConnectionMode.Edl:
      return <Cpu className="h-5 w-5" aria-hidden="true" />;
    case VivoConnectionMode.AdbOrOs:
      return <Smartphone className="h-5 w-5" aria-hidden="true" />;
    case VivoConnectionMode.UnknownUsb:
      return <Usb className="h-5 w-5" aria-hidden="true" />;
    case VivoConnectionMode.Disconnected:
    default:
      return <WifiOff className="h-5 w-5" aria-hidden="true" />;
  }
}

export function VivoUsbStatusIndicator({
  monitor,
}: VivoUsbStatusIndicatorProps) {
  const {
    isSupported,
    isScanning,
    devices,
    activeDevice,
    selectedDeviceId,
    setSelectedDeviceId,
    overallMode,
    lastCheckedAt,
    errorMessage,
    requestDeviceAccess,
    refreshDevices,
  } = monitor;

  const presentation = getModePresentation(overallMode);
  const isLive = overallMode !== VivoConnectionMode.Disconnected;

  return (
    <section
      id="status-monitor"
      aria-label="Vivo USB Real-Time Connection Indicator"
      className="bg-white border border-slate-200 rounded-xl"
    >
      {/* Primary real-time status header */}
      <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-200 ${presentation.iconBgClass}`}
          >
            <ModeIcon mode={overallMode} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              <span className="inline-flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full ${presentation.dotColorClass} ${
                    isLive ? 'animate-pulse' : ''
                  }`}
                />
                <span className={presentation.accentTextClass}>
                  {presentation.label}
                </span>
              </span>

              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>

              <span className="text-slate-500 text-xs font-mono tabular-nums">
                {isSupported ? 'WebUSB Listener Active' : 'WebUSB Unavailable'}
              </span>

              {lastCheckedAt && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500 text-xs font-mono tabular-nums">
                    Checked {lastCheckedAt}
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              {presentation.headline}
            </h1>

            <p className="mt-1 text-sm text-slate-600 max-w-2xl leading-relaxed">
              {activeDevice ? activeDevice.matchReason : presentation.subline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void refreshDevices()}
            disabled={!isSupported || isScanning}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Bus</span>
          </button>

          <button
            type="button"
            onClick={() => void requestDeviceAccess()}
            disabled={!isSupported}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Usb className="h-4 w-4" aria-hidden="true" />
            <span>Authorize USB Device</span>
          </button>
        </div>
      </div>

      {/* Browser support or permission warning */}
      {(!isSupported || errorMessage) && (
        <div
          role="alert"
          className="px-6 sm:px-8 py-4 border-t border-slate-200 bg-amber-50/70 flex items-start gap-3 text-sm text-amber-900"
        >
          <AlertTriangle
            className="h-4 w-4 text-amber-700 mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            {errorMessage ||
              'Your current browser does not expose the WebUSB API (navigator.usb). Use Google Chrome, Microsoft Edge, or another Chromium-based browser over HTTPS to inspect physical USB devices.'}
          </p>
        </div>
      )}

      {/* Multi-device segmented switcher when >1 authorized device is attached */}
      {devices.length > 1 && (
        <div className="px-6 sm:px-8 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600">
            Attached Authorized Devices ({devices.length})
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {devices.map((device) => {
              const isSelected = device.id === (activeDevice?.id ?? selectedDeviceId);
              return (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => setSelectedDeviceId(device.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {device.productName} ({device.modeLabel})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Hardware mode summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-t border-slate-200">
        <div className="px-6 sm:px-8 py-4 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500">Fastboot State</span>
          <span
            className={`text-sm font-medium tabular-nums ${
              overallMode === VivoConnectionMode.Fastboot
                ? 'text-emerald-700'
                : 'text-slate-500'
            }`}
          >
            {overallMode === VivoConnectionMode.Fastboot ? 'Detected' : 'Standby'}
          </span>
        </div>

        <div className="px-6 sm:px-8 py-4 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500">EDL 9008 State</span>
          <span
            className={`text-sm font-medium tabular-nums ${
              overallMode === VivoConnectionMode.Edl
                ? 'text-amber-700'
                : 'text-slate-500'
            }`}
          >
            {overallMode === VivoConnectionMode.Edl ? 'Detected' : 'Standby'}
          </span>
        </div>

        <div className="px-6 sm:px-8 py-4 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500">Active VID : PID</span>
          <span className="text-sm font-mono font-medium text-slate-900 tabular-nums">
            {activeDevice
              ? `${activeDevice.vendorIdHex}:${activeDevice.productIdHex}`
              : '----:----'}
          </span>
        </div>
      </div>

      {/* Real-time USB device descriptors when connected, or physical setup guidance when empty */}
      <div
        id="usb-descriptors"
        className="border-t border-slate-200 px-6 sm:px-8 py-6"
      >
        {activeDevice ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-semibold text-slate-900">
                USB Hardware Descriptors
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                USB {activeDevice.usbSpecVersion} · Rev {activeDevice.deviceReleaseVersion}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4 py-4 border-y border-slate-200">
              <div>
                <dt className="text-xs text-slate-500">Product Name</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900 truncate">
                  {activeDevice.productName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Manufacturer</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900 truncate">
                  {activeDevice.manufacturerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Serial Number</dt>
                <dd className="mt-1 text-sm font-mono text-slate-900 tabular-nums truncate">
                  {activeDevice.serialNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Vendor Registry</dt>
                <dd className="mt-1 text-sm text-slate-900 truncate">
                  {activeDevice.vendorName}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <h3 className="text-xs font-medium text-slate-500 mb-2.5">
                Enumerated USB Interfaces ({activeDevice.interfaces.length})
              </h3>
              {activeDevice.interfaces.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 pr-4 font-medium">Interface</th>
                        <th className="py-2 px-4 font-medium">Class</th>
                        <th className="py-2 px-4 font-medium">Subclass</th>
                        <th className="py-2 px-4 font-medium">Protocol</th>
                        <th className="py-2 pl-4 font-medium">Descriptor Name</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeDevice.interfaces.map((iface, index) => (
                        <tr
                          key={`${iface.interfaceNumber}-${iface.classCode}-${iface.protocolCode}-${index}`}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 tabular-nums">
                            #{iface.interfaceNumber}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-900 tabular-nums">
                            0x{iface.classCode}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-900 tabular-nums">
                            0x{iface.subclassCode}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-900 tabular-nums">
                            0x{iface.protocolCode}
                          </td>
                          <td className="py-2.5 pl-4 text-xs text-slate-600">
                            {iface.name}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No active USB configuration interfaces reported by the host driver.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Connecting in Fastboot Mode
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Power off the Vivo device completely, hold Volume Down + Power until the Fastboot screen appears, connect the USB data cable, and click Authorize USB Device to pair the bootloader interface (0x2D95 or FF/42/03).
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Connecting in EDL 9008 Mode
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                When the device enumerates as Qualcomm HS-USB QDLoader 9008 (0x05C6:0x9008) or MediaTek Preloader (0x0E8D:0x0003) with a WebUSB-compatible WinUSB driver, authorizing the port enables instant plug/unplug detection.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
