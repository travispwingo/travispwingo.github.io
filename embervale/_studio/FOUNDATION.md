# What can never change

A save points at these. Each needs a test with a fixed answer before it ships. Texts, prices, balance, looks, and plants nobody can
pick may change at any time.

| Thing | Decision |
|---|---|
| Unit and axes | Metres. x east, z south, y up. Bellwick's square is (0, 0) |
| Heart | The six hand-made regions, x -90 to 450, z -270 to 90, bit for bit as they are |
| Cell | 60 m, corner at (-90, -270): `cx = floor((x + 90) / 60)`, `cz = floor((z + 270) / 60)`. Key `(cx + 32768) * 65536 + (cz + 32768)`. The heart is cx 0 to 8, cz 0 to 5 |
| Chart | Squares of 18 m, tiles of 540 m, same corner |
| Continent | 12,288 m square, 384 cells of 32 m, corner at (-5970, -6210) |
| Space | `world`, `h:barrow`, `h:forge`, `h:throne`, `g:<land>:<slot>`, later further continents. Never a trick with coordinates |
| Limits | 16 km from the origin in every space |
| Chance in land | `hash(x, y, SALT.name)`. Salts stand in one table, are only added, never renumbered or reused |
| Chance in stories | words, not numbers: `mixWords('g:12', 'mill', ...)` |
| Arithmetic in `land/` | only + - * /, sqrt, floor, abs, min, max, imul and comparisons. Everything else may differ between browsers |
| Place | `g:<land>:<slot>`; hand-made ones `h:<region>:<name>`. The number of a slot has a fixed meaning |
| Things in a cell | `c:<key>:<n>`, n = number of the candidate, not of the survivors |
| People | `p:<place>:<n>` |
| Quests | the 66 of today keep their numbers; all others are words |
| Items | carry the number of their rule. Rule 0 is today's and is read for ever |
| Generator | `gen` stands in the save. `gen 0` is early land and may be redrawn. `gen 1` is frozen when the whole continent opens |
| Save | version 3, one envelope for all heroes, unknown fields are kept and written back. Every file ever shipped is a test |
