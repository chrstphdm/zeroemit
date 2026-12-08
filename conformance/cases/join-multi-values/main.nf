// conformance: unordered
workflow {
    left = channel.of(['A01', 'sand', 'A'], ['A02', 'clay', 'A'])
    right = channel.of(['A01', 42, [oil: 42]], ['A02', 18, [oil: 18]])
    left.join(right).view()
}
