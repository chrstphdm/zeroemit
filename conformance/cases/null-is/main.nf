workflow {
    def r = null
    println(r.is(null))
    println(r.is('a'))
    println(r?.a)
    println(r?.size())
    println()
    println('after the empty line')
}
