export const auditAFolderInPowershell = {
  engine: 'pipeline-strip',
  slug: 'audit-a-folder-in-powershell',
  title: 'Audit a Folder in PowerShell',
  subtitle: 'Inventory nested Windows files, rank by exact byte size, and export a spreadsheet.',
  category: 'powershell',
  stages: [
    {
      id: 'gci-recurse',
      stageNumber: 1,
      label: 'Get-ChildItem',
      sublabel: 'Recurse files only',
      risk: 'safe',
      command: 'Get-ChildItem -Path .\\Projects -File -Recurse -ErrorAction SilentlyContinue',
      inputSample: '.\\Projects (nested folders, symlinks, and files)',
      outputSample:
        'Mode   LastWriteTime      Length Name\n----   -------------      ------ ----\n-a---  11/18/2026  482344960 video-demo.mp4\n-a---  12/01/2026  124780544 build-cache.zip\n-a---  12/05/2026       4120 README.md',
      output:
        'Mode   LastWriteTime      Length Name\n----   -------------      ------ ----\n-a---  11/18/2026  482344960 video-demo.mp4\n-a---  12/01/2026  124780544 build-cache.zip\n-a---  12/05/2026       4120 README.md',
      explanation:
        'Recursively enumerates only file objects (`-File`, excluding directories) while skipping access-denied errors on protected system folders.',
      whatToLookFor:
        'Add `-Force` if you also want hidden files (such as `.git` packfiles or `.env` files) included in your storage audit.',
    },
    {
      id: 'sort-length',
      stageNumber: 2,
      label: 'Sort-Object',
      sublabel: 'Largest first',
      risk: 'safe',
      command:
        'Get-ChildItem .\\Projects -File -Recurse -ErrorAction SilentlyContinue | Sort-Object -Property Length -Descending',
      inputSample: 'README.md (4,120 B), build-cache.zip (124 MB), video-demo.mp4 (482 MB)',
      outputSample: '482344960  video-demo.mp4\n124780544  build-cache.zip\n     4120  README.md',
      output:
        'Mode   LastWriteTime      Length Name\n----   -------------      ------ ----\n-a---  11/18/2026  482344960 video-demo.mp4\n-a---  12/01/2026  124780544 build-cache.zip\n-a---  12/05/2026       4120 README.md',
      explanation:
        'Sorts `FileInfo` objects strictly by numeric byte `Length` descending before slicing the top N items.',
      whatToLookFor:
        'Sorting on exact numeric `Length` avoids text-sorting bugs and ensures the single heaviest files always surface at row 1.',
    },
    {
      id: 'select-audit-cols',
      stageNumber: 3,
      label: 'Select-Object',
      sublabel: 'Top 50 & SizeMB',
      risk: 'safe',
      command:
        "Select-Object -First 50 Name, DirectoryName, @{Name='SizeMB';Expression={[math]::Round($_.Length/1MB,2)}}, LastWriteTime",
      inputSample:
        'FileInfo objects with 20+ .NET properties (PSDrive, VersionInfo, Attributes...)',
      outputSample:
        'Name            DirectoryName          SizeMB LastWriteTime\n----            -------------          ------ -------------\nvideo-demo.mp4  C:\\Projects\\media      460.00 11/18/2026 09:12\nbuild-cache.zip C:\\Projects\\web        119.00 12/01/2026 18:45',
      output:
        'Name            DirectoryName          SizeMB LastWriteTime\n----            -------------          ------ -------------\nvideo-demo.mp4  C:\\Projects\\media      460.00 11/18/2026 09:12\nbuild-cache.zip C:\\Projects\\web        119.00 12/01/2026 18:45',
      explanation:
        'Keeps the top 50 largest files and computes a clean human-readable `SizeMB` column while dropping 20+ noisy internal `.NET` properties.',
      whatToLookFor:
        'Inspect `LastWriteTime` alongside `SizeMB` to spot stale multi-hundred-MB installers, archives, or old build caches safe to remove.',
    },
    {
      id: 'export-audit-csv',
      stageNumber: 4,
      label: 'Export-Csv',
      sublabel: 'Save UTF-8 report',
      risk: 'caution',
      command:
        'Export-Csv -Path .\\folder-audit.csv -NoTypeInformation -Encoding UTF8; Get-Content .\\folder-audit.csv -TotalCount 4',
      inputSample: 'Top 50 projected audit rows',
      outputSample:
        '"Name","DirectoryName","SizeMB","LastWriteTime"\n"video-demo.mp4","C:\\Projects\\media","460","11/18/2026 09:12:00"\n"build-cache.zip","C:\\Projects\\web","119","12/01/2026 18:45:00"',
      output:
        '"Name","DirectoryName","SizeMB","LastWriteTime"\n"video-demo.mp4","C:\\Projects\\media","460","11/18/2026 09:12:00"\n"build-cache.zip","C:\\Projects\\web","119","12/01/2026 18:45:00"',
      explanation:
        'Writes a shareable UTF-8 CSV report to `folder-audit.csv` without modifying or deleting a single file inside `.\\Projects`.',
      whatToLookFor:
        'Confirm `folder-audit.csv` opens cleanly in Excel with 4 columns and zero `#TYPE` metadata header lines.',
    },
  ],
};
