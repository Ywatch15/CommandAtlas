// CommandAtlas JSON inventory guard.
// Seeded from the pasted CommandAtlas export (generatedAt 2026-12-26T15:34:34Z).
// Every command/error/task/workflow/visual/sandbox link on /system-design goes through
// resolveCommandAtlasHref() so unknown slugs never produce a 404-able link.

const words = (s) => s.trim().split(/\s+/);

export const INVENTORY_GENERATED_AT = '2026-12-26T15:34:34.349Z';

const commands = words(`
add-content alias anacron ansible ansible-galaxy ansible-playbook ansible-vault apk apt arp at atq atrm autossh awk aws aws-configure
aws-ec2-describe-instances aws-ec2-run-instances aws-eks-update-kubeconfig aws-iam-get-user aws-logs-tail aws-s3-cp aws-s3-ls aws-s3-sync
aws-sts-get-caller-identity az-account-list az-account-set az-aks-get-credentials az-deployment-group-create az-functionapp-update
az-group-create az-login az-storage-blob-upload az-vm-create az-webapp-up bash batch bc bg bind blkid brew bzip2 cal case cat cd chattr
chflags chgrp chmod chown clear copy-item cp cpio cron crontab csplit curl cut date dd depmod df diff dig dmesg dnf docker-attach
docker-build docker-commit docker-compose docker-cp docker-exec docker-images docker-inspect docker-load docker-login docker-logs
docker-network docker-ps docker-pull docker-push docker-restart docker-rm docker-rmi docker-run docker-save-load docker-start docker-stop
docker-system-df docker-system-prune docker-tag docker-volume dpkg dracut du echo ed env ethtool eval exec exit expand export export-clixml
export-csv expr fdisk fg find firewall-cmd flatpak fmt for foreach-object free fsck function fuser gcloud-app-deploy gcloud-auth-login
gcloud-compute-instances-list gcloud-compute-ssh gcloud-config-set gcloud-container-clusters-get-credentials gcloud-functions-deploy
gcloud-iam-service-accounts-create gcloud-storage-cp gcloud-storage-ls get-acl get-childitem get-command get-content get-help get-item
get-member get-process get-service getfacl getopts git-add git-archive git-bisect git-blame git-branch git-checkout git-cherry-pick
git-clean git-clone git-commit git-config git-diff git-fetch git-init git-log git-merge git-pull git-push git-rebase git-reflog git-remote
git-reset git-restore git-revert git-rm git-shortlog git-show git-stash git-status git-subtree git-switch git-tag git-worktree grep gzip
head helm-install helm-list helm-repo-add helm-rollback helm-upgrade history host hostname htop icacls if ifconfig import-clixml
import-csv insmod invoke-restmethod invoke-webrequest iostat ip iptables iw iwconfig jobs join journalctl jq kill killall kmod
kubectl-annotate kubectl-api-resources kubectl-apply kubectl-auth kubectl-cluster-info kubectl-config kubectl-cordon kubectl-create
kubectl-delete kubectl-describe kubectl-drain kubectl-edit kubectl-events kubectl-exec kubectl-explain kubectl-get kubectl-label
kubectl-logs kubectl-port-forward kubectl-rollout kubectl-scale kubectl-taint kubectl-top less let locate ls lsattr lsblk lsmod lsof make
man mkdir mkfs mkinitcpio modinfo modprobe more mount mtr mv nc netstat new-item nice nl nmap nmcli nohup nslookup openssl packer pacman
parted paste patch pgrep pidof ping pkill printf ps pstree pwd read regex-alternation regex-anchors regex-character-classes regex-groups
regex-lookaround regex-quantifiers regex-shorthand-classes regex-wildcard remove-item renice return rm rmdir rmmod route rpm sar scp
screen script sed select-object set set-acl set-content set-location setfacl setgid setuid sftp shift shopt snap sort sort-object source
split ss ssh ssh-add ssh-agent ssh-copy-id ssh-keygen ssh-keyscan sshd start-process sticky-bit strace su sudo syscall-device-control
syscall-file-io syscall-file-metadata syscall-io-multiplexing syscall-memory-management syscall-process-management
syscall-process-tracing syscall-sockets sysctl systemctl tac tail takeown tar tcpdump tee terraform-apply terraform-destroy
terraform-init terraform-plan terraform-state-list test test-path time tmux top tr traceroute trap tree tune2fs type ufw umask umount
unexpand uniq uptime vagrant vi visudo vmstat wait watch wc wget where-object which while whoami whois xargs xz yq
`);

const errors = words(`
err-address-already-in-use err-bash-ambiguous-redirect err-bash-argument-list-too-long err-bash-bad-interpreter err-bash-bad-substitution
err-bash-cannot-execute-binary-file err-bash-cd-no-such-file-or-directory err-bash-no-such-job err-bash-syntax-error-unexpected-token
err-bash-too-many-arguments err-bash-unary-operator-expected err-bash-unbound-variable err-command-not-found
err-docker-container-name-already-in-use err-docker-container-not-running err-docker-daemon-not-running err-docker-exec-format-error
err-docker-executable-file-not-found-in-path err-docker-image-in-use-by-container err-docker-invalid-reference-format
err-docker-manifest-unknown err-docker-network-not-found err-docker-no-space-left-on-device err-docker-no-such-container
err-docker-permission-denied-sock err-docker-port-already-allocated err-docker-pull-access-denied err-docker-pull-rate-limit
err-docker-volume-in-use err-fs-cannot-remove-is-a-directory err-fs-cannot-stat-not-a-directory err-fs-device-or-resource-busy
err-fs-directory-not-empty err-fs-file-exists err-fs-no-such-file-or-directory err-fs-read-only-file-system err-fs-target-is-busy
err-fs-too-many-levels-of-symbolic-links err-fs-wrong-fs-type-bad-superblock err-git-author-identity-unknown err-git-detached-head
err-git-detected-dubious-ownership err-git-divergent-branches err-git-failed-to-push-some-refs err-git-index-lock-exists
err-git-local-changes-overwritten-by-checkout err-git-local-changes-overwritten-by-merge err-git-merge-conflict err-git-no-upstream-branch
err-git-not-a-git-repository err-git-pathspec-did-not-match err-git-refusing-to-merge-unrelated-histories
err-git-remote-origin-already-exists err-git-repository-not-found err-git-src-refspec-does-not-match err-k8s-crashloopbackoff
err-k8s-createcontainerconfigerror err-k8s-errimageneverpull err-k8s-failed-mount-volume err-k8s-failed-scheduling-insufficient
err-k8s-imagepullbackoff err-k8s-oomkilled err-kubectl-already-exists err-kubectl-connection-refused err-kubectl-forbidden-rbac
err-kubectl-invalid-immutable-field err-kubectl-no-matches-for-kind err-kubectl-not-found err-kubectl-unauthorized
err-kubectl-x509-unknown-authority err-net-connection-refused err-net-connection-timed-out err-net-could-not-resolve-host
err-net-dns-nxdomain err-net-empty-reply-from-server err-net-network-is-unreachable err-net-no-route-to-host err-net-reset-by-peer
err-net-ssl-cert-name-mismatch err-net-ssl-certificate-problem err-net-temporary-failure-in-name-resolution err-net-wget-404-not-found
err-no-space-left-on-device err-perm-cannot-delete-immutable err-perm-chmod-cannot-access
err-perm-chmod-changing-permissions-operation-not-permitted err-perm-chown-invalid-user err-perm-icacls-access-denied
err-perm-operation-not-permitted err-perm-setfacl-operation-not-supported err-perm-sudo-not-in-sudoers err-permission-denied
err-scp-no-such-file-or-directory err-scp-not-a-regular-file err-scp-permission-denied err-sftp-subsystem-request-failed
err-ssh-add-could-not-open-agent err-ssh-add-error-connecting-to-agent-windows err-ssh-bad-owner-or-permissions-config
err-ssh-bind-address-already-in-use err-ssh-broken-pipe err-ssh-channel-open-failed-administratively-prohibited
err-ssh-connection-closed-by-remote-host err-ssh-connection-refused err-ssh-connection-timed-out err-ssh-copy-id-no-identities-found
err-ssh-could-not-resolve-hostname err-ssh-could-not-resolve-hostname-windows err-ssh-host-key-verification-failed
err-ssh-identity-file-not-accessible err-ssh-kex-connection-reset-by-peer err-ssh-load-key-invalid-format err-ssh-no-matching-cipher
err-ssh-no-matching-host-key-type err-ssh-no-matching-key-exchange-method err-ssh-no-route-to-host err-ssh-permission-denied-publickey
err-ssh-remote-host-identification-has-changed err-ssh-too-many-authentication-failures err-ssh-unprotected-private-key-file
err-ssh-load-key-invalid-format err-sshd-no-hostkeys-available
`);

const tasks = words(`
how-add-folder-to-path-permanently how-add-user-to-sudo-or-docker-group how-allow-group-collaborate-in-shared-folder
how-apply-permissions-to-files-vs-dirs how-archive-and-compress-directory how-audit-suid-and-world-writable-paths
how-backup-and-restore-docker-volume how-backup-and-restore-folder-acls how-benchmark-or-inspect-disk-io how-bring-back-stashed-work
how-build-image-from-dockerfile how-build-multi-platform-image-arm-amd64 how-cancel-messy-merge how-capture-live-network-packets-on-port
how-capture-process-snapshot-for-bug-report how-chain-commands-only-if-previous-succeeds how-change-file-owner-and-group
how-change-file-owner-to-myself how-change-folder-owner-recursively how-change-kernel-parameter-temporarily-and-permanently
how-change-only-group-ownership how-change-owner-and-group-recursively how-change-symlink-ownership-without-changing-target
how-check-and-allow-ports-in-firewall how-check-and-change-umask how-check-and-open-firewall-ports how-check-and-repair-ext4-filesystem
how-check-and-restart-systemd-service how-check-arp-table-and-mac-addresses-on-lan how-check-btrfs-or-lvm-layout
how-check-changed-files-inside-container how-check-container-healthcheck-status how-check-container-port-mappings
how-check-container-processes-from-host how-check-current-directory-and-move how-check-disk-io-bottlenecks how-check-disk-space-left
how-check-docker-disk-usage-and-prune how-check-docker-version-and-daemon-info how-check-exit-code-of-last-command
how-check-extended-attributes-and-chattr how-check-filesystem-type-of-device how-check-free-disk-space-and-inodes
how-check-historical-cpu-memory-spikes how-check-how-long-process-has-been-running how-check-if-oom-killer-stopped-a-program
how-check-if-system-is-swapping-heavily how-check-ip-address-and-interfaces how-check-kernel-boot-parameters-and-cmdline
how-check-kernel-inotify-watcher-limit how-check-kernel-logs-for-hardware-or-usb-errors how-check-linux-os-and-kernel-version
how-check-local-and-public-ip-address how-check-mounted-filesystems how-check-network-interface-speed-and-packet-drops how-check-open-ports
how-check-or-change-remote-url how-check-os-and-kernel-version how-check-ram-and-swap-usage how-check-running-processes
how-check-ssl-certificate-expiry how-check-ssl-tls-certificate-expiration how-check-system-uptime-and-load how-check-what-file-type-or-metadata
how-check-which-process-keeps-file-open how-check-which-process-uses-a-port how-check-which-program-is-using-a-port
how-check-which-program-uses-a-file-or-folder how-check-who-am-i-and-groups how-check-who-has-access-to-file how-check-xfs-filesystem-health
how-clean-up-buildx-builder-cache how-clean-up-temp-files-on-script-exit how-close-frozen-program-safely
how-compare-output-of-two-commands-without-temp-files how-compare-two-branches how-compare-two-files how-compress-and-extract-tar-gz
how-configure-passwordless-sudo-safely how-configure-persistent-mount-in-fstab how-connect-local-repo-to-remote
how-connect-running-container-to-network how-connect-through-jump-host-bastion-ssh how-connect-to-remote-computer-over-ssh
how-continue-or-abort-stuck-rebase how-copy-files-and-folders how-copy-files-between-servers how-copy-files-over-ssh
how-copy-files-over-ssh-with-scp how-copy-files-to-or-from-container how-copy-permissions-from-another-file
how-copy-single-commit-to-branch how-count-lines-words-files how-create-and-persist-named-volume how-create-and-switch-branch
how-create-command-alias how-create-command-alias-in-shell how-create-custom-bridge-network how-create-empty-file
how-create-filesystem-on-partition how-create-hard-link-vs-symlink how-create-image-from-modified-container how-create-nested-folders
how-create-socks-proxy-over-ssh how-create-ssh-port-forwarding-tunnel how-create-swap-file-on-filesystem how-create-symbolic-link
how-debug-bash-script-line-by-line how-debug-container-dns-and-networking how-debug-distroless-or-minimal-container
how-debug-ssh-permission-denied-publickey how-delete-files-and-folders-safely how-delete-local-branch how-delete-or-recreate-tag
how-delete-remote-branch how-diagnose-container-oom-killed-exit-137 how-diagnose-oom-killer-and-kernel-errors
how-diagnose-slow-computer-with-low-cpu how-diff-only-staged-changes how-discard-unsaved-file-changes how-download-file-from-url
how-download-file-or-test-api-with-curl how-edit-sudo-permissions-safely how-embed-external-repo-as-subfolder
how-enable-ip-forwarding-in-kernel how-erase-last-commit-and-changes how-export-and-load-image-offline
how-export-repo-zip-without-git-metadata how-expose-local-dev-server-over-reverse-ssh-tunnel how-extract-columns-from-text-or-csv
how-extract-subfolder-into-new-repo how-fetch-updates-without-merging how-filter-out-comments-and-blank-lines
how-filter-processes-by-user how-find-all-suid-or-world-writable-files how-find-and-clean-broken-symlinks
how-find-and-delete-old-logs-safely how-find-and-remove-broken-symlinks how-find-and-remove-orphaned-volumes
how-find-and-replace-text-in-files how-find-and-understand-zombie-processes how-find-biggest-folders-eating-disk
how-find-commit-that-introduced-bug how-find-default-gateway-and-routing-table how-find-duplicate-files-by-checksum
how-find-duplicate-files-by-hash how-find-files-by-age-mtime-ctime how-find-files-by-name how-find-files-by-size-and-type
how-find-files-modified-recently how-find-large-files how-find-large-folders-and-files how-find-program-pid-by-name
how-find-what-is-eating-cpu-or-ram how-find-what-is-using-a-network-port how-find-what-is-using-a-port
how-find-what-process-locks-mount how-find-whats-eating-cpu how-find-whats-eating-memory how-find-which-binary-runs how-find-who-wrote-line
how-fix-acl-mask-blocking-effective-permissions how-fix-detached-head how-fix-device-is-busy-when-unmounting
how-fix-disk-full-but-du-shows-space how-fix-last-commit-message-or-forgotten-file how-fix-operation-not-permitted-even-as-root
how-fix-permission-denied-script how-fix-ssh-host-key-changed-warning how-fix-ssh-key-permissions-too-open
how-fix-too-many-open-files-error how-fix-windows-crlf-line-endings how-flush-local-dns-cache how-force-kill-stuck-process
how-force-push-safely-after-rebase how-forward-remote-port-to-localhost-over-ssh how-generate-and-copy-ssh-key
how-generate-ssh-key-pair how-grant-one-user-folder-access how-grant-user-sudo-for-one-command how-inspect-container-ip-and-config
how-inspect-cpu-and-hardware-details-from-kernel how-inspect-disk-partition-table how-inspect-http-response-headers-and-redirects
how-inspect-image-layers-and-size how-inspect-inode-and-file-metadata how-inspect-kernel-parameters-with-sysctl
how-inspect-socket-and-routing-path how-inspect-threads-inside-a-process how-keep-command-running-after-ssh-disconnect
how-keep-program-running-after-closing-terminal how-keep-ssh-connection-from-freezing-or-timing-out how-kill-a-process
how-limit-container-memory-and-cpu how-limit-cpu-priority-of-heavy-job how-list-all-branches how-list-all-running-programs
how-list-and-delete-local-images how-list-block-devices-and-partitions how-list-disks-and-mount-usb-drive how-list-files-including-hidden
how-list-loaded-kernel-modules-and-drivers how-list-running-and-stopped-containers how-load-or-unload-kernel-module-safely
how-lookup-dns-records how-lookup-dns-records-for-domain how-loop-over-files-safely-with-spaces how-lower-priority-of-already-running-program
how-make-a-script-executable how-make-bash-script-stop-on-error how-make-file-read-only how-make-file-writable-again
how-make-log-file-append-only how-make-new-files-inherit-acl-rules how-make-script-executable how-manage-fine-grained-acl-permissions
how-manage-posix-acls-on-folder how-measure-disk-read-write-latency how-merge-feature-into-main how-monitor-container-cpu-and-ram-usage
how-monitor-system-live-interactively how-mount-iso-or-img-loop-device how-mount-local-folder-into-container
how-mount-partition-or-usb-drive how-move-commits-off-main how-move-or-rename-files how-move-uncommitted-changes-to-new-branch
how-open-shell-inside-running-container how-override-container-entrypoint-for-debugging how-override-domain-ip-locally-with-hosts-file
how-pass-arguments-into-shell-script how-pass-build-secrets-without-leaking-layers how-pass-environment-variables-to-container
how-pause-and-background-running-command how-pause-and-resume-running-process how-prevent-users-deleting-others-files-in-shared-dir
how-preview-processes-before-pkill how-protect-file-from-accidental-deletion how-prune-deleted-remote-branches how-pull-specific-image-tag
how-pull-without-merge-commits how-read-command-manual-help how-read-systemd-service-logs how-rebuild-image-without-cache
how-reclaim-space-from-deleted-open-files how-recover-from-accidental-chmod-on-dir how-recover-locked-directory-permissions
how-recover-lost-commits-after-reset how-recreate-single-compose-service how-redirect-output-and-errors-to-file
how-reload-program-config-without-restarting how-remove-acl-entries-from-folder how-remove-all-stopped-containers
how-remove-dangling-none-images how-remove-execute-permission-from-files how-remove-or-resize-swap-file how-rename-local-branch
how-reset-local-branch-to-match-remote how-restart-container-without-recreating how-restore-file-from-older-commit how-revert-merged-pull-request
how-run-action-safely-on-found-files how-run-command-as-root-inside-container how-run-command-on-many-found-files
how-run-command-repeatedly-and-watch-changes how-run-commands-in-parallel-in-bash how-run-container-in-background
how-run-container-with-read-only-filesystem how-run-heavy-task-at-low-priority how-run-one-off-command-in-compose-service
how-run-one-off-container-and-auto-remove how-run-single-command-on-remote-machine-over-ssh how-safely-stop-processes-locking-a-drive
how-safely-undo-pushed-commit how-save-output-and-see-it-on-screen how-save-ssh-shortcuts-in-config-file how-schedule-recurring-job-with-cron
how-search-and-reuse-command-history how-search-history-for-deleted-code how-search-text-in-files how-search-text-inside-files
how-see-all-active-network-connections-and-states how-see-details-of-one-commit how-see-disk-space how-see-full-command-of-running-program
how-see-parent-and-child-process-tree how-set-and-check-environment-variables how-set-and-inspect-environment-variables
how-set-container-restart-policy how-set-default-permissions-for-new-files how-set-filesystem-label-and-uuid
how-set-permissions-files-vs-folders how-set-permissions-on-files-vs-folders how-set-timezone-and-check-ntp-sync
how-set-up-passwordless-ssh-login how-shallow-clone-huge-repo how-sort-and-deduplicate-lines how-split-and-rejoin-large-files
how-split-large-file-into-chunks how-squash-wip-commits how-stage-parts-of-a-file how-start-multi-container-app-with-compose
how-stash-unfinished-work how-stash-untracked-new-files how-stop-all-instances-by-name how-stop-and-remove-container
how-stop-frozen-or-runaway-process how-stop-stuck-program-and-its-children how-stop-typing-ssh-key-passphrase-every-time
how-stop-using-chmod-777-safely how-summarize-commits-by-author how-switch-remote-docker-hosts-with-context
how-switch-to-existing-branch how-sync-directories-with-rsync how-sync-folders-incrementally how-tag-and-push-image-to-registry
how-tag-release-version how-test-if-specific-tcp-port-is-open how-test-if-website-or-server-is-reachable
how-test-network-and-port-connectivity how-test-network-bandwidth-between-two-machines how-throttle-io-of-heavy-filesystem-job
how-trace-network-hops-to-find-where-traffic-stops how-trace-why-program-fails-silently how-transfer-files-interactively-with-sftp
how-transplant-branch-onto-new-base how-understand-and-check-setuid-permission how-undo-accidental-chmod-lockout how-undo-last-commit-keep-code
how-undo-last-git-commit how-unmount-drive-safely how-unstage-file-keep-edits how-untrack-committed-secret-file
how-update-feature-branch-from-main how-use-default-value-for-empty-variable how-use-symbolic-vs-numeric-permissions
how-verify-file-checksums how-view-and-follow-container-logs how-view-compose-service-logs how-view-file-contents
how-view-first-or-last-lines how-view-running-containers how-watch-filesystem-events-live how-watch-live-log-file
how-watch-real-time-docker-daemon-events how-wipe-untracked-junk-files how-work-on-two-branches-simultaneously how-write-iso-to-usb-safely
how-zip-and-unzip-files
`);

const workflows = words(`
analyze-web-server-logs archive-and-rotate-logs audit-a-folder-in-powershell capture-and-inspect-traffic check-and-repair-a-filesystem
clean-up-a-csv-file clean-up-docker-disk-space compare-and-patch-config-files configure-servers-with-ansible
connect-kubectl-to-a-cloud-cluster containerize-and-run-an-app debug-a-crashing-container debug-a-dns-problem deploy-an-app-to-kubernetes
diagnose-no-internet feature-branch-workflow find-large-files find-the-commit-that-broke-it find-what-uses-a-port free-up-disk-space
grant-limited-admin-access investigate-service-failure keep-a-job-running-after-logout keep-an-ssh-tunnel-alive lock-down-sensitive-files
mount-a-new-disk open-and-verify-a-firewall-port parse-script-arguments process-a-csv-in-powershell provision-infrastructure-with-terraform
publish-a-static-site-to-s3 release-with-helm replace-text-across-many-files roll-back-a-bad-kubernetes-deploy run-a-local-stack-with-compose
schedule-a-recurring-backup search-and-copy-logs secure-ssh-server set-up-passwordless-ssh share-a-folder-with-a-team
spin-up-a-dev-vm-with-vagrant start-a-project-and-push-to-github stop-a-runaway-process test-an-api-from-the-terminal trace-a-slow-connection
transfer-files-between-machines troubleshoot-a-failing-pod troubleshoot-slow-server undo-git-mistakes update-and-clean-up-software
watch-live-logs write-a-safe-backup-script
`);

const visuals = words(`
branch-and-commit cherry-pick-hotfix chmod-600 chmod-644 chmod-755 chmod-g-minus-w chmod-u-plus-x kill-process-group merge-fast-forward
merge-no-ff orphan-reparenting pkill-parent-children rebase-onto-main reset-hard-head setsid-daemon-detach sigstop-sigcont-job umask-022
zombie-process-reap
`);

// The export shipped with an empty sandboxes bucket, so every sandboxRef is "Unverified" until populated.
const sandboxes = [];

const visualizers = words(
  'bash commandGraph docker kernel kubectl networking permissions sshDag storageDag unix'
);

export const INVENTORY = {
  commands: new Set(commands),
  errors: new Set(errors),
  tasks: new Set(tasks),
  workflows: new Set(workflows),
  visuals: new Set(visuals),
  sandboxes: new Set(sandboxes),
  visualizers: new Set(visualizers),
};

// kind -> { bucket, route prefix, human label }
export const KIND_META = {
  command: { bucket: 'commands', prefix: '/command/', label: 'Command' },
  error: { bucket: 'errors', prefix: '/errors/', label: 'Error' },
  task: { bucket: 'tasks', prefix: '/how/', label: 'Task' },
  workflow: { bucket: 'workflows', prefix: '/workflow/', label: 'Workflow' },
  visual: { bucket: 'visuals', prefix: '/visualize/', label: 'Visual' },
  sandbox: { bucket: 'sandboxes', prefix: '/sandboxes/', label: 'Sandbox' },
};

export function inventoryCounts() {
  const out = {};
  Object.keys(INVENTORY).forEach((k) => (out[k] = INVENTORY[k].size));
  return out;
}

/**
 * resolveCommandAtlasHref(kind, slug)
 * @returns {{ ok: boolean, href: string|null, kind: string, slug: string }}
 * Never throws and never returns an href for a slug that is not in the inventory.
 */
export function resolveCommandAtlasHref(kind, slug) {
  const meta = KIND_META[kind];
  const s = typeof slug === 'string' ? slug.trim() : '';
  if (!meta || !s) return { ok: false, href: null, kind, slug: s };
  if (!INVENTORY[meta.bucket].has(s)) return { ok: false, href: null, kind, slug: s };
  return { ok: true, href: meta.prefix + encodeURIComponent(s), kind, slug: s };
}

const REF_FIELDS = [
  ['commandRefs', 'command'],
  ['errorRefs', 'error'],
  ['taskRefs', 'task'],
  ['workflowRefs', 'workflow'],
  ['visualRefs', 'visual'],
];

/** All refs on a node as [{kind, slug}] */
export function nodeRefs(node) {
  const out = [];
  REF_FIELDS.forEach(([field, kind]) =>
    (node[field] || []).forEach((slug) => out.push({ kind, slug }))
  );
  if (node.sandboxRef) out.push({ kind: 'sandbox', slug: node.sandboxRef });
  return out;
}

/** Missing-slug audit across a list of nodes. */
export function auditNodes(nodes) {
  const verified = [];
  const unverified = [];
  const perKind = {};
  nodes.forEach((n) => {
    nodeRefs(n).forEach((r) => {
      const res = resolveCommandAtlasHref(r.kind, r.slug);
      perKind[r.kind] = perKind[r.kind] || { ok: 0, bad: 0 };
      if (res.ok) {
        verified.push({ ...r, node: n.id, nodeLabel: n.label });
        perKind[r.kind].ok += 1;
      } else {
        unverified.push({ ...r, node: n.id, nodeLabel: n.label });
        perKind[r.kind].bad += 1;
      }
    });
  });
  return { verified, unverified, perKind, total: verified.length + unverified.length };
}
