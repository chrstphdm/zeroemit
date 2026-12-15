// conformance: unordered
workflow {
    channel.of(1, 2, 3).flatMap { x -> [x, x * 10] }.toList().view { l -> "flatMap list: $l" }
    channel.of(1, 2).flatMap { x -> x * 2 }.toList().view { l -> "flatMap single: $l" }
    channel.of(1, 2).flatMap { x -> [[x, 'a']] }.toList().view { l -> "flatMap nested: $l" }
    channel.of(1, 2).flatMap { x -> [] }.toList().view { l -> "flatMap empty: $l" }
    channel.of([1, 2], [3]).flatMap().toList().view { l -> "flatMap plain: $l" }
    channel.of(1, 2, 1, 3, 2).unique().toList().view { l -> "unique: $l" }
    channel.of('aa', 'b', 'cc').unique { s -> s.size() }.toList().view { l -> "unique key: $l" }
    channel.of([1, 'a'], [1, 'b'], [1, 'a']).unique().toList().view { l -> "unique tuples: $l" }
    channel.of(1, 1, 2, 2, 1).distinct().toList().view { l -> "distinct: $l" }
    channel.of(1, 1, 2, 2, 1).distinct { x -> x % 2 }.toList().view { l -> "distinct key: $l" }
    channel.of(1, 2, 3).count().view { n -> "count: $n" }
    channel.of(1, 2, 1).count(1).view { n -> "count value: $n" }
    channel.of(1, 2, 3).count { x -> x > 1 }.view { n -> "count closure: $n" }
    channel.empty().count().view { n -> "count empty: $n" }
    channel.of(1, 2, 3).set { nums }
    nums.toList().view { l -> "set: $l" }
    channel.of(1, 2).concat(channel.of(3, 4)).toList().view { l -> "concat: $l" }
    channel.of(1, 2).concat(channel.of(3), channel.of(4, 5)).toList().view { l -> "concat three: $l" }
    channel.empty().concat(channel.of(1)).toList().view { l -> "concat empty first: $l" }
    channel.empty().ifEmpty('none').view { x -> "ifEmpty value: $x" }
    channel.of(1).ifEmpty('none').view { x -> "ifEmpty full: $x" }
    channel.empty().ifEmpty { 'lazy' }.view { x -> "ifEmpty closure: $x" }
    channel.empty().ifEmpty([1, 2]).view { x -> "ifEmpty list: $x" }
    channel.of(1, 2, 3).first { x -> x > 1 }.view { x -> "first closure: $x" }
    channel.of(1, 2, 3).last().view { x -> "last: $x" }
    channel.empty().last().view { x -> "last empty: $x" }
    channel.of(1, 2, 3, 4).take(2).toList().view { l -> "take: $l" }
    channel.of(1, 2, 3, 4).take(-1).toList().view { l -> "take all: $l" }
    channel.of(1, 2).take(5).toList().view { l -> "take more: $l" }
    channel.of(1, 2, 3, 4, 5).buffer(size: 2).toList().view { l -> "buffer: $l" }
    channel.of(1, 2, 3, 4, 5).buffer(size: 2, remainder: true).toList().view { l -> "buffer remainder: $l" }
    channel.of(1, 2, 3, 4).buffer(size: 2, remainder: true).toList().view { l -> "buffer exact: $l" }
    channel.of(3, 1, 2).toSortedList().view { l -> "toSortedList: $l" }
    channel.of(3, 1, 2).toSortedList { a, b -> b - a }.view { l -> "toSortedList comparator: $l" }
    channel.of('bb', 'a', 'ccc').toSortedList { s -> -s.size() }.view { l -> "toSortedList key: $l" }
    channel.of('b', 'a').toSortedList().view { l -> "toSortedList strings: $l" }
    channel.empty().toSortedList().view { l -> "toSortedList empty: $l" }
    channel.of(1, 2, 3).sum().view { x -> "sum: $x" }
    channel.of(1, 2, 3).sum { x -> x * 2 }.view { x -> "sum closure: $x" }
    channel.empty().sum().view { x -> "sum empty: $x" }
    channel.of(3, 1, 2).min().view { x -> "min: $x" }
    channel.of(3, 1, 2).max().view { x -> "max: $x" }
    channel.of('b', 'a').max().view { x -> "max strings: $x" }
    channel.of('bb', 'a', 'cc').max { s -> s.size() }.view { x -> "max key: $x" }
    channel.of('bb', 'a', 'cc').min { a, b -> a.size() - b.size() }.view { x -> "min comparator: $x" }
    channel.of([1, 'a'], [1, 'b']).max { p -> p[0] }.view { x -> "max tie: $x" }
    channel.of([1, 'a'], [1, 'b']).min { p -> p[0] }.view { x -> "min tie: $x" }
    channel.empty().max().view { x -> "max empty: $x" }
    channel.of(1, 2, 3, 4, 5, 6).randomSample(3, 7).toList().view { l -> "sample 3/6 seed 7: $l" }
    channel.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10).randomSample(4, 42).toList().view { l -> "sample 4/10 seed 42: $l" }
    channel.of(1, 2, 3).randomSample(5, 1).toList().view { l -> "sample all seed 1: $l" }
    channel.of(1, 2, 3, 4, 5, 6).randomSample(1, 0).toList().view { l -> "sample 1/6 seed 0: $l" }
    channel.of(1, 2, 3).reduce { a, b -> a + b }.view { x -> "reduce: $x" }
    channel.of(1, 2, 3).reduce(10) { a, b -> a + b }.view { x -> "reduce seed: $x" }
    channel.empty().reduce(5) { a, b -> a + b }.view { x -> "reduce empty seed: $x" }
    channel.of(1, 2, 3, 4).until { x -> x > 2 }.toList().view { l -> "until: $l" }
    channel.of(1, 2, 3).tap { copy }.map { x -> x * 2 }.toList().view { l -> "tap main: $l" }
    copy.toList().view { l -> "tap copy: $l" }
}
