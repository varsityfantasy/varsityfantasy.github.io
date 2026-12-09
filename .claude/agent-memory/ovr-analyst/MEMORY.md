# ovr-analyst lessons
- Local rebuild: dump once, then before EVERY rerun restore ovr.js, ovr/, tools/data/ovr_state*.json from git (state makes a rerun count as "next week" and clamps).
- San Diego dumps have NO game dates; any guard keyed on dates must skip undated lines (two-way 0 lines are undated too). A date-less dedupe once erased 97k real lines.
- 99 cap must be applied per SECTION across lock weeks (locked players use earlier runs), counting only players who would really show 99.
- Owner (Dec 6): never change/cap stats or add outlier guards without approval; positions = listed roster position, estimates flagged 'est.'.
- texas.yml runs build_api for ALL sections every 3h: position logic lives in tools/sections/rosters.py, not only in the engine.
- (Dec 8) A rule number changed in an overall engine (99 max) must change in tools/ovr/health.py too, or every rebuild is blocked.
