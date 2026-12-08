workflow {
    channel.of(1, 2, 3, 4)
        .filter { n -> n % 2 == 0 }
        .map { n -> n * 10 }
        .view()

    channel.of(['A01', 'sand'], ['A02', 'clay'])
        .combine(channel.of('oil', 'metals'))
        .view { tile, terrain, p -> "${tile}/${terrain}/${p}" }

    channel.of('a', 'b', 'c').collect().view()
    channel.of(3, 1, 2).toSortedList().view()
    channel.of(1, 2, 3).count().view()
    channel.of([1, 'x'], [1, 'y'], [2, 'z']).groupTuple().view()
    channel.of(1, 2).mix(channel.of(3)).view()
    channel.of(1, 2, 3, 4).take(2).view()
    channel.of('A01', 'A02').flatMap { t -> [t, t] }.unique().view()
    channel.of(1, 10, 100)
        .branch { n ->
            small: n < 5
            large: true
        }
        .set { sizes }
    sizes.small.view { n -> "small ${n}" }
    channel.empty().ifEmpty('nothing').view()
}
