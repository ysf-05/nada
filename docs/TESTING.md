# Real user feedback and usability testing

Three people provided qualitative feedback on Thamad. Each account below paraphrases one person’s comments. Follow-up suggestions from the same person count once. Private messages, screenshots and identifying details are excluded. The protocol at the end is for future sessions.

## Participant 1 · Mobile review

**What happened.** A reviewer tried the English planner on a phone and shared a screen showing changes to daily water use, tank capacity and start time. The reviewer wanted an introduction explaining the local water problem, how AC drain water could be reused and how to interpret potential savings. This summary paraphrases the feedback. Private messages and images are excluded.

**What changed.** The [previous Plan screen](https://github.com/ysf-05/thamad/blob/27621c1/src/pages/Reuse.tsx) went from a question straight to setup instructions. The first screen now explains the use of AC drain water. **How Thamad works** opens a [bilingual guide](../src/components/thamad/PlanGuide.tsx) with a dated groundwater statistic, an illustrated route to the irrigation line and a breakdown of modelled AC reuse and remaining well demand. Both actions return to the current plan without resetting inputs.

**What was checked.** Browser checks exercised the guide with default and edited inputs, mobile English and Arabic layouts, keyboard dismissal and navigation to setup and results. The original reviewer has not yet confirmed that the change resolves the issue. No purchase decision, occupation, task completion, installation or measured reduction is inferred from this feedback.

**Retest prompt.** Open the planner again. In your own words, what is being protected, where does the water come from, and what will still need to come from the well?

**Follow-up from the same reviewer.** The reviewer asked about Abu Dhabi farm tariffs, surplus sales and estimating water needs from land area and planting type. They wanted to compare annual costs before and after AC reuse. These are additional suggestions from one participant.

**Decision.** The planner now compares operating costs for the same delivered volume, distinguishes pumped and purchased water, and keeps hypothetical surplus income separate from investment payback. The setup helper estimates an existing line from irrigated area and applied depth or from drip emitters and runtime. Crop categories alone would imply a level of agronomic advice that this model cannot support. [Methods and sources](proof/REUSE.md#estimating-delivery-and-comparing-costs).

**Follow-up test still pending.** Can the reviewer estimate a line from its drippers, choose the correct cost basis and explain what happens to excess water?

## Participant 2 · Interpreting a plan

**What the reviewer understood.** The reviewer correctly identified that the well supplies over 60% of the example line’s demand and questioned whether storage alone could meet winter demand. In the Liwa model, the well supplies 64.0% over the year and an average of 98.1 L out of 100 L per January day.

**Where the decision stalled.** The reviewer wanted more help deciding whether to seek a quote. The example had no obvious point of comparison for water demand or condensate collection. The reviewer asked for clearer AC settings, a summary, comparison cases and a payback explanation.

**What changed after the review.** The [previous screen](https://github.com/ysf-05/thamad/blob/f1f4eaa/src/pages/Reuse.tsx) presented several controls before explaining the result. [Plan](../src/components/thamad/StartPlan.tsx) now opens on a seasonal comparison, and the setup explains each input. [Examples](../src/components/thamad/PlanExamples.tsx) shows how a single change affects the water balance. The [payback example](../src/components/thamad/Payback.tsx) lets a visitor vary a hypothetical quote without editing the saved budget.

**Retest still pending.** Can the reviewer explain why storage cannot create winter supply, reproduce the reference demand from the drippers, and identify the quote at which the five-year decision changes? Browser checks verify the calculations and interactions. A follow-up with the reviewer would be needed to establish improved comprehension.

## Participant 3 · Finding the benefits

**What worked.** The reviewer found the planner useful and easy to follow. They valued the technical information, especially for readers interested in the science.

**Where they hesitated.** AC runtime and equipment settings can be hard to find. The reviewer also had difficulty locating the two results they considered most relevant to a farm manager, potential financial savings and a quantified environmental benefit. They suggested a simpler white background with less information on screen.

**What this adds.** A clear explanation of an AC input cannot supply a missing measurement. The current planner can use a measured daily drain volume or model an outdoor-air system from weather and equipment settings. Someone without either source can explore the example, but cannot establish a site-specific result from it.

**Proposed follow-up.** Test a lighter, shorter summary against the current screen. Lead with annual litres of pumping avoided, remaining well demand and potential annual savings after upkeep. If the user has no cost data, ask for the rate needed to estimate savings. Offer a clearly labelled example for people who lack AC figures, with technical assumptions available on demand. This design has not been implemented or tested.

**Retest prompt.** Without looking up any AC specifications, can you find the example, identify how much pumping it could avoid and explain what information you would need to estimate your own savings?

## Evidence limits

The accounts describe three people’s experience of the software. They do not establish farming credentials, independent completion of a common protocol, follow-up success or measured reductions in pumping. The water and financial results are scenarios.

## Protocol for further sessions

This is a protocol for collecting feedback on the software. It cannot establish physical water savings.

Ask adults familiar with irrigation or building operations to try [Thamad](https://ysf-05.github.io/thamad/) independently by phone or computer. Explain that the purpose is to assess whether the planner supports an irrigation decision. Participation is voluntary. Request anonymous notes only. Do not collect names, contact details, site coordinates, recordings or photographs. Ask permission before publishing anonymous feedback.

1. Imagine you manage a well-fed landscape line at Liwa Village. With the example building, find how much water you would still need from the well.
2. Compare the 200 L tank with direct reuse. Would you request an installation quote? Explain your reasoning.
3. Change the AC schedule to daytime only. What changes? What could make this estimate wrong?
4. Open Meter log. Which readings would you need before claiming savings? Leave the form blank.
5. What was confusing, and what would make this useful in your work?

Record each session separately by anonymous role, date, device, language, task completion without assistance, error or hesitation, and the change proposed. Distinguish professionals from proxy testers. Compare follow-up results after each change. Never describe remote usability work as a local trial.

## Automated checks

Run `npm test` and `npm run verify:report`. The checks cover water conservation, zero collection, overflow, overnight storage, time windows, lower collection, payback, irrigation volumes and all nine weather records. Some regression tests cover retained historical experiments. [Reproduce the report and station comparison](proof/REUSE.md).

## Visual regression checks

- On a fresh page try tank sizes 0, 100, 200, 500 and 0. The results and comparison panels should retain full opacity throughout. Try 14:00 without storage, apply, then restore the earlier time and tank. Compare the annual volume against the ordinary zero-tank plan.
- Inspect English and Arabic Evidence at 360 px and desktop width. Each Celsius value must keep the number, degree mark and C in that order. Open the method summary by keyboard and check the plus becomes a minus within its padded hit area.
- Replay all four landscape scenes. The puddle is clipped in the coordinates of the source painting. In sunrise and sunset watch planted feet and the painted rim lighting against the dunes. With reduced motion on, a tap advances a still pose.
- Follow sunrise from the left dune to the middle. After four cycles the camel leaves 16 broad pad marks. At sunset look for eight split hoof marks. Resize midway through a step. Released prints should stay on the sand relative to the route. Tap to start a clean trail. Exit landscape and scroll down and back at sunrise to scrub a single stride.
- In daytime, follow the bird from right to left above the canopy, including on a landscape phone. Replay the drink four times and check there is only one camel and one set of ripples.
- In the planner, scroll slowly through the middle of the page and back. The gazelle should turn gently, the resting camel should stir and the standing camel should lower its head. In landscape, check that the gazelle finishes its last step before looking up and the night camel settles continuously beside the grazing oryx. Verify that the animals and grass settle, and that reduced motion skips these movements and leaves no trail.
- Disable browser caching and delay requests to `/opt/` by 700 ms. On the first switch, the selector, palette and painted preview should change before the full WebP arrives. Switch rapidly and check that only the final sky and its animal remain. Block those image requests entirely to check the fallback. With data saving enabled, the idle queue should skip inactive skies.

## Landscape references

The walking cycles are stylised. The dromedary uses the pace-like walk described in [The locomotion of the camel](https://doi.org/10.1111/j.1469-7998.1974.tb03144.x), with an illustrative timing offset. The gazelle follows a more separated [lateral sequence](https://pmc.ncbi.nlm.nih.gov/articles/PMC7805771/). The [Arabian sand gazelle](https://ead.gov.ae/en/Discover-Our-Biodiversity/Mammals/Arabian-Sand-Gazelle) is native to Arabian dune habitats. Neither animation represents motion-capture data.

The landscape takes its cues from [Qasr Al Sarab in Al Dhafra](https://ead.gov.ae/en/experience-green-abu-dhabi/places-to-go/qasr-al-sarab-protected-area), where the Environment Agency reports Arabian oryx sightings after dark and more than 30 bird species. The distant trees and clumps of grass are stylised after [ghaf](https://ead.gov.ae/en/Discover-Our-Biodiversity/Plants/Ghaf-Tree) and [Panicum turgidum](https://uaeflora.ae/plant/242). The illustrations are decorative and independent of the site's weather and water calculations.
