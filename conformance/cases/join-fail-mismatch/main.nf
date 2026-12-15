// conformance: unordered
workflow {
    channel.of(['a', 1], ['b', 2]).join(channel.of(['a', 'x']), failOnMismatch: true).view { v -> "got ${v}" }
}
