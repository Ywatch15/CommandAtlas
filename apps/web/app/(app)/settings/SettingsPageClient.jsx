'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import InstallAppButton from '@/components/common/InstallAppButton.jsx';
import DisplayPrefsControls from '@/components/layout/DisplayPrefsControls.jsx';
import {
  getPackStatus,
  downloadAndInstallPack,
  removePack,
  getTaskPackStatus,
  downloadAndInstallTaskPack,
  removeTaskPack,
  getErrorPackStatus,
  downloadAndInstallErrorPack,
  removeErrorPack,
} from '@/lib/db/packs.js';
import { openOnboardingWizard } from '@/lib/onboarding.js';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export default function SettingsPageClient() {
  const [packs, setPacks] = useState([]);
  const [taskPacks, setTaskPacks] = useState([]);
  const [errorPacks, setErrorPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [manifestError, setManifestError] = useState('');
  const [isOffline, setIsOffline] = useState(false);
  const [activeOp, setActiveOp] = useState(null); // { key, action, progress, error }
  const [storageEstimate, setStorageEstimate] = useState(null);

  useEffect(() => {
    const syncOnline = () => setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const refreshStorageEstimate = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        if (typeof est?.usage === 'number' && typeof est?.quota === 'number') {
          setStorageEstimate({ usage: est.usage, quota: est.quota });
        }
      } catch {
        // StorageManager API unavailable
      }
    }
  }, []);

  const loadPacks = useCallback(async () => {
    setLoading(true);
    setManifestError('');
    try {
      const [cmdStatus, tStatus, eStatus] = await Promise.all([
        getPackStatus(),
        getTaskPackStatus(),
        getErrorPackStatus(),
      ]);
      setPacks(cmdStatus);
      setTaskPacks(tStatus);
      setErrorPacks(eStatus);
      await refreshStorageEstimate();
    } catch {
      setManifestError('Unable to fetch pack manifest (you may be offline).');
    } finally {
      setLoading(false);
    }
  }, [refreshStorageEstimate]);

  useEffect(() => {
    loadPacks();
  }, [loadPacks]);

  const handleInstall = async (packId, kind = 'command') => {
    const key = `${kind}:${packId}`;
    setActiveOp({ key, action: 'installing', progress: 0, receivedBytes: 0, totalBytes: 0 });
    try {
      const fn =
        kind === 'task'
          ? downloadAndInstallTaskPack
          : kind === 'error'
            ? downloadAndInstallErrorPack
            : downloadAndInstallPack;
      await fn(packId, {
        onByteProgress: (receivedBytes, totalBytes) => {
          setActiveOp((prev) => {
            if (!prev) return prev;
            const pct =
              totalBytes > 0
                ? Math.min(70, Math.round((receivedBytes / totalBytes) * 70))
                : prev.progress;
            return { ...prev, receivedBytes, totalBytes, progress: Math.max(prev.progress, pct) };
          });
        },
        onProgress: (completed, total) => {
          setActiveOp((prev) =>
            prev && total > 0
              ? {
                  ...prev,
                  progress: Math.max(prev.progress, 70 + Math.round((completed / total) * 30)),
                }
              : prev
          );
        },
      });
      await loadPacks();
      showToast({
        title: `Installed ${kind === 'command' ? '' : kind} ${packId} pack`.replace(/\s+/g, ' '),
        description: 'Available for offline search and browsing.',
        variant: 'success',
      });
    } catch (err) {
      setActiveOp({ key, action: 'error', error: err.message });
      return;
    }
    setActiveOp(null);
  };

  const handleRemove = async (packId, kind = 'command') => {
    const key = `${kind}:${packId}`;
    setActiveOp({ key, action: 'removing', progress: 0 });
    try {
      const fn = kind === 'task' ? removeTaskPack : kind === 'error' ? removeErrorPack : removePack;
      await fn(packId);
      await loadPacks();
      showToast({ title: `Removed ${packId} pack` });
    } catch (err) {
      setActiveOp({ key, action: 'error', error: err.message });
      return;
    }
    setActiveOp(null);
  };

  const handleInstallAll = async () => {
    for (const pack of packs.filter((p) => !p.isInstalled)) {
      await handleInstall(pack.packId, 'command');
    }
  };

  const handleInstallAllTasks = async () => {
    for (const pack of taskPacks.filter((p) => !p.isInstalled)) {
      await handleInstall(pack.packId, 'task');
    }
  };

  const handleInstallAllErrors = async () => {
    for (const pack of errorPacks.filter((p) => !p.isInstalled)) {
      await handleInstall(pack.packId, 'error');
    }
  };

  const storageSummary = useMemo(() => {
    const combined = [...packs, ...taskPacks, ...errorPacks];
    const installedPacks = combined.filter((p) => p.isInstalled);
    const installedBytes = installedPacks.reduce((sum, p) => sum + (p.size || 0), 0);
    const totalBytes = combined.reduce((sum, p) => sum + (p.size || 0), 0);
    const pct = totalBytes > 0 ? Math.min(1, installedBytes / totalBytes) : 0;
    return {
      installedCount: installedPacks.length,
      totalCount: combined.length,
      installedBytes,
      totalBytes,
      pct,
    };
  }, [packs, taskPacks, errorPacks]);

  const renderPackRow = (pack, kind) => {
    const key = `${kind}:${pack.packId}`;
    const isActive = activeOp?.key === key;
    return (
      <Card
        key={key}
        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[14.5px] font-semibold text-text-primary capitalize">
              {pack.packId}
            </span>
            {kind === 'task' && <Badge variant="accent">Tasks ({pack.count || 0})</Badge>}
            {pack.isInstalled && (
              <Badge variant="beginner">Installed v{pack.installedVersion}</Badge>
            )}
            {pack.isUpdateAvailable && (
              <Badge variant="intermediate">Update v{pack.availableVersion}</Badge>
            )}
          </div>
          <span className="font-mono text-[12px] text-text-muted">
            {pack.size > 0 ? formatBytes(pack.size) : ''}
          </span>

          {isActive && activeOp.action === 'installing' && (
            <div className="mt-2">
              <div className="h-1.5 rounded-full bg-recessed overflow-hidden">
                <div
                  className="ca-progress-fill h-full w-full bg-accent-primary"
                  style={{ transform: `scaleX(${activeOp.progress / 100})` }}
                />
              </div>
              {activeOp.receivedBytes > 0 && (
                <div className="mt-1 text-[11px] font-mono text-text-muted">
                  {formatBytes(activeOp.receivedBytes)}
                  {activeOp.totalBytes > 0 ? ` / ${formatBytes(activeOp.totalBytes)}` : ''}
                </div>
              )}
            </div>
          )}

          {isActive && activeOp.action === 'error' && (
            <p className="text-[12px] text-danger mt-1.5 mb-0">Error: {activeOp.error}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!pack.isInstalled && (
            <button
              type="button"
              onClick={() => handleInstall(pack.packId, kind)}
              disabled={Boolean(activeOp)}
              className="ca-press ca-btn-primary min-h-[42px] sm:min-h-[34px] px-3.5 py-1.5 rounded-[var(--radius-sm)] text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
            >
              Install
            </button>
          )}
          {pack.isUpdateAvailable && (
            <button
              type="button"
              onClick={() => handleInstall(pack.packId, kind)}
              disabled={Boolean(activeOp)}
              className="ca-press min-h-[42px] sm:min-h-[34px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--callout-warn-bg)] border border-[var(--callout-warn-border)] text-warning text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
            >
              Update
            </button>
          )}
          {pack.isInstalled && (
            <button
              type="button"
              onClick={() => handleRemove(pack.packId, kind)}
              disabled={Boolean(activeOp)}
              className="ca-press min-h-[42px] sm:min-h-[34px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-transparent border border-[var(--callout-danger-border)] text-danger text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
            >
              Remove
            </button>
          )}
        </div>
      </Card>
    );
  };

  return (
    <AppShell>
      <div className="w-full max-w-[920px] mx-auto pb-8 flex flex-col gap-6">
        {isOffline && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[var(--radius-md)] border border-[var(--callout-warn-border)] bg-[var(--callout-warn-bg)] px-4 py-3 text-[13px] text-text-secondary flex items-center gap-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-warning font-semibold">Sync paused while offline.</strong>{' '}
              Local changes are saved on this device and will sync automatically when you reconnect.
            </span>
          </div>
        )}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Workspace Configuration
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Settings &amp; Offline Packs
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              Manage reading preferences, welcome onboarding, PWA installation, and local offline
              command &amp; task packs.
            </p>
          </div>
          <button
            type="button"
            onClick={openOnboardingWizard}
            className="ca-press self-start sm:self-auto min-h-[40px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-border-section text-[12.5px] font-medium text-text-primary cursor-pointer"
          >
            Re-run Welcome Setup
          </button>
        </header>

        {/* Display & Reading Preferences */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border-subtle">
            <div>
              <h2 className="text-[16px] font-medium text-text-primary m-0">
                Display &amp; Reading Preferences
              </h2>
              <p className="text-[12.5px] text-text-muted mt-0.5 mb-0">
                Persisted locally in IndexedDB and applied before first paint.
              </p>
            </div>
            <Badge>Local Prefs</Badge>
          </div>
          <DisplayPrefsControls />
        </Card>

        {/* PWA Mobile Installation */}
        <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-[16px] font-medium text-text-primary mb-1">Install as App (PWA)</h2>
            <p className="text-[13px] text-text-secondary leading-relaxed m-0">
              Install CommandAtlas to your home screen or desktop for instant offline launch and a
              full-screen experience.
            </p>
          </div>
          <InstallAppButton variant="settings" />
        </Card>

        {/* Storage Summary */}
        {!loading && !manifestError && (packs.length > 0 || taskPacks.length > 0) && (
          <Card className="p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="font-medium text-text-primary">
                Offline Pack Storage ({storageSummary.installedCount} / {storageSummary.totalCount}{' '}
                packs installed)
              </span>
              <span className="font-mono text-text-secondary">
                {formatBytes(storageSummary.installedBytes)} /{' '}
                {formatBytes(storageSummary.totalBytes)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(storageSummary.pct * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 rounded-full bg-recessed border border-border-subtle overflow-hidden"
            >
              <div
                className="ca-progress-fill h-full w-full bg-accent-primary"
                style={{ transform: `scaleX(${storageSummary.pct})` }}
              />
            </div>
            {storageEstimate && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono text-text-muted">
                <span>Browser Origin Storage Used: {formatBytes(storageEstimate.usage)}</span>
                <span>Available Quota: {formatBytes(storageEstimate.quota)}</span>
              </div>
            )}
          </Card>
        )}

        {/* Task (How-To) Packs */}
        {!loading && !manifestError && taskPacks.length > 0 && (
          <section aria-label="Offline task packs" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[19px] font-medium text-text-primary m-0">
                  Task (How-To) Packs
                </h2>
                <p className="text-[13px] text-text-secondary mt-0.5 mb-0">
                  Download topic how-to guides (`/how/*`) for instant offline answers.
                </p>
              </div>
              {taskPacks.some((p) => !p.isInstalled) && (
                <button
                  type="button"
                  onClick={handleInstallAllTasks}
                  disabled={Boolean(activeOp)}
                  className="ca-press ca-btn-primary min-h-[40px] px-4 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer disabled:opacity-50"
                >
                  Install All Task Packs
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              {taskPacks.map((tp) => renderPackRow(tp, 'task'))}
            </div>
          </section>
        )}

        {/* Error Decoder Packs */}
        {!loading && !manifestError && errorPacks.length > 0 && (
          <section aria-label="Offline error packs" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[19px] font-medium text-text-primary m-0">
                  Error Decoder Packs
                </h2>
                <p className="text-[13px] text-text-secondary mt-0.5 mb-0">
                  Download error decoder guides (`/errors/*`) for instant offline troubleshooting.
                </p>
              </div>
              {errorPacks.some((p) => !p.isInstalled) && (
                <button
                  type="button"
                  onClick={handleInstallAllErrors}
                  disabled={Boolean(activeOp)}
                  className="ca-press ca-btn-primary min-h-[40px] px-4 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer disabled:opacity-50"
                >
                  Install All Error Packs
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              {errorPacks.map((ep) => renderPackRow(ep, 'error'))}
            </div>
          </section>
        )}

        {/* Command Packs */}
        <section aria-label="Offline command packs" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[19px] font-medium text-text-primary m-0">
                Offline Command Packs
              </h2>
              <p className="text-[13px] text-text-secondary mt-0.5 mb-0">
                Download topic packs to IndexedDB with SHA-256 verification.
              </p>
            </div>
            {packs.some((p) => !p.isInstalled) && (
              <button
                type="button"
                onClick={handleInstallAll}
                disabled={Boolean(activeOp)}
                className="ca-press ca-btn-primary min-h-[42px] px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer disabled:opacity-50"
              >
                Install All Packs
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-[72px] w-full rounded-[var(--radius-md)]" />
              ))}
            </div>
          ) : manifestError ? (
            <EmptyState
              variant="error"
              title="Pack manifest unavailable"
              message={manifestError}
              actionLabel="Retry"
              onAction={loadPacks}
              secondaryActionLabel="Browse Offline Docs"
              secondaryHref="/categories"
            />
          ) : packs.length === 0 ? (
            <EmptyState
              title="No content packs found"
              message="No offline pack definitions were found in the manifest."
              actionLabel="Reload Packs"
              onAction={loadPacks}
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {packs.map((p) => renderPackRow(p, 'command'))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
