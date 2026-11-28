'use client';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/Dialog.jsx';
import Badge from '@/components/ui/Badge.jsx';
import SegmentedControl from '@/components/ui/SegmentedControl.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import { downloadAndInstallPack, getInstalledPacks } from '@/lib/db/packs.js';
import { loadDisplayPrefs, saveDisplayPrefs } from '@/lib/displayPrefs.js';
import {
  ONBOARDING_GOALS,
  ONBOARDING_OPEN_EVENT,
  getOnboardingGoal,
  getOnboardingState,
  hasCompletedOnboardingSync,
  saveOnboardingState,
} from '@/lib/onboarding.js';

const SUPPRESSED_PATHS = ['/login', '/signup', '/offline', '/dev/styleguide'];

export default function OnboardingDialog() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [goalId, setGoalId] = useState('professional');
  const [density, setDensity] = useState('comfortable');
  const [installing, setInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState(0);
  const [packResult, setPackResult] = useState(null); // { ok: boolean, message: string }

  useEffect(() => {
    const onManualOpen = () => {
      setStep(1);
      setPackResult(null);
      setInstallProgress(0);
      setOpen(true);
    };
    window.addEventListener(ONBOARDING_OPEN_EVENT, onManualOpen);
    return () => window.removeEventListener(ONBOARDING_OPEN_EVENT, onManualOpen);
  }, []);

  useEffect(() => {
    if (SUPPRESSED_PATHS.some((p) => pathname.startsWith(p))) return;
    if (hasCompletedOnboardingSync()) return;

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const [saved, installed] = await Promise.all([
          getOnboardingState(),
          getInstalledPacks().catch(() => []),
        ]);
        if (!active) return;
        if (saved) return;
        if (installed.length > 0) {
          await saveOnboardingState({
            goalId: 'professional',
            density: 'comfortable',
            starterPack: installed[0].packId,
            skipped: true,
          });
          return;
        }
        setOpen(true);
      } catch {
        // Ignore storage restrictions
      }
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pathname]);

  const activeGoal = getOnboardingGoal(goalId);

  const handleSelectGoal = (nextId) => {
    setGoalId(nextId);
    const goal = getOnboardingGoal(nextId);
    setDensity(goal.density);
  };

  const handleSkip = async () => {
    await saveOnboardingState({
      goalId,
      density,
      starterPack: activeGoal.starterPack,
      skipped: true,
    });
    setOpen(false);
  };

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen && open) {
      handleSkip();
      return;
    }
    setOpen(nextOpen);
  };

  const handleApplyAndInstall = async () => {
    setInstalling(true);
    setInstallProgress(8);
    setPackResult(null);

    try {
      const currentPrefs = await loadDisplayPrefs();
      await saveDisplayPrefs({
        ...currentPrefs,
        density,
        textSize: activeGoal.textSize || currentPrefs.textSize,
      });

      await downloadAndInstallPack(activeGoal.starterPack, {
        onProgress: (completed, total) => {
          if (total > 0) {
            setInstallProgress(Math.max(10, Math.round((completed / total) * 100)));
          }
        },
      });

      await saveOnboardingState({
        goalId,
        density,
        starterPack: activeGoal.starterPack,
        skipped: false,
      });

      setInstallProgress(100);
      setPackResult({
        ok: true,
        message: `${activeGoal.starterPackLabel} installed offline & ${density} density applied.`,
      });
      showToast({
        title: 'Starter workspace ready',
        description: `${activeGoal.starterPackLabel} · ${density} density`,
        variant: 'success',
      });
      setStep(3);
    } catch (err) {
      await saveOnboardingState({
        goalId,
        density,
        starterPack: activeGoal.starterPack,
        skipped: false,
      });
      setPackResult({
        ok: false,
        message:
          err?.message ||
          'Starter pack could not be downloaded right now (you can install packs anytime in Settings).',
      });
      setStep(3);
    } finally {
      setInstalling(false);
    }
  };

  const handleFinish = (targetHref = null) => {
    setOpen(false);
    if (targetHref) {
      router.push(targetHref);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="accent">Step {step} of 3</Badge>
            <span className="text-[11px] font-mono text-text-muted uppercase tracking-wider">
              Welcome to CommandAtlas
            </span>
          </div>
          <DialogTitle>
            {step === 1 && 'Choose how you use the terminal'}
            {step === 2 && 'Install starter pack & density'}
            {step === 3 && 'Your workspace is ready'}
          </DialogTitle>
          <DialogDescription>
            {step === 1 &&
              'Tailors your starter offline pack and reading density. Saved locally on this device.'}
            {step === 2 &&
              `Recommended for ${activeGoal.title}: ${activeGoal.starterPackLabel} + ${density} layout.`}
            {step === 3 &&
              'Everything stays local-first in IndexedDB and works offline across sessions.'}
          </DialogDescription>
        </DialogHeader>

        {/* Step Progress Strip */}
        <div className="grid grid-cols-3 gap-2 mb-4" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors duration-fast ${
                idx <= step ? 'bg-accent-primary' : 'bg-recessed border border-border-subtle'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Pick Goal */}
        {step === 1 && (
          <div className="flex flex-col gap-3">
            {ONBOARDING_GOALS.map((goal) => {
              const selected = goal.id === goalId;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => handleSelectGoal(goal.id)}
                  aria-pressed={selected}
                  className={`ca-press w-full text-left p-3.5 rounded-[var(--radius-md)] border transition-colors duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                    selected
                      ? 'bg-accent-bg border-accent-primary shadow-[inset_0_1px_0_var(--surface-hi)]'
                      : 'bg-recessed border-border-subtle hover:bg-hover hover:border-border-section'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[14px] font-medium text-text-primary">{goal.title}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={selected ? 'accent' : 'default'}>{goal.badge}</Badge>
                      <Badge>{goal.starterPackLabel}</Badge>
                    </div>
                  </div>
                  <p className="text-[12.5px] text-text-secondary leading-snug m-0">
                    {goal.description}
                  </p>
                </button>
              );
            })}

            <div className="flex items-center justify-between gap-3 pt-3 mt-1 border-t border-border-subtle">
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[40px] px-3 text-[12.5px] text-text-muted hover:text-text-primary bg-transparent border-0 cursor-pointer"
              >
                Skip setup
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="ca-press ca-btn-primary min-h-[42px] px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer"
              >
                Continue &rarr;
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Density + Pack Install */}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <div className="p-3.5 rounded-[var(--radius-md)] bg-recessed border border-border-subtle">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
                  Starter Offline Pack
                </span>
                <Badge variant="accent">{activeGoal.starterPackLabel}</Badge>
              </div>
              <p className="text-[12.5px] text-text-secondary m-0">
                Caches the curated <span className="font-mono">{activeGoal.starterPack}</span>{' '}
                commands and flags in IndexedDB with SHA-256 verification.
              </p>
              {installing && (
                <div className="mt-3">
                  <div className="flex justify-between text-[11.5px] font-mono text-text-muted mb-1">
                    <span>Installing {activeGoal.starterPack}...</span>
                    <span>{installProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-elevated border border-border-subtle overflow-hidden">
                    <div
                      className="ca-progress-fill h-full w-full bg-gradient-accent"
                      style={{ transform: `scaleX(${installProgress / 100})` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
                Reading Density
              </span>
              <SegmentedControl
                value={density}
                onChange={setDensity}
                ariaLabel="Choose initial layout density"
                className="w-full"
                options={[
                  { value: 'comfortable', label: 'Comfortable' },
                  { value: 'compact', label: 'Compact' },
                ]}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={installing}
                className="ca-press min-h-[42px] px-3.5 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[13px] text-text-secondary hover:text-text-primary cursor-pointer disabled:opacity-50"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={handleApplyAndInstall}
                disabled={installing}
                className="ca-press ca-btn-primary min-h-[42px] px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer disabled:opacity-60"
              >
                {installing ? 'Installing Pack...' : 'Install Pack & Apply'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Ready */}
        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div
              className={`p-3.5 rounded-[var(--radius-md)] border ${
                packResult?.ok !== false
                  ? 'bg-success/10 border-success/40 text-text-primary'
                  : 'bg-[var(--callout-warn-bg)] border-[var(--callout-warn-border)] text-text-primary'
              }`}
            >
              <p className="text-[13px] font-medium m-0">
                {packResult?.ok !== false ? '✓ Setup saved' : '⚠ Density saved offline'}
              </p>
              <p className="text-[12.5px] text-text-secondary mt-1 mb-0">{packResult?.message}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-text-muted text-[11px] uppercase tracking-wider mb-0.5">
                  Profile
                </div>
                <div className="font-medium text-text-primary">{activeGoal.title}</div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-text-muted text-[11px] uppercase tracking-wider mb-0.5">
                  Density &amp; Shortcuts
                </div>
                <div className="font-mono text-text-primary capitalize">{density} · ⌘K / ?</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => handleFinish(null)}
                className="ca-press min-h-[42px] px-3.5 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[13px] text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Stay on Page
              </button>
              <button
                type="button"
                onClick={() => handleFinish(activeGoal.startHref)}
                className="ca-press ca-btn-primary min-h-[42px] px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer"
              >
                {activeGoal.startLabel} &rarr;
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
