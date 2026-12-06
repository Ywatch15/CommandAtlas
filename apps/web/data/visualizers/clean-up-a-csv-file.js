export const cleanUpACsvFile = {
  engine: 'pipeline-strip',
  slug: 'clean-up-a-csv-file',
  title: 'Clean Up and Summarize a CSV File',
  subtitle: 'Extract columns, deduplicate rows while preserving the header, and compute totals.',
  category: 'text-processing',
  stages: [
    {
      id: 'cut-cols',
      stageNumber: 1,
      label: 'cut -d, -f1,3,4',
      sublabel: 'Drop extra columns',
      risk: 'safe',
      command: "cut -d',' -f1,3,4 sales.csv",
      inputSample:
        'id,ts,region,amount\n101,09:00,APAC,250\n101,09:05,APAC,250\n102,09:12,EMEA,400\n103,09:15,APAC,0',
      outputSample: 'id,region,amount\n101,APAC,250\n101,APAC,250\n102,EMEA,400\n103,APAC,0',
      output: 'id,region,amount\n101,APAC,250\n101,APAC,250\n102,EMEA,400\n103,APAC,0',
      explanation:
        'Drops the export timestamp column (ts) so duplicate order rows become identical and can be collapsed cleanly.',
      whatToLookFor:
        'Confirm columns align cleanly—if any CSV cell contains commas inside double quotes ("Acme, Inc."), switch to PowerShell Import-Csv or Python csv instead of cut.',
    },
    {
      id: 'sort-body',
      stageNumber: 2,
      label: 'tail +2 | sort',
      sublabel: 'Sort without header',
      risk: 'safe',
      command:
        "(head -n 1 sales.csv | cut -d',' -f1,3,4; tail -n +2 sales.csv | cut -d',' -f1,3,4 | sort) > sales-sorted.csv",
      inputSample: 'id,region,amount\n102,EMEA,400\n101,APAC,250\n101,APAC,250',
      outputSample: 'id,region,amount\n101,APAC,250\n101,APAC,250\n102,EMEA,400',
      output: 'id,region,amount\n101,APAC,250\n101,APAC,250\n102,EMEA,400',
      explanation:
        'Writes line 1 (the header) untouched, then sorts all data rows from line 2 onward (tail -n +2) into sales-sorted.csv.',
      whatToLookFor:
        'Verify `head -n 1 sales-sorted.csv` still shows `id,region,amount` and was not sorted alphabetically into the middle of the file.',
    },
    {
      id: 'uniq-dedup',
      stageNumber: 3,
      label: 'uniq',
      sublabel: 'Remove duplicates',
      risk: 'safe',
      command: '(head -n 1 sales-sorted.csv; tail -n +2 sales-sorted.csv | uniq) > sales-clean.csv',
      inputSample: 'id,region,amount\n101,APAC,250\n101,APAC,250\n102,EMEA,400',
      outputSample: 'id,region,amount\n101,APAC,250\n102,EMEA,400',
      output: 'id,region,amount\n101,APAC,250\n102,EMEA,400',
      explanation:
        'Collapses consecutive identical data rows into sales-clean.csv without modifying your original sales.csv.',
      whatToLookFor:
        'Duplicate order 101 appears only once now, preventing double-counting in revenue sums.',
    },
    {
      id: 'awk-sum',
      stageNumber: 4,
      label: 'awk -F,',
      sublabel: 'Filter & sum totals',
      risk: 'safe',
      command:
        'awk -F\',\' \'NR>1 && $3+0>0 {t+=$3; r[$2]+=$3} END {printf "Total: %.2f\\n", t; for (k in r) printf "%-6s %.2f\\n", k, r[k]}\' sales-clean.csv',
      inputSample: 'id,region,amount\n101,APAC,250\n102,EMEA,400\n103,APAC,0',
      outputSample: 'Total: 650.00\nAPAC   250.00\nEMEA   400.00',
      output: 'Total: 650.00\nAPAC   250.00\nEMEA   400.00',
      explanation:
        'Skips the header (NR>1), ignores zero or malformed rows ($3+0>0), and computes both a grand total and per-region subtotals.',
      whatToLookFor:
        'Verify the sum of all regional subtotals equals the Grand Total (250.00 + 400.00 = 650.00) and zero-amount rows like id 103 were excluded.',
    },
    {
      id: 'wc-verify',
      stageNumber: 5,
      label: 'wc -l',
      sublabel: 'Verify row counts',
      risk: 'safe',
      command: 'wc -l sales.csv sales-clean.csv',
      inputSample: 'sales.csv (5 lines)\nsales-clean.csv (4 lines)',
      outputSample: '   5 sales.csv\n   4 sales-clean.csv',
      output: '   5 sales.csv\n   4 sales-clean.csv\n   9 total',
      explanation:
        'Compares line counts before and after cleanup as a fast sanity check before sharing or importing sales-clean.csv.',
      whatToLookFor:
        'Confirm sales-clean.csv is non-empty and the difference matches the expected number of duplicate rows removed (1 row).',
    },
  ],
};
