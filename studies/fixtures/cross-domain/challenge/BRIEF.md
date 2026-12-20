# Blind cross-domain byte benchmark

The collection was selected independently, without viewing the planner, prior experiments, or other selections. It samples five kinds of work where two bytes already have a natural interpretation. Pixel channels represent intensities, warehouse counts represent resources, text bytes encode tokens, grid coordinates describe positions, and scores drive game decisions. The aim is variety in useful calculations, with no requirement that the held-out tasks share a particular operation or algorithm with training.

Each record consists of independent unsigned integers x and y in [0,255]. All 65,536 pairs are valid inputs to every task. Each result is a signed i32. Integer arithmetic wraps at 32 bits. Comparisons, min and max use signed order. Comparisons yield 1 or 0, and a nonzero value selects the first branch of an if. Shifts mask the count to five bits. The shr operation zero-fills and sar sign-extends. Each array in an expression counts as one operator node. The first three tasks per domain train in strictly increasing node count. The final two are held out. The split is by function. Keep held-out tasks out of training and tuning.

## Raster blending

x is the base channel and y is the top channel. Both are opaque. Round to the nearest integer after computing the full expression.

- t01 takes the darker channel.
- t02 adds the channels with saturation at 255.
- t03 multiplies the channels and divides by 255.
- t04 adds twice the top channel minus 255 to the base and clamps to [0,255].
- t05 computes overlay. For x below 128 use 2xy/255. Otherwise use 255 − 2(255 − x)(255 − y)/255.

## Warehouse operations

These are independent example packing and pricing policies.

- t06 returns units short for x requested units and y available.
- t07 returns the minimum tote count for x three-packs and y loose units. Workers unpack all three-packs and load up to 16 individual units per tote.
- t08 charges 80 cents per job plus 30 cents per zone visited (y) and a picking fee on x units. The first 20 cost four cents each and the rest cost three.
- t09 returns the maximum kit count from x units of component A and y of B. Each kit needs two A and four B.
- t10 returns units dispatched for a request of x from stock y. Keep six units in reserve. Fill the complete request when possible. Otherwise ship only full cases of eight without using reserve.

## Text processing

x precedes y in the byte stream.

- t11 recognizes carriage return followed by line feed, returning 1 for a match and 0 otherwise.
- t12 returns the decimal value of two ASCII digits, including leading zeroes, or −1 for any other pair.
- t13 returns the Unicode scalar for a single valid two-byte UTF-8 character. Reject all other pairs with −1, including overlong encodings and two ASCII characters.
- t14 returns the zero-based position of the first line feed or −1 when absent.
- t15 returns 1 for equality after folding ASCII uppercase letters to lowercase and 0 otherwise. Other bytes compare literally.

## Grid navigation

- t16 returns the squared Euclidean distance for absolute displacements x and y.
- t17 returns the shortest signed change from heading x to heading y in units of 1/256 turn. A half-turn returns −128.
- t18 returns the minimum cost for absolute displacements x and y on an unobstructed grid. An axial move costs 10, a diagonal move 14.
- t19 returns the Manhattan distance from (x,y) to the nearest grid point in the inclusive rectangle [104,136] × [88,104].
- t20 returns the zero-based linear offset of column x, row y in a 256 × 256 map stored as 16 × 16 tiles. Both tiles and cells inside each tile use row-major order.

## Scorekeeping

x is the home score and y is the away score. These functions evaluate the given scores directly, even for unreachable game states.

- t21 returns the signed home margin.
- t22 awards three points for a home win, one for a draw and zero for a loss.
- t23 returns 1 for a home win, −1 for an away win and 0 for an undecided game. Winning requires at least 11 points and a lead of at least two.
- t24 awards one bonus point for a home loss by one through seven points and zero otherwise.
- t25 returns how many more consecutive home points would reach the home win threshold at fixed y. The threshold requires at least 21 points and a two-point lead, or 30 points regardless of lead. Return zero if already reached. This measures the threshold even if the away team has already won.

## Freeze check

Operator counts in task order, with training and held-out sets separated by a slash, were 1,2,4 / 5,13 for raster blending, 2,4,6 / 3,6 for warehouse operations, 3,9,11 / 4,10 for text processing, 3,4,5 / 9,10 for grid navigation and 1,4,9 / 4,5 for scorekeeping.

A separate local JavaScript evaluator checked every expression against its oracle for every input pair. All 1,638,400 comparisons passed. Full output vectors differed in all 300 pairwise comparisons. The checksums cover this brief and the task module.
