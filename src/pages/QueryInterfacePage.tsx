import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  MULTILINGUAL_SAMPLE_PROMPTS,
  SUPPORTED_LANGUAGES,
} from '../data/languages';
import { SAMPLE_DATABASES, SAMPLE_MODELS } from '../data/sampleData';
import type {
  DatabaseId,
  LanguageCode,
  ModelId,
  RecentQueryLog,
} from '../types';

interface QueryInterfacePageProps {
  initialPrompt?: string;
  initialDatabase?: DatabaseId | 'all';
  initialEntry?: RecentQueryLog | null;
  onHistoryUpdated: (history: RecentQueryLog[]) => void;
  onDeleteHistory: (id: string) => void;
  sessionLogs: RecentQueryLog[];
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function QueryInterfacePage({
  initialPrompt = '',
  initialDatabase = 'all',
  initialEntry = null,
  onHistoryUpdated,
  onDeleteHistory,
  sessionLogs,
}: QueryInterfacePageProps) {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>('auto');
  const [targetDb, setTargetDb] = useState<DatabaseId | 'all'>(initialDatabase);
  const [selectedModelId, setSelectedModelId] = useState<ModelId>('mm-pro');
  const [prompt, setPrompt] = useState(
    initialEntry?.prompt || initialPrompt || '',
  );
  const [activeResult, setActiveResult] = useState<RecentQueryLog | null>(initialEntry);
  const [resultView, setResultView] = useState<'table' | 'json'>('table');
  const [copied, setCopied] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const selectedModel =
    SAMPLE_MODELS.find((m) => m.id === selectedModelId) ?? SAMPLE_MODELS[0];
  const selectedLangOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (initialEntry) {
      setActiveResult(initialEntry);
      setPrompt(initialEntry.prompt);
      setTargetDb(initialEntry.database);
      setError('');
      return;
    }
    if (initialPrompt) {
      setPrompt(initialPrompt);
      setTargetDb(initialDatabase);
      setError('');
    }
  }, [initialEntry, initialPrompt, initialDatabase]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const transcribeBlob = async (blob: Blob) => {
    setIsTranscribing(true);
    setError('');
    try {
      const buffer = await blob.arrayBuffer();
      const audioBase64 = arrayBufferToBase64(buffer);
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || 'audio/webm',
          languageLabel: selectedLangOption.label,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not transcribe audio. Please try again.');
        return;
      }
      if (typeof data.transcript === 'string' && data.transcript.trim()) {
        setPrompt(data.transcript.trim());
      }
    } catch {
      setError('Network error while transcribing speech. Please try again.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleToggleRecording = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      stopTimer();
      setIsRecording(false);
      return;
    }

    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Please type your request instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          void transcribeBlob(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      setError('Microphone access was blocked. Allow microphone permission to speak, or type in your language below.');
    }
  };

  const handleRunQuery = async (overrideText?: string, overrideDb?: DatabaseId | 'all') => {
    const queryText = (overrideText ?? prompt).trim();
    const dbTarget = overrideDb ?? targetDb;

    if (!queryText) {
      setError('Please speak or type your question in Tamil, Hindi, Telugu, Malayalam, or English.');
      return;
    }

    setError('');
    setIsRunning(true);
    if (overrideText !== undefined) setPrompt(overrideText);
    if (overrideDb !== undefined) setTargetDb(overrideDb);

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: queryText,
          languageLabel: selectedLangOption.label,
          targetDatabase: dbTarget,
          modelLabel: selectedModel.name,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not process your request. Please try again.');
        return;
      }
      if (data.entry) {
        setActiveResult(data.entry as RecentQueryLog);
      }
      if (Array.isArray(data.history)) {
        onHistoryUpdated(data.history as RecentQueryLog[]);
      }
    } catch {
      setError('Unable to reach the server. Please verify the app is running and try again.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleClear = () => {
    setPrompt('');
    setActiveResult(null);
    setError('');
  };

  const handleCopy = async () => {
    if (!activeResult?.mongoCode) return;
    try {
      await navigator.clipboard.writeText(activeResult.mongoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSpeakSummary = async (textToSpeak: string, detectedLang?: string) => {
    if (!textToSpeak) return;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setIsSpeaking(true);
    setError('');

    const langMatch = SUPPORTED_LANGUAGES.find(
      (l) => l.label.toLowerCase() === (detectedLang ?? '').toLowerCase(),
    );
    const ttsLanguage = langMatch?.ttsLanguage || selectedLangOption.ttsLanguage || 'en-IN';

    try {
      const response = await fetch('/api/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak, ttsLanguage }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Audio playback is unavailable right now.');
        return;
      }
      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      activeAudioRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play();
    } catch {
      setError('Could not play audio response.');
      setIsSpeaking(false);
    }
  };

  const handleLoadHistoryItem = (entry: RecentQueryLog) => {
    setPrompt(entry.prompt);
    setTargetDb(entry.database);
    setActiveResult(entry);
    setError('');
  };

  const visibleSamples =
    selectedLang === 'auto'
      ? MULTILINGUAL_SAMPLE_PROMPTS
      : MULTILINGUAL_SAMPLE_PROMPTS.filter((s) => s.languageCode === selectedLang);

  const resultRows = activeResult?.results ?? [];
  const resultColumns = resultRows.length > 0 ? Object.keys(resultRows[0]) : [];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
          Voice & Multilingual Query Interface
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          Speak or type your question in Tamil, Hindi, Telugu, Malayalam, or English. The
          assistant translates it to English, writes the MongoDB code, fetches the matching
          database output, reads the answer aloud, and saves everything to history.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
            <div className="space-y-3">
              <div
                role="group"
                aria-label="Language selection"
                className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E2A4A] bg-[#0B1124] p-1 w-fit max-w-full"
              >
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = selectedLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setSelectedLang(lang.code)}
                      aria-pressed={active}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                        active
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      {lang.nativeLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="model-select"
                  value={selectedModelId}
                  onChange={(e) => setSelectedModelId(e.target.value as ModelId)}
                  aria-label="Select query engine"
                  className="rounded-lg border border-[#222F57] bg-[#0B1124] px-3 py-1.5 text-xs text-violet-200 focus:border-violet-500 focus:outline-none min-h-[38px] cursor-pointer"
                >
                  {SAMPLE_MODELS.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
                <select
                  id="target-database-select"
                  value={targetDb}
                  onChange={(e) => setTargetDb(e.target.value as DatabaseId | 'all')}
                  aria-label="Target database"
                  className="rounded-lg border border-[#222F57] bg-[#0B1124] px-3 py-1.5 text-xs text-slate-100 focus:border-violet-500 focus:outline-none min-h-[38px] cursor-pointer"
                >
                  <option value="all">Auto-route (All 6 DBs)</option>
                  {SAMPLE_DATABASES.map((db) => (
                    <option key={db.id} value={db.id}>
                      {db.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="nl-query-input" className="sr-only">
                Speak or type your question in Tamil, Hindi, Telugu, Malayalam, or English
              </label>
              <textarea
                id="nl-query-input"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleRunQuery();
                  }
                }}
                rows={3}
                placeholder="Type or tap Speak in தமிழ், हिन्दी, తెలుగు, മലയാളം, or English..."
                className="w-full resize-y rounded-lg border border-[#222F57] bg-[#0B1124] p-4 text-base leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            {error ? (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-300">
                {error}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void handleToggleRecording()}
                disabled={isTranscribing || isRunning}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors min-h-[44px] cursor-pointer disabled:opacity-60 ${
                  isRecording
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'border border-violet-500/50 bg-violet-600/15 text-violet-200 hover:bg-violet-600/25'
                }`}
              >
                {isTranscribing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Transcribing...</span>
                  </>
                ) : isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    <span>Stop Recording ({recordingSeconds}s)</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Speak</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isRunning || isTranscribing}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#222F57] bg-[#0B1124] px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-[#161F3E] hover:text-slate-100 transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRunQuery()}
                  disabled={isRunning || isTranscribing}
                  className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-500 transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Translating & Running...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Translate & Run</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {activeResult ? (
            <div className="space-y-6">
              {/* Step 1: English Translation & Plain Answer */}
              <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-violet-300">
                      Step 1 · English Translation
                    </p>
                    <p className="mt-2 text-lg font-medium text-slate-100 leading-snug">
                      {activeResult.englishTranslation || activeResult.prompt}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Original ({activeResult.detectedLanguage || 'Detected'}):{' '}
                      <span className="text-slate-300">{activeResult.prompt}</span>
                    </p>
                  </div>

                  {(activeResult.nativeSummary || activeResult.plainSummary) && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleSpeakSummary(
                          activeResult.nativeSummary || activeResult.plainSummary || '',
                          activeResult.detectedLanguage,
                        )
                      }
                      disabled={isSpeaking}
                      className="inline-flex items-center gap-2 self-start rounded-lg border border-[#222F57] bg-[#0B1124] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#161F3E] transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer disabled:opacity-60"
                    >
                      {isSpeaking ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-300" />
                          <span>Playing...</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-violet-300" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {(activeResult.nativeSummary || activeResult.plainSummary) && (
                  <div className="mt-4 border-t border-[#1E2A4A] pt-4 space-y-2 text-sm">
                    {activeResult.nativeSummary &&
                      activeResult.nativeSummary !== activeResult.plainSummary && (
                        <p className="text-slate-100 leading-relaxed">
                          {activeResult.nativeSummary}
                        </p>
                      )}
                    {activeResult.plainSummary && (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {activeResult.plainSummary}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2: Generated MongoDB Code */}
              <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-violet-300">
                      Step 2 · Generated MongoDB Code
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {activeResult.database}.{activeResult.collection} ·{' '}
                      {activeResult.model || selectedModel.name} ·{' '}
                      <span className="font-mono tabular-nums">{activeResult.latencyMs} ms</span>
                    </p>
                  </div>
                  {activeResult.mongoCode && (
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="inline-flex items-center gap-2 self-start rounded-lg border border-[#222F57] bg-[#0B1124] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#161F3E] transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-teal-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <pre className="mt-4 overflow-x-auto rounded-lg bg-[#070B19] p-4 font-mono text-xs leading-6 text-violet-100">
                  <code>
                    {activeResult.mongoCode ||
                      `db.getSiblingDB("${activeResult.database}").${activeResult.collection}.find()`}
                  </code>
                </pre>
              </div>

              {/* Step 3: Database Output */}
              <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D]">
                <div className="flex flex-col gap-3 border-b border-[#1E2A4A] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div>
                    <p className="text-xs font-medium text-violet-300">
                      Step 3 · Database Output
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      {resultRows.length} matching {resultRows.length === 1 ? 'record' : 'records'} · Saved to history
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Results view mode"
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-[#1E2A4A] bg-[#0B1124] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setResultView('table')}
                      aria-pressed={resultView === 'table'}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        resultView === 'table'
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      Table View
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultView('json')}
                      aria-pressed={resultView === 'json'}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        resultView === 'json'
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      JSON View
                    </button>
                  </div>
                </div>

                {resultRows.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-400">
                    No records matched this query in {activeResult.database}.{activeResult.collection}.
                  </div>
                ) : resultView === 'table' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                          {resultColumns.map((col) => (
                            <th key={col} className="px-5 py-3 font-mono whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E2A4A]">
                        {resultRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-[#141D3A]/60 transition-colors">
                            {resultColumns.map((col) => {
                              const value = row[col];
                              const formatted =
                                value === undefined
                                  ? '—'
                                  : typeof value === 'object'
                                    ? JSON.stringify(value)
                                    : String(value);
                              const isNumeric = typeof value === 'number';
                              return (
                                <td
                                  key={col}
                                  className={`px-5 py-3 text-xs text-slate-200 ${
                                    isNumeric ? 'font-mono tabular-nums' : ''
                                  }`}
                                >
                                  {formatted}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-5 sm:p-6">
                    <pre className="overflow-x-auto rounded-lg bg-[#070B19] p-4 font-mono text-xs leading-6 text-slate-200">
                      <code>{JSON.stringify(resultRows, null, 2)}</code>
                    </pre>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-200">
                Ask anything in your own language
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                Tap Speak or pick a sample prompt in Tamil, Hindi, Telugu, Malayalam, or English on the right to see the English translation, MongoDB code, and database output.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-100">
              Try in Your Language
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              One tap translates, writes code, and fetches output
            </p>
            <div className="mt-4 max-h-[380px] divide-y divide-[#1E2A4A] overflow-y-auto pr-1">
              {visibleSamples.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => void handleRunQuery(sample.nativeText, sample.database)}
                  className="block w-full py-3.5 text-left hover:bg-[#141D3A]/60 -mx-2 px-2 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <p className="text-xs font-medium text-violet-300">
                    {sample.languageName} · {sample.nativeLabel}
                  </p>
                  <p className="mt-1 text-sm text-slate-100 leading-snug">
                    {sample.nativeText}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{sample.englishHint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-100">
              Step 4 · Saved History ({sessionLogs.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Every query is saved with translation, code, and output
            </p>
            <div className="mt-4 max-h-[360px] divide-y divide-[#1E2A4A] overflow-y-auto pr-1">
              {sessionLogs.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No saved queries yet.
                </p>
              ) : (
                sessionLogs.slice(0, 15).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-2 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadHistoryItem(entry)}
                      className="min-w-0 flex-1 text-left hover:text-violet-300 transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-slate-100 line-clamp-2 leading-relaxed">
                        {entry.prompt}
                      </p>
                      {entry.englishTranslation &&
                        entry.englishTranslation !== entry.prompt && (
                          <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                            {entry.englishTranslation}
                          </p>
                        )}
                      <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                        {entry.detectedLanguage ? `${entry.detectedLanguage} · ` : ''}
                        {entry.database} · {entry.matchedRows}{' '}
                        {entry.matchedRows === 1 ? 'row' : 'rows'} · {entry.timestamp}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHistory(entry.id)}
                      aria-label={`Delete history item "${entry.prompt}"`}
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-[#161F3E] hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
