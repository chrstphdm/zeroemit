// conformance: unordered
workflow {
    channel.fromFilePairs('data/*_{before,after}.txt').view()
    channel.fromFilePairs('data/*_R{1,2}.txt')
        .map { id, files -> "${id}: ${files.collect { f -> f.name }}" }
        .view()
}
