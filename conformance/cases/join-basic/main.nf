// conformance: unordered
workflow {
    left = channel.of(['A01', 'sand'], ['A02', 'clay'], ['C09', 'rock'])
    right = channel.of(['A02', 18], ['A01', 42], ['B01', 12])
    left.join(right).view()
}
