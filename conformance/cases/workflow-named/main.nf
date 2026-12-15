// conformance: unordered
workflow double_all {
    take:
    xs

    main:
    ys = xs.map { x -> x * 2 }

    emit:
    result = ys
}

workflow plain {
    take:
    xs

    emit:
    xs.map { x -> x + 100 }
}

workflow two_in {
    take:
    a
    b

    main:
    both = a.mix(b)

    emit:
    merged = both
    left = a
}

workflow {
    nums = channel.of(1, 2, 3)
    double_all(nums)
    double_all.out.result.view()
    out = double_all(channel.of(10))
    out.result.view { x -> "r${x}" }
    out.view { x -> "v${x}" }
    plain(channel.of(1, 2)).view { x -> "p${x}" }
    r = two_in(channel.of(5), channel.of(6))
    r.merged.view { x -> "m${x}" }
    r.left.view { x -> "l${x}" }
    two_in.out.left.view { x -> "o${x}" }
}
