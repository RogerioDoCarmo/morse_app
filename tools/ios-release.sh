#!/bin/bash
# Prepares main for an App Store or ad-hoc build and opens it in Xcode 27, ready for
# Product > Archive. Run it on the Mac, from a clone of this repository:
#
#   tools/ios-release.sh [build-number]
#
# Ported from mirror_app (Miroji). Xcode does the compiling, so it spends no EAS build
# credit. What to do in Xcode afterwards: notes/IPA-ON-THE-MAC.md.
set -euo pipefail

fail() {
  echo "$1" >&2
  exit 1
}

# Everything runs from main(), so bash has read it all before `git pull` can
# replace this file.
main() {
  cd "$(dirname "$0")/.."

  # App Store Connect refuses a build number it already has, so each run takes the one
  # after the last. The last one is kept in a file git ignores. 20 was the last iOS
  # build sent before the count was kept: 0.3.13 (20), from EAS.
  local counter=.ios-build-number last=20
  if [[ -f $counter ]]; then last=$(<"$counter"); fi
  [[ $last =~ ^[0-9]+$ ]] || fail "$counter must hold digits, got: $last"
  local build="${1:-$((10#$last + 1))}"
  [[ $build =~ ^[0-9]+$ ]] || fail "The build number must be digits, got: $build"

  # The Mac's default Xcode is an older one and stays the default: this chooses another
  # for the commands below only. From April 2027 Apple takes only iOS 27 SDK builds.
  export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode-27.3.app/Contents/Developer}"
  [[ -d $DEVELOPER_DIR ]] || fail "No Xcode at $DEVELOPER_DIR. Set DEVELOPER_DIR to Xcode 27's."

  local tool
  for tool in git node npx corepack pod xcodebuild plutil; do
    command -v "$tool" >/dev/null || fail "$tool is not installed."
  done

  # A plain `open` lets macOS choose among the installed copies of Xcode, so the same
  # one the command line tools use is named.
  local xcode=${DEVELOPER_DIR%/Contents/Developer}
  [[ $xcode == *.app ]] || fail "DEVELOPER_DIR is not inside an Xcode app: $DEVELOPER_DIR"
  local version
  version="$(xcodebuild -version | awk 'NR == 1 { print $2 }')"
  [[ ${version%%.*} -ge 27 ]] || fail "Xcode 27 or later is needed, got: $version ($DEVELOPER_DIR)"

  # Not in git, on purpose: it is a credential. Without it app.config.js quietly builds
  # an app with no Firebase, and the archive still succeeds.
  [[ -f GoogleService-Info.plist ]] ||
    fail "GoogleService-Info.plist is missing. Copy it into the repository root first."

  [[ -z $(git status --porcelain) ]] || fail "There are local changes. Commit or discard them first."

  git checkout main
  git pull --ff-only

  corepack pnpm install --frozen-lockfile
  export LANG=en_US.UTF-8
  npx expo prebuild --platform ios --clean

  # The iOS 27 SDK closes an app at launch unless it uses the scene life cycle, and the
  # plugin that turns it on must not swallow Firebase's start-up line. Same check as CI.
  local delegate plist
  delegate="$(ls ios/*/AppDelegate.swift | head -1)"
  plist="$(dirname "$delegate")/Info.plist"
  grep -q 'FirebaseApp.configure()' "$delegate" || fail "$delegate has no FirebaseApp.configure()."
  plutil -extract UIApplicationSceneManifest raw "$plist" >/dev/null 2>&1 ||
    fail "$plist declares no UIApplicationSceneManifest."

  # prebuild resets the build number, so it is set afterwards.
  /usr/libexec/PlistBuddy -c "Set :CFBundleVersion $build" "$plist"
  echo "$build" >"$counter"
  echo "Version $(/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$plist"), build $build, Xcode $version"

  open -a "$xcode" ios/*.xcworkspace
}

main "$@"; exit
