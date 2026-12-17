# Art and fonts

- `mascot.svg` and the poses in `pip/` are Pip, the mascot. They're drawn by code in `tools/draw-pip.js`: change a shape or colour there and run `npm run draw:pip`.
- `bug.svg` and `levels.svg` were made for this project: the bug and the level pictures.
- The scenery (sky, hills and the path) is plain CSS and inline SVG. There are no generated images.
- The fonts are [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) and [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) from Google Fonts, under the SIL Open Font License (`Fredoka-OFL.txt`, `Nunito-OFL.txt`). They're bundled so the games don't load anything from another site.
