#!/bin/sh
# Mac only, run once: keeps this copy of the Varsity Xcode project up to date (checks GitHub every 30 minutes while you're logged in).
#   sh native/ios/keep-updated.sh        turn it on
#   sh native/ios/keep-updated.sh off    turn it off
# It only ever adds newer versions. If a file you changed here also changed on GitHub, it leaves everything alone and shows a notification.
set -e
ID=com.varsityfantasy.xcode-update
P="$HOME/Library/LaunchAgents/$ID.plist"
launchctl bootout "gui/$(id -u)/$ID" 2>/dev/null || true
if [ "$1" = off ]; then rm -f "$P"; echo "Automatic updates are off."; exit 0; fi
D=$(cd "$(dirname "$0")/../.." && pwd)
case "$D" in "$HOME/Desktop"*|"$HOME/Documents"*|"$HOME/Downloads"*) echo "Move this folder to your home folder first. macOS blocks automatic updates in Desktop, Documents and Downloads."; exit 1;; esac
case "$D" in *[\&\<\>\'\"]*) echo "Please rename the folder without & < > or quotes, then run this again."; exit 1;; esac
mkdir -p "$HOME/Library/LaunchAgents"
# the commands are written out here on purpose: the job never runs a script from the repo
cat > "$P" <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$ID</string>
<key>ProgramArguments</key><array><string>/bin/sh</string><string>-c</string>
<string>cd '$D' || exit 0; /usr/bin/git fetch -q origin main || exit 0; /usr/bin/git merge -q --ff-only FETCH_HEAD || /usr/bin/osascript -e 'display notification "A file you changed also changed on GitHub, so nothing was updated." with title "Varsity Xcode project"'</string></array>
<key>StartInterval</key><integer>1800</integer>
<key>RunAtLoad</key><true/>
</dict></plist>
X
launchctl bootstrap "gui/$(id -u)" "$P"
echo "Done. $D now updates itself every 30 minutes."
