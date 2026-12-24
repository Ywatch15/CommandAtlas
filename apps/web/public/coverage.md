# CommandAtlas Content Coverage Matrix

Generated: 2026-12-24T15:04:17.565Z

## Corpus Summary

| Metric            | Count |     % |
| ----------------- | ----: | ----: |
| Total commands    |   379 |  100% |
| Gate passing      |     0 |    0% |
| With tasks        |   169 | 44.6% |
| With errors       |   134 | 35.4% |
| With builders     |     5 |  1.3% |
| With visuals      |    15 |    4% |
| In workflows      |   158 | 41.7% |
| In learning paths |    30 |  7.9% |

## Per-Topic Totals & Percentages

| Topic            | Total |      Tasks |     Errors | Builders |   Visuals |  Workflows |     Paths | Gate Pass |
| ---------------- | ----: | ---------: | ---------: | -------: | --------: | ---------: | --------: | --------: |
| bash             |    14 |  9 (64.3%) | 12 (85.7%) |   0 (0%) |    0 (0%) |   1 (7.1%) |  1 (7.1%) |    0 (0%) |
| cloud-cli        |    31 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) |  5 (16.1%) |    0 (0%) |    0 (0%) |
| cron             |     7 |  1 (14.3%) |     0 (0%) |   0 (0%) |    0 (0%) |  2 (28.6%) | 1 (14.3%) |    0 (0%) |
| devops-utilities |    18 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) | 16 (88.9%) |  1 (5.6%) |    0 (0%) |
| docker           |    26 | 22 (84.6%) | 19 (73.1%) |   0 (0%) |    0 (0%) | 11 (42.3%) | 4 (15.4%) |    0 (0%) |
| file-systems     |    21 | 15 (71.4%) | 18 (85.7%) | 2 (9.5%) |    0 (0%) | 14 (66.7%) | 3 (14.3%) |    0 (0%) |
| git              |    33 |   32 (97%) | 20 (60.6%) |   1 (3%) | 7 (21.2%) | 17 (51.5%) | 4 (12.1%) |    0 (0%) |
| kernel           |    10 |    4 (40%) |     0 (0%) |   0 (0%) |    0 (0%) |     0 (0%) |    0 (0%) |    0 (0%) |
| kubernetes       |    23 |     0 (0%) | 16 (69.6%) |   0 (0%) |    0 (0%) |  8 (34.8%) | 4 (17.4%) |    0 (0%) |
| linux            |    20 |   17 (85%) |    3 (15%) |   1 (5%) |    0 (0%) |   10 (50%) |    1 (5%) |    0 (0%) |
| networking       |    27 | 14 (51.9%) | 22 (81.5%) |   0 (0%) |    0 (0%) | 16 (59.3%) |  2 (7.4%) |    0 (0%) |
| package-managers |     9 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) |  4 (44.4%) |    0 (0%) |    0 (0%) |
| permissions      |    19 | 12 (63.2%) | 14 (73.7%) |   0 (0%) | 2 (10.5%) |  9 (47.4%) | 2 (10.5%) |    0 (0%) |
| powershell       |    24 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) |  7 (29.2%) |    0 (0%) |    0 (0%) |
| processes        |    17 |  17 (100%) |   1 (5.9%) |   0 (0%) | 6 (35.3%) |  8 (47.1%) | 2 (11.8%) |    0 (0%) |
| regex            |     8 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) |     0 (0%) |    0 (0%) |    0 (0%) |
| shell-scripting  |    16 |   1 (6.3%) |     0 (0%) |   0 (0%) |    0 (0%) |  7 (43.8%) |  1 (6.3%) |    0 (0%) |
| ssh              |    10 |    7 (70%) |    9 (90%) |   0 (0%) |    0 (0%) |    9 (90%) |   1 (10%) |    0 (0%) |
| system-calls     |     8 |     0 (0%) |     0 (0%) |   0 (0%) |    0 (0%) |     0 (0%) |    0 (0%) |    0 (0%) |
| text-processing  |    21 | 12 (57.1%) |     0 (0%) |   0 (0%) |    0 (0%) |  9 (42.9%) |  2 (9.5%) |    0 (0%) |
| unix             |    17 |  6 (35.3%) |     0 (0%) | 1 (5.9%) |    0 (0%) |  5 (29.4%) |  1 (5.9%) |    0 (0%) |

## Per-Command Matrix

| Slug                                      | Topic            | Tasks | Errors | Builder | Visual | Workflow | Path | Interview | Practice | Related | Inbound | Bidir Warn |
| ----------------------------------------- | ---------------- | ----: | -----: | :-----: | :----: | :------: | :--: | --------: | -------: | ------: | ------: | ---------: |
| add-content                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| alias                                     | linux            |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| anacron                                   | cron             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| ansible                                   | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| ansible-galaxy                            | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| ansible-playbook                          | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| ansible-vault                             | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| apk                                       | package-managers |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| apt                                       | package-managers |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| arp                                       | networking       |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| at                                        | cron             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| atq                                       | cron             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| atrm                                      | cron             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| autossh                                   | ssh              |     0 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| awk                                       | text-processing  |     2 |      0 |   no    |   no   |    2     | yes  |         0 |        0 |      29 |      29 |          0 |
| aws                                       | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        1 |       1 |       1 |          0 |
| aws-configure                             | cloud-cli        |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       7 |          0 |
| aws-ec2-describe-instances                | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| aws-ec2-run-instances                     | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| aws-eks-update-kubeconfig                 | cloud-cli        |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| aws-iam-get-user                          | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| aws-logs-tail                             | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| aws-s3-cp                                 | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| aws-s3-ls                                 | cloud-cli        |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| aws-s3-sync                               | cloud-cli        |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| aws-sts-get-caller-identity               | cloud-cli        |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| az-account-list                           | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| az-account-set                            | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| az-aks-get-credentials                    | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| az-deployment-group-create                | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| az-functionapp-update                     | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| az-group-create                           | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| az-login                                  | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| az-storage-blob-upload                    | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| az-vm-create                              | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| az-webapp-up                              | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| bash                                      | bash             |     0 |     11 |   no    |   no   |    no    |  no  |         2 |        1 |       5 |       0 |          5 |
| batch                                     | cron             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| bc                                        | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| bg                                        | bash             |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| bind                                      | bash             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| blkid                                     | file-systems     |     5 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| brew                                      | package-managers |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| bzip2                                     | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| cal                                       | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| case                                      | shell-scripting  |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| cat                                       | text-processing  |     6 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |      11 |      11 |          0 |
| cd                                        | bash             |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| chattr                                    | permissions      |     5 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       5 |          0 |
| chflags                                   | permissions      |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       0 |          3 |
| chgrp                                     | permissions      |     2 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| chmod                                     | permissions      |    22 |      8 |   no    |   6    |    2     | yes  |         0 |        0 |      12 |      14 |          0 |
| chown                                     | permissions      |     7 |      6 |   no    |   no   |    1     | yes  |         0 |        0 |       8 |       9 |          0 |
| clear                                     | linux            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| copy-item                                 | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| cp                                        | file-systems     |     2 |      1 |   no    |   no   |    2     |  no  |         0 |        0 |       2 |       2 |          0 |
| cpio                                      | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| cron                                      | cron             |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| crontab                                   | cron             |     1 |      0 |   no    |   no   |    1     | yes  |         0 |        0 |       3 |       3 |          0 |
| csplit                                    | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| curl                                      | networking       |     8 |      8 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       7 |          0 |
| cut                                       | text-processing  |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| date                                      | linux            |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| dd                                        | unix             |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| depmod                                    | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| df                                        | file-systems     |    10 |      3 |   no    |   no   |    2     | yes  |         0 |        0 |       5 |       5 |          0 |
| diff                                      | unix             |     3 |      0 |   no    |   no   |    2     |  no  |         0 |        0 |       1 |       1 |          0 |
| dig                                       | networking       |     3 |      5 |   no    |   no   |    2     | yes  |         0 |        0 |       5 |       6 |          0 |
| dmesg                                     | linux            |     5 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| dnf                                       | package-managers |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| docker-attach                             | docker           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| docker-build                              | docker           |     6 |      5 |   no    |   no   |    1     | yes  |         0 |        0 |       8 |       8 |          0 |
| docker-commit                             | docker           |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-compose                            | docker           |     5 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| docker-cp                                 | docker           |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| docker-exec                               | docker           |     6 |      3 |   no    |   no   |    1     | yes  |         0 |        0 |       6 |       6 |          0 |
| docker-images                             | docker           |     7 |      4 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       8 |          0 |
| docker-inspect                            | docker           |    12 |      4 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| docker-load                               | docker           |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-login                              | docker           |     1 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| docker-logs                               | docker           |     6 |      3 |   no    |   no   |    3     | yes  |         0 |        0 |       5 |       5 |          0 |
| docker-network                            | docker           |     3 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-ps                                 | docker           |    22 |      9 |   no    |   no   |    3     |  no  |         0 |        0 |       5 |       6 |          0 |
| docker-pull                               | docker           |     1 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| docker-push                               | docker           |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| docker-restart                            | docker           |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-rm                                 | docker           |     1 |      5 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| docker-rmi                                | docker           |     1 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| docker-run                                | docker           |    15 |     11 |   no    |   no   |    1     | yes  |         0 |        0 |      16 |      16 |          0 |
| docker-save-load                          | docker           |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-start                              | docker           |     0 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| docker-stop                               | docker           |     1 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| docker-system-df                          | docker           |     0 |      1 |   no    |   no   |    no    |  no  |         2 |        1 |       4 |       0 |          4 |
| docker-system-prune                       | docker           |     0 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       4 |          0 |
| docker-tag                                | docker           |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| docker-volume                             | docker           |     3 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       5 |          0 |
| dpkg                                      | package-managers |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| dracut                                    | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| du                                        | file-systems     |     5 |      1 |   no    |   no   |    2     |  no  |         0 |        0 |       3 |       3 |          0 |
| echo                                      | linux            |     5 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| ed                                        | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| env                                       | linux            |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| ethtool                                   | networking       |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| eval                                      | bash             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| exec                                      | bash             |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       1 |          0 |
| exit                                      | shell-scripting  |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| expand                                    | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| export                                    | linux            |     3 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| export-clixml                             | permissions      |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       2 |          1 |
| export-csv                                | powershell       |     0 |      0 |   no    |   no   |    2     |  no  |         0 |        0 |       3 |       3 |          0 |
| expr                                      | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| fdisk                                     | file-systems     |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       9 |       9 |          0 |
| fg                                        | bash             |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| find                                      | file-systems     |    29 |      3 |   yes   |   no   |    4     |  no  |         0 |        0 |      12 |      12 |          0 |
| firewall-cmd                              | networking       |     0 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| flatpak                                   | package-managers |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| fmt                                       | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| for                                       | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| foreach-object                            | powershell       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| free                                      | processes        |     4 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| fsck                                      | file-systems     |     2 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| function                                  | shell-scripting  |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| fuser                                     | processes        |     5 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| gcloud-app-deploy                         | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| gcloud-auth-login                         | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| gcloud-compute-instances-list             | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| gcloud-compute-ssh                        | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| gcloud-config-set                         | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| gcloud-container-clusters-get-credentials | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| gcloud-functions-deploy                   | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| gcloud-iam-service-accounts-create        | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| gcloud-storage-cp                         | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| gcloud-storage-ls                         | cloud-cli        |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| get-acl                                   | permissions      |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       5 |          0 |
| get-childitem                             | powershell       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       8 |       8 |          0 |
| get-command                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| get-content                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| get-help                                  | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| get-item                                  | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| get-member                                | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| get-process                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| get-service                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| getfacl                                   | permissions      |     9 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| getopts                                   | shell-scripting  |     0 |      0 |   no    |   no   |    2     |  no  |         0 |        0 |       2 |       2 |          0 |
| git-add                                   | git              |     4 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| git-archive                               | git              |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| git-bisect                                | git              |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| git-blame                                 | git              |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| git-branch                                | git              |    13 |      4 |   no    |   5    |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-checkout                              | git              |     4 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       9 |       9 |          0 |
| git-cherry-pick                           | git              |     1 |      0 |   no    |   1    |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| git-clean                                 | git              |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-clone                                 | git              |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-commit                                | git              |     5 |      6 |   yes   |   6    |    2     | yes  |         0 |        0 |       6 |       7 |          0 |
| git-config                                | git              |     0 |      4 |   no    |   no   |    no    |  no  |         1 |        0 |       5 |       0 |          5 |
| git-diff                                  | git              |     7 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| git-fetch                                 | git              |    12 |      6 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| git-init                                  | git              |     1 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       1 |          0 |
| git-log                                   | git              |    25 |      6 |   no    |   no   |    1     |  no  |         0 |        0 |       9 |       9 |          0 |
| git-merge                                 | git              |     4 |      5 |   no    |   2    |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| git-pull                                  | git              |     3 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       1 |          0 |
| git-push                                  | git              |    10 |      5 |   no    |   no   |    2     | yes  |         0 |        0 |       3 |       4 |          0 |
| git-rebase                                | git              |     5 |      3 |   no    |   1    |    1     | yes  |         0 |        0 |       5 |       5 |          0 |
| git-reflog                                | git              |     4 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| git-remote                                | git              |     5 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| git-reset                                 | git              |     9 |      0 |   no    |   1    |    1     |  no  |         0 |        0 |       7 |       7 |          0 |
| git-restore                               | git              |     3 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| git-revert                                | git              |     3 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| git-rm                                    | git              |     3 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| git-shortlog                              | git              |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| git-show                                  | git              |    10 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-stash                                 | git              |     5 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-status                                | git              |    31 |      9 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       5 |          0 |
| git-subtree                               | git              |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| git-switch                                | git              |     9 |      3 |   no    |   1    |    1     | yes  |         0 |        0 |       4 |       4 |          0 |
| git-tag                                   | git              |     4 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| git-worktree                              | git              |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| grep                                      | linux            |     8 |      0 |   yes   |   no   |    4     | yes  |         0 |        0 |      19 |      19 |          0 |
| gzip                                      | unix             |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| head                                      | text-processing  |     4 |      0 |   no    |   no   |    2     |  no  |         0 |        0 |       6 |       6 |          0 |
| helm-install                              | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| helm-list                                 | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| helm-repo-add                             | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| helm-rollback                             | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| helm-upgrade                              | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| history                                   | linux            |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| host                                      | networking       |     0 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| hostname                                  | networking       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| htop                                      | processes        |     4 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       7 |       6 |          0 |
| icacls                                    | permissions      |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       3 |          1 |
| if                                        | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| ifconfig                                  | networking       |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       7 |       7 |          0 |
| import-clixml                             | permissions      |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       2 |          1 |
| import-csv                                | powershell       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| insmod                                    | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| invoke-restmethod                         | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| invoke-webrequest                         | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| iostat                                    | processes        |     4 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| ip                                        | networking       |     6 |      3 |   no    |   no   |    2     |  no  |         0 |        0 |      15 |      15 |          0 |
| iptables                                  | networking       |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| iw                                        | networking       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| iwconfig                                  | networking       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| jobs                                      | bash             |     1 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| join                                      | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| journalctl                                | linux            |     4 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| jq                                        | devops-utilities |     0 |      0 |   no    |   no   |    1     | yes  |         0 |        0 |       7 |       7 |          0 |
| kill                                      | processes        |    11 |      1 |   no    |   4    |    2     | yes  |         0 |        0 |      11 |      11 |          0 |
| killall                                   | processes        |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| kmod                                      | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| kubectl-annotate                          | kubernetes       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| kubectl-api-resources                     | kubernetes       |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| kubectl-apply                             | kubernetes       |     0 |      8 |   no    |   no   |    1     |  no  |         0 |        0 |       8 |       9 |          0 |
| kubectl-auth                              | kubernetes       |     0 |      2 |   no    |   no   |    no    |  no  |         2 |        1 |       4 |       0 |          4 |
| kubectl-cluster-info                      | kubernetes       |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| kubectl-config                            | kubernetes       |     0 |      5 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       2 |          0 |
| kubectl-cordon                            | kubernetes       |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| kubectl-create                            | kubernetes       |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| kubectl-delete                            | kubernetes       |     0 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| kubectl-describe                          | kubernetes       |     0 |      9 |   no    |   no   |    3     |  no  |         0 |        0 |       6 |       8 |          0 |
| kubectl-drain                             | kubernetes       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| kubectl-edit                              | kubernetes       |     0 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| kubectl-events                            | kubernetes       |     0 |      5 |   no    |   no   |    no    |  no  |         2 |        1 |       4 |       0 |          4 |
| kubectl-exec                              | kubernetes       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| kubectl-explain                           | kubernetes       |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| kubectl-get                               | kubernetes       |     0 |     12 |   no    |   no   |    4     | yes  |         0 |        0 |      10 |      12 |          0 |
| kubectl-label                             | kubernetes       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| kubectl-logs                              | kubernetes       |     0 |      2 |   no    |   no   |    2     | yes  |         0 |        0 |       5 |       6 |          0 |
| kubectl-port-forward                      | kubernetes       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| kubectl-rollout                           | kubernetes       |     0 |      0 |   no    |   no   |    2     | yes  |         0 |        0 |       6 |       6 |          0 |
| kubectl-scale                             | kubernetes       |     0 |      0 |   no    |   no   |    no    | yes  |         0 |        0 |       4 |       4 |          0 |
| kubectl-taint                             | kubernetes       |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| kubectl-top                               | kubernetes       |     0 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       4 |          0 |
| less                                      | text-processing  |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| let                                       | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| locate                                    | file-systems     |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| ls                                        | file-systems     |    28 |      8 |   yes   |   no   |    1     | yes  |         0 |        0 |      12 |      13 |          0 |
| lsattr                                    | permissions      |     3 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| lsblk                                     | file-systems     |    10 |      4 |   no    |   no   |    2     |  no  |         0 |        0 |       8 |       8 |          0 |
| lsmod                                     | kernel           |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| lsof                                      | file-systems     |    10 |      3 |   no    |   no   |    1     | yes  |         0 |        0 |       6 |       6 |          0 |
| make                                      | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| man                                       | linux            |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| mkdir                                     | file-systems     |     7 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| mkfs                                      | file-systems     |     1 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| mkinitcpio                                | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| modinfo                                   | kernel           |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| modprobe                                  | kernel           |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       7 |       7 |          0 |
| more                                      | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| mount                                     | file-systems     |     6 |      3 |   no    |   no   |    2     |  no  |         0 |        0 |       7 |       7 |          0 |
| mtr                                       | networking       |     0 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       7 |          0 |
| mv                                        | file-systems     |     1 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| nc                                        | networking       |     3 |      4 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       8 |          0 |
| netstat                                   | networking       |     2 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |      11 |      11 |          0 |
| new-item                                  | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| nice                                      | processes        |     3 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| nl                                        | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| nmap                                      | networking       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| nmcli                                     | networking       |     0 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| nohup                                     | processes        |     2 |      0 |   no    |   1    |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| nslookup                                  | networking       |     2 |      4 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| openssl                                   | networking       |     0 |      2 |   no    |   no   |    no    |  no  |         1 |        1 |       4 |       0 |          4 |
| packer                                    | devops-utilities |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| pacman                                    | package-managers |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| parted                                    | file-systems     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| paste                                     | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| patch                                     | unix             |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| pgrep                                     | processes        |     6 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       8 |          0 |
| pidof                                     | processes        |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       4 |          0 |
| ping                                      | networking       |     3 |      5 |   no    |   no   |    2     |  no  |         0 |        0 |      13 |      13 |          0 |
| pkill                                     | processes        |     7 |      0 |   no    |   1    |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| printf                                    | shell-scripting  |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| ps                                        | processes        |    29 |      0 |   no    |   6    |    3     | yes  |         0 |        0 |      12 |      13 |          0 |
| pstree                                    | processes        |     3 |      0 |   no    |   3    |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| pwd                                       | bash             |     1 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| read                                      | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| regex-alternation                         | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| regex-anchors                             | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| regex-character-classes                   | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| regex-groups                              | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| regex-lookaround                          | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| regex-quantifiers                         | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| regex-shorthand-classes                   | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| regex-wildcard                            | regex            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| remove-item                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| renice                                    | processes        |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| return                                    | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| rm                                        | file-systems     |     6 |      5 |   no    |   no   |    2     |  no  |         0 |        0 |       5 |       5 |          0 |
| rmdir                                     | file-systems     |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| rmmod                                     | kernel           |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| route                                     | networking       |     0 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| rpm                                       | package-managers |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| sar                                       | processes        |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| scp                                       | ssh              |     5 |      3 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| screen                                    | linux            |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| script                                    | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| sed                                       | text-processing  |     2 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |      24 |      24 |          0 |
| select-object                             | powershell       |     0 |      0 |   no    |   no   |    2     |  no  |         0 |        0 |       7 |       7 |          0 |
| set                                       | bash             |     2 |      6 |   no    |   no   |    no    | yes  |         0 |        0 |       0 |       1 |          0 |
| set-acl                                   | permissions      |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       5 |          0 |
| set-content                               | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| set-location                              | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| setfacl                                   | permissions      |     8 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| setgid                                    | permissions      |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| setuid                                    | permissions      |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| sftp                                      | ssh              |     2 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| shift                                     | shell-scripting  |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| shopt                                     | bash             |     0 |      3 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       1 |          0 |
| snap                                      | package-managers |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| sort                                      | text-processing  |     8 |      0 |   no    |   no   |    3     |  no  |         0 |        0 |       5 |       5 |          0 |
| sort-object                               | powershell       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| source                                    | bash             |     2 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       4 |          0 |
| split                                     | text-processing  |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| ss                                        | networking       |     7 |      3 |   no    |   no   |    3     | yes  |         0 |        0 |       7 |       7 |          0 |
| ssh                                       | ssh              |    14 |     24 |   no    |   no   |    4     | yes  |         0 |        0 |       3 |       3 |          0 |
| ssh-add                                   | ssh              |     1 |      6 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| ssh-agent                                 | ssh              |     1 |      4 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| ssh-copy-id                               | ssh              |     2 |      2 |   no    |   no   |    2     |  no  |         0 |        0 |       0 |       0 |          0 |
| ssh-keygen                                | ssh              |     3 |      7 |   no    |   no   |    2     |  no  |         0 |        0 |       0 |       0 |          0 |
| ssh-keyscan                               | ssh              |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| sshd                                      | ssh              |     0 |     10 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| start-process                             | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| sticky-bit                                | permissions      |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| strace                                    | linux            |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| su                                        | linux            |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| sudo                                      | linux            |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| syscall-device-control                    | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       0 |       0 |          0 |
| syscall-file-io                           | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| syscall-file-metadata                     | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| syscall-io-multiplexing                   | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| syscall-memory-management                 | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| syscall-process-management                | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| syscall-process-tracing                   | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| syscall-sockets                           | system-calls     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| sysctl                                    | kernel           |     5 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| systemctl                                 | linux            |     2 |      2 |   no    |   no   |    3     |  no  |         0 |        0 |       8 |       8 |          0 |
| tac                                       | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| tail                                      | text-processing  |     3 |      0 |   no    |   no   |    3     |  no  |         0 |        0 |       8 |       8 |          0 |
| takeown                                   | permissions      |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       3 |          1 |
| tar                                       | unix             |     4 |      0 |   yes   |   no   |    4     |  no  |         0 |        0 |       4 |       4 |          0 |
| tcpdump                                   | networking       |     1 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       6 |       6 |          0 |
| tee                                       | unix             |     2 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| terraform-apply                           | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| terraform-destroy                         | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| terraform-init                            | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| terraform-plan                            | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| terraform-state-list                      | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       1 |       1 |          0 |
| test                                      | shell-scripting  |     0 |      0 |   no    |   no   |    no    | yes  |         0 |        0 |       5 |       5 |          0 |
| test-path                                 | powershell       |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| time                                      | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| tmux                                      | linux            |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| top                                       | processes        |    10 |      0 |   no    |   1    |    2     |  no  |         0 |        0 |      15 |      15 |          0 |
| tr                                        | text-processing  |     1 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| traceroute                                | networking       |     2 |      1 |   no    |   no   |    2     |  no  |         0 |        0 |       4 |       4 |          0 |
| trap                                      | shell-scripting  |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       5 |       5 |          0 |
| tree                                      | file-systems     |     0 |      1 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| tune2fs                                   | file-systems     |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       1 |          0 |
| type                                      | bash             |     2 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
| ufw                                       | networking       |     2 |      2 |   no    |   no   |    2     |  no  |         6 |        0 |       3 |       3 |          0 |
| umask                                     | permissions      |     1 |      1 |   no    |   1    |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| umount                                    | file-systems     |     9 |      2 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| unexpand                                  | text-processing  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| uniq                                      | text-processing  |     4 |      0 |   no    |   no   |    2     | yes  |         0 |        0 |       4 |       4 |          0 |
| uptime                                    | linux            |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| vagrant                                   | devops-utilities |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| vi                                        | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       5 |       5 |          0 |
| visudo                                    | permissions      |     3 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| vmstat                                    | processes        |     2 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| wait                                      | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       6 |       6 |          0 |
| watch                                     | linux            |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       2 |       2 |          0 |
| wc                                        | text-processing  |     1 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       7 |       7 |          0 |
| wget                                      | networking       |     1 |      2 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       2 |          0 |
| where-object                              | powershell       |     0 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       4 |       4 |          0 |
| which                                     | bash             |     1 |      4 |   no    |   no   |    no    |  no  |         0 |        0 |       1 |       2 |          0 |
| while                                     | shell-scripting  |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       4 |       4 |          0 |
| whoami                                    | linux            |     4 |      0 |   no    |   no   |    1     |  no  |         0 |        0 |       0 |       0 |          0 |
| whois                                     | networking       |     0 |      1 |   no    |   no   |    1     |  no  |         0 |        0 |       3 |       3 |          0 |
| xargs                                     | unix             |     3 |      0 |   no    |   no   |    1     | yes  |         0 |        0 |       3 |       3 |          0 |
| xz                                        | unix             |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       3 |       3 |          0 |
| yq                                        | devops-utilities |     0 |      0 |   no    |   no   |    no    |  no  |         0 |        0 |       2 |       2 |          0 |
