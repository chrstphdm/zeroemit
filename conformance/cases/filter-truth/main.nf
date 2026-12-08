workflow {
    channel.of(0, 1, '', 'x', null, [], [0], [:], [k: 1], false, true)
        .filter { v -> v }
        .view()
}
