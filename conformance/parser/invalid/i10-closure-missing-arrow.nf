workflow {
    channel.of([1, 2]).map { a, b a + b }.view()
}
