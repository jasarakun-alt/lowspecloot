---
title: DLSS vs FSR vs XeSS Explained: Which Upscaler to Use
description: What DLSS, FSR and XeSS do, which graphics cards support them, what the quality modes mean, and when frame generation is worth the extra latency.
date: 2026-11-25
category: pc-performance
tags: [dlss, fsr, xess, upscaling]
label: UPSC
---
Upscaling is the easiest way to get more frame rate out of a PC that is struggling, and most big games now offer at least one option. DLSS, FSR and XeSS all do the same basic job, but they differ in which hardware they support and how good they look. This guide explains each one in plain terms and tells you which to pick.

## What upscaling is

When you turn on an upscaler, the game renders internally at a lower resolution than your screen, then the technology reconstructs a sharper image at your target resolution. Rendering fewer pixels is much cheaper, so frame rate goes up. The trade-off is image quality: a good upscaler gets close to native resolution, while a weak one shows shimmering, blur or ghosting on moving objects.

It helps most when you are limited by the GPU. If your processor is the bottleneck, upscaling will not do much. Our guide to [free tools to monitor fps and temperatures](/free-tools-to-monitor-fps-and-temperatures/) shows how to tell the difference.

## The three technologies

### DLSS (NVIDIA)

DLSS uses AI models running on the Tensor cores in NVIDIA RTX cards. It generally gives the best image quality of the three, particularly at lower internal resolutions. It only works on RTX GPUs, and the newest features depend on how recent your card is.

### FSR (AMD)

FSR is AMD's upscaler, and the main reason people like it is compatibility. It works on a wide range of GPUs, including NVIDIA, Intel and older cards, so it is often the option for hardware that has nothing else. Older versions use hand-written algorithms, and newer versions use machine learning on supported hardware. Image quality depends on the version a game ships, so results vary between titles.

### XeSS (Intel)

XeSS comes from Intel. On Intel Arc cards it uses dedicated hardware for the best quality. On other GPUs it falls back to a more general mode that works on many cards but usually looks a little worse and gains less performance than the Intel path.

## Which GPUs support what

| GPU brand | DLSS | FSR | XeSS |
|---|---|---|---|
| NVIDIA RTX | Yes | Yes | Yes (general mode) |
| NVIDIA GTX | No | Yes | Yes (general mode) |
| AMD Radeon | No | Yes | Yes (general mode) |
| Intel Arc | No | Yes | Yes (best quality) |
| Integrated graphics | No | Usually | Sometimes |

Support for specific features, such as frame generation, depends on the GPU generation and the game, so check the game's settings menu or the vendor's support page for your card.

## Quality modes explained

Every upscaler offers presets that trade quality for speed. Names are similar across all three:

- **Quality.** Renders at a modest fraction of the target resolution. Best image, smallest performance gain.
- **Balanced.** A middle ground and a good default.
- **Performance.** Renders at a much lower internal resolution. Large fps gain, with more visible softness, especially at 1080p.
- **Ultra Performance.** Meant mostly for very high resolutions such as 4K. At 1080p it usually looks rough.

A useful rule is that upscalers work best when the output resolution is high. At 4K, Performance mode can look fine because the internal image still has plenty of pixels. At 1080p, the internal image is much smaller, so Quality or Balanced is the safer pick.

{{ad}}

## Frame generation: pros and cons

Frame generation is a separate feature from upscaling. It creates extra frames between the ones the game renders, so the fps counter climbs even when the GPU is working hard. NVIDIA, AMD and Intel all have their own versions with different names and requirements.

**Pros**

- Makes motion look smoother on high refresh rate monitors.
- Can turn a playable 40 to 60 fps game into a much smoother-looking experience.

**Cons**

- **Added latency.** Because generated frames do not respond to your input, the game can feel less responsive than the fps number suggests. Many implementations reduce this with extra latency-reduction tech, but it does not vanish.
- **Needs a decent base frame rate.** If the game only runs at a very low frame rate before generation, the result tends to feel sluggish and show artifacts. A base of roughly 40 to 60 fps is a commonly suggested starting point.
- **Visual artifacts.** You may see odd shimmering on UI elements or fast edges.
- **Extra VRAM use.** It adds a bit of memory overhead. See our [VRAM guide](/how-much-vram-do-you-need/) for why that matters on smaller cards.

For fast competitive shooters, most players prefer to leave frame generation off and prioritise low latency. For slower single-player games, it can be a great bonus.

## Which one should you use?

Recommendation by GPU brand:

| Your GPU | First choice | Fallback | Frame generation |
|---|---|---|---|
| NVIDIA RTX | DLSS | FSR or XeSS | Use if your card supports it and base fps is decent |
| NVIDIA GTX | FSR | XeSS | Check support in-game, often unavailable |
| AMD Radeon | FSR | XeSS | Use AMD's option if the game offers it |
| Intel Arc | XeSS | FSR | Use Intel's option if the game offers it |
| Integrated graphics | FSR | None | Usually not worth it |

If a game offers several, try them in the order above and compare in a scene with lots of motion or thin details, such as foliage and fences. Pick the one with the least shimmering, not just the highest fps.

## Practical tips

1. Start with **Quality** mode and only step down if you still need frames.
2. Do not stack a heavy sharpening filter on top, since upscalers often add their own.
3. Turn off in-game motion blur if you see smearing, as it can make artifacts worse.
4. Keep your graphics drivers updated, because upscaler improvements often arrive through drivers and game patches.
5. If your CPU is the limit, lower CPU-heavy settings such as crowd density and view distance instead.

For more ways to gain frames on weak hardware, read our list of [low-end PC settings that give the most fps](/low-end-pc-settings-that-give-most-fps/). And if you are not sure how your system compares overall, run the [PC tier checker](/pc-tier/) for a quick idea of what to expect.
