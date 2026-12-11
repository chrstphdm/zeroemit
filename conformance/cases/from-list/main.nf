// conformance: unordered
workflow {
    def mission = ['A01', 'A02', 'B01']
    channel.of(mission).view { v -> "of: ${v}" }
    channel.fromList(mission).view { v -> "fromList: ${v}" }
    channel.fromList([[tile: 'A01', zone: 'A'], [tile: 'B01', zone: 'B']]).view()
    channel.fromList([]).view { v -> "never: ${v}" }
}
