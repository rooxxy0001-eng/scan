import React, { useState } from 'react';
import { 
  Search, 
  Activity, 
  Globe, 
  Shield, 
  Terminal, 
  Cpu, 
  Wifi, 
  AlertCircle,
  CheckCircle2,
  Clock,
  Zap
} from 'lucide-react';
import { motion } from 'motion/react';

// Common ports to scan by default
const COMMON_PORTS = [
  21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 993, 995, 1723, 3306, 3389, 5432, 8080, 8443
];

interface ScanResult {
  port: number;
  status: 'open' | 'closed' | 'timeout';
  duration?: number;
}

interface DNSRecord {
  type: string;
  value?: string;
  address?: string;
  exchange?: string;
  priority?: number;
  [key: string]: any;
}

interface DNSResult {
  target: string;
  ip: string;
  records: DNSRecord[];
}

export default function App() {
  const [target, setTarget] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [portResults, setPortResults] = useState<ScanResult[]>([]);
  const [dnsResult, setDnsResult] = useState<DNSResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ports' | 'dns'>('ports');
  const [scanProgress, setScanProgress] = useState(0);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;

    setIsScanning(true);
    setError(null);
    setPortResults([]);
    setDnsResult(null);
    setScanProgress(0);

    try {
      // 1. DNS Scan
      const dnsResponse = await fetch('/api/scan/dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      const dnsData = await dnsResponse.json();
      if (dnsData.error) throw new Error(dnsData.error);
      setDnsResult(dnsData);

      // 2. Port Scan (in chunks to show progress)
      const chunkSize = 5;
      const results: ScanResult[] = [];
      for (let i = 0; i < COMMON_PORTS.length; i += chunkSize) {
        const chunk = COMMON_PORTS.slice(i, i + chunkSize);
        const portResponse = await fetch('/api/scan/ports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target, ports: chunk }),
        });
        const portData = await portResponse.json();
        results.push(...portData.results);
        setPortResults([...results]);
        setScanProgress(Math.round(((i + chunk.length) / COMMON_PORTS.length) * 100));
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during scanning');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#141414] flex items-center justify-center rounded-sm">
            <Zap className="text-[#E4E3E0] w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tighter uppercase">NetScan Pro</h1>
            <p className="text-[10px] uppercase opacity-50 font-mono">Network Reconnaissance v1.0.4</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-[11px] font-mono uppercase opacity-70">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            System Online
          </div>
          <div>{new Date().toLocaleTimeString()}</div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Control Panel */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <h2 className="font-serif italic text-sm uppercase opacity-50 mb-4 tracking-widest">Target Configuration</h2>
            <form onSubmit={handleScan} className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
                <input
                  type="text"
                  placeholder="DOMAIN OR IP (e.g. google.com)"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="w-full bg-[#F5F5F5] border border-[#141414] py-3 pl-10 pr-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
                />
              </div>
              <button
                type="submit"
                disabled={isScanning || !target}
                className="w-full bg-[#141414] text-[#E4E3E0] py-4 font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-[#2A2A2A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isScanning ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Execute Scan
                  </>
                )}
              </button>
            </form>

            {isScanning && (
              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-[10px] font-mono uppercase opacity-50">
                  <span>Progress</span>
                  <span>{scanProgress}%</span>
                </div>
                <div className="h-1 bg-[#F5F5F5] border border-[#141414] overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#141414]"
                    initial={{ width: 0 }}
                    animate={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            )}
          </section>

          {dnsResult && (
            <section className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
              <h2 className="font-serif italic text-sm uppercase opacity-50 mb-4 tracking-widest">Target Info</h2>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between border-b border-[#141414]/10 pb-2">
                  <span className="opacity-50">Hostname</span>
                  <span className="font-bold">{dnsResult.target}</span>
                </div>
                <div className="flex justify-between border-b border-[#141414]/10 pb-2">
                  <span className="opacity-50">Resolved IP</span>
                  <span className="font-bold text-blue-600">{dnsResult.ip}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-50">Status</span>
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Reachable
                  </span>
                </div>
              </div>
            </section>
          )}

          {error && (
            <div className="bg-red-50 border border-red-900 p-4 flex gap-3 items-start">
              <AlertCircle className="text-red-600 w-5 h-5 shrink-0" />
              <div className="text-xs font-mono text-red-900">
                <p className="font-bold uppercase mb-1">Scan Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Results Display */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="flex border-b border-[#141414]">
            <button
              onClick={() => setActiveTab('ports')}
              className={`px-8 py-4 text-xs font-bold uppercase tracking-widest transition-colors ${
                activeTab === 'ports' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white'
              }`}
            >
              Port Analysis
            </button>
            <button
              onClick={() => setActiveTab('dns')}
              className={`px-8 py-4 text-xs font-bold uppercase tracking-widest transition-colors ${
                activeTab === 'dns' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white'
              }`}
            >
              DNS Records
            </button>
          </div>

          <div className="bg-white border border-[#141414] flex-1 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] overflow-hidden flex flex-col">
            {activeTab === 'ports' ? (
              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-4 p-4 border-b border-[#141414] bg-[#F5F5F5] text-[10px] font-mono uppercase opacity-50">
                  <div>Port</div>
                  <div>Service</div>
                  <div>Status</div>
                  <div className="text-right">Latency</div>
                </div>
                {portResults.length === 0 && !isScanning ? (
                  <div className="p-12 text-center opacity-30 flex flex-col items-center gap-4">
                    <Terminal className="w-12 h-12" />
                    <p className="font-mono text-xs uppercase tracking-widest">Awaiting Scan Execution</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#141414]/10">
                    {portResults.map((res, idx) => (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        key={res.port}
                        className="grid grid-cols-4 p-4 text-sm font-mono hover:bg-[#F5F5F5] transition-colors group"
                      >
                        <div className="font-bold">#{res.port}</div>
                        <div className="opacity-50 text-[11px]">{getServiceName(res.port)}</div>
                        <div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                            res.status === 'open' ? 'bg-emerald-100 text-emerald-700' : 
                            res.status === 'timeout' ? 'bg-amber-100 text-amber-700' : 
                            'bg-red-100 text-red-700'
                          }`}>
                            {res.status}
                          </span>
                        </div>
                        <div className="text-right opacity-50 text-[11px]">
                          {res.duration ? `${res.duration}ms` : '--'}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-12 p-4 border-b border-[#141414] bg-[#F5F5F5] text-[10px] font-mono uppercase opacity-50">
                  <div className="col-span-2">Type</div>
                  <div className="col-span-10">Data</div>
                </div>
                {!dnsResult ? (
                  <div className="p-12 text-center opacity-30 flex flex-col items-center gap-4">
                    <Globe className="w-12 h-12" />
                    <p className="font-mono text-xs uppercase tracking-widest">DNS Data Not Available</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#141414]/10">
                    {dnsResult.records.length > 0 ? (
                      dnsResult.records.map((rec, idx) => (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          key={idx}
                          className="grid grid-cols-12 p-4 text-sm font-mono hover:bg-[#F5F5F5] transition-colors"
                        >
                          <div className="col-span-2 font-bold text-blue-600">{rec.type}</div>
                          <div className="col-span-10 break-all text-[11px]">
                            {renderDNSRecord(rec)}
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="p-8 text-center opacity-50 font-mono text-xs">
                        No public records found for this domain.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Console Log */}
          <div className="bg-[#141414] text-[#E4E3E0] p-4 font-mono text-[10px] h-32 overflow-auto border border-[#141414]">
            <div className="flex items-center gap-2 opacity-50 mb-2">
              <Terminal className="w-3 h-3" />
              <span>SYSTEM_LOG_STREAM</span>
            </div>
            <div className="space-y-1">
              <p className="text-emerald-500">[INIT] NetScan Pro Core initialized successfully.</p>
              <p>[INFO] Ready for target input...</p>
              {isScanning && <p className="animate-pulse">[SCAN] Active reconnaissance in progress on {target}...</p>}
              {portResults.map((res, i) => res.status === 'open' && (
                <p key={i} className="text-emerald-400">[FOUND] Port {res.port} ({getServiceName(res.port)}) is OPEN.</p>
              ))}
              {dnsResult && <p className="text-blue-400">[DNS] Resolution complete for {target}.</p>}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#141414] p-6 text-center">
        <div className="flex justify-center gap-8 mb-4">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase opacity-50">
            <Cpu className="w-3 h-3" />
            <span>Node.js Backend</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase opacity-50">
            <Wifi className="w-3 h-3" />
            <span>TCP/IP Protocol</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase opacity-50">
            <Clock className="w-3 h-3" />
            <span>Real-time Analysis</span>
          </div>
        </div>
        <p className="text-[10px] uppercase opacity-30 font-mono">
          Authorized use only. Network scanning may be restricted by local laws and infrastructure policies.
        </p>
      </footer>
    </div>
  );
}

function getServiceName(port: number): string {
  const services: Record<number, string> = {
    21: 'FTP',
    22: 'SSH',
    23: 'Telnet',
    25: 'SMTP',
    53: 'DNS',
    80: 'HTTP',
    110: 'POP3',
    143: 'IMAP',
    443: 'HTTPS',
    445: 'SMB',
    993: 'IMAPS',
    995: 'POP3S',
    1723: 'PPTP',
    3306: 'MySQL',
    3389: 'RDP',
    5432: 'PostgreSQL',
    8080: 'HTTP-Proxy',
    8443: 'HTTPS-Alt'
  };
  return services[port] || 'Unknown Service';
}

function renderDNSRecord(rec: DNSRecord): string {
  if (rec.type === 'A' || rec.type === 'AAAA') return rec.address || '';
  if (rec.type === 'MX') return `${rec.exchange} (Priority: ${rec.priority})`;
  if (rec.type === 'TXT') return Array.isArray(rec.entries) ? rec.entries.join(' ') : JSON.stringify(rec);
  if (rec.type === 'NS') return rec.value || '';
  if (rec.type === 'CNAME') return rec.value || '';
  return JSON.stringify(rec);
}
