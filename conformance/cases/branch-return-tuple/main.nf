// conformance: unordered
workflow {
    def t = tuple('a', 1)
    println(t)
    println(tuple(1, 2, 3).size())
    println(tuple())
    println(t == ['a', 1])

    def r = channel.of(1, 5, 10)
        .branch { n ->
            small: n < 3
                return n * 100
            big: true
        }
    r.small.view { x -> "small ${x}" }
    r.big.view { x -> "big ${x}" }

    channel.of(tuple('A01', 42), tuple('B01', 7))
        .map { id, oil -> tuple(id, oil * 2) }
        .view()
}
