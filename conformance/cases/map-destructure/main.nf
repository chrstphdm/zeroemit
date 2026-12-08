workflow {
    channel.of(['A01', 42], ['A02', 18])
        .map { tile, oil -> "${tile}:${oil}" }
        .view()
}
