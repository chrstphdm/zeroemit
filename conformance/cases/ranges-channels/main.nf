// conformance: unordered
workflow {
    channel.of(1..3).view()
    channel.fromList(1..3).view()
    channel.of([1..3]).view()
    channel.of(1).map { i -> i..3 }.view()
}
