workflow {
    def meta = [id: 'A01', zone: 'A']
    def more = meta + [terrain: 'sand']
    println(more)
    println(meta)
    println(meta + [zone: 'B'])
    println([:] + meta)
}
