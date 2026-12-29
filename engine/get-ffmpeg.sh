#!/bin/bash
# Puts ffmpeg and ffprobe in /usr/local/bin. Ready-made copies from PyPI and npm come first, because the system package server sometimes stalls.
T=$(mktemp -d); cd "$T"
for n in 1 2 3; do
  python3 -m venv v && timeout 120 v/bin/pip install -q imageio-ffmpeg==0.6.0 && timeout 120 npm i --silent --no-audit --no-fund @ffprobe-installer/ffprobe@2.1.2 >/dev/null &&
  sudo install "$(v/bin/python -c 'import imageio_ffmpeg as i; print(i.get_ffmpeg_exe())')" /usr/local/bin/ffmpeg && sudo install "$(node -p "require('@ffprobe-installer/ffprobe').path")" /usr/local/bin/ffprobe &&
  ffmpeg -version | head -1 && ffprobe -version | head -1 && exit 0
  echo "ready-made copy: try $n failed"; sleep 3
done
sudo rm -f /var/lib/man-db/auto-update
for n in 1 2 3; do
  sudo timeout 90 apt-get -o Acquire::http::Timeout=15 -o Acquire::Retries=3 update -qq
  sudo DEBIAN_FRONTEND=noninteractive timeout 150 apt-get -o Acquire::http::Timeout=15 -o Acquire::Retries=3 install -y -qq --no-install-recommends ffmpeg && ffmpeg -version | head -1 && exit 0
  echo "package server: try $n failed"; sudo dpkg --configure -a; sleep 5
done
exit 1
