// conformance: unordered
params {
    k: Integer = 10
}

workflow inner {
    take:
    x

    emit:
    x.map { v -> v + 100 }
}

workflow outer {
    take:
    x

    main:
    y = inner(x)

    emit:
    out = y
    scaled = x.map { v -> v * params.k }
}

workflow {
    outer(channel.of(1, 2)).out.view()
    outer.out.scaled.view { v -> "s${v}" }
    inner(channel.of(7)).view { v -> "i${v}" }
}
