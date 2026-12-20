"""Regenerate evidence tables from full, completed engine runs (standard library)."""
from collections import Counter
from pathlib import Path
from statistics import mean, median
import csv
import json
import sys


def panel(path):
    rows = [json.loads(line) for file in sorted(path.glob('*.jsonl')) for line in file.read_text().splitlines()]
    keys = {(row['seed'], row['style']) for row in rows}
    expected = {('orchard-' + str(seed), style) for seed in range(210)
                for style in ['aggressive', 'balanced', 'defensive', 'random', 'supportive']}
    if keys != expected or len(rows) != len(keys) or any(r['outcome'] not in ('victory','defeat') for r in rows):
        raise ValueError(f'Incomplete or repeated runs in {path}')
    return rows


def wins(group):
    return sum(r['outcome'] == 'victory' for r in group)


def pct(group):
    return f'{wins(group) / len(group):.1%}' if group else '—'


def export(name, cols, data):
    with (out / name).open('w', newline='') as handle:
        writer = csv.writer(handle, lineterminator='\n')
        writer.writerow(cols)
        writer.writerows(data)


source = Path(sys.argv[1] if len(sys.argv) > 1 else '.data/balance')
out = Path(sys.argv[2] if len(sys.argv) > 2 else 'docs/results')
out.mkdir(exist_ok=True, parents=True)
rows = panel(source)
catalog = {card['id']: card for card in json.loads(Path('.data/catalog.json').read_text())}
fields = 'seed style difficulty complexity durationRooms party heroes boss reached outcome rounds commands fights fightRounds ko earned spent fading'.split()
export('adventures.csv', fields, (['+'.join(r[k]) if k == 'heroes' else r[k] for k in fields] for r in rows))
events, visits, pairs, counts = Counter(), Counter(), Counter(), Counter()
usage = {}
for r in rows:
    events.update(r['effects'])
    visits.update(r['rooms'])
    pairs.update(r['pairs'])
    for key, values in r['cards'].items():
        if key not in catalog:
            raise ValueError('Unknown card ' + key)
        counts[key] += 1
        usage[key] = [a+b for a,b in zip(usage.get(key,[0]*4), values)]
cols = 'id name collection kind owner minComplexity price ap mana essence timing text plain prepared'.split()
export('cards.csv', cols + ['runsUsed','plays','foeDamage','healing','ward'],
       ([card.get(k) for k in cols] + [counts[key]] + usage.get(key,[0]*4) for key,card in catalog.items()))
export('events.csv', ['event','count'], events.most_common())
export('sequences.csv', ['consecutiveCards','count'], pairs.most_common())
lines = ['# Matched adventures', '', 'All measurements use game rounds and accepted commands. Each style faces the same 210 starting conditions.', '']
add = lines.append


def table(title, keys, choose):
    add('## ' + title + '\n')
    add('| Group | Wins | Win rate | Boss reached | Rounds per run | Rounds per fight | Actions per run | KOs per run | Essence in / out per run |')
    add('|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    for key in keys:
        group = [r for r in rows if choose(r,key)]
        def avg(field):
            return mean(r[field] for r in group)
        encounter = sum(r['fightRounds'] for r in group)/max(1,sum(r['fights'] for r in group))
        add(f"| {key} | {wins(group)}/{len(group)} | {pct(group)} | {sum(r['reached'] for r in group)} | {avg('rounds'):.1f} | {encounter:.2f} | {avg('commands'):.1f} | {avg('ko'):.2f} | {avg('earned'):.1f} / {avg('spent'):.1f} |")
    add('')


table('Overall', ['All'], lambda r,k: True)
for title,field in [('Combat style','style'),('Party size','party'),('Difficulty','difficulty'),('Complexity','complexity'),('Length setting','durationRooms')]:
    table(title, sorted({r[field] for r in rows}), lambda r,k:r[field]==k)
heroes = sorted({r['heroes'][0] for r in rows})
table('Solo heroes',heroes,lambda r,k:r['party']==1 and r['heroes'][0]==k)
table('Parties containing each hero',heroes,lambda r,k:k in r['heroes'])
add('The same cooperative win appears in several hero rows. The roster rotates in a fixed order. A solo hero has only five distinct starting conditions across five strategies.\n')
add('## Final chambers\n')
add('| Boss | Assigned | Reached | Defeated | Wins after entry |')
add('|---|---:|---:|---:|---:|')
for boss in ['All'] + sorted({r['boss'] for r in rows}):
    group = [r for r in rows if boss=='All' or r['boss']==boss]
    reached = [r for r in group if r['reached']]
    add(f'| {boss} | {len(group)} | {len(reached)} | {wins(reached)} | {pct(reached)} |')
add('\nBoss samples depend on who survived the route and which bosses were drawn. Small samples cannot establish a boss ranking.\n')
add('## Exploration\n')
add('| Room | Entries | Runs with an entry |')
add('|---|---:|---:|')
for room,num in visits.most_common():
    add(f"| {room} | {num} | {sum(room in r['rooms'] for r in rows)} |")
add('\n## Spell usage\n')
add(f"{len(usage)} of {len(catalog)} definitions appeared in play commands. The full [catalog audit](cards.csv) includes unplayed cards. [Spell sequences](sequences.csv) count successive plays by a hero, including cross-round pairs.\n")
add('| Spell | Casts | Damage per cast | Healing per cast | Ward per cast |')
add('|---|---:|---:|---:|---:|')
for cid,(n,d,h,w) in sorted(usage.items(), key=lambda item:-item[1][0])[:12]:
    add(f"| {catalog[cid]['name']} | {n} | {d/n:.2f} | {h/n:.2f} | {w/n:.2f} |")
add('\nDamage, healing and Ward count events emitted during a play, including immediate triggers. Secondary damage, delayed benefits and a card’s contribution to winning cannot be isolated from these numbers.\n')
add('## Reading the evidence\n')
add(f"The median run lasted {median(r['rounds'] for r in rows):g} rounds. The longest used {max(r['commands'] for r in rows)} accepted commands. [Adventures](adventures.csv) lists each outcome. [Events](events.csv) records all event counts.\n")
add('Room entries include repeat visits and visits by teammates. Fight duration spans first entry through clear or loss, inclusive. Split parties can overlap in time. Essence in and out sum positive and negative per-hero net changes on each command. A transfer can contribute to both and a simultaneous gain and expense can cancel. See [the development record](../OVERHAUL.md) for sampling and limitations.')
(out/'README.md').write_text('\n'.join(lines)+'\n')
