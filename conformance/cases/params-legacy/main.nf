params.depth = 3
params.next = params.depth + 1
params.site = 'dock'

workflow {
    println(params)
    println(params.next)
    println(params.nope)
    println(params.size())
}
