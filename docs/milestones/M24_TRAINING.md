# M24 — Training lessons and the Training Chamber

Each of the seven heroes has one short-castle lesson. The server starts it as practice, on a short castle (difficulty 1, complexity 1, length tier 4), with the seed `training-<hero>`. A client-supplied seed or a harder setting is replaced. A party or an open seat is refused. The Book of Memories is not written, because the game is practice.

The overview shows the lesson, and a Train button, only when exactly one hero is chosen and no friend seat is open. The pause menu repeats the lesson. Results do not show account progression.

The Training Chamber is a separate practice fight built from the real catalogs. Seven lessons are fixed: choosing one sends only its id, and a body that changes heroes, foes, cards, equipment, treasure, or resources is refused with one sentence. Custom can choose one to six heroes, one to four enemies or bosses (HP 1–80), extra action cards (at most two added to hand), up to two worn items and two treasures per hero, and starting resources inside the existing caps. Harmony and Fading are shared. Named setups stay in this browser under `wtff-chamber-presets`. The server checks the body again on start. Restart calls the existing reset, which rebuilds `options.chamber`. A requested AP below the usual refresh is applied after the fight begins, so it sticks. Practice still skips the Book of Memories.

Chromium at `/digital`, desktop 1280×800: with Orin alone, the overview showed the Growth lesson and Train Orin. The game that opened dealt Orin's starter cards, including Wild Growth. The pause menu repeated Orin's lesson and said it is not written into the Book of Memories. With Mira added, Train was gone and Practice remained. At 390×844 the page was not wider than the screen. The overview is taller than the phone, and scrolling it brings Train Orin into view.

The same browser, Training Chamber: Orin's lesson text was on the form. Start opened a fight titled Training Chamber, with Orin, a Withered Bloom, Wild Growth, and Belongings showing Mark Brand as 1 of 2 worn. The pause menu offered Restart the chamber and said the fight is not written into the Book of Memories. Custom with Mark Brand added as a card listed: "Mark Brand is equipment. Add it under equipment so it starts worn." A named setup survived a reload and was listed under Saved setups. At 390×844 the custom form did not make the page wider than the screen.

## Not in this commit

Custom Adventures, Endless, Advanced Magic, and the full visual walk. Results after a finished lesson or a finished chamber fight were not opened in the browser. A second phone and a tablet were not walked. Reduced motion was not checked.
