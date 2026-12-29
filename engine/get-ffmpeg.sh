#!/bin/bash
# Installs ffmpeg, and starts again if the package server stalls. Rebuilding the manual pages is skipped, because it can hang for minutes.
sudo rm -f /var/lib/man-db/auto-update
for n in 1 2 3 4; do
  sudo timeout 90 apt-get -o Acquire::http::Timeout=15 -o Acquire::Retries=3 update -qq
  sudo DEBIAN_FRONTEND=noninteractive timeout 150 apt-get -o Acquire::http::Timeout=15 -o Acquire::Retries=3 install -y -qq --no-install-recommends ffmpeg && ffmpeg -version | head -1 && exit 0
  echo "try $n failed"; sudo dpkg --configure -a; sleep 5
done
exit 1
