---
title: Gaming Laptop Performance Tips: Get More FPS Safely
description: Simple ways to get more from a gaming laptop: plug in, set power modes, check the GPU is used, clean vents, update drivers and use an external monitor.
date: 2026-12-02
category: pc-performance
tags: [gaming laptop, power mode, cooling]
label: LAPT
---
Laptops are the most common reason for the question "why is my game so slow when the specs look fine?" A gaming laptop has the same type of parts as a desktop, but with strict limits on power and heat. Most of the easy wins come from making sure the laptop is allowed to use its full power and is not choking on heat.

## 1. Always plug in

On battery, almost every laptop limits power to the CPU and GPU to save charge and protect the battery. Performance can drop a lot, sometimes by half or more in demanding games. Use the original charger, or one with the same wattage, because weaker chargers can cause lower performance even while plugged in.

If you must game on battery, expect lower fps and a short session, and lower your settings to match.

## 2. Set the right power mode

There are two layers of power settings to check.

**Windows power mode.** Open Settings, then System, then Power, and choose the best performance mode available while plugged in. The balanced setting is fine for browsing but may hold back games.

**The manufacturer's app.** Most gaming laptops ship with software from the maker that offers modes such as quiet, balanced and performance or turbo. The top mode raises power limits and fan speed, so it is louder and hotter, but it often delivers the best frame rates. Names and options differ by brand, so look through your laptop's own control app.

A sensible approach is to use the top mode for demanding games and a quieter mode for lighter ones.

## 3. Make sure the dedicated GPU is being used

Most gaming laptops have two graphics chips: a weak integrated GPU (iGPU) that saves power, and a stronger dedicated GPU (dGPU) for games. If a game runs on the iGPU by mistake, performance will be very poor.

To check:

1. Open Windows Settings, then System, then Display, then Graphics.
2. Add your game and choose **High performance** so it uses the dedicated GPU.
3. Confirm with a monitoring tool. Our guide to [free tools for monitoring fps and temperatures](/free-tools-to-monitor-fps-and-temperatures/) shows how to see which GPU is working.

### MUX switch

Some laptops have a MUX switch, which connects the dedicated GPU directly to the screen. Without it, the dGPU sends frames through the integrated GPU, which can cost some performance. If your laptop offers a mode like dGPU only or discrete graphics, it is usually found in the manufacturer's app or the BIOS, and switching typically needs a restart. The gain varies by laptop and game, and the trade-off is shorter battery life, so enable it when you are plugged in and gaming.

{{ad}}

## 4. Keep it cool

Heat is the main limit in a laptop. When temperatures climb, the CPU and GPU lower their speeds to protect themselves, and fps drops, a behaviour called thermal throttling.

What helps:

- **Give it airflow.** Do not use it on a bed, sofa or lap, where soft surfaces block the intake vents.
- **Raise the back.** Even a small stand improves airflow underneath.
- **Use a cooling pad.** A pad with fans can lower temperatures a few degrees on many laptops. Results vary, but it is a cheap way to help.
- **Clean the vents.** Dust builds up over months and blocks airflow. Power the laptop off, unplug it and use compressed air in short bursts on the vents and fan grilles.
- **Consider a deeper clean.** If temperatures are still high after a few years, fresh thermal paste and a proper internal cleaning can make a large difference. If your laptop is under warranty, check the terms first, since opening it may void them, and consider a professional service if you are not comfortable doing it yourself.

For rough temperature guidance, see the temperature section of our monitoring tools guide. Laptops run hotter than desktops, but sustained readings very close to the limit mean cooling needs attention.

## 5. Update drivers and software

- **Graphics drivers.** Download the latest from NVIDIA, AMD or Intel, or use their apps. New drivers often improve performance in newly released games.
- **Chipset and BIOS.** Updates from the laptop maker sometimes fix power and thermal behaviour. Only update the BIOS if you follow the maker's instructions exactly and the laptop is plugged in throughout.
- **Windows updates.** Keep them current, but avoid starting a big update right before a gaming session.

## 6. Undervolting, with caution

Undervolting means running the CPU or GPU at a lower voltage at the same speed, which can reduce heat and sometimes improve sustained performance. It is a more advanced step and not guaranteed to work on every laptop. Some manufacturers have locked the option on certain CPUs, and an unstable setting can cause crashes or freezes.

If you try it, change one small step at a time, test for stability with a game or benchmark, and know how to reset to defaults. If this sounds like too much, skip it, because the other tips here give most of the benefit with no risk.

## 7. Use an external monitor wisely

Connecting an external monitor can change performance in two ways.

- **It can help.** Some laptops route the external display directly from the dedicated GPU, which may reduce the overhead of the iGPU. This depends on how the ports are wired.
- **Higher resolution costs fps.** A 1440p or 4K monitor needs more GPU power than the laptop's built-in 1080p panel. Use upscaling, or lower the game resolution, to compensate. See our [DLSS vs FSR vs XeSS guide](/dlss-vs-fsr-vs-xess-explained/) for how.

An external monitor also lets you raise the laptop on a stand and gives its keyboard side more airflow, which is a small bonus for cooling.

## 8. Lower the settings that matter

Even after all of the above, a laptop GPU is usually weaker than the same-named desktop card because of the lower power limits. Start with the biggest wins: resolution or upscaling, shadow quality, and ray tracing. Our guide to [low-end PC settings that give the most fps](/low-end-pc-settings-that-give-most-fps/) lists what to change first.

## Quick checklist

1. Plugged in with the right charger.
2. Windows and manufacturer power mode set to maximum performance.
3. Game set to use the dedicated GPU.
4. Vents clear, laptop on a hard surface or stand.
5. Drivers up to date.
6. Settings tuned to the hardware.

If you are not sure what to expect from your machine, run the [PC tier checker](/pc-tier/) and see where it lands. For something easy on any laptop, browse our [free games](/free-games/) list.
