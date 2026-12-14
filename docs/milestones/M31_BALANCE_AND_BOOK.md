# M31 — Book, isolation, and the epic flag

A qualifying adventure is still written into the Book of Memories. Practice, training, and a non-qualifying custom setup are not. An endless finish or defeat keeps a higher floor on that profile only. It grants no experience. A lower floor does not replace it. A second profile stays at no best. A practice flag on the same table does not write the floor.

An older save that omits endless, a bargain, a fusion, and signatures still opens, and a move from that save is accepted. A stranger cannot read the table. A guest still cannot act for the host. Those checks are in `tests/digital/systems.test.ts` and `tests/digital/endless.test.ts`.

The 40-room scripted result was retested on the same matrix seeds as the earlier 1,000-adventure run. The duration-20 slice is `matrix-*` for every difficulty, Library complexity, and party size in that loop: 150 adventures. The current engine finished 10 victories, 140 defeats, and 0 cutoffs, in about 65 seconds. Every victory reason was "The final chamber is cleared." Every defeat reason was "Everyone is down." None of the 140 defeats was "Fading reached." The endless fading ceiling does not apply to these adventures. Fading was not retuned.

Chromium, with reduced motion requested, opened a normal castle at `/digital` and the Book of Memories at `/profile`.

- Desktop 1280×900, tablet 768×1024, and phone 390×844 each showed Defend, End Turn, and the hall. None grew wider than the viewport. Body animation was `none`.
- The M key opened the castle map and the second press closed it. The 1 key selected Wild Growth. Travel showed Grand Hall and two unexplored rooms. The Library name stays hidden until a room is adjacent.
- Belongings opened the equipment panel: nothing worn, 0 of 2.
- The Book opened on Overview, with a separate mastery line for each hero. The castle-record line for an endless best was not scrolled into view.
- A boss fight and a finished results screen were not opened in this pass.
