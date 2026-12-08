// conformance: unordered
workflow {
    channel.fromPath('data/a.txt').view()
    channel.fromPath('data/missing.txt').view()
}
