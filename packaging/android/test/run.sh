#!/usr/bin/env bash
# فحص التطبيق على محاكي أندرويد: بدون نت، والكاميرا، والمسح أكثر من مرة
set -euo pipefail
cd "$(dirname "$0")"
adb install -r ../../../apk/debug/app-debug.apk
adb shell pm grant com.sallaq.pharmacy android.permission.CAMERA
# نقطع النت كله قبل ما نفتح التطبيق
adb shell cmd connectivity airplane-mode enable || true
adb shell svc wifi disable || true
adb shell svc data disable || true
sleep 3
adb shell am start -W -n com.sallaq.pharmacy/.MainActivity
sleep 12
PID=$(adb shell pidof com.sallaq.pharmacy | tr -d '\r')
echo "pid $PID"
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
node check.js
adb exec-out screencap -p > screen.png || true
