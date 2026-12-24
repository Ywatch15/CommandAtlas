---
title: Linux Essentials for Beginners
subtitle: Build daily fluency navigating directories, filtering text, managing permissions, and diagnosing running processes from the terminal.
audience: student
level: beginner
estimatedHours: 4
status: draft
outcomes:
  - You can move through directories, create and remove files safely, and check built-in manuals before running unfamiliar commands.
  - You can locate files by name and measure directory disk usage without scanning the filesystem manually.
  - You can inspect log files, filter matching lines, and connect commands with pipes and output redirection.
  - You can read symbolic and numeric file permissions, explain default masks, and assign safe modes without using `777`.
  - You can verify your current user, update file ownership cleanly, and apply `sudo` only when elevated rights are required.
  - You can inspect active processes, stop stuck jobs cleanly, and check memory, mount, and service status during basic slowdowns.
prerequisites: []
modules:
  - title: Module 1 — Navigating the Filesystem & Finding Help
    lessons:
      - orientation-and-getting-help
      - creating-and-moving-files
      - locating-files-and-disk-basics
  - title: Module 2 — Reading, Searching & Connecting Text
    lessons:
      - reading-files-safely
      - searching-and-filtering-output
      - redirection-pipes-and-shell-habits
  - title: Module 3 — Users, Permissions & Ownership
    lessons:
      - reading-and-changing-permissions
      - defaults-and-special-modes
      - ownership-and-privilege-escalation
  - title: Module 4 — Processes, Storage & Troubleshooting
    lessons:
      - inspecting-running-processes
      - controlling-and-stopping-jobs
      - logs-services-and-storage-health
finalProject:
  title: Sandbox Project Audit & Cleanup
  brief: Create a temporary practice folder in your home directory containing nested subfolders, a sample log file, and a starter shell script. Use search, text-filtering, permission, and process tools to inspect its layout, grant execute permission only to the owner, save a filtered summary report using redirection, and confirm no background test job remains running when you finish.
  checklist:
    - Create a nested folder tree, copy a sample file into it, and inspect the layout with `tree` or `ls`.
    - Filter lines matching a chosen keyword from a sample log and save the sorted summary to a new file using redirection.
    - Set the sample script to owner-executable and confirm its mode bits without using `chmod 777`.
    - Start a harmless background job, locate its PID in process output, and stop it cleanly.
    - Record free disk space and memory status in your report file and remove the temporary folder afterward.
---

This course organizes existing CommandAtlas commands, tasks, workflows, and visuals into a structured beginner path. Open each linked item in order rather than memorizing isolated flags.
