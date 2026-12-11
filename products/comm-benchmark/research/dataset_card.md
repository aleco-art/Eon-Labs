# Dataset card (template) — Human Communication Benchmark exports

> No real dataset exists yet. This is the template to complete per release. Never publish a card
> for synthetic fixtures as if it described research data.

| Field | Value |
|---|---|
| Name / version | |
| Dataset hash | `python -m app.cli report <experiment>` → "dataset hash" |
| Intended use | SFT on human-written explanations; DPO on reviewer-judged pairs; evaluation of communication quality |
| Out-of-scope use | medical/legal advice; inferring participant traits; claims about a model beyond the tested concepts |
| Domains / audiences / locales | mathematics, physics, economics, computer science, general science · beginner/intermediate/advanced · en (es extensible) |
| Records (SFT / DPO) | counts and exclusion reasons from the export command |
| Collection | who wrote/generated, how reviewed (reviewer count, agreement), compensation |
| Rights | contributor consent, training + commercial licenses, `source_license` values |
| Splits | family+source-level; locked test set date; leakage check output |
| Known limitations | sample sizes, participant pool, topic coverage, single locale |
| Privacy | see `privacy.md`; withdrawal procedure; retention |
| Maintenance | contact, versioning, removal requests |
