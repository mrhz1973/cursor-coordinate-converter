# Windows PowerShell 5.1+; same ordinary Linux worker as macOS.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Head,
    [ValidateSet('Check','Deliver')][string]$Operation='Check'
)
$ErrorActionPreference = 'Stop'
if ($Head -cnotmatch '\A[0-9a-f]{40}\z') { throw 'Expected a full main commit.' }
$relative = 'docs/hosting/gis-runtime-artifact/deliver_signed.py'
$gitCmd = (Get-Command -CommandType Application git.exe -ErrorAction Stop | Select-Object -First 1).Source
$sshCmd = Join-Path $env:SystemRoot 'System32\OpenSSH\ssh.exe'
$config = Join-Path $HOME '.ssh\tmar-gis-deploy.conf'
if (!(Test-Path -LiteralPath $sshCmd -PathType Leaf) -or !(Test-Path -LiteralPath $config -PathType Leaf)) { throw 'Missing fixed SSH client or profile.' }
$rules = Get-Content -LiteralPath $config
if (!($rules -match '^\s*Host\s+tmar-gis-deploy\s*$') -or !($rules -match '^\s*User\s+tmar-gis-deploy\s*$') -or
    ($rules -match '^\s*(ProxyCommand|ProxyJump|RemoteCommand|Match|Include)\s')) {throw 'Unexpected SSH profile.'}
$canonical = 'https://github.com/mrhz1973/cursor-coordinate-converter.git'
$origin = & $gitCmd remote get-url origin
if ($LASTEXITCODE -ne 0 -or ($origin -cne $canonical -and $origin -cne ($canonical -replace '\.git$',''))) {throw 'Unexpected origin.'}
foreach ($refName in @('HEAD','refs/remotes/origin/main')) {
    $id = & $gitCmd rev-parse --verify $refName
    if ($LASTEXITCODE -ne 0 -or $id -cne $Head) {throw 'Stale local reference.'}
}
$remote = & $gitCmd -c http.sslVerify=true -c http.followRedirects=false -c credential.interactive=false ls-remote --exit-code $canonical refs/heads/main
if ($LASTEXITCODE -ne 0 -or $remote -cne ($Head + [char]9 + 'refs/heads/main')) {throw 'Remote changed.'}
$srcInfo = New-Object System.Diagnostics.ProcessStartInfo
$srcInfo.FileName = $gitCmd
$srcInfo.Arguments = 'cat-file blob ' + $Head + ':' + $relative
$srcInfo.WorkingDirectory = (Get-Location).ProviderPath
$srcInfo.UseShellExecute = $false
$srcInfo.CreateNoWindow = $true
$srcInfo.RedirectStandardOutput = $true
$src = [System.Diagnostics.Process]::Start($srcInfo)
$memory = New-Object System.IO.MemoryStream
try {
    $buffer = New-Object byte[] 16384
    while (($count = $src.StandardOutput.BaseStream.Read($buffer,0,$buffer.Length)) -gt 0) {
        if ($memory.Length + $count -gt 131072) {throw 'Unexpected client size.'}
        $memory.Write($buffer,0,$count)
    }
    $src.WaitForExit()
    if ($src.ExitCode -ne 0) {throw 'Missing client.'}
    $program = $memory.ToArray()
} finally {
    $src.Dispose()
    $memory.Dispose()
}
$algorithm = [System.Security.Cryptography.SHA256]::Create()
try { $digest = ([BitConverter]::ToString($algorithm.ComputeHash($program))).Replace('-','').ToLowerInvariant() }
finally { $algorithm.Dispose() }
if ($digest -cne 'aacdc1ffc1f4404e16f1b5b154dd676947b1ff5aadf031e293087ec99cf1c76e') {throw 'Unreviewed client.'}
$verb = if ($Operation -eq 'Check') {'--host-check'} else {'--host-deliver'}
$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = $sshCmd
$start.Arguments = '-T -F "' + $config + '" -o BatchMode=yes -o StrictHostKeyChecking=yes -o UpdateHostKeys=no -o ConnectionAttempts=1 -o ClearAllForwardings=yes -o ForwardAgent=no -o ConnectTimeout=8 -o ControlMaster=no -o ControlPath=none tmar-gis-deploy "/usr/bin/python3 -ISB - ' + $verb + ' ' + $Head + '"'
$start.UseShellExecute = $false
$start.CreateNoWindow = $true
$start.RedirectStandardInput = $true
$start.RedirectStandardOutput = $true
$worker = [System.Diagnostics.Process]::Start($start)
try {
    $output = $worker.StandardOutput.ReadToEndAsync()
    $worker.StandardInput.BaseStream.Write($program,0,$program.Length)
    $worker.StandardInput.BaseStream.Close()
    if (!$worker.WaitForExit(1750000)) {throw 'Outcome unknown. Do not retry.'}
    $reply = $output.GetAwaiter().GetResult().Trim()
    if ($worker.ExitCode -ne 0) {throw 'Not confirmed. Check the VPS before another request.'}
    $format = if ($Operation -eq 'Check') {'^GIS_HOST_CHECK '+$Head+' (NO_SIGNED_DECISION|SIGNATURE_PRESENT_NOT_AUTHORIZATION)$'} else {'^GIS_CLIENT_VERIFIED [0-9]+ [0-9a-f]{64} '+$Head+'$'}
    if ($reply -cnotmatch $format) {throw 'Unexpected reply. Do not retry.'}
    Write-Output $reply
} finally {
    $worker.Dispose()
}
