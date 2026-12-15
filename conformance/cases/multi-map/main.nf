// conformance: unordered
workflow {
    channel.of(['A01', 42, 8], ['A02', 0, 3])
        .multiMap { id, oil, metals ->
            def total = oil + metals
            tile: id
            amounts: [oil, metals]
            sum: total
                total * 2
            nothing: null
        }
        .set { r }
    r.tile.view { x -> "tile ${x}" }
    r.amounts.view { x -> "amounts ${x}" }
    r.sum.view { x -> "sum ${x}" }
    r.nothing.view { x -> "nothing ${x}" }

    channel.of(1, 2)
        .multiMap { v ->
            only: v + 1
        }
        .only
        .view { x -> "only ${x}" }

    def m = channel.of(7).multiMap { v ->
        x: v
        y: -v
    }
    m.x.view { z -> "mx ${z}" }
    m.y.view { z -> "my ${z}" }
}
