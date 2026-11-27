import { Trash2, Usb } from 'lucide-react';
import { VivoUsbStatusIndicator } from './components/VivoUsbStatusIndicator';
import { useVivoUsbMonitor } from './hooks/useVivoUsbMonitor';
import { USB_SIGNATURE_RULES } from './utils/usbDetection';

export default function App() {
  const monitor = useVivoUsbMonitor();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#status-monitor"
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Vivo USB Monitor
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#status-monitor"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Connection Status
            </a>
            <a
              href="#usb-descriptors"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              USB Descriptors
            </a>
            <a
              href="#signature-matrix"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Mode Signatures
            </a>
            <a
              href="#event-log"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Event Log
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void monitor.requestDeviceAccess()}
              disabled={!monitor.isSupported}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Usb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pair Device</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Primary Component: Real-Time Vivo Fastboot / EDL Status Indicator */}
        <VivoUsbStatusIndicator monitor={monitor} />

        {/* Hardware Signature Reference Matrix */}
        <section
          id="signature-matrix"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-6 sm:px-8 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Supported USB Mode Signatures
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Hardware Vendor ID, Product ID, and USB interface triplets evaluated in real time.
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              5 Hardware Profiles
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6 sm:pl-8">Detected Mode</th>
                  <th className="py-3 px-4">Vendor ID</th>
                  <th className="py-3 px-4">Product ID</th>
                  <th className="py-3 px-4">Interface (Cls/Sub/Prot)</th>
                  <th className="py-3 px-6 sm:pr-8">Classification Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {USB_SIGNATURE_RULES.map((rule) => (
                  <tr key={rule.mode} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 sm:pl-8 font-medium text-slate-900 whitespace-nowrap">
                      {rule.mode}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {rule.vendorId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {rule.productId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {rule.interfaceTriplet}
                    </td>
                    <td className="py-3.5 px-6 sm:pr-8 text-slate-600 text-xs sm:text-sm">
                      {rule.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live WebUSB Session Event Log */}
        <section
          id="event-log"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-6 sm:px-8 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Real-Time USB Connection Events
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Live plug, unplug, and authorization events captured from navigator.usb during this session.
              </p>
            </div>

            {monitor.sessionEvents.length > 0 && (
              <button
                type="button"
                onClick={monitor.clearSessionEvents}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            )}
          </div>

          {monitor.sessionEvents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6 sm:pl-8">Timestamp</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Device</th>
                    <th className="py-3 px-6 sm:pr-8 text-right">VID : PID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {monitor.sessionEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-6 sm:pl-8 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {event.timestamp}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {event.eventType}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {event.modeLabel}
                      </td>
                      <td className="py-3 px-4 text-slate-600 truncate max-w-xs">
                        {event.deviceSummary}
                      </td>
                      <td className="py-3 px-6 sm:pr-8 font-mono text-xs text-slate-700 tabular-nums text-right whitespace-nowrap">
                        {event.vidPid}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 sm:px-8 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No USB connection events recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Plug in or unplug an authorized Vivo device to log live connect and disconnect events from your hardware bus.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
