workflow {
    channel.of(['B', 'B01'], ['A', 'A01'], ['B', 'B02'], ['A', 'A02'], ['C', 'C01'])
        .groupTuple()
        .view()
}
