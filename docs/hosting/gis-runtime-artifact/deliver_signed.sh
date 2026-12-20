#!/usr/bin/env bash
# Shared Mac / Git for Windows caller. No keys, signing or approvals here.
set -euo pipefail
export LC_ALL=C GIT_TERMINAL_PROMPT=0
die() { printf '%s\n' "$1" >&2; exit 1; }
[[ $# == 2 ]] || die 'Expected check or deliver and a full main commit'
case "$1" in
  check) mode=--host-check ;;
  deliver) mode=--host-deliver ;;
  *) die 'Invalid operation' ;;
esac
head=$2
[[ $head =~ ^[0-9a-f]{40}$ ]] || die 'Full commit required'
client=docs/hosting/gis-runtime-artifact/deliver_signed.py
canonical=https://github.com/mrhz1973/cursor-coordinate-converter.git
pin=aacdc1ffc1f4404e16f1b5b154dd676947b1ff5aadf031e293087ec99cf1c76e
profile="$HOME/.ssh/tmar-gis-deploy.conf"
[[ -f $profile && ! -L $profile ]] || die 'Missing dedicated profile'
case "$(uname -s)" in
  Darwin)
    ssh_client=/usr/bin/ssh
    digest=(/usr/bin/shasum -a 256)
    ;;
  MINGW*|MSYS*)
    ssh_client="$(cygpath -u "$SYSTEMROOT")/System32/OpenSSH/ssh.exe"
    profile="$(cygpath -w "$profile")"
    digest=(/usr/bin/sha256sum)
    export MSYS2_ARG_CONV_EXCL='*'
    ;;
  *) die 'Use macOS or Git for Windows' ;;
esac
[[ -x $ssh_client ]] || die 'Missing native OpenSSH'
[[ "$(git rev-parse --verify HEAD)" == "$head" && "$(git rev-parse --verify refs/remotes/origin/main)" == "$head" ]] || die 'Stale checkout'
origin=$(git remote get-url origin)
[[ $origin == "$canonical" || $origin.git == "$canonical" ]] || die 'Unexpected repository'
remote=$(git -c http.sslVerify=true -c http.followRedirects=false -c credential.interactive=false ls-remote --exit-code "$canonical" refs/heads/main)
[[ $remote == "$head"$'\trefs/heads/main' ]] || die 'Remote changed'
[[ "$(git ls-tree "$head" -- "$client")" == "100644 blob "* ]] || die 'Not a regular blob'
actual=$(git cat-file blob "$head:$client" | "${digest[@]}")
[[ ${actual%% *} == "$pin" ]] || die 'Worker does not match the reviewed pin'
# Resolve the target while failure is still safe. Sparse clones can need
# a network fetch here. Never start a Git fetch after submitting.
if [[ $mode == --host-deliver ]]; then
    target='coordinate_converter Claude.html'
    [[ "$(git ls-tree "$head" -- "$target")" == "100644 blob "* ]] || die 'Missing target blob'
    expected=$(git cat-file blob "$head:$target" | "${digest[@]}") || die 'Cannot read target before submission'
    expected=${expected%% *}
    [[ $expected =~ ^[0-9a-f]{64}$ ]] || die 'Invalid target digest'
fi
# Both supported computers provide timeout. The timer only ends the
# local connection. A remote claim, if made, must always be reconciled.
[[ -x /usr/bin/timeout ]] || die 'Missing client deadline utility'
# Read binary Git objects, never the working tree or a PowerShell string.
# A transport failure can follow a completed submission. Never retry.
result=$(git cat-file blob "$head:$client" | /usr/bin/timeout -k 15 2400 "$ssh_client" -T -F "$profile" \
    -o BatchMode=yes -o StrictHostKeyChecking=yes -o UpdateHostKeys=no \
    -o ConnectionAttempts=1 -o ClearAllForwardings=yes -o ForwardAgent=no \
    -o ControlMaster=no -o ControlPath=none -o ConnectTimeout=8 \
    -o ServerAliveInterval=20 -o ServerAliveCountMax=5 tmar-gis-deploy \
    "/usr/bin/python3 -ISB - $mode $head") || die 'No confirmation. Do not retry. Reconcile on the VPS before any further action.'
if [[ $mode == --host-check ]]; then
    [[ $result == "GIS_HOST_CHECK $head NO_SIGNED_DECISION" || $result == "GIS_HOST_CHECK $head SIGNATURE_PRESENT_NOT_AUTHORIZATION" ]] || die 'Bad inspection result'
else
    [[ $result =~ ^GIS_CLIENT_VERIFIED\ [0-9]+\ [a-f0-9]{64}\ [a-f0-9]{40}$ && $result == *" $expected $head" ]] || die 'Release not confirmed. Do not retry.'
fi
printf '%s\n' "$result"
