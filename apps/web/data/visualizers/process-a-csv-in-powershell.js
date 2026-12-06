export const processACsvInPowershell = {
  engine: 'pipeline-strip',
  slug: 'process-a-csv-in-powershell',
  title: 'Process a CSV With the PowerShell Pipeline',
  subtitle: 'Watch structured CSV objects get filtered, enriched with tax, and exported cleanly.',
  category: 'powershell',
  stages: [
    {
      id: 'import-csv',
      stageNumber: 1,
      label: 'Import-Csv',
      sublabel: 'Parse into objects',
      risk: 'safe',
      command: 'Import-Csv -Path .\\orders.csv | Select-Object -First 5 | Format-Table -AutoSize',
      inputSample:
        'OrderId,Customer,Status,Amount\n101,"Acme, Inc.",Completed,100\n102,Beta LLC,Cancelled,50\n103,Gamma Co,Completed,200\n104,Delta Corp,Completed,0',
      outputSample:
        'OrderId Customer   Status    Amount\n------- --------   ------    ------\n101     Acme, Inc. Completed 100\n102     Beta LLC   Cancelled 50\n103     Gamma Co   Completed 200\n104     Delta Corp Completed 0',
      output:
        'OrderId Customer   Status    Amount\n------- --------   ------    ------\n101     Acme, Inc. Completed 100\n102     Beta LLC   Cancelled 50\n103     Gamma Co   Completed 200\n104     Delta Corp Completed 0',
      explanation:
        'Unlike naive text splitting, Import-Csv respects quoted commas ("Acme, Inc.") and converts each CSV row into a typed PSCustomObject using the header row as property names.',
      whatToLookFor:
        'Confirm every column appears separately in Format-Table—if all columns collapse into one header, your file uses semicolons (`-Delimiter \';\'`) or tabs (`-Delimiter "`t"`).',
    },
    {
      id: 'where-object',
      stageNumber: 2,
      label: 'Where-Object',
      sublabel: 'Filter valid rows',
      risk: 'safe',
      command:
        "Import-Csv .\\orders.csv | Where-Object { $_.Status -eq 'Completed' -and [decimal]$_.Amount -gt 0 }",
      inputSample:
        '101 | Acme, Inc. | Completed | 100\n102 | Beta LLC   | Cancelled | 50\n103 | Gamma Co   | Completed | 200\n104 | Delta Corp | Completed | 0',
      outputSample: '101 | Acme, Inc. | Completed | 100\n103 | Gamma Co   | Completed | 200',
      output:
        'OrderId Customer   Status    Amount\n------- --------   ------    ------\n101     Acme, Inc. Completed 100\n103     Gamma Co   | Completed 200',
      explanation:
        'Drops cancelled, blank, and zero-amount rows early before running math or formatting logic.',
      whatToLookFor:
        'Always cast `[decimal]$_.Amount` (CSV imports every field as a string); without casting, string comparisons treat "9" as greater than "100".',
    },
    {
      id: 'foreach-object',
      stageNumber: 3,
      label: 'ForEach-Object',
      sublabel: 'Compute Tax & Total',
      risk: 'safe',
      command:
        'ForEach-Object { $a=[decimal]$_.Amount; [PSCustomObject]@{OrderId=$_.OrderId.Trim(); Customer=$_.Customer.Trim(); Amount=$a; Tax=[math]::Round($a*0.18,2); Total=[math]::Round($a*1.18,2)} }',
      inputSample: '101 | " Acme, Inc. " | 100\n103 | "Gamma Co "    | 200',
      outputSample:
        'OrderId : 101 | Customer : Acme, Inc. | Amount : 100 | Tax : 18 | Total : 118\nOrderId : 103 | Customer : Gamma Co   | Amount : 200 | Tax : 36 | Total : 236',
      output:
        'OrderId Customer   Amount Tax Total\n------- --------   ------ --- -----\n101     Acme, Inc.    100  18   118\n103     Gamma Co      200  36   236',
      explanation:
        'Streams row by row, trims stray leading/trailing whitespace, calculates 18% Tax and Total, and emits clean objects without mutating the source file.',
      whatToLookFor:
        'Verify Tax + Amount equals Total on the first few rows and no `Cannot convert value "" to type "System.Decimal"` errors appear from malformed blank cells.',
    },
    {
      id: 'select-object',
      stageNumber: 4,
      label: 'Select-Object',
      sublabel: 'Lock column order',
      risk: 'safe',
      command: 'Select-Object OrderId, Customer, Amount, Tax, Total',
      inputSample: 'PSCustomObjects with OrderId, Customer, Amount, Tax, Total (+ any stray props)',
      outputSample:
        'OrderId Customer   Amount Tax Total\n------- --------   ------ --- -----\n101     Acme, Inc.    100  18   118\n103     Gamma Co      200  36   236',
      output:
        'OrderId Customer   Amount Tax Total\n------- --------   ------ --- -----\n101     Acme, Inc.    100  18   118\n103     Gamma Co      200  36   236',
      explanation:
        'Enforces an explicit, predictable column order and strips any unintended helper properties before writing to disk.',
      whatToLookFor:
        'Check that no column displays blank values caused by a property-name typo between ForEach-Object and Select-Object.',
    },
    {
      id: 'export-csv',
      stageNumber: 5,
      label: 'Export-Csv',
      sublabel: 'Write UTF-8 output',
      risk: 'caution',
      command:
        'Export-Csv -Path .\\orders-cleaned.csv -NoTypeInformation -Encoding UTF8; Get-Content .\\orders-cleaned.csv -TotalCount 5',
      inputSample: '2 cleaned PSCustomObjects',
      outputSample:
        '"OrderId","Customer","Amount","Tax","Total"\n"101","Acme, Inc.","100","18","118"\n"103","Gamma Co","200","36","236"',
      output:
        '"OrderId","Customer","Amount","Tax","Total"\n"101","Acme, Inc.","100","18","118"\n"103","Gamma Co","200","36","236"',
      explanation:
        'Saves the transformed dataset to a new UTF-8 CSV file (`orders-cleaned.csv`) without the legacy `#TYPE` header line while leaving `orders.csv` untouched.',
      whatToLookFor:
        'Confirm line 1 starts directly with `"OrderId"` (not `#TYPE System.Management.Automation.PSCustomObject`) and quoted commas remain wrapped in double quotes.',
    },
  ],
};
