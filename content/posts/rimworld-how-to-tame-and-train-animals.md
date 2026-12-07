---
title: How to Tame and Train Animals in RimWorld
description: RimWorld taming explained: how wildness sets your odds, the Animals skill you need, what a failed attempt costs, how training works and why animals go wild.
date: 2026-12-07
game: rimworld
category: guides
label: RIM
tags: [rimworld, animals, taming, training, guide]
sources: [Animal husbandry, Wildness, Minimum Handling Skill]
data: [animals.json]
---
Animals are one of the cheapest power boosts in RimWorld. A tamed muffalo hauls and gives wool, a bonded dog follows a colonist into every raid, and a thrumbo can win fights on its own. The catch is that taming has hidden maths behind it, and a bad attempt can turn a calm deer into an angry one. This guide explains what actually decides whether a tame succeeds, and how to keep the animal once you have it.

## How taming works

You mark a wild animal with the **Tame** order. A colonist with the handling work type then walks up with food that fits the animal's diet and tries to tame it. The food has to be plain food, not a prepared meal and not a drug, so keep raw meat, hay or berries in stock.

The chance of success comes from two things:

- **The animal's wildness**, shown on its info window and in the wildlife menu.
- **The handler's Tame animal chance**, which depends on their Animals skill plus manipulation, talking and hearing.

Wildness is converted with a simple curve. At wildness 0 your chance is doubled, at 0.5 it is normal, and at 1.0 the animal cannot be tamed at all. In effect the multiplier is `2 × (1 − wildness)`. That is why a 0.25-wildness alpaca feels easy and a 0.98-wildness thrumbo feels almost impossible without a very good handler.

If an attempt fails, that handler has to wait about 12 in-game hours before trying again, and the animal may turn manhunter and attack. The chance of that is shown in the wildlife menu, and our [animal pages](/rimworld/animals/) list it for every species.

## Minimum handling skill

Every species has a **minimum handling skill**, and the game warns you if nobody in the colony meets it. Animals with wildness 0 can be handled by anyone, even a colonist with zero skill. At the other end, the hardest animals in the base game need Animals 10: the [megasloth](/rimworld/animals/megasloth/) and the [thrumbo](/rimworld/animals/thrumbo/). With the Odyssey DLC the alpha thrumbo asks for 14.

Some useful middle steps from the wiki data:

| Animal | Min. skill | Wildness |
|---|---|---|
| [Alpaca](/rimworld/animals/alpaca/) | 2 | 0.25 |
| [Horse](/rimworld/animals/horse/) | 3 | 0.35 |
| [Muffalo](/rimworld/animals/muffalo/) | 6 | 0.6 |
| [Megasloth](/rimworld/animals/megasloth/) | 10 | 0.97 |
| [Thrumbo](/rimworld/animals/thrumbo/) | 10 | 0.98 |

Assign your best Animals-skill colonist to taming and nothing else risky. A high skill also helps training later, so a passionate animal handler is worth keeping safe.

{{ad}}

## Do not tame what you cannot keep

Taming is not the end. Tamed animals with wildness above roughly 10 percent can drift back to the wild if nobody maintains their training, unless they are pen animals. Animals with wildness 0 stay tame forever, and pen animals such as livestock do not lose tameness to wildness.

So before you tame a high-wildness animal, check that a handler with enough skill will stay alive and in the colony. If the only person who can handle your megasloth dies in a raid, the animal slowly loses its training, and you will have to sell or slaughter it before it leaves.

## Training: what it unlocks

Open the animal's **Training** tab to choose targets. The orders depend on trainable intelligence:

| Order | Needs | Steps | What it does |
|---|---|---|---|
| Guard | Simple | 3 | Follows its master and defends them |
| Attack | Intermediate | 5 | Can be sent at enemies |
| Rescue | Advanced | 2 | Carries downed colonists to safety |
| Haul | Advanced | 7 | Carries items around the colony |

A few details that surprise people:

- The handler's skill does **not** speed up training sessions. It raises the chance that each session works, so a skilled handler needs fewer tries.
- After a training attempt there is a 6 hour wait before the same animal can be trained again.
- Training slowly decays. The decay is slower for calm animals and faster for wild ones, and Guard is the last thing to go before an animal can revert.
- Only large enough species can haul or rescue, and a hauling animal needs working jaws.

Dogs are the classic beginner choice here. The [husky](/rimworld/animals/husky/) and the [Labrador retriever](/rimworld/animals/labrador-retriever/) have wildness 0, advanced trainability and need no handling skill, so a fresh colony can train them to guard, attack, rescue and haul.

## Bonds make everything easier

Animals can bond with their master. A bond gives the colonist a mood bonus while the two are together and a penalty if the animal is not assigned to them. Bonded animals are also five times easier to train, because the chance gets a x5 multiplier. Bonds can form when you tend a wounded animal, tame it, or keep a trained animal near its master.

The flip side is grief: a bonded animal that dies or is given away hurts the colonist's mood for weeks. Think twice before slaughtering a pet you have been using as your hauler.

## A sensible taming routine

1. Check the wildness, manhunter chance and minimum skill on the [animal list](/rimworld/animals/) before you send anyone.
2. Pick a handler who meets the skill requirement with a margin and has plenty of suitable food in storage.
3. Tame animals that are alone, away from the colony, rather than a herd right next to your walls.
4. Restrict tamed animals to an allowed area so they do not eat your stockpile or leave filth everywhere.
5. Train only what you need. Haul is seven steps, so keep it for animals that will carry a lot, such as the biggest species.
6. Use auto-slaughter in the Animals menu to cap herd size so you do not drown in food costs.

When you are ready to pick which animals are worth the effort, see our guide to [the best animals for your colony](/rimworld/rimworld-best-animals-for-your-colony/).

> Always check the animal's current wildness on its in-game info window. Mods and game versions can change the numbers listed here.
