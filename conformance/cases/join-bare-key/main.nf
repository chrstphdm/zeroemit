// conformance: unordered
workflow {
    channel.of('A01', 'A02', ['B01']).join(channel.of('A02', ['B01'], 'C01')).view()
}
