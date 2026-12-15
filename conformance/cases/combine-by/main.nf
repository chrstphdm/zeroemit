// conformance: unordered
workflow {
    def left = channel.of(['a', 1], ['b', 2], ['a', 3])
    def right = channel.of(['a', 'x'], ['a', 'y'], ['c', 'z'])
    left.combine(right, by: 0).view { v -> "by0 ${v}" }
    left.combine(right, by: [0]).view { v -> "by-list ${v}" }
    channel.of([1, 'a'], [2, 'b']).combine(channel.of([9, 'a'], [8, 'b']), by: 1).view { v -> "by1 ${v}" }
    channel.of([1, 'a'], [2, 'b']).combine(channel.of(['a', 9], ['b', 8]), by: 1).view { v -> "nomatch ${v}" }
    channel.of('a', 'b').combine(channel.of(['a', 9], ['a', 8]), by: 0).view { v -> "scalar-left ${v}" }
    channel.of(['a', 1]).combine(channel.of('a', 'a'), by: 0).view { v -> "scalar-right ${v}" }
    channel.of(['a', 'b', 1], ['a', 'c', 2]).combine(channel.of(['a', 'b', 'x'], ['a', 'b', 'y']), by: [0, 1]).view { v -> "by01 ${v}" }
}
