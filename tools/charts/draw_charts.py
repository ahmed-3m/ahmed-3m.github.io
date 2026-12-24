"""Draws the research charts from the JSON that draw-charts.mjs sends on stdin."""

import io
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image

INK, MUTED, GRID = "#191919", "#5c5c5c", "#e4e4e4"
BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"
DPI = 200

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 13, "text.color": INK,
    "axes.edgecolor": MUTED, "axes.labelcolor": INK, "axes.titlesize": 15,
    "axes.spines.top": False, "axes.spines.right": False, "axes.axisbelow": True,
    "xtick.color": INK, "ytick.color": INK,
})


def save(fig, out, name, spec):
    buffer = io.BytesIO()
    fig.savefig(buffer, dpi=DPI, facecolor="white")
    plt.close(fig)
    image = Image.open(buffer).convert("RGB")
    size = (spec["width"], spec["height"])
    if image.size != size:
        raise SystemExit(f"{name}: drew {image.size}, expected {size}")
    image.save(out / name, lossless=True, method=6)


def figure(spec, **kwargs):
    size = ((spec["width"] + 0.01) / DPI, (spec["height"] + 0.01) / DPI)
    return plt.subplots(figsize=size, layout="constrained", **kwargs)


def lambda_sweep(spec, out, name):
    rows = spec["sweep"]
    x = range(len(rows))
    labels = [r["lambda"] for r in rows]
    fig, (left, right) = figure(spec, ncols=2, width_ratios=[1.35, 1])

    # Three-seed points instead of an error bar: 92.52 ± 11.07 would run past 100%.
    # They sit beside the mean so they do not cover it.
    seeds = [(i + 0.13, s) for i, r in enumerate(rows) if len(r["seeds"]) > 1 for s in r["seeds"]]
    left.plot(x, [r["withinCifarMean"] for r in rows], color=BLUE, marker="o", ms=8, lw=2.2, zorder=3, label="Within-CIFAR (mean if 3 seeds)")
    left.scatter(*zip(*seeds), s=34, facecolor="white", edgecolor=BLUE, linewidth=1.4, zorder=4, label="Within-CIFAR, single seeds")
    valid = [(i, r["svhnAuroc"]) for i, r in enumerate(rows) if not r.get("svhnArtefact")]
    artefact = [(i, r["svhnAuroc"]) for i, r in enumerate(rows) if r.get("svhnArtefact")]
    left.plot(*zip(*valid), color=ORANGE, marker="s", ms=8, lw=2.2, zorder=3, label="SVHN (seed 42)")
    left.scatter(*zip(*artefact), marker="x", s=80, color=ORANGE, linewidth=2.4, zorder=5, label="SVHN artefact, kept for traceability")

    base = next(i for i, r in enumerate(rows) if r["lambda"] == "0.0")
    best = next(i for i, r in enumerate(rows) if r.get("isOptimal"))
    gain = rows[best]["withinCifarMean"] - rows[base]["withinCifarMean"]
    left.text(best, rows[best]["withinCifarMean"] + 0.9, f"+{gain:.1f} pp over λ = 0", ha="center",
              bbox={"facecolor": "white", "edgecolor": "none", "pad": 1})
    left.set(title="AUROC by separation-loss weight", xlabel="λ", ylabel="AUROC (%)", ylim=(78, 101.5))
    left.set_xticks(list(x), labels)
    left.grid(axis="y", color=GRID)
    left.legend(loc="lower right", frameon=False, fontsize=11.5)

    epochs = [r["bestEpochSeed42"] for r in rows]
    bars = right.bar(x, epochs, width=0.6, color=[BLUE if i == best else "#9aa4b2" for i in x])
    right.bar_label(bars, padding=3)
    right.set(title="Best epoch (seed 42)", xlabel="λ", ylabel="Epoch", ylim=(0, 165))
    right.set_xticks(list(x), labels)
    save(fig, out, name, spec)


def inkjet_lambda(spec, out, name):
    features = spec["features"]
    styles = [("0.0", INK, "o"), ("0.01", BLUE, "s"), ("0.02", ORANGE, "^"), ("0.05", AQUA, "D")]
    fig, ax = figure(spec)
    for i in range(1, len(features)):
        ax.axvline(i - 0.5, color=GRID, lw=1)
    for k, (key, color, marker) in enumerate(styles):
        for i, f in enumerate(features):
            mean, std = f["byLambda"][key]["mean"], f["byLambda"][key]["std"]
            xi = i + (k - 1.5) * 0.19
            # AUROC cannot exceed 1, so the whisker stops there.
            ax.plot([xi, xi], [mean - std, min(1, mean + std)], color=color, lw=2, alpha=0.55, solid_capstyle="round")
            ax.plot(xi, mean, marker=marker, ms=9, color=color, mec="white", mew=1, ls="none",
                    label=f"λ = {key}" if i == 0 else None)
    overall = spec["overallBaseline"]
    ax.axhline(overall, color=MUTED, lw=1.4, ls=":", zorder=0, label=f"All features together, λ = 0.0 ({overall:.4f})")
    ax.set(title="Per-feature AUROC on inkjet prints (mean ± SD over 5 folds, cut off at 1.0)", ylabel="AUROC",
           ylim=(0.55, 1.005), xlim=(-0.5, len(features) - 0.5))
    ax.set_xticks(range(len(features)), [f["feature"] for f in features])
    ax.grid(axis="y", color=GRID)
    ax.tick_params(axis="x", length=0)
    fig.legend(loc="outside lower center", ncols=5, frameon=False, fontsize=12)
    if any(f.get("unreliableNote") for f in features):
        ax.text(0.995, 0.03, "† fewer than 5 BAD images per fold", transform=ax.transAxes, ha="right", fontsize=11, color=MUTED,
                bbox={"facecolor": "white", "edgecolor": "none", "pad": 2})
    save(fig, out, name, spec)


if __name__ == "__main__":
    charts = json.loads(sys.stdin.buffer.read())
    target = Path(sys.argv[1])
    lambda_sweep(charts["fig_lambda_sweep.webp"], target, "fig_lambda_sweep.webp")
    inkjet_lambda(charts["fig_inkjet_lambda.webp"], target, "fig_inkjet_lambda.webp")
