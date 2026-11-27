import { useCallback, useMemo, useState } from 'react';
import { ShieldCheck, Cpu, WifiOff } from 'lucide-react';
import {
  analyzeAndSanitize,
  downloadSanitizedFile,
  SAMPLE_CSV_TEXT,
  SAMPLE_INCIDENT_TEXT,
} from './engine';
import { createAuditEntry } from './engine/auditLogger';
import { Sidebar, type NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ScannerView } from './components/ScannerView';
import { ComparisonView } from './components/ComparisonView';
import { AuditLogView } from './components/AuditLogView';
import { WorkflowPipeline } from './components/WorkflowPipeline';
import { SuccessAnimationBanner } from './components/SuccessAnimationBanner';
import type {
  AuditLogEntry,
  FileFormat,
  RedactionMode,
  ScanResult,
} from './types/pii';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [inputText, setInputText] = useState<string>('');
  const [format, setFormat] = useState<FileFormat>('txt');
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [redactionMode, setRedactionMode] = useState<RedactionMode>('partial');
  const [hasExported, setHasExported] = useState(false);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  const [successAnimationKey, setSuccessAnimationKey] = useState(0);

  // Committed snapshot for the currently analyzed text (originalText stays immutable)
  const [analyzedSource, setAnalyzedSource] = useState<{
    text: string;
    format: FileFormat;
  } | null>(null);

  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);

  const appendAudit = useCallback((entry: AuditLogEntry) => {
    setAuditLog((prev) => [entry, ...prev]);
  }, []);

  // Recomputes redaction immediately whenever analyzedSource or redactionMode changes
  const analysis = useMemo(() => {
    if (!analyzedSource) return null;
    return analyzeAndSanitize(analyzedSource.text, analyzedSource.format, redactionMode);
  }, [analyzedSource, redactionMode]);

  const scanResult: ScanResult | null = analysis?.scanResult ?? null;
  const redactedOutput = analysis?.redactedOutput ?? null;

  const runScanOnPayload = useCallback(
    (text: string, targetFormat: FileFormat, reason: 'manual' | 'sample' | 'import') => {
      if (!text.trim()) return;
      const result = analyzeAndSanitize(text, targetFormat, redactionMode);
      setAnalyzedSource({ text, format: targetFormat });
      setHasExported(false);
      setShowSuccessBanner(true);
      setSuccessAnimationKey((k) => k + 1);

      appendAudit(
        createAuditEntry(
          'SCAN_COMPLETED',
          `Completed ${targetFormat.toUpperCase()} scan (${reason}): ${result.scanResult.totalDetections} PII entities detected, risk ${result.scanResult.riskLevel} (${result.scanResult.riskScore}/100).`,
          {
            mode: redactionMode,
            fileFormat: targetFormat,
            totalDetections: result.scanResult.totalDetections,
            redactionCount: result.redactedOutput.redactionCount,
            counts: result.scanResult.counts,
            rejectedCreditCards: result.scanResult.rejectedCreditCardCandidates,
          }
        )
      );
    },
    [redactionMode, appendAudit]
  );

  const handleAnalyze = () => {
    runScanOnPayload(inputText, format, 'manual');
  };

  const handleLoadSampleTxt = () => {
    setInputText(SAMPLE_INCIDENT_TEXT);
    setFormat('txt');
    setSourceFileName('incident-sample.txt');
    appendAudit(
      createAuditEntry('SAMPLE_LOADED', 'Loaded built-in incident ticket TXT sample.', {
        fileFormat: 'txt',
      })
    );
    runScanOnPayload(SAMPLE_INCIDENT_TEXT, 'txt', 'sample');
  };

  const handleLoadSampleCsv = () => {
    setInputText(SAMPLE_CSV_TEXT);
    setFormat('csv');
    setSourceFileName('kyc-export-sample.csv');
    appendAudit(
      createAuditEntry('SAMPLE_LOADED', 'Loaded built-in KYC export CSV sample.', {
        fileFormat: 'csv',
      })
    );
    runScanOnPayload(SAMPLE_CSV_TEXT, 'csv', 'sample');
  };

  const handleLoadSampleAndScan = () => {
    handleLoadSampleTxt();
  };

  const handleLoadCsvSampleAndScan = () => {
    handleLoadSampleCsv();
  };

  const handleImportFile = (file: File) => {
    const detectedFormat: FileFormat = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'txt';
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setInputText(content);
      setFormat(detectedFormat);
      setSourceFileName(file.name);
      appendAudit(
        createAuditEntry(
          'FILE_IMPORTED',
          `Imported local ${detectedFormat.toUpperCase()} file "${file.name}" (${file.size} bytes).`,
          {
            fileName: file.name,
            fileFormat: detectedFormat,
          }
        )
      );
      runScanOnPayload(content, detectedFormat, 'import');
    };
    reader.readAsText(file);
  };

  const handleModeChange = (nextMode: RedactionMode) => {
    if (nextMode === redactionMode) return;
    setRedactionMode(nextMode);
    if (analyzedSource) {
      setShowSuccessBanner(true);
      setSuccessAnimationKey((k) => k + 1);
    }
    appendAudit(
      createAuditEntry(
        'MODE_CHANGED',
        `Switched redaction policy to ${nextMode.toUpperCase()}.`,
        {
          mode: nextMode,
          redactionCount: scanResult?.totalDetections ?? 0,
        }
      )
    );
  };

  const handleDownload = (targetFormat: FileFormat) => {
    if (!analyzedSource) return;
    const outputForFormat = analyzeAndSanitize(
      analyzedSource.text,
      targetFormat,
      redactionMode
    ).redactedOutput;

    const downloadedName = downloadSanitizedFile(
      outputForFormat.sanitizedText,
      targetFormat,
      sourceFileName
    );
    setHasExported(true);

    appendAudit(
      createAuditEntry(
        'FILE_DOWNLOADED',
        `Exported sanitized ${targetFormat.toUpperCase()} file "${downloadedName}" using ${redactionMode.toUpperCase()} mode.`,
        {
          fileName: downloadedName,
          fileFormat: targetFormat,
          mode: redactionMode,
          redactionCount: outputForFormat.redactionCount,
        }
      )
    );
  };

  const handleClearAllData = () => {
    setInputText('');
    setSourceFileName(null);
    setAnalyzedSource(null);
    setHasExported(false);
    setShowSuccessBanner(false);
    appendAudit(
      createAuditEntry(
        'DATA_CLEARED',
        'Purged active input payload, scan detections, and in-memory redaction buffers.'
      )
    );
  };

  const handleClearAuditLog = () => {
    setAuditLog([]);
  };

  return (
    <div className="ps-grid-bg flex min-h-screen flex-col overflow-x-hidden text-slate-100 lg:flex-row">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        totalDetections={scanResult?.totalDetections ?? 0}
        auditCount={auditLog.length}
        redactionMode={redactionMode}
        onClearAll={handleClearAllData}
        hasData={Boolean(inputText || analyzedSource)}
        mobileOpen={mobileOpen}
        onToggleMobile={() => setMobileOpen((o) => !o)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Status Bar */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070B18]/88 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-3 py-1 font-semibold text-emerald-300">
                <WifiOff className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Offline Engine Active</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-3 py-1 font-semibold text-purple-200">
                <Cpu className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>In-Browser RAM Only</span>
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-[#00D9FF]" />
              <span>Luhn-Verified • Zero External APIs</span>
            </div>
          </div>
        </header>

        {/* Workflow Pipeline Strip: Upload -> Detect -> Classify -> Sanitize -> Export */}
        <WorkflowPipeline
          hasInput={Boolean(inputText.trim())}
          hasScan={Boolean(scanResult)}
          totalDetections={scanResult?.totalDetections ?? 0}
          hasSanitized={Boolean(redactedOutput)}
          hasExported={hasExported}
          onNavigate={setActiveTab}
        />

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-4 sm:p-8">
          {showSuccessBanner && scanResult && (
            <SuccessAnimationBanner
              key={successAnimationKey}
              visible={showSuccessBanner}
              totalDetections={scanResult.totalDetections}
              rejectedCount={scanResult.rejectedCreditCardCandidates}
              mode={redactionMode}
              onDismiss={() => setShowSuccessBanner(false)}
              onOpenComparison={() => {
                setShowSuccessBanner(false);
                setActiveTab('comparison');
              }}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              scanResult={scanResult}
              redactedOutput={redactedOutput}
              redactionCount={redactedOutput?.redactionCount ?? 0}
              redactionMode={redactionMode}
              onChangeMode={handleModeChange}
              onNavigate={setActiveTab}
              onLoadSampleAndScan={handleLoadSampleAndScan}
              onLoadCsvSampleAndScan={handleLoadCsvSampleAndScan}
            />
          )}

          {activeTab === 'scanner' && (
            <ScannerView
              inputText={inputText}
              onChangeInputText={setInputText}
              format={format}
              onChangeFormat={setFormat}
              sourceFileName={sourceFileName}
              redactionMode={redactionMode}
              onChangeMode={handleModeChange}
              scanResult={scanResult}
              redactedOutput={redactedOutput}
              onAnalyze={handleAnalyze}
              onLoadSampleTxt={handleLoadSampleTxt}
              onLoadSampleCsv={handleLoadSampleCsv}
              onImportFile={handleImportFile}
              onDownload={handleDownload}
              onClearAll={handleClearAllData}
              onOpenComparison={() => setActiveTab('comparison')}
            />
          )}

          {activeTab === 'comparison' && (
            <ComparisonView
              format={analyzedSource?.format ?? format}
              redactionMode={redactionMode}
              onChangeMode={handleModeChange}
              scanResult={scanResult}
              redactedOutput={redactedOutput}
              onDownload={handleDownload}
            />
          )}

          {activeTab === 'audit' && (
            <AuditLogView entries={auditLog} onClearLog={handleClearAuditLog} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
