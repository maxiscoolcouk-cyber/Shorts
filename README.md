# Shorts
Push a branch named `render/PROJECT` and GitHub draws `projects/PROJECT` in pieces, joins them, and saves the finished MP4 to the branch `output/PROJECT`.

A project folder holds `episode.js`, `tl.js`, `tl.json` and `mix.flac`. Files in it override the shared ones in `engine/kit`. Every frame must depend only on its time, because the pieces are drawn on different machines.

Add `"format": "wide"` to `tl.json` for 1920 x 1080; anything else is upright 1080 x 1920. Pushing to `draft/PROJECT` makes a small, 10 frames a second copy for approval, saved on `output-draft/PROJECT`.

`projects/test-wide` shows how a narrated widescreen film is put together, using `engine/kit/long.js` (chapters, title cards, side panels, comparison tables) and the voice, timing and sound scripts in `engine/tools`.
