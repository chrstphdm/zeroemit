workflow {
    channel.of('a01,sand', 'b02,clay')
        .map { line -> line.split(',') }
        .map { parts -> [parts[0].toUpperCase(), parts[1], parts[1].size(), parts[0].startsWith('a')] }
        .map { id, terrain, size, first -> [id, terrain == 'sand' ? 'soft' : 'hard', size + 1, first ?: 'no'] }
        .view()
}
