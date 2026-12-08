// conformance: unordered
workflow {
    channel.fromPath('data/*.txt')
        .map { f -> [f.name, f.baseName, f.simpleName, f.extension, f.text.trim()] }
        .view()
}
