// conformance: unordered
workflow {
    def items = channel.of([1, 'a', 10], [2, 'b', 20], [3, 'a', 30], [4, 'b', 40], [5, 'a', 50])
    items.groupTuple(by: 1).view { v -> "by1 ${v}" }
    items.groupTuple(by: [1]).view { v -> "by-list ${v}" }
    items.groupTuple(by: [1, 2]).view { v -> "by12 ${v}" }
    items.groupTuple(by: [0, 1]).view { v -> "by01 ${v}" }
    items.groupTuple(by: 1, size: 2).view { v -> "size2 ${v}" }
    items.groupTuple(by: 1, size: 2, remainder: true).view { v -> "size2-remainder ${v}" }
    items.groupTuple(by: 1, remainder: true).view { v -> "remainder-only ${v}" }
    items.groupTuple(by: 1, size: 3).view { v -> "size3 ${v}" }
    items.groupTuple(by: 1, size: 1).view { v -> "size1 ${v}" }
    items.groupTuple(by: 1, size: 0).view { v -> "size0 ${v}" }
    def rows = channel.of(['a', 3, 'z'], ['b', 2, 'y'], ['a', 1, 'x'], ['b', 9, 'w'], ['a', 2, 'v'])
    rows.groupTuple(sort: true).view { v -> "sort ${v}" }
    rows.groupTuple(sort: 'natural').view { v -> "natural ${v}" }
    rows.groupTuple(sort: { x, y -> y <=> x }).view { v -> "comparator ${v}" }
    rows.groupTuple(sort: { x -> x }).view { v -> "key ${v}" }
    rows.groupTuple(size: 2, sort: true).view { v -> "size-sort ${v}" }
    rows.groupTuple(sort: true, by: 1).view { v -> "sort-by1 ${v}" }
}
