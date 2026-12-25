#!/bin/sh
# Xcode runs this on every build: puts the prototype's files into the app.
set -e
FROM="$SRCROOT/.."; TO="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/web"
mkdir -p "$TO"
for d in css js avatar media fonts icons; do rsync -a --delete --exclude .DS_Store "$FROM/$d" "$TO/"; done
cp "$FROM/beta.html" "$FROM/manifest.webmanifest" "$TO/"
