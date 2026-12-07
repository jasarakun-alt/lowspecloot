---
title: How breeding works in Palworld (complete guide)
description: How Palworld breeding works: Breeding Farm setup, cakes, eggs, the breeding rank formula with a worked example, special combos, gender and skill inheritance.
date: 2026-12-06
game: palworld
category: guides
label: PAL
tags: [palworld, breeding, guide, beginner, passive skills]
sources: [Breeding, Cakes, Pal Eggs, Passive Skills, Pal Surgery Table]
data: [pals.json]
---
Breeding is the main way to get strong, specialised Pals in Palworld, and it looks more confusing than it is. Once you know the one hidden number behind every Pal, you can predict almost every result. This guide takes you from your first Breeding Farm to the rules that matter for advanced setups.

## Step 1: Build a Breeding Farm

The Breeding Farm unlocks at player level 19 and costs 2 Ancient Technology Points. You also need to have beaten Lily and Lyleen at least once, or the building stays locked even if you are the right level.

1. Build the farm in your base (10 Wooden Boards, 20 Stone and 50 Fiber).
2. Assign one male and one female Pal. Throw them at the building or use a Monitoring Stand.
3. Put a cake in the chest on the front of the farm.
4. Wait for the progress bar. When it fills, an egg appears.

The farm keeps working until it runs out of cakes or fills up with eggs. It holds a maximum of 20 eggs, so collect them regularly. Work Speed does not affect breeding speed.

## Step 2: Pick the right cake

Any cake starts the process, but the better ones change the result:

- **Cake**: the basic version. Fine for learning.
- **Mushroom Cake**: offspring talents (Potentials) grow more easily.
- **Vegetable Cake**: the farm lays two eggs at a time.
- **Extravagant Vegetable Cake**: raises the mutation chance and also helps talents.
- **Special Cake**: offspring are more likely to inherit several passive skills from their parents.

Cakes do not spoil inside the farm chest. They are also the best food in the game, but burning them as snacks is a waste.

## Step 3: Hatch the egg

Take the egg to an incubator. Every egg type has a preferred temperature, and hatching is much faster when it is kept comfortable. Electric incubators and the Ancient Hatchery handle temperature for you, but they need power. Egg type follows the Pal's primary element, so a Water Pal always comes from a Damp Egg.

## The breeding rank, explained simply

Every Pal species has a hidden **breeding rank**. A lower number means a rarer or stronger Pal. Our [Pal database](/palworld/pals/) shows the rank for each one. The child's rank is the average of the parents' ranks, rounded:

`floor((rankA + rankB + 1) / 2)`

The game then picks the Pal whose rank is closest to that number. If two Pals are equally close, the one with the lower Paldeck number wins. Two consequences follow. The child is never stronger or weaker than both parents, and you cannot jump straight from weak parents to a very rare Pal.

### Worked example

Azurobe has rank 1830 and Felbat has rank 1570.

1. Add them: 1830 + 1570 + 1 = 3401.
2. Divide by 2 and round down: 1700.
3. Carnibora has rank 1700, so the egg is a Carnibora.

Here is an example where the number does not land exactly on a Pal. Whalaska (710) and Knocklem (260) give floor(971 / 2) = 485. The closest eligible rank is Anubis at 480, so you get an Anubis. If you do not want to do the maths, the [breeding calculator](/palworld/breeding-calculator/) does it for you.

> Ranks were reshuffled in version 1.0. Old combos from early access, such as Vanwyrm and Cinnamoth for Anubis, no longer work. Always check a current source.

{{ad}}

## Special combos and same-species Pals

Some results ignore the rank formula entirely.

### Subspecies

Most subspecies (the Ignis, Cryst, Lux, Noct, Terra, Botan and Primo variants) are made from a fixed pair. For example, Jolthog plus Pengullet gives [Jolthog Cryst](/palworld/pals/jolthog-cryst/). Kelpsea Ignis, Shroomer Noct and Wumpo Botan are exceptions that use the normal rank system.

### Same-species-only Pals

Some of the strongest Pals can only come from two parents of their own species. This includes Lyleen, Orserk, Faleris, Shadowbeak, Selyne, Bastigor, Shaolong, Silvance, Dandilord, Xenolord, Hartalis, Paladius, Necromus, Frostallion, Neptilius, Jetragon, Grizzbolt, Mimog, Xenovader, Xenogard, Bellanoir Libero and Blazamut Ryu. You must catch both a male and a female of these.

### Other oddities

Celesdir comes from Gildane and Eikthyrdeer Terra. The Katress and Wixen pair depends on gender: a female Wixen gives Wixen Noct, while a female Katress gives Katress Ignis.

## Gender

Most Pals are 50/50. A few are very lopsided, such as Kingpaca (90 percent male), Beegarde and Elizabee (10 percent male) and Mozzarina (20 percent male). If you only have one gender of a species, a Pal Reverser at the Pal Surgery Table can change it.

## What the child inherits

### Passive skills

The game pools both parents' passives, ignoring duplicates. It then rolls how many to pass on, with a 40, 30, 20 and 10 percent chance of 1, 2, 3 or 4. If it rolls higher than the pool, you may also get random extras. The best odds come when the parents carry exactly 4 different passives between them. Our guide to [breeding perfect passive skills](/palworld/breed-perfect-pals-passive-skills/) goes deeper.

### Active skills

There is a 50 percent chance of passing one active skill down from either parent, and it can be any move the parent knows, not just equipped ones. Keep breeding parents at level 1 so the pool is small. Exclusive skills cannot be inherited.

### Potentials and extras

Potentials (HP, Attack, Defense talents) can be inherited too. Each has roughly a 30 percent chance to come from the father, 30 percent from the mother and 40 percent to be random. Two further rolls are independent of the parents: a 5 percent chance of an Alpha Pal, and a 1 percent chance of a Mutated Egg (3 percent with the Extravagant Vegetable Cake).

## Tips

- Keep spare male and female Pals with zero passives. Breeding them with a good Pal lets you isolate one passive.
- Keep parents at level 1 when you want an active skill.
- Put a Pal with Philanthropist in the farm to speed up breeding.
- Plan routes in the calculator before spending cakes. Our guide to the [best Pals to breed early](/palworld/best-pals-to-breed-early/) has some good targets.
