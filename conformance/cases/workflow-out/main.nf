// conformance: unordered
workflow w {
    take:
    xs

    main:
    ys = xs.map { x -> x * 2 }

    emit:
    ys
}

workflow {
    w(channel.of(1))
    w(channel.of(5))
    w.out.ys.view { v -> "last${v}" }
    w.out.mix(channel.of(9)).view { v -> "mix${v}" }
    w.out.view { v -> "direct${v}" }
}
