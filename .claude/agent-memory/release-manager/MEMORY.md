# release-manager lessons
- v993: index.html is GENERATED (tools/build_index.py, run by bump.py and make_basketball.py). Commit app.html + changed css/ js/ files together with index.html. check_syntax fails if index.html is stale.
- The GitHub token here has no `workflow` scope: a commit that changes .github/workflows/* is refused on push. Leave workflows out of the commit and tell the owner.
- The collaborator often pushes edits to the big index.html only: build_index.py merges them into the small files (3-way). On a conflict it writes nothing and prints it: keep both people's work.
