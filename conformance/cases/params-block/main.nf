params {
    depth: Integer = 3
    site: String = 'North' + ' dock'
    verbose: Boolean
    note: String?
    limit: Integer?
    doubled: Integer = 2 * 3
}

workflow {
    println(params.depth + 1)
    println(params.site)
    println(params.verbose)
    println(params.note)
    println(params.limit)
    println(params.doubled)
    println("${params.site} at ${params.depth}")
    println(params)
    println(params.size())
    println(params.containsKey('depth'))
    println(params.missing)
    channel.of(1, 2).map { n -> n * params.depth }.view()
}
