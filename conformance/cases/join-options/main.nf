// conformance: unordered
workflow {
    def left = channel.of(['a', 1], ['b', 2], ['c', 3])
    def right = channel.of(['a', 'x'], ['b', 'y'], ['d', 'z'])
    left.join(right).view { v -> "plain ${v}" }
    left.join(right, remainder: true).view { v -> "remainder ${v}" }
    left.join(right, by: 0).view { v -> "by0 ${v}" }
    left.join(right, by: [0], failOnMismatch: false).view { v -> "mismatch-off ${v}" }
    channel.of([1, 'a', 10], [2, 'b', 20]).join(channel.of([100, 'a'], [200, 'b']), by: [1]).view { v -> "by1 ${v}" }
    channel.of([1, 'a'], [2, 'b']).join(channel.of([3, 'a']), by: 1, remainder: true).view { v -> "by1-remainder ${v}" }
    channel.of(['a', 'b', 1], ['a', 'c', 2]).join(channel.of(['a', 'b', 'x'], ['a', 'c', 'y']), by: [0, 1]).view { v -> "by01 ${v}" }
    channel.of(['a', 1, 9], ['b', 2, 8]).join(channel.of(['a', 'p', 'q'], ['c', 'r', 's']), remainder: true).view { v -> "wide ${v}" }
    channel.of('a', 'b').join(channel.of('a', 'c'), remainder: true).view { v -> "scalars ${v}" }
    channel.of(['a', 1], ['b', 2]).join(channel.of('a', 'c'), remainder: true).view { v -> "left-valued ${v}" }
    channel.of(['b', 2]).join(channel.of(['a', 'p'], 'c'), remainder: true).view { v -> "mixed ${v}" }
    channel.of(['a', 1]).join(channel.empty(), remainder: true).view { v -> "empty-right ${v}" }
    channel.empty().join(channel.of(['a', 1]), remainder: true).view { v -> "empty-left ${v}" }
    channel.of(['a', 1], ['a', 2]).join(channel.of(['a', 'x'], ['a', 'y'])).view { v -> "pairs ${v}" }
    channel.of(['a', 1], ['b', 2]).join(channel.of(['a', 'x'], ['b', 'y']), failOnMismatch: true, failOnDuplicate: true).view { v -> "strict ${v}" }
}
