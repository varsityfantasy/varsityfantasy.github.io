# Reply to the 4.3(a) rejection

Post it in App Store Connect after the new build is uploaded. Fill in the brackets and cut any line that isn't true on the day.

> Hello,
>
> Thank you for the review. Varsity Fantasy is our own app, designed and written by our team, and submitted from one developer account only. It isn't built from a template or a purchased codebase.
>
> It is fantasy sports for high school football and basketball. People draft real high school players into private leagues, and their teams score from real games. High school players can claim their own profile. The app also includes Varsity Bowl, a football game we made ourselves.
>
> Since the last build we have:
> - added reporting and blocking, a word filter for names, chat and notes, and a check of every new profile photo before others see it
> - removed token wagers from the iPhone app
> - made ads non-personalized everywhere
> - made our two sideways games fill the iPhone screen
> - added [name only what you saw work on a real iPhone: iPhone notifications, the iPhone share sheet]
>
> A demo login is in the App Review notes. If the app still looks similar to another one, please tell us which app or which part, so we can fix the right thing. We'd be glad to answer questions or set up a call.

## Each claim
| Claim | State |
|---|---|
| Submitted from one developer account only | The owner's word |
| Not a template or purchased codebase | The code is written in this repo. The owner should confirm before sending |
| Real high school players, private leagues, real games | Checked in the code |
| Players claim their profile | Checked in the code: name and school must match a player in the stats |
| Varsity Bowl is our own game | Its full source is in this repo |
| Photo check | Read in the live code: automatic for football uniform photos with nothing explicit, an admin for the rest. The automatic part was not tested here |
| Report, block, filter, admin photo approval | Tested with made-up accounts on a copy, in simulated pages. Not yet with two accounts on an iPhone |
| No token wagers in the iPhone app | Tested in simulated pages |
| Ads non-personalized | Checked in the code. Not tested with a live ad |
| Sideways games fill the screen | Size and position tested. Not tested on an iPhone |
| Share sheet | Built, not confirmed. Name it only if you saw it work |
| Notifications | On in build 8, once the Apple push key is in. Tested in simulated pages only. Name them only if one arrived on your iPhone |

**Cut from the first draft:** "native features confirmed working", because none has been confirmed yet.
