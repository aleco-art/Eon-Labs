# Privacy, consent and data rights (policy draft; local MVP is not production-ready)

## Data minimization
Stored per participant: random pseudonymous code, consent timestamp, answers, 1–5 ratings,
confidence, server-measured reading time, optional free-text feedback. **No name, email, IP
address or device identifiers are stored by this app.** Free text can still contain personal
data; the feedback box warns against it, and observation exports omit it unless requested.
Do not collect or infer sensitive traits, demographics or cognitive diagnoses.

## Pseudonymization is not anonymization
Exports replace the code with a salted hash, but small samples can be re-identifiable, and under
GDPR pseudonymous data is still personal data while a key/linkage exists.

## Withdrawal and deletion
`/p/<code>/withdraw` deletes the participant's assignments, answers, ratings, feedback and open
answers, and leaves a tombstone row (code + timestamps, no responses). Limits to state in your
consent text: data already included in an *exported* file or a trained model cannot be recalled by
this software; define a process (re-export, retrain schedule) before collecting real data.

## Retention (proposed defaults — set with your DPO/legal adviser)
Raw responses: delete or fully anonymize within 12 months of study close. Consent records: keep
for the life of the study plus the period legally required. Exports: log who received them.

## Rights for training data
Only data from consenting, compensated contributors with explicit **training and commercial-use**
rights, recorded per candidate in `provenance`. Track `source_license` per concept. Do not scrape
copyrighted literature. Synthetic fixtures are excluded from real exports.

## Before external participants
Authentication, roles and CSRF protection now exist in `public` mode (see `security.md`); still required: TLS via a reverse proxy, an independent security review,
a lawful basis and a real consent form, a DPIA if required, a data-processing agreement for any
vendor, and a participant-compensation procedure. The bundled consent text is a placeholder.
