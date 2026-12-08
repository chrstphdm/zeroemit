// conformance: unordered
workflow {
    left = channel.of(['A01', 1], ['A01', 2], ['A02', 3])
    right = channel.of(['A01', 'x'], ['A02', 'y'], ['A02', 'z'])
    left.join(right).view()
}
