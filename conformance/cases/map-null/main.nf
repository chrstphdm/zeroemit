workflow {
    channel.of(1, 2, 3)
        .map { n -> n == 2 ? null : n }
        .view()
}
