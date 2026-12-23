Add-Type -AssemblyName System.IO.Compression.FileSystem

function Read-Docx {
    param([string]$FilePath)
    $zip = [System.IO.Compression.ZipFile]::OpenRead($FilePath)
    $entry = $zip.GetEntry('word/document.xml')
    $stream = $entry.Open()
    $reader = New-Object System.IO.StreamReader($stream)
    $xml = [xml]$reader.ReadToEnd()
    $reader.Close()
    $stream.Close()
    $zip.Dispose()

    $paragraphs = $xml.document.body.ChildNodes | ForEach-Object {
        if ($_.LocalName -eq 'p') {
            $_.InnerText
        } elseif ($_.LocalName -eq 'tbl') {
            # Format tables as text
            $rows = $_.tr | ForEach-Object {
                $cells = $_.tc | ForEach-Object { $_.InnerText.Trim() }
                ($cells -join " | ")
            }
            $rows -join "`n"
        }
    }
    return ($paragraphs -join "`n")
}

$prd = Read-Docx (Join-Path $PSScriptRoot "Docs\GreenRoots_Monitoring_Zone_PRD (1).docx")
$prd | Out-File -FilePath (Join-Path $PSScriptRoot "Docs\PRD_extracted.txt") -Encoding utf8
Write-Host "PRD extracted, length: $($prd.Length)"

$trd = Read-Docx (Join-Path $PSScriptRoot "Docs\GreenRoots_Monitoring_Zone_TRD (1).docx")
$trd | Out-File -FilePath (Join-Path $PSScriptRoot "Docs\TRD_extracted.txt") -Encoding utf8
Write-Host "TRD extracted, length: $($trd.Length)"
