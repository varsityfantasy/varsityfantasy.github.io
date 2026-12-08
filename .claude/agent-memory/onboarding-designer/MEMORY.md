# onboarding-designer lessons
- Welcome pack gate (v1004 draft): new accounts marked profiles.wp5=1 at sign-up (fresh), wait 5 active min (profiles.wpT + localStorage vs-wpt-<uid>); never gate by date cutoff (test clock = real "today", old accounts got gated).
- New-user preview: nuIn() skips the password form but doesn't set sessionStorage nu-in, so reload wipes vs- localStorage; set nu-in before reload when testing refresh.
