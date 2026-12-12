# Rollercoaster Bench

[Open the gallery](https://benchmark.gvaste.dev) to compare first-person rollercoasters that coding models built in a single HTML file. Pick a model and a prompt level, or open **Compare** to watch two or three rides side by side.

Each model gets the same task at three levels. **A** asks for the ride. **B** adds 20 words giving the model control over unspecified decisions. **C** adds 20 more words asking for a polished presentation. Each result, or _take_, includes the frozen prompt and a receipt with the available generation data.

## Run the gallery locally

Install [Vite+](https://viteplus.dev) and use the pnpm version in [package.json](package.json).

```powershell
vp install --frozen-lockfile
vp run dev
```

Open [the local gallery](http://127.0.0.1:41777/). See the [viewer guide](docs/gallery.md) for shortcuts, hover videos and shareable comparisons.

## Run a benchmark

```powershell
vp run bench:doctor
vp run bench -- list
vp run bench -- show rollercoaster --level A
```

Follow the [run instructions](docs/commands.md) to plan cells, give each worker its own prompt, record results and rebuild the gallery. Planning writes files without calling a model.

## Reference

- [Methodology](docs/METHODOLOGY.md) and [frozen suite prompts](suites/browser-autonomy/README.md)
- [Submit a take or change the suite](CONTRIBUTING.md)
- [Suspended benchmarks](.archives/README.md) with the original Ant Colony and Fireworks takes
- [Security](SECURITY.md) and [changelog](CHANGELOG.md)
- [MIT license](LICENSE)
