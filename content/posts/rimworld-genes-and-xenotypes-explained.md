---
title: RimWorld Genes and Xenotypes Explained (Biotech DLC)
description: How RimWorld Biotech genetics work: metabolic efficiency, complexity, gene processors, xenogerms, germline vs xenogenes and your first custom xenotype.
date: 2026-12-07
game: rimworld
category: guides
label: RIM
tags: [rimworld, biotech, genes, xenotypes, guide]
sources: [Genes, Xenotypes, Xenogerm, Gene assembler, Gene processor, Gene extractor, Genepack]
---
The Biotech DLC adds a gene system that lets you change what your colonists are: faster runners, tougher bodies, better crafters, or something stranger. It looks intimidating because it has its own vocabulary and two limits that interact. Once you understand those limits, the rest is just logistics. This guide covers the terms, the buildings and a simple path from your first gene to a working custom xenotype. It applies to the Biotech DLC only.

## The two numbers that limit every build

Every gene has a **metabolic efficiency** value and a **complexity** value. Both decide what you can actually build.

**Metabolic efficiency** controls hunger. A baseline human sits at 0, which is 100 percent hunger. Helpful genes usually lower efficiency, so the pawn gets hungrier. Harmful genes usually raise it, so the pawn needs less food. The game will not let you build a xenogerm below **-5**, which equals 225 percent hunger. On the other side, efficiency stops counting beyond +5, which is the floor of 50 percent hunger. In practice you balance strong positive genes with some negative ones, or accept a hungry pawn and feed them well.

**Complexity** controls how much equipment you need. A gene assembler on its own can handle a xenogerm up to complexity 6. Each connected, powered **gene processor** adds 2 more. A higher complexity also means the assembler needs more work to finish, so bigger builds take longer.

Think of it as two budgets: one for food, one for machinery.

## The buildings you need

All of this sits behind the Xenogenetics research project.

| Building | What it does |
|---|---|
| Gene extractor | Takes genes from a person and makes a genepack |
| Gene bank | Stores genepacks so the assembler can read them |
| Gene assembler | Combines genes into a xenogerm |
| Gene processor | Raises the assembler's complexity limit by 2 |

The assembler works from genepacks stored in nearby gene banks, and importantly the packs are **not used up**. You can build the same xenogerm again and again once you own the genes. A processor only does anything while it has power and is connected to an assembler, so you can switch them off when you are not building.

For scale, the wiki estimates that the xenotypes Genie, Neanderthal and Waster need roughly 11, 12 and 13 complexity from scratch. With the assembler's base 6, that works out to three or four processors.

{{ad}}

## Where genes come from

You do not get genes by research. You get them from people.

1. **Starting colonists and xenotype pawns.** Recruit or capture someone who carries the genes you want.
2. **Gene extractor.** Put the person in the machine. Extraction takes 12 hours and yields a pack of one to four genes picked at random from the person's genes. A single gene is the most common result.
3. **Traders and quests.** Genepacks can be bought from traders or earned as quest rewards. Keep them in a powered gene bank, because packs left on a shelf slowly deteriorate. You also add genes pack by pack, not one at a time, so single-gene packs are the most flexible.

There are limits. The extractor cannot take archite genes or natural skin colour genes, and a pawn with no genes beyond skin and hair colour cannot be put in at all. After extraction the person suffers gene shock for two days and then a period of regrowing genes lasting roughly 12 to 20 days. Extracting again during regrowth kills them, so space your harvests.

Prisoners can be extracted too, but expect a mood hit because they did not agree to it.

## Xenogenes, germline genes and archite genes

Where a gene lives changes how it behaves:

- **Germline genes** are passed to children and come from birth, character creation or custom xenotypes marked as heritable.
- **Xenogenes** are added later through a xenogerm. They overwrite matching or conflicting germline genes but are **not** passed to children.
- **Archite genes** need archite capsules to build and cannot be inherited. They also cannot be taken with a gene extractor.

An important consequence: implanting a xenogerm replaces a pawn's existing xenogenes. If you apply a second xenogerm, the old xenogenes are gone, including any archite capsules you spent earlier. So plan a pawn's full xenogene set before you implant.

## Making your first xenogerm

1. Research Xenogenetics, then build an extractor, a gene bank next to your assembler, and the assembler.
2. Collect a few genepacks and store them in the bank.
3. Open the assembler, choose the genes you want, and watch the two meters. Metabolic efficiency has to stay at -5 or higher, and complexity must be within the assembler's limit.
4. Wait for the work to finish. A pawn with a good Intellectual skill is faster.
5. Order the implantation from the xenogerm, the patient's health tab or the patient's right-click menu.

Implanting is rough on the patient, who is bedridden for several days while the transformation sets in. Do it in a calm period and never mid-raid.

If you do not want to build from scratch, you can also create custom xenotypes on the colonist selection screen. There, ticking "Ignore restrictions" unlocks archite genes and conflicting combinations, and "Genes are heritable" makes the choices pass to children.

## The default xenotypes at a glance

The base game includes a set of ready-made types. A few popular picks, with their gene complexity from the wiki:

| Xenotype | Strength | Weakness | Complexity |
|---|---|---|---|
| Genies | Crafting and intellect | Fragile, socially weak | 11 |
| Dirtmoles | Digging and mining | Light-sensitive, poor distance sight | 10 |
| Neanderthals | Very tough | Slow to move and learn | 12 |
| Hussars | Combat | Go-juice dependence | 16 |
| Impids | Fast, can spew fire | Depressive, weak at farming and melee | 11 |
| Sanguophages | Near-deathless, special abilities | Hemogen need, deathrest, light | 57 |

Sanguophages are the extreme end of the scale: a complexity of 57 means a lot of gene processors.

## Beginner tips

- Start small. One or two genes that fix a real problem, such as a fast runner for a courier, are worth more than a half-built supersoldier.
- Keep food stable. Every gene that lowers efficiency makes pawns hungrier, so check your food production before a mass rollout.
- Do not mix up germline and xenogenes when planning a family line. If you want children to inherit something, use heritable germline sources.
- Extract from willing colonists on a schedule, so nobody is in regrowth when you need them.

The wiki's Genes page lists every gene with its efficiency and complexity, so check it before you commit to a build. Genetics is a strong late-game investment, but weapons and armour pay off sooner, so see our [weapons database](/rimworld/weapons/) for early defence, and our [animal guides](/rimworld/rimworld-best-animals-for-your-colony/) for the cheapest way to strengthen a new colony.

> Gene rules change between versions, so confirm the numbers in the game's own gene tab before you build.
