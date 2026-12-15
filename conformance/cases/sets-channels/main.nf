// conformance: unordered
workflow {
    channel.of([3, 1, 2].toSet()).flatten().view { v -> "flatten $v" }
    channel.of(['a', [3, 1].toSet()]).flatten().view { v -> "nested $v" }
    channel.of(1, 2).flatMap { x -> [x, 5].toSet() }.view { v -> "flatMap $v" }
    channel.of([3, 1].toSet(), 7).collect().view { v -> "collect $v" }
}
