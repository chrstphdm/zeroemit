// conformance: unordered
workflow a {
    take:
    x

    emit:
    x
}

workflow b {
    take:
    x

    main:
    a(x)
    a(x.map { v -> v * 2 })

    emit:
    seen = a.out
    plus = x.map { v -> v + 1 }
}

workflow {
    a(channel.of(1))
    b(channel.of(10))
    // `a.out` is the entry workflow's own call (1), not the calls made inside b.
    a.out.view { v -> "entry-a: ${v}" }
    // Inside b, `a.out` is the last call b made (20).
    b.out.seen.view { v -> "b-seen: ${v}" }
    b.out.plus.view { v -> "b-plus: ${v}" }
}
