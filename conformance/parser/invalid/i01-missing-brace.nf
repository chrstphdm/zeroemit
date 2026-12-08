workflow {
    channel.of(1, 2)
        .map { n -> n * 2 }
        .view()
