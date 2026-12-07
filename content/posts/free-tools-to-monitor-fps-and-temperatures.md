---
title: Free Tools to Monitor FPS and Temperatures While Gaming
description: The best free tools for watching fps, GPU and CPU usage and temperatures in games, plus how to read the numbers to find out if you have a CPU or GPU bottleneck.
date: 2026-11-28
category: pc-performance
tags: [monitoring, fps counter, temperatures]
label: FPS
---
You cannot fix a slow game if you do not know what is slow. A few free tools will show your frame rate, GPU and CPU usage and temperatures right on screen, and the numbers usually point straight at the cause. Here are the tools worth installing and how to read what they tell you.

## MSI Afterburner with RivaTuner

MSI Afterburner is a free utility that works with almost any graphics card, not just MSI ones. It installs RivaTuner Statistics Server (RTSS) alongside it, and RTSS is what draws the on-screen display.

What you can show:

- Frame rate and frame time
- GPU usage, temperature, clock speed and VRAM use
- CPU usage per core and temperature
- RAM usage

Setup in short:

1. Install Afterburner and let it install RivaTuner when asked.
2. Open Settings, then the Monitoring tab.
3. Tick the sensors you want and enable **Show in On-Screen Display** for each.
4. Start a game and the overlay appears.

RTSS also has a frame rate limiter, which is handy if you want steady frame pacing instead of big swings.

## Steam overlay fps counter

If you play on Steam, this is the simplest option. Go to Steam Settings, then In Game, and choose a position for the **In-game FPS counter**. It shows only fps, which is enough for a quick check. It works in Steam games without installing anything else.

## NVIDIA and AMD overlays

Both graphics vendors include performance overlays in their software.

- **NVIDIA app overlay.** On supported setups it can show fps, GPU usage and temperatures, and has a few other statistics. Open the in-game overlay and look for the performance options.
- **AMD Software Adrenalin.** It includes a performance metrics overlay that can show fps, GPU and CPU usage, temperatures and VRAM. Enable it in the Performance section of the app.

These are convenient because they come with your drivers. Menu names change between versions, so if you cannot find the option, search the app's settings for "performance" or "overlay".

## Windows Game Bar

Press `Win + G` to open Xbox Game Bar, which has a Performance widget showing fps, CPU, GPU and RAM graphs. It is already on most Windows PCs and needs no install. It is less customisable than Afterburner, but works fine for a quick look. If it does not open, check that Game Bar is enabled in Windows Settings under Gaming.

## HWiNFO for detailed sensors

HWiNFO is a free hardware monitoring tool that reports far more than any overlay, including CPU temperatures, power use, fan speeds and many motherboard sensors. Run it in **sensors-only** mode and leave it open while you play, then check the minimum and maximum values afterwards. It is also useful for spotting thermal throttling, which shows up as clock speeds dropping when temperatures climb. HWiNFO can also feed its sensors into the Afterburner overlay if you want everything on one screen.

{{ad}}

## How to find a CPU vs GPU bottleneck

A bottleneck means one part is working flat out while the other waits. GPU usage is the easiest clue.

| What you see | Likely cause | What to try |
|---|---|---|
| GPU usage very high (roughly 95 to 100%), fps lower than you want | GPU-limited | Lower resolution, use upscaling, lower graphics settings |
| GPU usage well below 90%, one or two CPU cores very high | CPU-limited | Lower CPU-heavy settings such as view distance, crowds and physics |
| GPU usage low, CPU usage low, fps still poor | Something else, such as a frame cap, slow drive or background apps | Check limiters, close other programs, update drivers |
| High fps but frequent stutter | Memory or storage issue | Check VRAM and RAM use, move the game to an SSD |

A few notes on reading these numbers:

- **Total CPU usage can mislead.** A game that leans on one or two threads may show a low overall percentage while a single core is maxed out. Look at per-core usage.
- **Averages hide stutter.** Frame time graphs, available in Afterburner, show spikes that an fps number smooths over.
- **Test in a repeatable spot.** Pick a busy scene and compare before and after each settings change.

If it turns out you are GPU-bound, our guide to [low-end PC settings that give the most fps](/low-end-pc-settings-that-give-most-fps/) is a good next step. If VRAM looks full, see [how much VRAM you need](/how-much-vram-do-you-need/).

## Safe temperature ranges

Safe temperatures vary by model and by manufacturer, so treat these as rough guidance and check your own hardware's specification when you can.

- **GPU:** Many cards run in the range of roughly 60 to 85 °C under gaming load, and that is generally normal. Going consistently above that, or seeing clocks drop, is worth investigating.
- **CPU:** Gaming temperatures in the range of roughly 60 to 85 °C are common. Sustained readings in the 90s suggest weak cooling or dust, and many CPUs begin throttling near their limit.
- **Laptops:** They run hotter by design. Higher numbers than on desktops are common, but sustained readings close to the maximum are not ideal.

Short spikes are normal. What matters is where temperatures settle after 15 to 20 minutes of play. If you see throttling, clean dust from fans and filters, make sure intake and exhaust paths are clear, and check that your case or room has decent airflow.

## Which tool should you pick?

- **Just want an fps number:** Steam overlay or Game Bar.
- **Want a full overlay with graphs:** MSI Afterburner with RivaTuner.
- **Want to check temperatures and throttling:** HWiNFO, alongside any overlay.
- **Do not want extra software:** your NVIDIA or AMD overlay.

Only run one overlay at a time. Stacking several can cause conflicts, odd visuals or even crashes in some games. Also be aware that anti-cheat systems in some online games dislike overlays that hook into the game, so check the game's rules if you play competitively.

Once you know what is limiting your system, run the [PC tier checker](/pc-tier/) to see how your hardware compares and which games suit it. You can also browse our [free games](/free-games/) to find something that runs comfortably on what you have.
