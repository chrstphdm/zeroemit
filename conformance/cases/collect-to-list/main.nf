// conformance: unordered
workflow {
    channel.of(['A01', 42], ['B01', 7]).collect().view()
    channel.of(['A01', 42], ['B01', 7]).toList().view()
    channel.of(3, 1, 2).collect().view()
    channel.of(3, 1, 2).toList().view()
    channel.of([['a', 'b'], 'c']).collect().view()
    channel.fromList([]).collect().view { v -> "collect of nothing: ${v}" }
    channel.fromList([]).toList().view { v -> "toList of nothing: ${v}" }
}
