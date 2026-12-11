// conformance: unordered
workflow {
    def readings = [['A01', 42, 0], ['A02', 0, 15], ['A03', 0, 0], ['B01', 7, 3]]
    sorted = channel.fromList(readings)
        .branch { id, oil, plastics ->
            def total = oil + plastics
            oil: oil > 0
                "${id} oil ${total}"
            plastics: plastics > 0
            heavy: total > 100
        }
    sorted.oil.view { v -> "oil: ${v}" }
    sorted.plastics.view { v -> "plastics: ${v}" }
    sorted.heavy.view { v -> "heavy: ${v}" }
    channel.of(1, 2, 3, 4)
        .branch { n ->
            small: n < 3
            big: true
                n * 10
        }
        .big
        .view { v -> "big: ${v}" }
}
