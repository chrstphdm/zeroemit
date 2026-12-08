workflow {
    channel.of(1, 2, 3, 4, 5, 6)
        .filter { n -> n % 2 == 0 }
        .map { n -> [n, n * 10 - 1, n > 3] }
        .view()
}
