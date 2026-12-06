import { troubleshootAFailingPod } from './troubleshoot-a-failing-pod';
import { troubleshootSlowServer } from './troubleshoot-slow-server';
import { diagnoseNoInternet } from './diagnose-no-internet';
import { debugACrashingContainer } from './debug-a-crashing-container';
import { investigateServiceFailure } from './investigate-service-failure';
import { debugADnsProblem } from './debug-a-dns-problem';
import { debugSshPermissionDenied } from './debug-ssh-permission-denied';
import { findWhatUsesAPort } from './find-what-uses-a-port';
import { analyzeWebServerLogs } from './analyze-web-server-logs';
import { cleanUpACsvFile } from './clean-up-a-csv-file';
import { processACsvInPowershell } from './process-a-csv-in-powershell';
import { findLargeFiles } from './find-large-files';
import { replaceTextAcrossManyFiles } from './replace-text-across-many-files';
import { auditAFolderInPowershell } from './audit-a-folder-in-powershell';
import { searchAndCopyLogs } from './search-and-copy-logs';
import { watchLiveLogs } from './watch-live-logs';
import { keepAnSshTunnelAlive } from './keep-an-ssh-tunnel-alive';
import { sshLocalVsReverseVsSocks } from './ssh-local-vs-reverse-vs-socks';
import { sshJumpHostBastion } from './ssh-jump-host-bastion';
import { openAndVerifyAFirewallPort } from './open-and-verify-a-firewall-port';
import { dockerNetworkAndPortBinding } from './docker-network-and-port-binding';
import { kubernetesServiceToPodRouting } from './kubernetes-service-to-pod-routing';
import { captureAndInspectTraffic } from './capture-and-inspect-traffic';
import { traceASlowConnection } from './trace-a-slow-connection';
import { dnsRecursiveVsAuthoritative } from './dns-recursive-vs-authoritative';
import { transferFilesBetweenMachines } from './transfer-files-between-machines';
import { undoGitMistakes } from './undo-git-mistakes';
import { featureBranchRebaseVsMerge } from './feature-branch-rebase-vs-merge';
import { gitBisectBinarySearch } from './git-bisect-binary-search';
import { mountANewDisk } from './mount-a-new-disk';
import { checkAndRepairAFilesystem } from './check-and-repair-a-filesystem';
import { provisionInfrastructureWithTerraform } from './provision-infrastructure-with-terraform';
import { deployAndRollbackKubernetes } from './deploy-and-rollback-kubernetes';
import { releaseAndRollbackHelm } from './release-and-rollback-helm';
import { cleanUpDockerDiskSpace } from './clean-up-docker-disk-space';
import { chmodAndUmaskBitCalculator } from './chmod-and-umask-bit-calculator';
import { cronScheduleExpressionBuilder } from './cron-schedule-expression-builder';
import { linuxProcessSignalsAndStates } from './linux-process-signals-and-states';
import { httpStatusAndRedirectTracer } from './http-status-and-redirect-tracer';
import { systemdServiceLifecycleStates } from './systemd-service-lifecycle-states';

export const ALL_VISUALIZERS = [
  troubleshootAFailingPod,
  troubleshootSlowServer,
  diagnoseNoInternet,
  debugACrashingContainer,
  investigateServiceFailure,
  debugADnsProblem,
  debugSshPermissionDenied,
  findWhatUsesAPort,
  analyzeWebServerLogs,
  cleanUpACsvFile,
  processACsvInPowershell,
  findLargeFiles,
  replaceTextAcrossManyFiles,
  auditAFolderInPowershell,
  searchAndCopyLogs,
  watchLiveLogs,
  keepAnSshTunnelAlive,
  sshLocalVsReverseVsSocks,
  sshJumpHostBastion,
  openAndVerifyAFirewallPort,
  dockerNetworkAndPortBinding,
  kubernetesServiceToPodRouting,
  captureAndInspectTraffic,
  traceASlowConnection,
  dnsRecursiveVsAuthoritative,
  transferFilesBetweenMachines,
  undoGitMistakes,
  featureBranchRebaseVsMerge,
  gitBisectBinarySearch,
  mountANewDisk,
  checkAndRepairAFilesystem,
  provisionInfrastructureWithTerraform,
  deployAndRollbackKubernetes,
  releaseAndRollbackHelm,
  cleanUpDockerDiskSpace,
  chmodAndUmaskBitCalculator,
  cronScheduleExpressionBuilder,
  linuxProcessSignalsAndStates,
  httpStatusAndRedirectTracer,
  systemdServiceLifecycleStates,
];

export const VISUALIZERS_BY_SLUG = Object.fromEntries(
  ALL_VISUALIZERS.map((viz) => [viz.slug, viz])
);

export function getVisualizerBySlug(slug) {
  return VISUALIZERS_BY_SLUG[slug] ?? null;
}

export function getVisualizersByCategory(category) {
  return ALL_VISUALIZERS.filter((viz) => viz.category === category);
}
