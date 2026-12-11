// conformance: unordered
workflow {
    tiles = channel.of(['A01', 42], ['B01', 7])
    agents = channel.of('skimmer', 'sorbent')
    tiles.combine(agents).view()
    channel.of(1, 2).combine(channel.of(['x', 'y'])).view()
}
