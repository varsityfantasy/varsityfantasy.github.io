# qa-tester lessons
- Overflow checks: skip 1px sr-only elements (h1 "Varsity", "Rank by"); fixed overlays have offsetParent null, so do not use it to find visible buttons.
- Mock drafts live under Fantasy (#groups, ltab mock); Play has no mock entry (never had one).
- Demo gift + free rookie packs open before bought ones (lkPackSrc order): consume them first when testing inv.own.
- Boot tests: route *supabase.co* to hang/abort to test slow/offline boot. Shared preview traps: team/testing.md.
