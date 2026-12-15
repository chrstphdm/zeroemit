// conformance: unordered
workflow {
    channel.of(['a', 1]).join(channel.of(['a', 'x'], ['a', 'y']), failOnDuplicate: true).view { v -> "got ${v}" }
}
