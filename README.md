# PEAR-Go project page

The source of https://czg1225.github.io/PEAR-Go-Project-Page/, a static page without a build step.

- `index.html`: the text, the tables and the links
- `style.css`: the look
- `main.js`: the contents, the enlarged figures, the copy buttons, and everything that moves (the video and its glow, the
  real turn, the wait before each action). The video starts without sound and with English captions, and a button plays
  its narration from the start. Without the script, or with reduced motion, nothing starts by itself
- `assets/`: the video with its English and Chinese captions, the figures of the paper and the fonts (Inter and Geist Mono, SIL Open Font License)

To preview it, run `python3 -m http.server 8000` here and open http://localhost:8000.

Paper: https://arxiv.org/abs/2612.29072. Code: https://github.com/czg1225/PEAR-Go
