# backend-guardian lessons
- Auth tests: make_previews forces demo mode; for live-mode auth run tools/preview/build_preview.py ROOT out.html app.html and inject a fake window.supabase via add_init_script (block **/supabase*).
- SB.auth.signOut() defaults to GLOBAL scope: it logs every device (and the shared admin accounts) out. Use {scope:'local'}.
- Writes go through supaDb then re-download the whole collection; update S.<coll> locally after a write or gated screens (mustSetup) wait for the refetch.
- verifyOtp fires SIGNED_IN, and boot's onAuthStateChange reloads at once: any RPC after it (admin_unlock) needs window.__admIn to hold that reload.
