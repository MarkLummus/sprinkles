# Mark's old calculator: scaling, the freezing curve, the bands

Sid, 2026-12-21. Design feedback from Mark, given in chat to Sarge and routed to Sid. Nothing under `app/` or `product-requirements/` is touched here. No board is drawn yet. The old calculator is evidence, not authority (D13): its look is not copied.

## Mark's words (verbatim, 2026-12-21)

> I'm trying to make my coconut recipe. I've attached a screen cap showing my old recipe app. it's quite simple really. a couple of things that I really like about this app that I haven't duplicated in Sprinkles:
> - scaling recipes
> - showing the freezing curve
> - showing the error bands around the median target for each component based on recipe type (ice cream, gelato, sorbet, et al.)
> so when I wanted to churn a batch, I used the old calculator, scaled the recipe, fine tuned the components to get the component target amount in the green, THEN I reenter those numbers into Sprinkles. nevertheless, I'm not ready to abandon my old tool just yet.

Screenshot: `/Users/mark/Desktop/Screenshot 2026-12-21 at 1.40.37 PM.png` (outside the repo). It shows "Coconut v2 (full can)": a Type menu (Super-Premium); sliders for Serving Temperature (-17 °C), Hardness (75 %) and Overrun (30 %); an ingredient table with per-ingredient Water, Sugar, Fat, MSNF, Solids, PAC, POD and Stabilizer, then Sum, Target and Error rows, error cells green when in range; an Info column (kcal, L base, L ice cream, PAC 296 (295-310), POD 142 (140-170), PAC:POD, percentages); Scale (new amount in L, optional "by Ingredient"); Optimize (Mean, Range, Restore); a freezing curve, °C against % water frozen, crossed at the hardness and the serving temperature.

## The job

Make this recipe at the size I am churning today, balanced. Today it runs: scale in the old tool, tune the amounts until every figure is in its band, then re-enter the numbers into Sprinkles as a version. The re-entry is the cost; the old tool stays open because Sprinkles cannot do the first two steps.

## What Sprinkles has (read 2026-12-21)

- **Bands.** Six graduated rules (`app/src/ui/FormulationNote.jsx`, `GraduatedRule.jsx`, figures from `app/src/domain/figures.js`) against `version.targets`. Bands come from the chosen style at creation only (`applyStyle` in `app/src/domain/creation.js`, edited in `app/src/ui/CreationSetup.jsx`); no other surface edits them, so after the first save they are fixed. PAC is unbanded on all four styles (`app/src/data/styles.js`) because its target depends on the serving temperature. The version pen shows the rules live while amounts change, so tuning is possible there, at written amounts.
- **Serving temperature.** Captured at creation, stored as `serveTempC`, read by nothing.
- **Freezing curve.** None. Direction decided 2026-10-18 (`.planning/notes/2026-10-18-balance-and-process-decisions.md`): Guelph method, target set by calibrating Mark's six known-good recipes; the goal tier is % frozen at the serving temperature; the goal-and-guardrails Balance was placed in v2.1, which became central storage, so it has no phase.
- **Scaling.** None. D10 and SCALE-01 accept it (by target quantity or by limiting ingredient, visible rounding, mix mass, yield and capacity kept distinct). Open row `todo-scale-recipe-up` asks where it happens (save, print or both). D12 leaves the label open.

## Shape

One job and one place: the version pen at 1366, where amounts are changed and the Balance reads live. Two pieces of design: batch size (scaling) and the Balance (bands plus the freezing goal, which is what gives PAC its band). The curve is the freezing goal drawn; whether it is drawn as a curve or read as one figure is Mark's call. Not a Sheet feature: the Sheet prints the amounts the version holds.
