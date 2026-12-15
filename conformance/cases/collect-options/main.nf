// conformance: unordered
workflow {
    channel.of(1, 2, 3).collect { x -> x * 2 }.view { v -> "map ${v}" }
    channel.of(1, 2, 3).collect { x -> [x, x] }.view { v -> "spread ${v}" }
    channel.of('a', 'b').collect { x -> x.toUpperCase() }.view { v -> "upper ${v}" }
    channel.of(1, 2, 3).collect { x -> x > 1 ? x : null }.view { v -> "nulls ${v}" }
    channel.of(1, 2).collect { x -> [k: x] }.view { v -> "maps ${v}" }
    channel.of([1, 2], [3, 4]).collect(flat: false).view { v -> "flat-false ${v}" }
    channel.of([1, 2], [3, 4]).collect(flat: true).view { v -> "flat-true ${v}" }
    channel.of([1, [2, 3]], [4, [5]]).collect().view { v -> "one-level ${v}" }
    channel.of(3, 1, 2).collect(sort: true).view { v -> "sort ${v}" }
    channel.of(3, 1, 2).collect(sort: false).view { v -> "sort-false ${v}" }
    channel.of(3, 1, 2).collect(sort: { a, b -> b <=> a }).view { v -> "comparator ${v}" }
    channel.of(3, 1, 2).collect(sort: { a -> a }).view { v -> "key ${v}" }
    channel.of('b', 'a').collect(sort: true).view { v -> "strings ${v}" }
    channel.of([1, 2], [0, 5]).collect(sort: true).view { v -> "sort-flat ${v}" }
    channel.of(3, 1, 2).collect(sort: true) { x -> [x, x * 10] }.view { v -> "sort-closure ${v}" }
    channel.of(3, 1, 2).collect(flat: false) { x -> [x, x * 10] }.view { v -> "closure-nested ${v}" }
    channel.empty().collect { x -> x }.view { v -> "empty ${v}" }
    channel.empty().collect(flat: false).view { v -> "empty-options ${v}" }
}
