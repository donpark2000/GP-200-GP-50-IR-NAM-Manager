# Code from other projects

`gp200-studio/` is the NAM-to-SnapTone converter from
[kabir0st/gp200-studio](https://github.com/kabir0st/gp200-studio) (Kabir S.
Tamari), GPL-3.0-only, commit `9c2b40c`. Only the TypeScript types were
removed, by `tools/vendor-converter.js`. This project is GPL-3.0-only too
(`LICENSE`).

- `gp200-studio/snaptone/` is that project's own fitting method and its
  measurements of a real GP-200. The data layout in `container.js` follows
  [grzmol/VLTN-Tone-Studio](https://github.com/grzmol/VLTN-Tone-Studio) (GPL-3.0).
- `gp200-studio/nam/` runs a NAM file. It was ported from VLTN Tone Studio
  (GPL-3.0), which follows
  [NeuralAmpModelerCore](https://github.com/sdatkinson/NeuralAmpModelerCore):

> MIT License. Copyright (c) 2023 Steven Atkinson
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
