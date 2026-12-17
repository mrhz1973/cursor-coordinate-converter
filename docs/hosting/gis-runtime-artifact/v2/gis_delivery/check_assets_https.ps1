param(
    [Parameter(Mandatory)]
    [ValidateSet('Baseline', 'Candidate')]
    [string] $Stage
)

$ErrorActionPreference = 'Stop'
$gisName = 'ionos-n8n-new.tailc01234.ts.net'
$gisAddress = '100.99.54.93'
$routes = @(
    @{ Path = '/gis'; Bytes = 11557899; Mime = 'text/html'; Digest = '40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960' }
    @{ Path = '/assets/coverage-tiles.svg'; Bytes = 1276; Mime = 'image/svg+xml'; Digest = '881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e' }
    @{ Path = '/assets/measure-distance.svg'; Bytes = 827; Mime = 'image/svg+xml'; Digest = 'c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47' }
    @{ Path = '/assets/measure-polygon.png'; Bytes = 57884; Mime = 'image/png'; Digest = '0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675' }
    @{ Path = '/assets/waypoint-map.png'; Bytes = 57892; Mime = 'image/png'; Digest = 'cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d' }
    @{ Path = '/data/carto/igm/NOTICE.md'; Bytes = 1246; Mime = 'text/plain'; Digest = '5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7' }
    @{ Path = '/_routing/gh/info'; Mime = 'application/json' }
)

# Confirm the normal DNS mapping while pinning the probe's network destination.
$addresses = @([System.Net.Dns]::GetHostAddresses($gisName) |
    Where-Object AddressFamily -eq 'InterNetwork' |
    ForEach-Object IPAddressToString)
if ($addresses.Count -ne 1 -or $addresses[0] -ne $gisAddress) {
    throw 'Private GIS hostname does not resolve to the reviewed IPv4 address.'
}

$receipt = foreach ($route in $routes) {
    $temporary = New-TemporaryFile
    try {
        $curlArgs = @(
            '--disable', '--noproxy', '*', '--silent', '--show-error', '--compressed'
            '--connect-timeout', '5', '--max-time', '30', '--max-filesize', '13000000'
            '--resolve', ('{0}:443:{1}' -f $gisName, $gisAddress)
            '--output', $temporary.FullName
            '--write-out', '%{response_code}|%{ssl_verify_result}|%{remote_ip}|%{content_type}'
            ('https://' + $gisName + $route.Path)
        )
        $metadata = & curl.exe @curlArgs
        $curlCode = $LASTEXITCODE
        $status, $verify, $peer, $mime = $metadata -split '\|', 4
        $mime = ($mime -split ';', 2)[0]
        $knownPeer = $curlCode -eq 0 -and $verify -eq '0' -and $peer -eq $gisAddress
        $asset = $route.Path -ne '/gis' -and $route.ContainsKey('Digest')
        $expectedStatus = if ($Stage -eq 'Baseline' -and $asset) { '404' } else { '200' }
        $pass = $knownPeer -and $status -eq $expectedStatus
        $size = (Get-Item -LiteralPath $temporary.FullName).Length
        $sha256 = $null
        if ($pass -and $expectedStatus -eq '200') {
            $pass = $mime -eq $route.Mime
            if ($route.ContainsKey('Digest')) {
                $sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $temporary.FullName).Hash.ToLowerInvariant()
                $pass = $pass -and $size -eq $route.Bytes -and $sha256 -eq $route.Digest
            } else {
                try {
                    $payload = Get-Content -Raw -LiteralPath $temporary.FullName | ConvertFrom-Json -AsHashtable -ErrorAction Stop
                    $pass = $pass -and $payload -is [System.Collections.IDictionary]
                } catch {
                    $pass = $false
                }
            }
        }
        [pscustomobject]@{
            path = $route.Path
            expected_status = $expectedStatus
            status = $status
            tls_verified = $knownPeer
            bytes = $size
            sha256 = $sha256
            pass = $pass
        }
    } finally {
        Remove-Item -LiteralPath $temporary.FullName
    }
}

$pass = @($receipt | Where-Object { -not $_.pass }).Count -eq 0
[pscustomobject]@{ stage = $Stage; pass = $pass; checks = $receipt } | ConvertTo-Json -Depth 4
if (-not $pass) { exit 1 }
