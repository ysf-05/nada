# Five-minute remote usability test

**Status** · No completed user sessions or field trials are claimed. This is a protocol for collecting feedback on the software. It cannot establish physical water savings.

Ask adults familiar with irrigation or building operations to try [Thamad](https://ysf-05.github.io/thamad/) independently by phone or computer. Explain that the purpose is to assess whether the planner supports an irrigation decision. Participation is voluntary. Request anonymous notes only. Do not collect names, contact details, site coordinates, recordings or photographs. Ask permission before publishing anonymous feedback.

1. Imagine you manage a well-fed landscape line at Liwa Village. With the example building, find how much water you would still need from the well.
2. Compare the 200 L tank with direct reuse. Would you request an installation quote? Explain your reasoning.
3. Change the AC schedule to daytime only. What changes? What could make this estimate wrong?
4. Open Meter log. Which readings would you need before claiming savings? Leave the form blank.
5. What was confusing, and what would make this useful in your work?

Record each session separately by anonymous role, date, device, language, task completion without assistance, error or hesitation, and the change proposed. Distinguish professionals from proxy testers. Compare follow-up results after each change. Never describe remote usability work as a local trial.

## Automated checks

Run `npm test`. The tests include conservation of water, zero collection, overflow, storage across dates, treatment of missing days, machine-source attribution and all nine deployed weather files with separate hourly and historical daily checks. [Reproduce the report and station comparison](proof/REUSE.md).
