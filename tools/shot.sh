#!/bin/sh
# usage: tools/shot.sh <url-path> <out.png> [w] [h] [budget-ms]
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CH" --headless=new --hide-scrollbars --user-data-dir=/tmp/chshot --window-size=${3:-1600},${4:-1000} --virtual-time-budget=${5:-4000} --screenshot="$PWD/.shots/$2" "http://127.0.0.1:5173/$1" >/dev/null 2>&1
ls -la "$PWD/.shots/$2"
