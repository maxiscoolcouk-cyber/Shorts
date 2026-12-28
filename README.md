# Shorts
Push a branch named `render/PROJECT` and GitHub draws `projects/PROJECT` in pieces, joins them, and saves the finished MP4 to the branch `output/PROJECT`.

A project folder holds `episode.js`, `tl.js`, `tl.json` and `mix.flac`. Files in it override the shared ones in `engine/kit`. Every frame must depend only on its time, because the pieces are drawn on different machines.
