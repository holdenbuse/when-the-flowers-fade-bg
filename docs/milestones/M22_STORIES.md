# M22 — Story choices

Status: rules checkpoint on `cursor/final-release-908e`. Not a deploy. Schema, rules version, and catalog version stay at the PR #19 values. Saves from before this commit omit `storyId`, `storySeen`, and `storyRooms`. The engine treats those as the seed's story, an empty list, and an empty list.

## What changed

The five narrative frames are unchanged. A seed picks one of them with the same hash the map uses, so every player in that adventure sees the same story. Optional magic is not involved. There is no Advanced Magic switch yet, and these choices do not wait for one.

The catalog has 75 encounters: 10 for each story, including one choice that must be answered before the final chamber, and 25 that any story can offer. Each encounter has 2 to 4 choices. The button shows the consequence before Confirm.

A quiet library, sanctuary, garden, treasury, or discovery can offer one moment. Four room moments can resolve in an adventure. The door choice is separate and blocks entry to the final chamber until it resolves. Selection is `hash(seed + room)`, and a resolved id is stored, so the same command cannot pay twice and a second id is refused.

A personal reward (Essence, healing, Ward, or a draw) goes only to the hero who chose it. Gathering Harmony this way does not credit Essence. Fading changes the castle, not a copied payout. Two or more heroes must agree. A refusal leaves the moment waiting. Confirming "leave it" spends the moment and grants nothing.

The scripted policy answers a waiting moment before it travels, preferring a drop in Fading. That is a policy, not a claim about human play.

## Checks

`tests/digital/stories.test.ts` covers the catalog counts, matched seeds, one-time Essence, a Harmony choice that does not pay Essence, co-op refusal and agreement, the final-chamber block, the four-moment cap, and an old save with the new fields missing.

The same 1,000-adventure script, with the policy now answering story moments, finished 524 wins, 476 losses, and 0 cutoffs. Average 21.4 rounds. By length tier the wins were 354/400, 95/150, 34/150, 31/150, and 10/150. The 40-room tier is still 10 of 150. Story rewards did not move that flag. Fading and restoration pacing stay open for the balance pass.

## Not in this commit

Boss influence, Training, Custom Adventures, Endless, Advanced Magic, and the full visual walk. The story panel was not exercised in a browser in this checkpoint.
