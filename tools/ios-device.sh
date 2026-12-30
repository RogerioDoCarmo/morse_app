#!/bin/bash
# Builds OmniMorse with Xcode 27 and installs it on an iPhone connected by cable. Run it
# on the Mac, from a clone of this repository, with the phone unlocked:
#
#   tools/ios-device.sh [branch]
#
# Without a branch it builds the one checked out. Xcode does the compiling, so it spends
# no EAS build credit. Setting the Mac up once: notes/IPA-ON-THE-MAC.md.
set -euo pipefail

fail() {
  echo "$1" >&2
  exit 1
}

# Everything runs from main(), so bash has read it all before `git pull` can
# replace this file.
main() {
  cd "$(dirname "$0")/.."

  # The Mac's default Xcode is an older one and stays the default: this chooses another
  # for the commands below only. Apple requires the iOS 27 SDK from April 2027, and an
  # iPhone on iOS 27 needs Xcode 27 to install a build at all.
  export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode-27.3.app/Contents/Developer}"
  [[ -d $DEVELOPER_DIR ]] || fail "No Xcode at $DEVELOPER_DIR. Set DEVELOPER_DIR to Xcode 27's."

  local tool
  for tool in git node npx corepack pod xcodebuild xcrun plutil; do
    command -v "$tool" >/dev/null || fail "$tool is not installed."
  done

  local xcode
  xcode="$(xcodebuild -version | awk 'NR == 1 { print $2 }')"
  [[ ${xcode%%.*} -ge 27 ]] || fail "Xcode 27 or later is needed, got: $xcode ($DEVELOPER_DIR)"

  # Not in git, on purpose: it is a credential. Without it app.config.js quietly builds
  # an app with no Firebase, and the build still succeeds.
  [[ -f GoogleService-Info.plist ]] ||
    fail "GoogleService-Info.plist is missing. Copy it into the repository root first."

  [[ -z $(git status --porcelain) ]] || fail "There are local changes. Commit or discard them first."

  git fetch origin
  if [[ $# -gt 0 ]]; then git switch "$1"; fi
  git pull --ff-only
  echo "Building $(git branch --show-current) at $(git log -1 --format='%h %s') with Xcode $xcode"

  export LANG=en_US.UTF-8
  corepack pnpm install --frozen-lockfile
  npx expo prebuild --platform ios --clean

  # The iOS 27 SDK closes an app at launch unless it uses the scene life cycle, and the
  # plugin that turns it on must not swallow Firebase's start-up line. Same check as CI.
  local delegate plist
  delegate="$(ls ios/*/AppDelegate.swift | head -1)"
  plist="$(dirname "$delegate")/Info.plist"
  grep -q 'FirebaseApp.configure()' "$delegate" || fail "$delegate has no FirebaseApp.configure()."
  plutil -extract UIApplicationSceneManifest raw "$plist" >/dev/null 2>&1 ||
    fail "$plist declares no UIApplicationSceneManifest."

  # Without --no-bundler it would stay open serving JavaScript the build does not use.
  npx expo run:ios --device --configuration Release --no-bundler

  # Which SDK built it: `sdk` should be 27 or later.
  local name app
  name="$(basename ios/*.xcworkspace .xcworkspace)"
  app="$(ls -td "$HOME/Library/Developer/Xcode/DerivedData/$name"-*/Build/Products/Release-iphoneos/"$name.app" | head -1)"
  xcrun vtool -show-build "$app/$name" | grep -E 'minos|sdk'
}

main "$@"; exit
