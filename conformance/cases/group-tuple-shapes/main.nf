// conformance: unordered
workflow {
    channel.of(['A', 'A01', 42], ['A', 'A02', 7], ['B', 'B01', 3])
        .groupTuple()
        .view()
    channel.of([[zone: 'A'], 'A01'], [[zone: 'A'], 'A02'])
        .groupTuple()
        .view()
    channel.of(['A', 'A01'], ['A', 'A02'])
        .groupTuple()
        .view { zone, ids -> "Zone ${zone}: ${ids}" }
    channel.of(['B', 'B01'], ['B', 'B02'])
        .groupTuple()
        .map { _zone, ids -> ids }
        .view()
}
