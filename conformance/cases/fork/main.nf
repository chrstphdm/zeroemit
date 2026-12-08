// conformance: unordered
workflow {
    numbers = channel.of(1, 2, 3)
    numbers.map { n -> "a${n}" }.view()
    numbers.map { n -> "b${n}" }.view()
}
